import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { brotliCompressSync, gzipSync, constants as zlibConstants } from 'node:zlib';

const DIST_DIR = new URL('../dist', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const COMPRESSIBLE_EXTS = new Set(['.js', '.css', '.html', '.svg', '.json', '.mjs', '.csv']);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

let count = 0;
let totalRaw = 0;
let totalBr = 0;
let totalGz = 0;

for (const file of walk(DIST_DIR)) {
  if (!COMPRESSIBLE_EXTS.has(extname(file).toLowerCase())) continue;
  const raw = readFileSync(file);
  if (raw.length < 512) continue;

  const br = brotliCompressSync(raw, {
    params: {
      [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
      [zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
    },
  });
  const gz = gzipSync(raw, { level: 9 });

  writeFileSync(`${file}.br`, br);
  writeFileSync(`${file}.gz`, gz);
  count++;
  totalRaw += raw.length;
  totalBr += br.length;
  totalGz += gz.length;
}

const kb = (b) => `${(b / 1024).toFixed(1)} KB`;
const pct = totalRaw > 0 ? Math.round((1 - totalBr / totalRaw) * 100) : 0;
console.log(
  `[precompress] Compressed ${count} files: raw ${kb(totalRaw)} -> br ${kb(totalBr)} (${pct}% smaller) / gz ${kb(totalGz)}`
);

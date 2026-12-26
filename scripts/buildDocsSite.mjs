// Generates the private-safe link portal at public/dokumentacja/
// Contains ZERO public cost estimates, equipment specs, or CSVs — links strictly to ACL-protected Google Drive files.
// Runs automatically before `vite build`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'dokumentacja');
const OUT_CSV_DIR = path.join(OUT_DIR, 'csv');

const DRIVE_LINKS = [
  {
    badge: 'GOOGLE DOC · ACL',
    title: 'Centrum Zarządzania Budową',
    desc: 'Formalności, harmonogram, decyzje urzędowe, przyłącza i bieżące zadania.',
    url: 'https://docs.google.com/document/d/1YKyheeH_D5tpSFFrb7Bk0NkBxSjqMpxl95j6c_cCFro/edit',
  },
  {
    badge: 'GOOGLE SHEET · ACL',
    title: 'Lista zakupowa — Technika, IT, BHP i Wyposażenie',
    desc: 'Zbiorcze zestawienie z podziałem na etapy budowy i kolumną statusu zakupu.',
    url: 'https://docs.google.com/spreadsheets/d/1QqJF3IZbyPZgntV8uGqXmSiV7YY-u0xxfBAfQfIXvKI/edit',
  },
  {
    badge: 'GOOGLE SHEET · ACL',
    title: 'Budżet i poniesione wydatki',
    desc: 'Rejestr faktur i płatności zrealizowanych na budowie.',
    url: 'https://docs.google.com/spreadsheets/d/1a8dij-rShQ7AnLNRW_c03pdR_nxgBa7VjxVYr4HDl3M/edit',
  },
  {
    badge: 'GOOGLE DOC · ACL',
    title: 'Dokumentacja techniczna — Faza 4',
    desc: 'Szczegółowy opis techniczny pomieszczeń dodatkowych i sieci.',
    url: 'https://docs.google.com/document/d/1YHvDNjgE_ya0Z2ECSOkGfEMAOXblX_7cQ73g5EZetQQ/edit',
  },
  {
    badge: 'GOOGLE DOC · ACL',
    title: 'Dokumentacja techniczna — Faza 5',
    desc: 'Szczegółowy opis techniczny pomieszczeń gospodarczych i bezpieczeństwa.',
    url: 'https://docs.google.com/document/d/1OtIYpgNYaBgN7Spqf-jKTCZiCxDpBEstqHaiK-eU0Qw/edit',
  },
  {
    badge: 'GOOGLE DOC · ACL',
    title: 'Lekcje i wiedza budowlana',
    desc: 'Wnioski z cudzych realizacji i własnych doświadczeń — baza wiedzy na etap budowy.',
    url: 'https://docs.google.com/document/d/1SKY1vwop_rNgosrecntekEH_6M1ixpU2C89oussAp3o/edit',
  },
  {
    badge: 'GOOGLE DRIVE · ACL',
    title: 'Folder główny projektu (Google Drive)',
    desc: 'Wszystkie dokumenty, projekty, mapy i faktury w jednym folderze z kontrolą dostępu.',
    url: 'https://drive.google.com/drive/folders/10HvhWUGA6ENVbCn9YY_Il-OByaUglnEU',
  },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPortal() {
  // Always wipe any legacy public CSV files
  if (fs.existsSync(OUT_CSV_DIR)) {
    fs.rmSync(OUT_CSV_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const cardsHtml = DRIVE_LINKS.map(
    (item) => `
      <a class="card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
        <span class="badge">${escapeHtml(item.badge)}</span>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.desc)}</p>
        <span class="cta">Otwórz w Google Drive &rarr;</span>
      </a>`
  ).join('\n');

  const html = `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Dokumentacja budowy — ul. Sąsiedzka</title>
  <style>
    :root {
      --bg: #f6f3ee;
      --card: #ffffff;
      --ink: #222624;
      --muted: #5f6661;
      --accent: #4c6248;
      --border: #e3dcd1;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    .wrap {
      max-width: 960px;
      margin: 0 auto;
      padding: 40px 20px 64px;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 28px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }
    h1 {
      margin: 0 0 6px;
      font-size: 1.7rem;
      letter-spacing: -0.02em;
    }
    .sub {
      margin: 0;
      color: var(--muted);
      font-size: 0.95rem;
    }
    .back-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      border-radius: 10px;
      background: var(--accent);
      color: #fff;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
    }
    .back-btn:hover { opacity: 0.92; }
    .notice {
      background: #eef3ec;
      border: 1px solid #d2dfd0;
      border-radius: 12px;
      padding: 14px 18px;
      margin-bottom: 24px;
      font-size: 0.92rem;
      color: #2f422d;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
    }
    .card {
      display: flex;
      flex-direction: column;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 20px;
      text-decoration: none;
      color: inherit;
      transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
    }
    .card:hover {
      transform: translateY(-2px);
      border-color: var(--accent);
      box-shadow: 0 8px 22px rgba(34, 38, 36, 0.07);
    }
    .badge {
      display: inline-block;
      align-self: flex-start;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--accent);
      background: #eef3ec;
      padding: 3px 8px;
      border-radius: 6px;
      margin-bottom: 10px;
    }
    .card h2 {
      margin: 0 0 8px;
      font-size: 1.08rem;
      line-height: 1.3;
    }
    .card p {
      margin: 0 0 16px;
      color: var(--muted);
      font-size: 0.9rem;
      flex: 1;
    }
    .cta {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--accent);
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>Dokumentacja budowy</h1>
        <p class="sub">Dostęp wyłącznie dla uprawnionych użytkowników Google Drive (ACL).</p>
      </div>
      <a class="back-btn" href="/">&larr; Wróć do spaceru 3D</a>
    </header>
    <div class="notice">
      Szczegółowe kosztorysy, listy zakupowe i dokumentacja techniczna nie są publikowane publicznie — znajdują się w prywatnych dokumentach na Google Drive z indywidualną kontrolą dostępu.
    </div>
    <main class="grid">
${cardsHtml}
    </main>
  </div>
</body>
</html>
`;

  const outPath = path.join(OUT_DIR, 'index.html');
  fs.writeFileSync(outPath, html, 'utf8');
  console.log(`[buildDocsSite] Generated private-safe Google Drive link hub at public/dokumentacja/index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB, 0 public CSVs)`);
}

buildPortal();

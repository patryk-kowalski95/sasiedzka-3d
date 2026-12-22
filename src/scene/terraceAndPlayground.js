import * as THREE from 'three';
import { LEVELS } from '../data/blueprint.js';

// Deterministic PRNG for procedural travertine & woodchip textures
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Geometry Helpers (castShadow = false on all terrace furniture, toys & plants for speed) ----------

function addBox(parent, w, h, d, mat, x, y, z, { cast = false, recv = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, { cast = false, recv = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  parent.add(mesh);
  return mesh;
}

function makeWorldUVDeck(x0, x1, y0, y1, z0, z1, mat, uvScale, name) {
  const w = Math.max(0.001, x1 - x0);
  const h = Math.max(0.001, y1 - y0);
  const d = Math.max(0.001, z1 - z0);
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;
  const cz = (z0 + z1) * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wy = cy + pos.getY(i);
    const wz = cz + pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, wx * uvScale, wz * uvScale);
    } else if (nx >= nz) {
      uv.setXY(i, wz * uvScale, wy * uvScale);
    } else {
      uv.setXY(i, wx * uvScale, wy * uvScale);
    }
  }
  uv.needsUpdate = true;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  return mesh;
}

// ---------- Procedural Textures (512x512 Roman Travertine + 256x256 Woodchip Mulch) ----------

function createRomanTravertineTextures() {
  if (typeof document === 'undefined') {
    return { map: null, bumpMap: null };
  }
  const size = 512;
  const colC = document.createElement('canvas');
  colC.width = size;
  colC.height = size;
  const ctx = colC.getContext('2d');

  const bmpC = document.createElement('canvas');
  bmpC.width = size;
  bmpC.height = size;
  const bctx = bmpC.getContext('2d');

  const rand = mulberry32(4219);

  // Subtle warm limestone grout base
  ctx.fillStyle = '#b7aa94';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#525252';
  bctx.fillRect(0, 0, size, size);

  // 1.80 m x 1.80 m tile grid -> 2 cols x 3 rows = exact 90 x 60 cm large-format travertine slabs
  const cols = 2;
  const rows = 3;
  const sw = size / cols;
  const sh = size / rows;
  const grout = 2.5;

  for (let r = 0; r < rows; r++) {
    const stagger = (r % 2) * (sw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * sw + stagger + grout * 0.5;
      const y = r * sh + grout * 0.5;
      const w = sw - grout;
      const h = sh - grout;

      const tone = (rand() - 0.5) * 16;
      const warm = (rand() - 0.5) * 6;
      const cr = Math.min(238, Math.max(185, 217 + tone + warm));
      const cg = Math.min(228, Math.max(172, 204 + tone * 0.92 + warm * 0.4));
      const cb = Math.min(210, Math.max(150, 182 + tone * 0.80 - warm * 0.4));

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      // Base creamy-sand Roman travertine gradient
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, `rgb(${(cr + 5) | 0},${(cg + 4) | 0},${(cb + 3) | 0})`);
      grad.addColorStop(0.5, `rgb(${cr | 0},${cg | 0},${cb | 0})`);
      grad.addColorStop(1, `rgb(${(cr - 6) | 0},${(cg - 5) | 0},${(cb - 4) | 0})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Sedimentary horizontal travertine veins
      for (let v = 0; v < 14; v++) {
        const vy = y + rand() * h;
        const vh = 2 + rand() * 8;
        const light = rand() > 0.45;
        ctx.fillStyle = light
          ? `rgba(244, 237, 224, ${0.12 + rand() * 0.14})`
          : `rgba(154, 138, 114, ${0.09 + rand() * 0.12})`;
        ctx.fillRect(x, vy, w, vh);
      }

      // Fine open Roman travertine mineral pores
      for (let p = 0; p < 55; p++) {
        const px = x + rand() * w;
        const py = y + rand() * h;
        const pw = 2 + rand() * 9;
        const ph = 1 + rand() * 2.2;
        ctx.fillStyle = `rgba(130, 116, 95, ${0.14 + rand() * 0.18})`;
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.restore();

      // Bump slab face + subtle pore relief
      bctx.save();
      bctx.beginPath();
      bctx.rect(x, y, w, h);
      bctx.clip();
      const bVal = (212 + (rand() - 0.5) * 14) | 0;
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(x, y, w, h);
      for (let p = 0; p < 30; p++) {
        bctx.fillStyle = 'rgba(110, 110, 110, 0.35)';
        bctx.fillRect(x + rand() * w, y + rand() * h, 3 + rand() * 7, 1.5);
      }
      bctx.restore();
    }
  }

  const map = new THREE.CanvasTexture(colC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bmpC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createWoodchipTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = mulberry32(9187);

  ctx.fillStyle = '#9c7b54';
  ctx.fillRect(0, 0, size, size);

  const chipPalette = ['#b89266', '#a47e54', '#c9a679', '#8a6842', '#d2b287', '#7b5d3b'];
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 14;
    const wid = 2 + rand() * 5;
    const ang = rand() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = chipPalette[(rand() * chipPalette.length) | 0];
    ctx.fillRect(-len * 0.5, -wid * 0.5, len, wid);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Terrace Furniture & Planters ----------

function buildOutdoorDiningChair(localMats, cushionMat) {
  const ch = new THREE.Group();
  const frameMat = localMats.anthraciteAlu;
  const woodMat = localMats.teakWood;

  // 4 slim matte-anthracite tapered tubular legs
  const legPos = [
    [-0.21, -0.21, 0.05, 0.05],
    [0.21, -0.21, -0.05, 0.05],
    [-0.21, 0.21, 0.05, -0.05],
    [0.21, 0.21, -0.05, -0.05],
  ];
  for (const [lx, lz, rz, rx] of legPos) {
    const leg = addCyl(ch, 0.012, 0.010, 0.44, 8, frameMat, lx, 0.22, lz);
    leg.rotation.z = rz;
    leg.rotation.x = rx;
  }
  // Seat perimeter frame + side arm supports
  addBox(ch, 0.46, 0.026, 0.45, frameMat, 0, 0.43, 0);
  for (const sx of [-0.225, 0.225]) {
    const postF = addCyl(ch, 0.011, 0.011, 0.23, 8, frameMat, sx, 0.54, 0.19);
    postF.rotation.x = -0.06;
    const postB = addCyl(ch, 0.011, 0.011, 0.36, 8, frameMat, sx, 0.60, -0.21);
    postB.rotation.x = -0.10;
    // Warm teak armrest cap
    addBox(ch, 0.036, 0.018, 0.44, woodMat, sx, 0.655, -0.01);
  }
  // Back top rail & slat
  addBox(ch, 0.47, 0.024, 0.024, frameMat, 0, 0.77, -0.23);
  addBox(ch, 0.45, 0.020, 0.020, frameMat, 0, 0.60, -0.22);

  // Soft outdoor seat & backrest cushions
  addBox(ch, 0.43, 0.055, 0.42, cushionMat, 0, 0.468, 0.01);
  const backCush = addBox(ch, 0.41, 0.30, 0.065, cushionMat, 0, 0.64, -0.185);
  backCush.rotation.x = -0.10;

  return ch;
}

function buildTerraceDiningSet(parent, yDeck, localMats, mats) {
  const grp = new THREE.Group();
  grp.name = 'TerraceDiningSet';
  // Centered generously under widened straight East dining pergola (X=15.60..19.80, Z=-1.80..3.40 -> center X=17.70, Z=0.80)
  grp.position.set(17.70, yDeck, 0.80);
  parent.add(grp);

  // Large 220 x 100 x 75 cm outdoor dining table (220 cm along Z, 100 cm along X)
  const tblW = 1.00;
  const tblL = 2.20;
  const tblH = 0.75;

  // Matte-anthracite aluminum perimeter frame & 4 architectural tapered corner legs
  addBox(grp, tblW - 0.08, 0.048, tblL - 0.12, localMats.anthraciteAlu, 0, tblH - 0.056, 0);
  for (const lx of [-0.42, 0.42]) {
    for (const lz of [-0.98, 0.98]) {
      const leg = addBox(grp, 0.048, tblH - 0.04, 0.048, localMats.anthraciteAlu, lx, (tblH - 0.04) * 0.5, lz);
      leg.rotation.z = lx < 0 ? -0.04 : 0.04;
      leg.rotation.x = lz < 0 ? 0.03 : -0.03;
    }
  }
  // Slatted warm teak tabletop (6 longitudinal planks with 6 mm architectural rain shadow gaps)
  const plankCount = 6;
  const gap = 0.006;
  const plankW = (tblW - gap * (plankCount - 1)) / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = -tblW * 0.5 + plankW * 0.5 + i * (plankW + gap);
    addBox(grp, plankW, 0.034, tblL, localMats.teakWood, px, tblH - 0.017, 0);
  }

  // 6 outdoor dining chairs (3 West facing East, 3 East facing West) with warm beige & muted sage cushions
  const chairSpecs = [
    { x: -0.68, z: -0.68, rot: Math.PI / 2 + 0.06, cMat: localMats.cushionBeige },
    { x: -0.70, z: 0.00,  rot: Math.PI / 2 - 0.04, cMat: localMats.cushionSage },
    { x: -0.67, z: 0.68,  rot: Math.PI / 2 + 0.05, cMat: localMats.cushionBeige },
    { x: 0.68,  z: -0.68, rot: -Math.PI / 2 - 0.05, cMat: localMats.cushionSage },
    { x: 0.70,  z: 0.00,  rot: -Math.PI / 2 + 0.03, cMat: localMats.cushionBeige },
    { x: 0.67,  z: 0.68,  rot: -Math.PI / 2 - 0.06, cMat: localMats.cushionSage },
  ];
  for (const cs of chairSpecs) {
    const ch = buildOutdoorDiningChair(localMats, cs.cMat);
    ch.position.set(cs.x, 0, cs.z);
    ch.rotation.y = cs.rot;
    grp.add(ch);
  }

  // Tabletop editorial styling: linen runner, glass carafe, 4 tumblers, ceramic fruit bowl & lantern
  addBox(grp, 0.34, 0.005, 1.48, localMats.cushionBeige, 0, tblH + 0.0025, 0);
  // Clear glass water carafe (ZERO transmission — clean lightweight alpha)
  const carafePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.056, 0.07),
    new THREE.Vector2(0.052, 0.14),
    new THREE.Vector2(0.028, 0.21),
    new THREE.Vector2(0.036, 0.24),
    new THREE.Vector2(0.030, 0.24),
    new THREE.Vector2(0.024, 0.19),
    new THREE.Vector2(0.0, 0.015),
  ];
  const carafe = new THREE.Mesh(new THREE.LatheGeometry(carafePts, 16), localMats.clearGlassLight);
  carafe.position.set(-0.06, tblH, -0.26);
  grp.add(carafe);
  // 4 glass tumblers
  for (const [gx, gz] of [[-0.22, -0.58], [0.22, -0.52], [-0.20, 0.56], [0.24, 0.62]]) {
    addCyl(grp, 0.030, 0.026, 0.088, 12, localMats.clearGlassLight, gx, tblH + 0.044, gz);
  }
  // Matte stoneware fruit bowl + subtle olive/citrus accents
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.065, 0.0),
    new THREE.Vector2(0.135, 0.048),
    new THREE.Vector2(0.145, 0.082),
    new THREE.Vector2(0.132, 0.084),
    new THREE.Vector2(0.115, 0.042),
    new THREE.Vector2(0.0, 0.020),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 20), mats.countertopCream || localMats.cushionBeige);
  bowl.position.set(0.04, tblH, 0.18);
  grp.add(bowl);
  const fruitGeo = new THREE.SphereGeometry(0.030, 10, 8);
  for (const [fx, fy, fz, fm] of [
    [0.01, tblH + 0.055, 0.16, localMats.sageAccent],
    [0.07, tblH + 0.058, 0.20, localMats.terracotta],
    [0.04, tblH + 0.072, 0.14, localMats.cushionBeige],
  ]) {
    const fr = new THREE.Mesh(fruitGeo, fm);
    fr.position.set(fx, fy, fz);
    grp.add(fr);
  }
  // Minimalist anthracite outdoor lantern
  const lantX = -0.02;
  const lantZ = -0.56;
  addBox(grp, 0.14, 0.016, 0.14, localMats.anthraciteAlu, lantX, tblH + 0.008, lantZ);
  addBox(grp, 0.14, 0.014, 0.14, localMats.anthraciteAlu, lantX, tblH + 0.23, lantZ);
  for (const [cx, cz] of [[-0.064, -0.064], [0.064, -0.064], [-0.064, 0.064], [0.064, 0.064]]) {
    addBox(grp, 0.010, 0.22, 0.010, localMats.anthraciteAlu, lantX + cx, tblH + 0.12, lantZ + cz);
  }
  addCyl(grp, 0.032, 0.032, 0.10, 12, localMats.cushionBeige, lantX, tblH + 0.066, lantZ);
}

function buildSunLoungerAndTable(parent, yDeck, localMats) {
  const zone = new THREE.Group();
  zone.name = 'TerraceSunLoungerZone';
  // Sunny East HST terrace (X = 16.35..17.65, Z = 5.45..7.65) angled toward playground (ESE)
  parent.add(zone);

  // --- Sun Lounger (~195 x 72 cm) ---
  const lounger = new THREE.Group();
  lounger.position.set(17.10, yDeck, 6.55);
  // Head/backrest at -Z end, angled gently so reclining user looks ESE straight toward playground (X=19..23, Z=4..9)!
  lounger.rotation.y = 0.26;
  zone.add(lounger);

  const lW = 0.72;
  const lLen = 1.95;
  const deckH = 0.30;

  // Matte-anthracite sled frame & crossbars
  for (const sx of [-lW * 0.45, lW * 0.45]) {
    addBox(lounger, 0.032, 0.044, lLen, localMats.anthraciteAlu, sx, deckH - 0.022, 0);
    // Front & rear support legs
    addBox(lounger, 0.032, deckH - 0.04, 0.036, localMats.anthraciteAlu, sx, (deckH - 0.04) * 0.5, 0.76);
    addBox(lounger, 0.032, deckH - 0.07, 0.036, localMats.anthraciteAlu, sx, (deckH - 0.07) * 0.5 + 0.03, -0.78);
    // Subtle outdoor wheels at rear head end
    const wheel = addCyl(lounger, 0.065, 0.065, 0.022, 14, localMats.teakWood, sx + (sx < 0 ? -0.028 : 0.028), 0.065, -0.78);
    wheel.rotation.z = Math.PI / 2;
  }
  addBox(lounger, lW - 0.06, 0.034, 0.034, localMats.anthraciteAlu, 0, deckH - 0.025, 0.76);
  addBox(lounger, lW - 0.06, 0.034, 0.034, localMats.anthraciteAlu, 0, deckH - 0.025, -0.78);

  // Horizontal teak slats on lower body (Z = -0.26..+0.96)
  for (let i = 0; i < 11; i++) {
    const sz = -0.22 + i * 0.112;
    addBox(lounger, lW - 0.04, 0.022, 0.092, localMats.teakWood, 0, deckH + 0.008, sz);
  }
  // Raised inclined backrest frame (Z = -0.28..-0.98, angled up ~36 deg)
  const backPivot = new THREE.Group();
  backPivot.position.set(0, deckH + 0.01, -0.28);
  backPivot.rotation.x = 0.62; // tilts -Z end upward into +Y!
  lounger.add(backPivot);
  for (const sx of [-lW * 0.44, lW * 0.44]) {
    addBox(backPivot, 0.028, 0.032, 0.72, localMats.anthraciteAlu, sx, 0, -0.36);
  }
  for (let i = 0; i < 6; i++) {
    addBox(backPivot, lW - 0.06, 0.020, 0.092, localMats.teakWood, 0, 0.012, -0.08 - i * 0.112);
  }
  // Support strut propping up backrest
  const prop = addBox(lounger, 0.52, 0.020, 0.020, localMats.anthraciteAlu, 0, deckH + 0.18, -0.66);
  prop.rotation.x = -0.65;

  // Plush sand-beige 2-piece outdoor mattress cushion + sage headrest bolster
  addBox(lounger, lW - 0.06, 0.072, 1.24, localMats.cushionBeige, 0, deckH + 0.056, 0.34);
  addBox(backPivot, lW - 0.06, 0.072, 0.70, localMats.cushionBeige, 0, 0.056, -0.35);
  const bolster = addCyl(backPivot, 0.058, 0.058, lW - 0.14, 14, localMats.cushionSage, 0, 0.12, -0.58);
  bolster.rotation.z = Math.PI / 2;

  // --- Low Outdoor Side Coffee Table beside Sun Lounger (X = 16.32, Z = 6.08 — 10+ cm clear of angled lounger!) ---
  const tbl = new THREE.Group();
  tbl.position.set(16.32, yDeck, 6.08);
  zone.add(tbl);
  // Matte-anthracite 3-leg architectural tripod base + warm teak/stone round top (Ø46 cm, H = 36 cm)
  addCyl(tbl, 0.23, 0.225, 0.026, 24, localMats.teakWood, 0, 0.347, 0);
  addCyl(tbl, 0.16, 0.16, 0.018, 20, localMats.anthraciteAlu, 0, 0.326, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const lg = addCyl(tbl, 0.013, 0.011, 0.34, 8, localMats.anthraciteAlu, Math.cos(a) * 0.135, 0.165, Math.sin(a) * 0.135);
    lg.rotation.z = -Math.cos(a) * 0.14;
    lg.rotation.x = Math.sin(a) * 0.14;
  }
  // Open book + stoneware coffee mug
  const book = addBox(tbl, 0.21, 0.022, 0.15, localMats.cushionBeige, -0.05, 0.371, 0.04);
  book.rotation.y = 0.35;
  addCyl(tbl, 0.036, 0.032, 0.078, 14, localMats.terracotta, 0.09, 0.399, -0.05);
}

function buildTerracePlanters(parent, yDeck, localMats) {
  const grp = new THREE.Group();
  grp.name = 'TerracePlanters';
  parent.add(grp);

  // Planter 1: Tall warm-terracotta/stone pot with sculptural Mediterranean Olive Tree beside SE pergola column (X = 19.12, Z = 2.86)
  const p1 = new THREE.Group();
  p1.position.set(19.12, yDeck, 2.86);
  grp.add(p1);
  addCyl(p1, 0.22, 0.16, 0.50, 20, localMats.terracotta, 0, 0.25, 0);
  addCyl(p1, 0.235, 0.225, 0.038, 20, localMats.terracotta, 0, 0.49, 0);
  addCyl(p1, 0.195, 0.195, 0.02, 16, localMats.soilDark, 0, 0.47, 0);
  // Gnarled olive trunk + branching silvery-sage foliage crown
  const trunk = addCyl(p1, 0.026, 0.038, 0.78, 10, localMats.barkBrown, 0, 0.84, 0);
  trunk.rotation.z = 0.06;
  const oliveLeafGeo = new THREE.IcosahedronGeometry(0.14, 1);
  const crownOffsets = [
    [0.00, 1.38, 0.00, 1.25],
    [-0.16, 1.26, 0.12, 1.05],
    [0.18, 1.28, -0.10, 1.08],
    [0.10, 1.46, 0.14, 0.95],
    [-0.12, 1.44, -0.14, 0.92],
    [0.02, 1.18, -0.16, 0.85],
    [-0.08, 1.20, 0.18, 0.88],
  ];
  crownOffsets.forEach(([ox, oy, oz, sc], idx) => {
    const puff = new THREE.Mesh(oliveLeafGeo, idx % 2 === 0 ? localMats.oliveCanopy : localMats.sageAccent);
    puff.position.set(ox, oy, oz);
    puff.scale.set(sc * 1.15, sc * 0.82, sc);
    p1.add(puff);
  });

  // Planter 2: Wide warm-stone pot with ornamental feathery grass beside East-wall pergola column (X = 16.18, Z = 2.86)
  const p2 = new THREE.Group();
  p2.position.set(16.18, yDeck, 2.86);
  grp.add(p2);
  addCyl(p2, 0.24, 0.19, 0.40, 20, localMats.stonePot, 0, 0.20, 0);
  addCyl(p2, 0.25, 0.245, 0.032, 20, localMats.stonePot, 0, 0.39, 0);
  addCyl(p2, 0.215, 0.215, 0.02, 16, localMats.soilDark, 0, 0.375, 0);

  const bladeGeo = new THREE.ConeGeometry(0.016, 0.68, 4);
  bladeGeo.translate(0, 0.34, 0);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rOff = 0.04 + (i % 3) * 0.045;
    const tilt = 0.22 + (i % 4) * 0.08;
    const bl = new THREE.Mesh(bladeGeo, i % 3 === 0 ? localMats.grassGold : localMats.oliveCanopy);
    bl.position.set(Math.cos(a) * rOff, 0.38, Math.sin(a) * rOff);
    bl.rotation.set(Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
    bl.scale.set(1, 0.85 + (i % 3) * 0.16, 1);
    p2.add(bl);
  }
}

// ---------- Scandinavian Garden Playground (X = 19.00..23.20, Z = 4.00..9.20, Y = LEVELS.TERRAIN = -0.25) ----------

function buildPlayTowerWithSlide(parent, yGround, localMats) {
  const tower = new THREE.Group();
  tower.name = 'PlaygroundTowerAndSlide';
  // Platform centered at X = 22.15, Z = 5.05 (1.20 x 1.20 m -> X = 21.55..22.75, Z = 4.45..5.65)
  // Wavy sage slide descends West toward X = 19.25 cleanly!
  tower.position.set(22.15, yGround, 5.05);
  parent.add(tower);

  const deckW = 1.20;
  const deckH = 1.25;
  const postH = 2.55;
  const postT = 0.09;
  const half = deckW * 0.5;
  const wood = localMats.larchWood;
  const dark = localMats.anthraciteAlu;

  // 4 corner larch structural posts with anthracite base shoes
  for (const sx of [-half + postT * 0.5, half - postT * 0.5]) {
    for (const sz of [-half + postT * 0.5, half - postT * 0.5]) {
      addBox(tower, postT, postH, postT, wood, sx, postH * 0.5, sz);
      addBox(tower, postT + 0.016, 0.10, postT + 0.016, dark, sx, 0.05, sz);
    }
  }

  // Elevated wooden platform deck (Y = 1.25) + perimeter support joists
  addBox(tower, deckW + 0.04, 0.07, deckW + 0.04, wood, 0, deckH - 0.035, 0);
  // Lower diagonal cross-braces for authentic timber joinery
  addBox(tower, deckW - 0.14, 0.06, 0.035, wood, 0, 0.35, -half + 0.045);

  // Safety vertical picket guardrails (Y = 1.25..1.98)
  // Full railing on North (-Z) & East (+X) walls; partial flanking rails on West (slide opening) & South (climbing entry)
  const addRailSide = (axis, fixed, span0, span1) => {
    const len = span1 - span0;
    const mid = (span0 + span1) * 0.5;
    if (axis === 'X') {
      addBox(tower, len, 0.055, 0.045, wood, mid, 1.98, fixed);
      addBox(tower, len, 0.045, 0.038, wood, mid, 1.36, fixed);
      const n = Math.max(2, Math.floor(len / 0.13));
      for (let i = 0; i <= n; i++) {
        const px = span0 + 0.04 + (i / n) * (len - 0.08);
        addBox(tower, 0.036, 0.62, 0.022, wood, px, 1.67, fixed);
      }
    } else {
      addBox(tower, 0.045, 0.055, len, wood, fixed, 1.98, mid);
      addBox(tower, 0.038, 0.045, len, wood, fixed, 1.36, mid);
      const n = Math.max(2, Math.floor(len / 0.13));
      for (let i = 0; i <= n; i++) {
        const pz = span0 + 0.04 + (i / n) * (len - 0.08);
        addBox(tower, 0.022, 0.62, 0.036, wood, fixed, 1.67, pz);
      }
    }
  };
  addRailSide('X', -half + 0.045, -half + 0.09, half - 0.09); // Full North rail
  addRailSide('Z', half - 0.045, -half + 0.09, half - 0.09);  // Full East rail
  addRailSide('Z', -half + 0.045, -half + 0.09, -0.26);       // West rail North of slide chute
  addRailSide('Z', -half + 0.045, 0.26, half - 0.09);         // West rail South of slide chute
  addRailSide('X', half - 0.045, -half + 0.09, -0.18);        // South rail West of ladder/climbing entry
  // Safety grab handles at slide top
  for (const gz of [-0.26, 0.26]) {
    addCyl(tower, 0.014, 0.014, 0.34, 8, dark, -half - 0.02, 1.56, gz);
  }

  // Pitched Gable Roof (dwuspadowy daszek, 32 deg pitch echoing Modern Barn house!)
  const roofPitch = 0.56;
  const slopeLen = 0.88;
  const roofLenX = deckW + 0.24;
  for (const sgn of [-1, 1]) {
    const slope = addBox(tower, roofLenX, 0.045, slopeLen, wood, 0, 2.74, sgn * 0.37);
    slope.rotation.x = sgn * roofPitch;
    // Matte-anthracite standing-seam roof cap overlay
    const cap = addBox(tower, roofLenX + 0.02, 0.018, slopeLen + 0.02, dark, 0, 2.77, sgn * 0.37);
    cap.rotation.x = sgn * roofPitch;
  }
  // Ridge beam + gable end triangles (West & East)
  addBox(tower, roofLenX + 0.04, 0.055, 0.055, dark, 0, 2.97, 0);
  const gableSh = new THREE.Shape();
  gableSh.moveTo(-half, 0);
  gableSh.lineTo(half, 0);
  gableSh.lineTo(0, 0.42);
  gableSh.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableSh, { depth: 0.036, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  for (const gx of [-half + 0.02, half - 0.056]) {
    const gm = new THREE.Mesh(gableGeo, localMats.sageAccent);
    gm.position.set(gx, 2.52, 0);
    tower.add(gm);
  }

  // Angled Climbing Wall + Rung Ladder on South face (Z = +0.60..+1.16, X = -0.18..+0.55)
  const climbRamp = new THREE.Group();
  climbRamp.position.set(0.18, 0, half + 0.56);
  tower.add(climbRamp);
  const rampLen = Math.hypot(deckH, 0.56);
  const rampAng = Math.atan2(0.56, deckH); // ~24 deg from vertical
  // Climbing board (left half) + wooden rungs (right half)
  const board = addBox(climbRamp, 0.42, rampLen, 0.036, wood, -0.18, deckH * 0.5, -0.28);
  board.rotation.x = -rampAng;
  // Muted Scandinavian climbing holds
  const holdMats = [localMats.sageAccent, localMats.terracotta, localMats.cushionBeige, localMats.grassGold];
  const holdGeo = new THREE.DodecahedronGeometry(0.036, 0);
  for (let h = 0; h < 6; h++) {
    const t = 0.16 + h * 0.145;
    const hy = t * deckH;
    const hz = -t * 0.56 + 0.03;
    const hx = -0.18 + (h % 2 === 0 ? -0.09 : 0.09);
    const hold = new THREE.Mesh(holdGeo, holdMats[h % holdMats.length]);
    hold.position.set(hx, hy, hz);
    hold.scale.set(1.2, 0.85, 0.65);
    climbRamp.add(hold);
  }
  // Ladder stringers + 5 rungs beside climbing board
  for (const lx of [0.09, 0.35]) {
    const st = addBox(climbRamp, 0.038, rampLen, 0.065, wood, lx, deckH * 0.5, -0.28);
    st.rotation.x = -rampAng;
  }
  for (let r = 1; r <= 5; r++) {
    const t = r / 6;
    addBox(climbRamp, 0.28, 0.028, 0.045, wood, 0.22, t * deckH, -t * 0.56);
  }

  // Wavy Sage-Green Slide descending West from X_local = -0.60 to X_local = -2.85 (world X = 21.55 -> 19.30!)
  const slideLenX = 2.25;
  const slideW = 0.48;
  const slideWallH = 0.13;
  const segs = 22;
  const slideY = (t) => {
    // Smooth S-curve with gentle playful mid-wave and flat runout landing
    const base = deckH * Math.pow(1 - t, 1.38);
    const wave = Math.sin(t * Math.PI * 2.15) * 0.055 * Math.sin(t * Math.PI);
    return Math.max(0.04, base + wave);
  };

  // Build continuous extruded wavy slide floor + twin raised safety sidewalls
  const makeSlideProfileShape = (thickY) => {
    const sh = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = -half - t * slideLenX;
      const y = slideY(t);
      if (i === 0) sh.moveTo(x, y);
      else sh.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x = -half - t * slideLenX;
      const y = slideY(t) + thickY;
      sh.lineTo(x, y);
    }
    sh.closePath();
    return sh;
  };

  // Chute floor
  const floorGeo = new THREE.ExtrudeGeometry(makeSlideProfileShape(-0.028), { depth: slideW, bevelEnabled: false });
  const floorMesh = new THREE.Mesh(floorGeo, localMats.slideSage);
  floorMesh.position.z = -slideW * 0.5;
  floorMesh.receiveShadow = true;
  tower.add(floorMesh);

  // Raised smooth curved side lips
  const wallGeo = new THREE.ExtrudeGeometry(makeSlideProfileShape(slideWallH), { depth: 0.036, bevelEnabled: false });
  for (const wz of [-slideW * 0.5 - 0.018, slideW * 0.5 - 0.018]) {
    const wm = new THREE.Mesh(wallGeo, localMats.slideSage);
    wm.position.z = wz;
    wm.receiveShadow = true;
    tower.add(wm);
  }
}

function buildDoubleSwingSet(parent, yGround, localMats) {
  const sw = new THREE.Group();
  sw.name = 'PlaygroundDoubleSwing';
  // South half of playground (X = 19.60..22.70, Z = 8.28, A-frame legs Z = 7.72..8.84 -> 100% inside 19.0..23.2 x 4.0..9.2!)
  sw.position.set(21.15, yGround, 8.28);
  parent.add(sw);

  const beamLen = 2.95;
  const beamY = 2.22;
  const legSpreadZ = 0.54;
  const legHalfX = 1.32;
  const wood = localMats.larchWood;
  const dark = localMats.anthraciteAlu;

  // Top horizontal round/square larch crossbar
  const topBeam = addCyl(sw, 0.052, 0.052, beamLen, 12, wood, 0, beamY, 0);
  topBeam.rotation.z = Math.PI / 2;

  // Twin A-frame timber end stands + anthracite steel brackets + horizontal side tie bar
  const legLen = Math.hypot(beamY, legSpreadZ);
  const legAng = Math.atan2(legSpreadZ, beamY);
  for (const sx of [-legHalfX, legHalfX]) {
    // Steel apex bracket sleeve
    addBox(sw, 0.16, 0.14, 0.14, dark, sx, beamY, 0);
    for (const sz of [-1, 1]) {
      const leg = addCyl(sw, 0.044, 0.046, legLen, 10, wood, sx, beamY * 0.5, sz * legSpreadZ * 0.5);
      leg.rotation.x = -sz * legAng;
      // Ground steel foot anchor
      addBox(sw, 0.10, 0.07, 0.10, dark, sx, 0.035, sz * legSpreadZ);
    }
    // Mid-height A-frame crossbar
    addBox(sw, 0.045, 0.065, legSpreadZ * 1.12, wood, sx, 0.96, 0);
  }

  // Seat 1 (West bay, X_local = -0.62): Toddler Bucket Seat with Backrest & T-Bar (for 2-year-old!)
  const bX = -0.62;
  const bY = 0.56;
  for (const dx of [-0.18, 0.18]) {
    addCyl(sw, 0.008, 0.008, beamY - bY - 0.12, 6, localMats.ropeHemp, bX + dx, (beamY + bY + 0.12) * 0.5, 0);
    addBox(sw, 0.024, 0.04, 0.04, dark, bX + dx, beamY - 0.04, 0);
  }
  // Bucket seat shell (muted sage + warm terracotta front T-bar)
  addBox(sw, 0.34, 0.045, 0.32, localMats.slideSage, bX, bY, 0);           // seat base
  addBox(sw, 0.34, 0.28, 0.040, localMats.slideSage, bX, bY + 0.14, -0.14); // tall supportive backrest
  addBox(sw, 0.038, 0.22, 0.30, localMats.slideSage, bX - 0.16, bY + 0.11, 0); // left side guard
  addBox(sw, 0.038, 0.22, 0.30, localMats.slideSage, bX + 0.16, bY + 0.11, 0); // right side guard
  addBox(sw, 0.34, 0.040, 0.038, localMats.terracotta, bX, bY + 0.20, 0.13);   // front safety bar
  addBox(sw, 0.042, 0.20, 0.038, localMats.terracotta, bX, bY + 0.10, 0.13);   // center T-divider

  // Seat 2 (East bay, X_local = +0.62): Flat Plank Swing Seat (for 5-year-old!)
  const fX = 0.62;
  const fY = 0.48;
  for (const dx of [-0.20, 0.20]) {
    addCyl(sw, 0.008, 0.008, beamY - fY, 6, localMats.ropeHemp, fX + dx, (beamY + fY) * 0.5, 0);
    addBox(sw, 0.024, 0.04, 0.04, dark, fX + dx, beamY - 0.04, 0);
  }
  addBox(sw, 0.44, 0.034, 0.18, localMats.teakWood, fX, fY, 0);
}

function buildSandbox(parent, yGround, localMats) {
  const sb = new THREE.Group();
  sb.name = 'PlaygroundSandbox';
  // 1.60 x 1.60 m wooden sandbox in sunny West-Mid zone (X = 19.30..20.90, Z = 5.75..7.35 -> right in sight of terrace sun lounger!)
  sb.position.set(20.10, yGround, 6.55);
  parent.add(sb);

  const size = 1.60;
  const wallH = 0.26;
  const wallT = 0.055;
  const wood = localMats.larchWood;

  // 4 timber perimeter walls (two stacked larch planks feel)
  addBox(sb, size, wallH, wallT, wood, 0, wallH * 0.5, -size * 0.5 + wallT * 0.5);
  addBox(sb, size, wallH, wallT, wood, 0, wallH * 0.5, size * 0.5 - wallT * 0.5);
  addBox(sb, wallT, wallH, size - wallT * 2, wood, -size * 0.5 + wallT * 0.5, wallH * 0.5, 0);
  addBox(sb, wallT, wallH, size - wallT * 2, wood, size * 0.5 - wallT * 0.5, wallH * 0.5, 0);

  // Wide wooden sitting benches along North & South rims (18 cm wide)
  addBox(sb, size + 0.04, 0.032, 0.19, wood, 0, wallH + 0.016, -size * 0.5 + 0.085);
  addBox(sb, size + 0.04, 0.032, 0.19, wood, 0, wallH + 0.016, size * 0.5 - 0.085);

  // Bright clean play sand bed + subtle sandcastle mound
  addBox(sb, size - wallT * 2, 0.19, size - wallT * 2, localMats.playSand, 0, 0.095, 0);
  addCyl(sb, 0.11, 0.18, 0.11, 14, localMats.playSand, -0.22, 0.23, 0.12);
  addCyl(sb, 0.06, 0.08, 0.07, 12, localMats.playSand, -0.22, 0.31, 0.12);

  // Terracotta sand bucket & sage plastic shovel
  addCyl(sb, 0.092, 0.068, 0.16, 14, localMats.terracotta, 0.28, 0.27, -0.16);
  addCyl(sb, 0.098, 0.094, 0.016, 14, localMats.terracotta, 0.28, 0.345, -0.16);
  const shovel = new THREE.Group();
  shovel.position.set(0.12, 0.21, 0.24);
  shovel.rotation.set(0.15, 0.65, 1.32);
  addCyl(shovel, 0.010, 0.010, 0.24, 8, localMats.slideSage, 0, 0, 0);
  addBox(shovel, 0.075, 0.10, 0.016, localMats.slideSage, 0, -0.14, 0);
  sb.add(shovel);
}

/**
 * Franek's metallic gold balance bike parked beside the sandbox (Franio & Martyna figures
 * are now dynamically placed per page load by src/scene/familyCharacters.js!).
 */
function buildFranekBalanceBike(parent, yGround) {
  const cMats = {
    goldFrame: new THREE.MeshStandardMaterial({ color: 0xcba032, roughness: 0.30, metalness: 0.72 }),
    tireBlack: new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.88, metalness: 0.04 }),
    wheelWhite: new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.62, metalness: 0.05 }),
    watchSilver: new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.32, metalness: 0.78 }),
  };

  // === FRANEK'S GOLD BALANCE BIKE (rowerek biegowy parked beside the sandbox: X=21.44, Z=6.62!) ===
  const bike = new THREE.Group();
  bike.name = 'Playground_FranekBalanceBike';
  bike.position.set(21.44, yGround + 0.045, 6.62);
  bike.rotation.set(0.03, -0.52, 0.08); // parked cleanly beside sandbox with tires on mulch!
  parent.add(bike);

  const whR = 0.15;
  for (const wx of [-0.27, 0.27]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(whR, 0.024, 10, 20), cMats.tireBlack);
    tire.position.set(wx, whR + 0.01, 0);
    tire.castShadow = false;
    bike.add(tire);
    const rim = addCyl(bike, whR - 0.026, whR - 0.026, 0.022, 14, cMats.wheelWhite, wx, whR + 0.01, 0);
    rim.rotation.x = Math.PI / 2;
  }
  const mainTube = addCyl(bike, 0.017, 0.017, 0.44, 10, cMats.goldFrame, 0.02, 0.30, 0);
  mainTube.rotation.z = Math.PI / 2 - 0.28;
  const rearStay = addCyl(bike, 0.013, 0.013, 0.28, 8, cMats.goldFrame, -0.17, 0.23, 0);
  rearStay.rotation.z = 0.65;
  const fork = addCyl(bike, 0.015, 0.015, 0.38, 10, cMats.goldFrame, 0.23, 0.34, 0);
  fork.rotation.z = 0.22;
  const seatPost = addCyl(bike, 0.011, 0.011, 0.16, 8, cMats.watchSilver, -0.11, 0.34, 0);
  seatPost.rotation.z = 0.15;
  addBox(bike, 0.14, 0.032, 0.085, cMats.tireBlack, -0.12, 0.42, 0);
  const hbar = addCyl(bike, 0.011, 0.011, 0.34, 10, cMats.watchSilver, 0.19, 0.52, 0);
  hbar.rotation.x = Math.PI / 2;
  for (const gz of [-0.14, 0.14]) {
    const grip = addCyl(bike, 0.016, 0.016, 0.085, 8, cMats.tireBlack, 0.19, 0.52, gz);
    grip.rotation.x = Math.PI / 2;
  }
}

// ---------- Master Export ----------

/**
 * Builds the Roman Travertine terrace overlay, outdoor dining & sun-lounger furniture,
 * potted olive/grass planters (`terraceGroup`), and the Scandinavian children's playground
 * (`playgroundGroup`), with lightweight `applyLowQuality(isLq)` texture toggling.
 * Zero `transmission` materials; `castShadow = false` across all furniture, toys & plants.
 */
export function buildTerraceAndPlayground({ mats = {} } = {}) {
  const terraceGroup = new THREE.Group();
  terraceGroup.name = 'TerraceTravertineAndFurniture';

  const playgroundGroup = new THREE.Group();
  playgroundGroup.name = 'ScandinavianPlayground';

  // Procedural textures (gracefully null in Node headless tests)
  const travTex = createRomanTravertineTextures();
  const mulchTex = createWoodchipTexture();

  const travertineMat = new THREE.MeshStandardMaterial({
    color: travTex.map ? 0xffffff : 0xd9ccb6,
    map: travTex.map,
    bumpMap: travTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.64,
    metalness: 0.02,
  });

  const mulchMat = new THREE.MeshStandardMaterial({
    color: mulchTex ? 0xffffff : 0xad895f,
    map: mulchTex,
    roughness: 0.96,
    metalness: 0.0,
  });

  // Shared lightweight outdoor palette (ZERO transmission!)
  const localMats = {
    teakWood: new THREE.MeshStandardMaterial({ color: 0xb68b5d, roughness: 0.62, metalness: 0.02 }),
    larchWood: new THREE.MeshStandardMaterial({ color: 0xcba678, roughness: 0.72, metalness: 0.02 }),
    anthraciteAlu: new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.44, metalness: 0.52 }),
    cushionBeige: new THREE.MeshStandardMaterial({ color: 0xe2d8c6, roughness: 0.92, metalness: 0.0 }),
    cushionSage: new THREE.MeshStandardMaterial({ color: 0x8d9983, roughness: 0.90, metalness: 0.0 }),
    sageAccent: new THREE.MeshStandardMaterial({ color: 0x7c8e74, roughness: 0.68, metalness: 0.02 }),
    slideSage: new THREE.MeshStandardMaterial({ color: 0x75886c, roughness: 0.36, metalness: 0.04 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xb86d4c, roughness: 0.78, metalness: 0.02 }),
    stonePot: new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.84, metalness: 0.02 }),
    soilDark: new THREE.MeshStandardMaterial({ color: 0x473a2e, roughness: 0.96, metalness: 0.0 }),
    barkBrown: new THREE.MeshStandardMaterial({ color: 0x6b533e, roughness: 0.90, metalness: 0.0 }),
    oliveCanopy: new THREE.MeshStandardMaterial({ color: 0x6f7e60, roughness: 0.84, metalness: 0.0 }),
    grassGold: new THREE.MeshStandardMaterial({ color: 0xc5a86b, roughness: 0.88, metalness: 0.0 }),
    ropeHemp: new THREE.MeshStandardMaterial({ color: 0xc6b494, roughness: 0.94, metalness: 0.0 }),
    playSand: new THREE.MeshStandardMaterial({ color: 0xeadab8, roughness: 0.95, metalness: 0.0 }),
    clearGlassLight: new THREE.MeshStandardMaterial({
      color: 0xe4f1f5,
      roughness: 0.12,
      metalness: 0.10,
      transparent: true,
      opacity: 0.42,
    }),
  };

  // === 1. Warm Roman Travertine 2 mm Overlay on Widened Straight East Terrace (NO West wrap!) ===
  // Dining pergola deck: X=15.60..19.80, Z=-1.80..3.40 (4.20 x 5.20 m); HST lounge deck: X=15.60..18.60, Z=3.40..8.60 (3.00 x 5.20 m)
  const uvScale = 1 / 1.80;
  const yBot = -0.0245;
  const yTop = -0.0225;
  terraceGroup.add(
    makeWorldUVDeck(15.60, 19.80, yBot, yTop, -1.80, 3.40, travertineMat, uvScale, 'travertine_east_dining'),
    makeWorldUVDeck(15.60, 18.60, yBot, yTop, 3.40, 8.60, travertineMat, uvScale, 'travertine_east_hst')
  );

  // === 2. Outdoor Dining Set, Sun Lounger & Mediterranean Planters (resting cleanly at Y = -0.0225) ===
  buildTerraceDiningSet(terraceGroup, yTop, localMats, mats);
  buildSunLoungerAndTable(terraceGroup, yTop, localMats);
  buildTerracePlanters(terraceGroup, yTop, localMats);

  // === 3. Scandinavian Playground in Sunny North-East Garden Lawn (X = 13.80..18.00, Z = -7.80..-2.60) ===
  // 80 cm clean grass strip north of widened dining terrace (-1.80) AND 55+ m² open lawn directly outside HST balcony!
  playgroundGroup.position.set(-5.20, 0, -11.80);
  const yGround = LEVELS.TERRAIN; // -0.25
  const pgX0 = 19.00;
  const pgX1 = 23.20;
  const pgZ0 = 4.00;
  const pgZ1 = 9.20;
  const pgW = pgX1 - pgX0;
  const pgD = pgZ1 - pgZ0;
  const pgCX = (pgX0 + pgX1) * 0.5;
  const pgCZ = (pgZ0 + pgZ1) * 0.5;
  const borderT = 0.09;
  const borderH = 0.11;

  // Timber perimeter border beams
  addBox(playgroundGroup, pgW, borderH, borderT, localMats.larchWood, pgCX, yGround + borderH * 0.5, pgZ0 + borderT * 0.5);
  addBox(playgroundGroup, pgW, borderH, borderT, localMats.larchWood, pgCX, yGround + borderH * 0.5, pgZ1 - borderT * 0.5);
  addBox(playgroundGroup, borderT, borderH, pgD - borderT * 2, localMats.larchWood, pgX0 + borderT * 0.5, yGround + borderH * 0.5, pgCZ);
  addBox(playgroundGroup, borderT, borderH, pgD - borderT * 2, localMats.larchWood, pgX1 - borderT * 0.5, yGround + borderH * 0.5, pgCZ);

  // Cushioned woodchip mulch safe play bed (6 cm thick)
  const mulchH = 0.06;
  addBox(playgroundGroup, pgW - borderT * 2, mulchH, pgD - borderT * 2, mulchMat, pgCX, yGround + mulchH * 0.5, pgCZ);

  const yMulchTop = yGround + mulchH; // -0.19
  buildPlayTowerWithSlide(playgroundGroup, yMulchTop, localMats);
  buildDoubleSwingSet(playgroundGroup, yMulchTop, localMats);
  buildSandbox(playgroundGroup, yMulchTop, localMats);
  buildFranekBalanceBike(playgroundGroup, yMulchTop);

  // Lightweight quality toggle (matches main.js applyQualityMode / ?lq=1)
  function applyLowQuality(isLq) {
    const low = Boolean(isLq);
    travertineMat.map = low ? null : travTex.map;
    travertineMat.bumpMap = low ? null : travTex.bumpMap;
    travertineMat.color.setHex(low || !travTex.map ? 0xd9ccb6 : 0xffffff);
    travertineMat.needsUpdate = true;

    mulchMat.map = low ? null : mulchTex;
    mulchMat.color.setHex(low || !mulchTex ? 0xad895f : 0xffffff);
    mulchMat.needsUpdate = true;
  }

  return {
    terraceGroup,
    playgroundGroup,
    applyLowQuality,
  };
}

import * as THREE from 'three';
import { LEVELS } from '../../data/blueprint.js';

const Y0 = LEVELS.PIETRO_FFL;       // 3.15 m
const Y_CEIL = LEVELS.PIETRO_CEIL;  // 5.75 m
const CLEAR_H = LEVELS.PIETRO_CLEAR_H; // 2.60 m

// ---------- Geometry Helpers ----------

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, recv = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, { cast = true, recv = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  parent.add(mesh);
  return mesh;
}

function addRoundedSlab(parent, w, d, thick, radius, mat, x, y, z, { cast = true, recv = true } = {}) {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thick * 0.5, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  parent.add(mesh);
  return mesh;
}

function createPleatedCurtain(width, height, depth, folds, mat) {
  const shape = new THREE.Shape();
  const steps = Math.max(16, folds * 10);
  const thick = 0.007;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (t - 0.5) * width;
    const y = Math.sin(t * folds * Math.PI * 2) * (depth * 0.5);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = (t - 0.5) * width;
    const y = Math.sin(t * folds * Math.PI * 2) * (depth * 0.5) + thick;
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- Procedural Canvas Textures (Zero External Assets, High Visual Polish) ----------

function createCodeScreenMaterial(variant = 'ultrawide') {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0x161b22, emissive: 0x1b2430, emissiveIntensity: 0.55, roughness: 0.25 });
  }
  const w = variant === 'ultrawide' ? 512 : 256;
  const h = variant === 'ultrawide' ? 216 : 448;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Calm dark IDE background (warm charcoal-slate, non-garish)
  ctx.fillStyle = '#181c23';
  ctx.fillRect(0, 0, w, h);

  // Top title bar & sidebar
  ctx.fillStyle = '#13161c';
  ctx.fillRect(0, 0, w, 16);
  ctx.fillStyle = '#1d222b';
  ctx.fillRect(0, 16, variant === 'ultrawide' ? 68 : 42, h - 16);

  // Soft traffic-light dots
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#b56157', '#c7a45b', '#6d946e'][i];
    ctx.beginPath();
    ctx.arc(10 + i * 9, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // File tree lines
  const sideW = variant === 'ultrawide' ? 68 : 42;
  for (let y = 26; y < h - 18; y += 11) {
    ctx.fillStyle = (y % 33 === 0) ? '#88a18b' : '#586272';
    ctx.fillRect(10 + ((y * 3) % 12), y, sideW - 22 - ((y * 5) % 10), 4);
  }

  // Syntax-highlighted code blocks
  const palette = ['#d8d0c5', '#8fb396', '#d69d76', '#83a8c7', '#c4a86e', '#768294'];
  const drawPane = (px, py, pw, ph, seed) => {
    ctx.fillStyle = '#181c23';
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#242a34';
    ctx.fillRect(px, py, pw, 1);
    for (let row = 0; row < Math.floor((ph - 12) / 9); row++) {
      const y = py + 8 + row * 9;
      const indent = ((row * 7 + seed) % 4) * 10;
      let cx = px + 10 + indent;
      const tokens = 2 + ((row * 5 + seed) % 4);
      for (let t = 0; t < tokens; t++) {
        const tw = 12 + ((row * 13 + t * 19 + seed) % 36);
        if (cx + tw > px + pw - 8) break;
        ctx.fillStyle = palette[(row + t + seed) % palette.length];
        ctx.fillRect(cx, y, tw, 3.5);
        cx += tw + 5;
      }
    }
  };

  if (variant === 'ultrawide') {
    // Split editor (2 code panes + bottom terminal)
    const editW = (w - sideW) * 0.5;
    drawPane(sideW + 2, 18, editW - 4, h - 68, 3);
    drawPane(sideW + editW + 2, 18, editW - 4, h - 68, 11);
    // Subtle divider & terminal bar
    ctx.fillStyle = '#29303c';
    ctx.fillRect(sideW + editW, 16, 1.5, h - 66);
    ctx.fillStyle = '#14181f';
    ctx.fillRect(sideW + 1, h - 48, w - sideW - 1, 48);
    drawPane(sideW + 4, h - 46, w - sideW - 8, 44, 21);
  } else {
    // Vertical code / docs / logs monitor
    drawPane(sideW + 2, 18, w - sideW - 4, h * 0.62, 7);
    ctx.fillStyle = '#14181f';
    ctx.fillRect(sideW + 1, h * 0.65, w - sideW - 1, h * 0.35);
    drawPane(sideW + 4, h * 0.66, w - sideW - 8, h * 0.32, 19);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.08,
  });
}

function createFlatweaveRugMaterial(baseHex, stripeHex, accentHex, seed = 1) {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.95, metalness: 0 });
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 384);

  // Flat-woven wool warp/weft texture
  for (let y = 0; y < 384; y += 3) {
    ctx.fillStyle = (y + seed) % 6 === 0 ? 'rgba(130,118,104,0.10)' : 'rgba(255,250,242,0.09)';
    ctx.fillRect(0, y, 512, 1.4);
  }
  for (let x = 0; x < 512; x += 4) {
    ctx.fillStyle = (x + seed) % 8 === 0 ? 'rgba(120,110,96,0.08)' : 'rgba(255,252,246,0.06)';
    ctx.fillRect(x, 0, 1.4, 384);
  }

  // Subtle architectural woven border & calm geometric stripes
  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 512 - 36, 384 - 36);

  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(36, 44, 440, 10);
  ctx.fillRect(36, 330, 440, 10);
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(60, 100 + i * 56, 392, 4);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
}

function createFramedArtMaterial(theme = 'office') {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xe8e1d5, roughness: 0.85 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const ctx = c.getContext('2d');

  // Warm archival paper passe-partout
  ctx.fillStyle = '#efe9df';
  ctx.fillRect(0, 0, 256, 340);
  ctx.fillStyle = '#e5ddd0';
  ctx.fillRect(24, 28, 208, 284);

  if (theme === 'office') {
    // Minimalist architectural bauhaus arches (olive, terracotta, charcoal)
    ctx.fillStyle = '#6c775c';
    ctx.beginPath();
    ctx.arc(128, 170, 62, Math.PI, 0, false);
    ctx.lineTo(190, 276);
    ctx.lineTo(66, 276);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b47456';
    ctx.beginPath();
    ctx.arc(156, 118, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d302c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(54, 240);
    ctx.lineTo(202, 240);
    ctx.stroke();
  } else if (theme === 'kid1') {
    // Soft Nordic botanical hills & sun (sage, dusty terracotta, warm cream)
    ctx.fillStyle = '#c47b5c';
    ctx.beginPath();
    ctx.arc(165, 104, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b977e';
    ctx.beginPath();
    ctx.moveTo(24, 250);
    ctx.quadraticCurveTo(96, 155, 165, 225);
    ctx.quadraticCurveTo(205, 195, 232, 240);
    ctx.lineTo(232, 312);
    ctx.lineTo(24, 312);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#67745b';
    ctx.beginPath();
    ctx.moveTo(24, 275);
    ctx.quadraticCurveTo(130, 210, 232, 280);
    ctx.lineTo(232, 312);
    ctx.lineTo(24, 312);
    ctx.closePath();
    ctx.fill();
  } else {
    // Calm Nordic sky / geometric paper shapes (muted slate blue, warm sand, olive)
    ctx.fillStyle = '#73899a';
    ctx.beginPath();
    ctx.arc(118, 148, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4b895';
    ctx.beginPath();
    ctx.arc(156, 218, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7f8c74';
    ctx.fillRect(58, 226, 76, 52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0 });
}

// ---------- Shared Reusable Architectural Sub-Builders ----------

function addFramedArt(parent, w, h, frameMat, artMat, x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);

  const ft = 0.018;
  const fd = 0.024;
  addBox(g, w, ft, fd, frameMat, 0, h * 0.5 - ft * 0.5, 0, { cast: false });
  addBox(g, w, ft, fd, frameMat, 0, -h * 0.5 + ft * 0.5, 0, { cast: false });
  addBox(g, ft, h - ft * 2, fd, frameMat, -w * 0.5 + ft * 0.5, 0, 0, { cast: false });
  addBox(g, ft, h - ft * 2, fd, frameMat, w * 0.5 - ft * 0.5, 0, 0, { cast: false });
  addBox(g, w - ft * 2, h - ft * 2, 0.006, artMat, 0, 0, -0.004, { cast: false });
}

function addBookRow(parent, x0, yBottom, z0, length, axis, bookMats, seed = 1) {
  let cursor = 0;
  let idx = 0;
  while (cursor < length - 0.04) {
    const t = 0.024 + ((idx * 17 + seed * 7) % 18) * 0.0012;
    const h = 0.17 + ((idx * 23 + seed * 11) % 14) * 0.007;
    const d = 0.15 + ((idx * 13 + seed) % 6) * 0.008;
    const mat = bookMats[(idx + seed) % bookMats.length];
    if (axis === 'z') {
      addBox(parent, d, h, t - 0.003, mat, x0, yBottom + h * 0.5, z0 + cursor + t * 0.5, { cast: false });
    } else {
      addBox(parent, t - 0.003, h, d, mat, x0 + cursor + t * 0.5, yBottom + h * 0.5, z0, { cast: false });
    }
    cursor += t + 0.002;
    idx++;
  }
}

function addPottedPlant(parent, x, y, z, potMat, foliageMat1, foliageMat2, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  parent.add(g);

  addCyl(g, 0.11, 0.085, 0.22, 16, potMat, 0, 0.11, 0, { cast: scale > 0.85 });
  addCyl(g, 0.098, 0.098, 0.015, 14, new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.95 }), 0, 0.215, 0, { cast: false });

  const stems = [
    [0.0, 0.52, 0.0, 0.08, 0.12],
    [-0.08, 0.44, 0.06, -0.35, 0.42],
    [0.09, 0.46, -0.05, 0.32, -0.35],
    [-0.07, 0.36, -0.07, -0.45, -0.45],
    [0.07, 0.38, 0.08, 0.38, 0.48],
    [0.02, 0.62, -0.03, 0.12, -0.18],
    [-0.12, 0.34, 0.02, -0.55, 0.62],
    [0.11, 0.32, 0.03, 0.52, 0.40],
  ];
  for (let i = 0; i < stems.length; i++) {
    const [lx, ly, lz, rx, rz] = stems[i];
    const stem = addCyl(g, 0.004, 0.005, ly - 0.18, 6, foliageMat1, lx * 0.5, 0.20 + (ly - 0.18) * 0.5, lz * 0.5, { cast: false });
    stem.rotation.set(rx * 0.35, 0, rz * 0.35);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), i % 2 === 0 ? foliageMat1 : foliageMat2);
    leaf.scale.set(0.75, 1.32, 0.22);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.set(rx, i * 0.8, rz);
    leaf.castShadow = false;
    leaf.receiveShadow = true;
    g.add(leaf);
  }
}

function addForsaDeskLamp(parent, x, y, z, rotY, metalMat, shadeMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Heavy round base
  addCyl(g, 0.075, 0.080, 0.018, 16, shadeMat, 0, 0.009, 0, { cast: false });
  // Articulated lower & upper arms
  const arm1 = addCyl(g, 0.006, 0.006, 0.24, 8, metalMat, -0.025, 0.13, 0, { cast: false });
  arm1.rotation.z = 0.22;
  const arm2 = addCyl(g, 0.0055, 0.0055, 0.22, 8, metalMat, 0.025, 0.31, 0, { cast: false });
  arm2.rotation.z = -0.62;
  // Classic conical FORSÅ shade + warm bulb glow
  const shade = addCyl(g, 0.024, 0.062, 0.105, 16, shadeMat, 0.115, 0.345, 0, { cast: false });
  shade.rotation.z = 0.42;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e5, emissive: 0xffdfaa, emissiveIntensity: 0.9, roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), bulbMat);
  bulb.position.set(0.125, 0.32, 0);
  g.add(bulb);
}

// IKEA PAX 200×60×236 cm Wardrobe (4 doors, center pair interactive, BAGGANÄS brushed-nickel pulls, KOMPLEMENT interior)
// Local space: center at (0, Y0, 0), back at +X (+0.30), front facing -X (-0.30), width along Z (-1.00..+1.00).
// Pass rotY = 0 for East-wall placement facing West (-X), or rotY = -Math.PI/2 for South-wall placement facing North (-Z)!
function buildIkeaPaxWardrobe(parent, {
  idPrefix,
  roomLabel,
  frontMat,
  mats,
  interactives,
  xCenter,
  zCenter,
  rotY = 0,
  garmentMats,
}) {
  const paxW = 2.00;
  const paxD = 0.60;
  const paxH = 2.36; // Real IKEA PAX 236 cm (leaves 24 cm clean architectural air gap below 260 cm ceiling!)
  const g = new THREE.Group();
  g.name = `${idPrefix}_PAX_200x60x236`;
  g.position.set(xCenter, Y0, zCenter);
  g.rotation.y = rotY;
  parent.add(g);

  // Carcass (white melamine interior/sides per IKEA PAX)
  addBox(g, 0.020, paxH, paxW, mats.whiteMdf, paxD * 0.5 - 0.010, paxH * 0.5, 0); // back (+X)
  addBox(g, paxD - 0.02, 0.075, paxW, mats.whiteMdf, 0, 0.0375, 0); // plinth
  addBox(g, paxD - 0.02, 0.022, paxW, mats.whiteMdf, 0, paxH - 0.011, 0); // top
  for (const dz of [-paxW * 0.5 + 0.010, 0, paxW * 0.5 - 0.010]) {
    addBox(g, paxD - 0.02, paxH, 0.020, mats.whiteMdf, 0, paxH * 0.5, dz);
  }

  // KOMPLEMENT Interior (visible when center doors open: shelves, hanging rail, garments, storage boxes)
  addBox(g, 0.56, 0.020, 0.98, mats.whiteMdf, 0, 1.92, 0, { cast: false });
  addBox(g, 0.56, 0.020, 0.98, mats.whiteMdf, 0, 0.72, 0, { cast: false });
  // Lower KOMPLEMENT drawers inside center bay (stacked cleanly on plinth Y=0.075, touching center/side walls)
  for (let i = 0; i < 3; i++) {
    addBox(g, 0.52, 0.175, 0.48, mats.whiteMdf, 0, 0.1625 + i * 0.18, -0.25, { cast: false });
    addBox(g, 0.52, 0.175, 0.48, mats.whiteMdf, 0, 0.1625 + i * 0.18, 0.25, { cast: false });
  }
  // Brushed-nickel KOMPLEMENT hanging rail (spans cleanly wall-to-wall across 98 cm center bay)
  const rod = addCyl(g, 0.011, 0.011, 0.98, 10, mats.brushedNickel, 0, 1.76, 0, { cast: false });
  rod.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const gz = -0.38 + i * 0.15;
    const gm = garmentMats[i % garmentMats.length];
    // Hanger hook connecting rod (Y=1.76) cleanly to wooden hanger bar (Y=1.70) & garment shoulders!
    addCyl(g, 0.003, 0.003, 0.065, 6, mats.brushedNickel, 0, 1.732, gz, { cast: false });
    addBox(g, 0.34, 0.014, 0.014, mats.naturalOak, 0, 1.70, gz, { cast: false });
    addBox(g, 0.36, 0.58, 0.048, gm, 0, 1.415, gz, { cast: false });
  }
  // Folded linen storage boxes resting flush on upper shelf (Y=1.93)
  addBox(g, 0.36, 0.22, 0.38, mats.creamBoucle, 0, 2.04, -0.24, { cast: false });
  addBox(g, 0.36, 0.22, 0.38, mats.greigeMdf, 0, 2.04, 0.24, { cast: false });

  // 4× 50 cm Doors (outer 2 static with recessed shaker panel styling, center 2 interactive!)
  const doorW = 0.496;
  const doorH = paxH - 0.085; // 2.275 m (0.075 .. 2.35)
  const xDoor = -paxD * 0.5 - 0.010; // Flush in front of carcass (zero embedding!)
  const buildPaxLeaf = (leafParent, dirSign, withPullOffset) => {
    const zCenterLeaf = dirSign * doorW * 0.5;
    // Recessed GRIMO/FORSAND shaker door leaf
    addBox(leafParent, 0.020, doorH, doorW, frontMat, 0, doorH * 0.5, zCenterLeaf);
    // Subtle shaker stiles & rails facing local -X
    const st = 0.055;
    addBox(leafParent, 0.005, doorH - 0.01, st, frontMat, -0.012, doorH * 0.5, zCenterLeaf - doorW * 0.5 + st * 0.5, { cast: false });
    addBox(leafParent, 0.005, doorH - 0.01, st, frontMat, -0.012, doorH * 0.5, zCenterLeaf + doorW * 0.5 - st * 0.5, { cast: false });
    addBox(leafParent, 0.005, st, doorW - st * 2, frontMat, -0.012, doorH - st * 0.5, zCenterLeaf, { cast: false });
    addBox(leafParent, 0.005, st, doorW - st * 2, frontMat, -0.012, st * 0.5, zCenterLeaf, { cast: false });

    // IKEA BAGGANÄS 335 mm stainless-steel vertical bar pull
    const pullZ = withPullOffset;
    const pullY = 1.05;
    addCyl(leafParent, 0.006, 0.006, 0.335, 10, mats.brushedNickel, -0.036, pullY, pullZ, { cast: false });
    for (const dy of [-0.145, 0.145]) {
      const stand = addCyl(leafParent, 0.0045, 0.0045, 0.026, 8, mats.brushedNickel, -0.023, pullY + dy, pullZ, { cast: false });
      stand.rotation.z = Math.PI / 2;
    }
  };

  // Door 0 (Outer static, local z = -1.00..-0.50)
  const d0 = new THREE.Group();
  d0.position.set(xDoor, 0.075, -paxW * 0.5 + 0.002);
  buildPaxLeaf(d0, 1, doorW - 0.042);
  g.add(d0);

  // Door 1 (Center INTERACTIVE, hinged at local z = -0.498, swings outward local -X -> openVal = -1.48)
  const d1 = new THREE.Group();
  d1.position.set(xDoor, 0.075, -0.498);
  buildPaxLeaf(d1, 1, doorW - 0.042);
  g.add(d1);
  interactives.registerOpenable({
    id: `${idPrefix}_pax_1`,
    label: `Szafa PAX ${roomLabel} (drzwi L)`,
    type: 'hingeY',
    object: d1,
    closedVal: 0,
    openVal: -1.48,
  });

  // Door 2 (Center INTERACTIVE, hinged at local z = +0.498, swings outward local -X -> openVal = +1.48)
  const d2 = new THREE.Group();
  d2.position.set(xDoor, 0.075, 0.498);
  buildPaxLeaf(d2, -1, -(doorW - 0.042));
  g.add(d2);
  interactives.registerOpenable({
    id: `${idPrefix}_pax_2`,
    label: `Szafa PAX ${roomLabel} (drzwi P)`,
    type: 'hingeY',
    object: d2,
    closedVal: 0,
    openVal: 1.48,
  });

  // Door 3 (Outer static, local z = +0.50..+1.00)
  const d3 = new THREE.Group();
  d3.position.set(xDoor, 0.075, paxW * 0.5 - 0.002);
  buildPaxLeaf(d3, -1, -(doorW - 0.042));
  g.add(d3);
}

// IKEA PÅHL 96×58×59 cm Adjustable Growing Kid Desk (59 / 66 / 72 cm — set to 59 cm for 5-year-old!)
function buildIkeaPahlDesk(parent, {
  id,
  label,
  mats,
  localMats,
  interactives,
  x,
  z,
  rotY = 0, // 0 = front faces +Z, Math.PI/2 = front faces +X
}) {
  const g = new THREE.Group();
  g.name = `${id}_IKEA_PAHL_96x58`;
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const w = 0.96;
  const d = 0.58;
  const h = 0.59; // Lowest preschooler setting (grows cleanly to 66 / 72 cm!)

  // Crisp rounded matte-white PÅHL tabletop with warm pale-oak edge vibe
  addRoundedSlab(g, w, d, 0.024, 0.028, mats.whiteMdf, 0, h - 0.012, 0);

  // Tubular white steel A-frame legs with 3-step height-adjustment pins (59 / 66 / 72 cm)
  for (const sx of [-w * 0.5 + 0.055, w * 0.5 - 0.055]) {
    addBox(g, 0.036, 0.024, d - 0.08, mats.whiteMdf, sx, 0.012, 0); // floor skid
    addBox(g, 0.036, h - 0.03, 0.036, mats.whiteMdf, sx, h * 0.5, -d * 0.5 + 0.07); // rear upright
    addBox(g, 0.036, h - 0.03, 0.036, mats.whiteMdf, sx, h * 0.5, d * 0.5 - 0.07);  // front upright
    addBox(g, 0.036, 0.024, d - 0.08, mats.whiteMdf, sx, h - 0.032, 0, { cast: false }); // top rail
    // 3 adjustment knobs showing growing-desk heights
    for (const ky of [0.22, 0.29, 0.36]) {
      addCyl(g, 0.008, 0.008, 0.012, 8, mats.brushedNickel, sx + Math.sign(sx) * 0.022, ky, d * 0.5 - 0.07, { cast: false }).rotation.z = Math.PI / 2;
    }
  }
  addBox(g, w - 0.14, 0.028, 0.024, mats.whiteMdf, 0, 0.26, -d * 0.5 + 0.07, { cast: false }); // rear stretcher

  // Interactive under-desk pull-out organizer drawer (slides along local +Z)
  const holder = new THREE.Group();
  holder.position.set(0, h - 0.068, d * 0.5 - 0.03);
  g.add(holder);
  const dr = new THREE.Group();
  holder.add(dr);
  addBox(dr, 0.44, 0.075, 0.016, mats.sageMdf, 0, 0, 0);
  addCyl(dr, 0.011, 0.010, 0.016, 10, mats.brushedNickel, 0, 0, 0.014, { cast: false }).rotation.x = Math.PI / 2;
  addBox(dr, 0.42, 0.012, 0.34, mats.naturalOak, 0, -0.032, -0.18, { cast: false });
  addBox(dr, 0.012, 0.062, 0.34, mats.naturalOak, -0.204, -0.004, -0.18, { cast: false });
  addBox(dr, 0.012, 0.062, 0.34, mats.naturalOak, 0.204, -0.004, -0.18, { cast: false });
  addBox(dr, 0.42, 0.062, 0.012, mats.naturalOak, 0, -0.004, -0.35, { cast: false });

  interactives.registerOpenable({
    id,
    label,
    type: 'slideZ',
    object: dr,
    closedVal: 0,
    openVal: 0.22,
  });

  // 5-year-old boy desk styling: IKEA FORSÅ lamp, drawing sketchbook, wooden pencil cup + crayons, wooden toy truck!
  addForsaDeskLamp(g, -0.34, h, -0.16, -0.35, mats.brushedNickel, mats.matteBlack);
  // Open drawing pad + crayons
  addBox(g, 0.30, 0.008, 0.22, mats.wallWhite, -0.02, h + 0.004, 0.04, { cast: false }).rotation.y = 0.08;
  for (let c = 0; c < 4; c++) {
    const cr = addCyl(g, 0.0045, 0.0045, 0.095, 6, [localMats.terracottaAccent, mats.sageMdf, localMats.slateBlueMdf, mats.oliveMdf][c], 0.17 + c * 0.018, h + 0.006, 0.06 + (c % 2) * 0.02, { cast: false });
    cr.rotation.z = Math.PI / 2;
    cr.rotation.y = 0.3 + c * 0.12;
  }
  // Wooden pencil cup
  addCyl(g, 0.032, 0.028, 0.085, 12, mats.naturalOak, 0.30, h + 0.0425, -0.15, { cast: false });
  // Charming wooden Montessori toy truck (natural oak + terracotta cab)
  addBox(g, 0.11, 0.042, 0.058, mats.naturalOak, 0.28, h + 0.034, 0.08, { cast: false });
  addBox(g, 0.046, 0.036, 0.054, localMats.terracottaAccent, 0.31, h + 0.068, 0.08, { cast: false });
  for (const [wx, wz] of [[0.245, 0.048], [0.245, 0.112], [0.315, 0.048], [0.315, 0.112]]) {
    addCyl(g, 0.014, 0.014, 0.010, 10, mats.matteBlack, wx, h + 0.014, wz, { cast: false }).rotation.x = Math.PI / 2;
  }
}

// BenchK 110 Oiled Beech Gymnastic Wall Ladder (64×15×220 cm, local +Z projects into room)
function buildBenchkWallLadder(parent, { x, z, rotY = 0, mats, localMats }) {
  const g = new THREE.Group();
  g.name = 'Kid1_BenchK110_Ladder';
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const w = 0.64;
  const h = 2.20;
  // Two solid oiled-beech uprights (4×12×220 cm)
  for (const sx of [-w * 0.5 + 0.02, w * 0.5 - 0.02]) {
    addBox(g, 0.040, h, 0.115, mats.naturalOak, sx, h * 0.5, 0.085);
    // Top & bottom matte-white steel wall brackets flush to wall Z=0
    for (const by of [0.22, 1.98]) {
      addBox(g, 0.036, 0.065, 0.035, mats.whiteMdf, sx, by, 0.018, { cast: false });
    }
  }
  // 8 turned horizontal beech rungs (Ø3.5 cm)
  for (let i = 0; i < 8; i++) {
    const ry = 0.24 + i * 0.255;
    const rung = addCyl(g, 0.0175, 0.0175, w - 0.06, 12, mats.naturalOak, 0, ry, 0.095, { cast: false });
    rung.rotation.z = Math.PI / 2;
  }
  // Slim folded cotton floor landing cushion tucked at base (66×3.5×34 cm)
  addRoundedSlab(g, 0.66, 0.34, 0.034, 0.04, localMats.warmLinenBed, 0, 0.017, 0.32, { cast: false });
}

// IKEA FLISAT 70×9×16 cm Front-Facing Picture-Book Wall Ledge
function buildFlisatBookShelf(parent, { x, y, z, rotY = 0, mats, bookMats, seed = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);

  const w = 0.70;
  const d = 0.09;
  const h = 0.16;
  // Pine back, bottom ledge, side cheeks & front wooden dowel rail
  addBox(g, w, h, 0.014, mats.naturalOak, 0, h * 0.5, -d * 0.5 + 0.007, { cast: false });
  addBox(g, w, 0.014, d, mats.naturalOak, 0, 0.007, 0, { cast: false });
  addBox(g, 0.014, h * 0.58, d, mats.naturalOak, -w * 0.5 + 0.007, h * 0.29, 0, { cast: false });
  addBox(g, 0.014, h * 0.58, d, mats.naturalOak, w * 0.5 - 0.007, h * 0.29, 0, { cast: false });
  const rod = addCyl(g, 0.006, 0.006, w - 0.02, 8, mats.naturalOak, 0, 0.072, d * 0.5 - 0.008, { cast: false });
  rod.rotation.z = Math.PI / 2;

  // 4 muted hardcover children's picture books standing cover-forward!
  for (let i = 0; i < 4; i++) {
    const bw = 0.145 + ((i + seed) % 2) * 0.02;
    const bh = 0.195 + ((i * 3 + seed) % 3) * 0.022;
    const bx = -0.24 + i * 0.16;
    const bm = bookMats[(i + seed) % bookMats.length];
    const book = addBox(g, bw, bh, 0.014, bm, bx, 0.014 + bh * 0.5, 0.004, { cast: false });
    book.rotation.x = -0.10;
  }
}

// Reusable IKEA TROFAST 94×44×52 cm Montessori Pine Storage Organizer
function buildIkeaTrofast(parent, { name, x, z, rotY = 0, binCols, mats, localMats, topStyle = 'rainbow' }) {
  const trof = new THREE.Group();
  trof.name = name;
  trof.position.set(x, Y0, z);
  trof.rotation.y = rotY;
  parent.add(trof);

  addBox(trof, 0.94, 0.022, 0.44, mats.naturalOak, 0, 0.509, 0);
  addBox(trof, 0.94, 0.022, 0.44, mats.naturalOak, 0, 0.011, 0);
  for (const dx of [-0.458, -0.153, 0.153, 0.458]) {
    addBox(trof, 0.022, 0.50, 0.44, mats.naturalOak, dx, 0.26, 0);
  }
  for (let col = 0; col < 3; col++) {
    const bx = -0.305 + col * 0.305;
    addBox(trof, 0.275, 0.21, 0.41, binCols[col % binCols.length], bx, 0.135, 0.005, { cast: false });
    addBox(trof, 0.275, 0.21, 0.41, binCols[(col + 1) % binCols.length], bx, 0.375, 0.005, { cast: false });
  }
  if (topStyle === 'rainbow') {
    const archColors = [localMats.terracottaAccent, mats.sageMdf, mats.naturalOak];
    for (let i = 0; i < 3; i++) {
      const r = 0.085 - i * 0.022;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.010, 8, 18, Math.PI), archColors[i]);
      arch.position.set(0.24, 0.52, 0);
      arch.castShadow = false;
      trof.add(arch);
    }
    // Small wooden garage / blocks on left side
    addBox(trof, 0.18, 0.08, 0.14, mats.creamBoucle, -0.24, 0.56, 0.02, { cast: false });
    addBox(trof, 0.06, 0.04, 0.06, localMats.terracottaAccent, -0.06, 0.54, 0.04, { cast: false });
  } else if (topStyle === 'stacker') {
    // Soft wooden stacking pyramid + wooden pull-along animal
    for (let r = 0; r < 4; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.052 - r * 0.009, 0.011, 8, 16),
        [localMats.slateBlueMdf, mats.sageMdf, mats.creamBoucle, localMats.terracottaAccent][r]
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.26, 0.532 + r * 0.020, 0.02);
      ring.castShadow = false;
      trof.add(ring);
    }
    addBox(trof, 0.13, 0.065, 0.065, mats.naturalOak, 0.20, 0.558, 0.02, { cast: false });
  }
}

// Brio-Style Minimalist Wooden Oval Train Track Loop + Wooden Train (for 5-year-old play rug, castShadow=false)
function buildWoodenTrainTrack(parent, x, z, mats, localMats) {
  const g = new THREE.Group();
  g.position.set(x, Y0 + 0.011, z);
  parent.add(g);

  // Smooth oval track made from 16 short oak track segments
  const segs = 16;
  const rx = 0.38;
  const rz = 0.26;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const mx = Math.cos((a0 + a1) * 0.5) * rx;
    const mz = Math.sin((a0 + a1) * 0.5) * rz;
    const dx = Math.cos(a1) * rx - Math.cos(a0) * rx;
    const dz = Math.sin(a1) * rz - Math.sin(a0) * rz;
    const len = Math.hypot(dx, dz) + 0.010;
    const seg = addBox(g, len, 0.010, 0.042, mats.naturalOak, mx, 0.005, mz, { cast: false });
    seg.rotation.y = -Math.atan2(dz, dx);
  }
  // 3-piece wooden magnetic train on North straightaway
  const cars = [
    [-0.09, -rz, mats.sageMdf, 0.042],
    [0.01, -rz, localMats.terracottaAccent, 0.032],
    [0.10, -rz, localMats.slateBlueMdf, 0.032],
  ];
  for (const [cx, cz, cm, ch] of cars) {
    addBox(g, 0.072, ch, 0.034, cm, cx, 0.012 + ch * 0.5, cz, { cast: false });
  }
  // Small stack of wooden LEGO/building blocks inside track oval
  addBox(g, 0.055, 0.036, 0.055, mats.naturalOak, 0.02, 0.018, 0.02, { cast: false }).rotation.y = 0.2;
  addBox(g, 0.048, 0.032, 0.048, mats.sageMdf, 0.03, 0.052, 0.02, { cast: false }).rotation.y = -0.3;
  addBox(g, 0.052, 0.034, 0.052, localMats.terracottaAccent, -0.08, 0.017, 0.05, { cast: false }).rotation.y = 0.5;
}

// IKEA SUNDVIK Extendable Toddler Bed (92×137 cm -> grows to 207 cm) + IKEA NATTAPA 96 cm Safety Rail
function buildSundvikToddlerBed(parent, {
  x,
  z,
  rotY = 0,
  padW = 1.08,
  railSide = 'right', // 'right' = local +X, 'left' = local -X
  headboardMat,
  duvetMat,
  throwMat,
  pillow1Mat,
  pillow2Mat,
  mats,
}) {
  const g = new THREE.Group();
  g.name = 'Kid2_SUNDVIK_ToddlerBed_92x137';
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const bedW = 0.92;
  const bedL = 1.37; // Toddler length (future-ready: extends cleanly to 207 cm!)
  const frameMat = mats.whiteMdf;

  // Classic SUNDVIK square corner posts + paneled headboard (H=81 cm) & footboard (H=66 cm)
  for (const [lx, lz, ph] of [
    [-bedW * 0.5 + 0.022, -bedL * 0.5 + 0.022, 0.81],
    [bedW * 0.5 - 0.022, -bedL * 0.5 + 0.022, 0.81],
    [-bedW * 0.5 + 0.022, bedL * 0.5 - 0.022, 0.66],
    [bedW * 0.5 - 0.022, bedL * 0.5 - 0.022, 0.66],
  ]) {
    addBox(g, 0.044, ph, 0.044, frameMat, lx, ph * 0.5, lz);
  }
  // Headboard & footboard panels + side rails
  addBox(g, bedW - 0.06, 0.58, 0.024, frameMat, 0, 0.50, -bedL * 0.5 + 0.022);
  addBox(g, bedW - 0.06, 0.43, 0.024, frameMat, 0, 0.42, bedL * 0.5 - 0.022);
  addBox(g, 0.024, 0.16, bedL - 0.06, frameMat, -bedW * 0.5 + 0.022, 0.30, 0);
  addBox(g, 0.024, 0.16, bedL - 0.06, frameMat, bedW * 0.5 - 0.022, 0.30, 0);

  // Soft Upholstered Vertically-Fluted Wall Headboard Pad behind SUNDVIK (stays for teen bed!)
  const numFlutes = 7;
  const fluteW = padW / numFlutes;
  for (let i = 0; i < numFlutes; i++) {
    const fx = -padW * 0.5 + (i + 0.5) * fluteW;
    const flute = addCyl(g, fluteW * 0.48, fluteW * 0.48, 0.84, 12, headboardMat, fx, 0.72, -bedL * 0.5 + 0.018);
    flute.scale.z = 0.42;
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(fluteW * 0.48, 12, 8), headboardMat);
    capTop.scale.set(1, 0.75, 0.42);
    capTop.position.set(fx, 1.14, -bedL * 0.5 + 0.018);
    capTop.castShadow = false;
    g.add(capTop);
  }

  // IKEA INNERLIG Toddler Mattress (80×130×12 cm) + Soft Linen Bedding
  addRoundedSlab(g, 0.82, 1.30, 0.13, 0.04, mats.ceramicWhite, 0, 0.38, 0);
  addRoundedSlab(g, 0.86, 0.94, 0.075, 0.06, duvetMat, 0, 0.47, 0.16);
  addRoundedSlab(g, 0.88, 0.34, 0.040, 0.04, throwMat, 0, 0.515, 0.44);

  // Plush toddler pillows + soft sleeping cloud cushion
  const p1 = addRoundedSlab(g, 0.56, 0.14, 0.34, 0.07, pillow1Mat, 0, 0.62, -0.49);
  p1.rotation.x = -0.26;
  const p2 = addRoundedSlab(g, 0.34, 0.11, 0.24, 0.06, pillow2Mat, -0.10, 0.58, -0.35);
  p2.rotation.x = -0.32;
  p2.rotation.y = 0.14;

  // IKEA NATTAPA 96 cm White Removable Safety Guard Rail on Exposed Room Side
  const rSign = railSide === 'left' ? -1 : 1;
  const railX = rSign * (bedW * 0.5 - 0.012);
  addRoundedSlab(g, 0.022, 0.94, 0.21, 0.04, mats.whiteMdf, railX, 0.52, -0.08);
  // Subtle rounded cutout slot in NATTAPA rail (29 mm clears ExtrudeGeometry bevel 27 mm with zero z-fighting!)
  addBox(g, 0.029, 0.048, 0.62, mats.creamBoucle, railX, 0.53, -0.08, { cast: false });
}

// IKEA FLISAT 83×58×48 cm Pine Sensory Table + 2× IKEA FLISAT 32×32×28 cm Stools
function buildIkeaFlisatSensoryTable(parent, {
  id,
  label,
  x,
  z,
  rotY = Math.PI,
  mats,
  localMats,
  interactives,
}) {
  const g = new THREE.Group();
  g.name = 'Kid2_FLISAT_SensoryTable_83x58';
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const w = 0.83;
  const d = 0.58;
  const h = 0.48;

  // Splayed natural pine legs
  for (const [lx, lz, rx, rz] of [
    [-w * 0.5 + 0.055, -d * 0.5 + 0.055, -0.08, 0.08],
    [w * 0.5 - 0.055, -d * 0.5 + 0.055, -0.08, -0.08],
    [-w * 0.5 + 0.055, d * 0.5 - 0.055, 0.08, 0.08],
    [w * 0.5 - 0.055, d * 0.5 - 0.055, 0.08, -0.08],
  ]) {
    const leg = addCyl(g, 0.018, 0.013, h - 0.04, 10, mats.naturalOak, lx, (h - 0.04) * 0.5, lz);
    leg.rotation.set(rx, 0, rz);
  }
  // Pine outer apron frame (Y = 0.40..0.48)
  addBox(g, w, 0.075, 0.036, mats.naturalOak, 0, h - 0.0375, -d * 0.5 + 0.018);
  addBox(g, w, 0.075, 0.036, mats.naturalOak, 0, h - 0.0375, d * 0.5 - 0.018);
  addBox(g, 0.036, 0.075, d - 0.072, mats.naturalOak, -w * 0.5 + 0.018, h - 0.0375, 0);
  addBox(g, 0.036, 0.075, d - 0.072, mats.naturalOak, w * 0.5 - 0.018, h - 0.0375, 0);
  addBox(g, 0.024, 0.070, d - 0.072, mats.naturalOak, 0, h - 0.040, 0, { cast: false });

  // 2 Recessed White TROFAST Sensory Tubs underneath tabletop
  addBox(g, 0.35, 0.11, 0.46, mats.whiteMdf, -0.195, h - 0.075, 0, { cast: false });
  addBox(g, 0.35, 0.11, 0.46, mats.whiteMdf, 0.195, h - 0.075, 0, { cast: false });

  // Wooden Montessori sensory sorting blocks inside right tub (visible when lid slides!)
  const blockCols = [localMats.slateBlueMdf, mats.sageMdf, localMats.terracottaAccent, mats.naturalOak];
  for (let i = 0; i < 6; i++) {
    addBox(g, 0.046, 0.042, 0.046, blockCols[i % 4], 0.10 + (i % 3) * 0.085, h - 0.042, -0.10 + Math.floor(i / 3) * 0.14, { cast: false }).rotation.y = i * 0.4;
  }

  // Left static white lid + drawing pad & chunky crayons
  addRoundedSlab(g, 0.365, 0.495, 0.016, 0.012, mats.whiteMdf, -0.195, h - 0.008, 0, { cast: false });
  addBox(g, 0.24, 0.006, 0.18, mats.wallWhite, -0.195, h + 0.003, 0.02, { cast: false }).rotation.y = -0.10;
  for (let c = 0; c < 3; c++) {
    const cr = addCyl(g, 0.006, 0.006, 0.08, 6, blockCols[c], -0.12 - c * 0.025, h + 0.006, -0.14, { cast: false });
    cr.rotation.z = Math.PI / 2;
    cr.rotation.y = 0.2 * c;
  }

  // Right INTERACTIVE flip-up FLISAT sensory tub lid (hingeX at rear edge — flips cleanly upward with zero apron collision!)
  const lidHolder = new THREE.Group();
  lidHolder.position.set(0.195, h, -0.2475);
  g.add(lidHolder);
  const lid = new THREE.Group();
  lidHolder.add(lid);
  addRoundedSlab(lid, 0.365, 0.495, 0.016, 0.012, mats.whiteMdf, 0, -0.008, 0.2475, { cast: false });
  // Finger notch recess near front edge
  addCyl(lid, 0.014, 0.014, 0.018, 12, mats.greigeMdf, 0, -0.006, 0.4275, { cast: false });
  interactives.registerOpenable({
    id,
    label,
    type: 'hingeX',
    object: lid,
    closedVal: 0,
    openVal: -Math.PI * 0.46,
  });

  // 2× IKEA FLISAT Pine Child Stools (32×32×28 cm) tucked neatly in front (+Z local)
  for (const sx of [-0.20, 0.20]) {
    const st = new THREE.Group();
    st.position.set(sx, 0, 0.56);
    g.add(st);
    addRoundedSlab(st, 0.30, 0.24, 0.020, 0.03, mats.naturalOak, 0, 0.27, 0);
    for (const [lx, lz, rx, rz] of [
      [-0.105, -0.075, -0.10, 0.10],
      [0.105, -0.075, -0.10, -0.10],
      [-0.105, 0.075, 0.10, 0.10],
      [0.105, 0.075, 0.10, -0.10],
    ]) {
      const leg = addCyl(st, 0.013, 0.010, 0.27, 8, mats.naturalOak, lx, 0.135, lz, { cast: false });
      leg.rotation.set(rx, 0, rz);
    }
  }
}

// Moi Mili Natural Linen Tipi Tent (Ø96×158 cm) + Quilted Play Mat & Plush Cushions
function buildLinenTipi(parent, { x, z, openAngle = 0.78, mats, localMats }) {
  const g = new THREE.Group();
  g.name = 'Kid2_MoiMili_LinenTipi';
  g.position.set(x, Y0, z);
  g.rotation.y = openAngle;
  parent.add(g);

  const r = 0.47;
  const hApex = 1.44;
  const hTop = 1.58;
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xeae3d6, roughness: 0.94, metalness: 0, side: THREE.DoubleSide,
  });

  // Round quilted natural-cotton floor mat (Ø96 cm)
  addCyl(g, r + 0.01, r + 0.01, 0.022, 24, mats.creamBoucle, 0, 0.011, 0, { cast: false });

  // 5 crossed turned natural pine poles forming pentagonal tipi frame
  const basePts = [];
  for (let i = 0; i < 5; i++) {
    // Angle 0 points along +Z (front opening centered between pole 4 and pole 0)
    const a = ((i + 0.5) / 5) * Math.PI * 2;
    const bx = Math.sin(a) * r;
    const bz = Math.cos(a) * r;
    basePts.push(new THREE.Vector3(bx, 0.01, bz));

    const pStart = new THREE.Vector3(bx, 0.01, bz);
    const pApex = new THREE.Vector3(0, hApex, 0);
    const dir = new THREE.Vector3().subVectors(pApex, pStart).normalize();
    const pEnd = pApex.clone().addScaledVector(dir, hTop - hApex);
    const len = pStart.distanceTo(pEnd);
    const mid = pStart.clone().add(pEnd).multiplyScalar(0.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, len, 8), mats.naturalOak);
    pole.position.copy(mid);
    pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pole.castShadow = true;
    g.add(pole);
  }
  // Soft cotton tie-cord around apex
  addCyl(g, 0.036, 0.036, 0.04, 12, mats.creamBoucle, 0, hApex - 0.02, 0, { cast: false });

  // 4 triangular linen canvas walls (leaving front face between basePts[4] & basePts[0] open!)
  const apexPt = new THREE.Vector3(0, hApex - 0.03, 0);
  for (let i = 0; i < 4; i++) {
    const pA = basePts[i];
    const pB = basePts[i + 1];
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute([
      pA.x, 0.02, pA.z,
      pB.x, 0.02, pB.z,
      apexPt.x, apexPt.y, apexPt.z,
    ], 3));
    geom.computeVertexNormals();
    const panel = new THREE.Mesh(geom, linenMat);
    panel.castShadow = true;
    panel.receiveShadow = true;
    g.add(panel);
  }
  // Folded front entry tie-back flaps on poles 0 and 4
  for (const idx of [0, 4]) {
    const p = basePts[idx];
    const pMid = p.clone().lerp(apexPt, 0.42);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute([
      p.x, 0.02, p.z,
      pMid.x * 0.72, pMid.y, pMid.z * 0.72,
      apexPt.x, apexPt.y, apexPt.z,
    ], 3));
    geom.computeVertexNormals();
    const flap = new THREE.Mesh(geom, linenMat);
    flap.castShadow = false;
    g.add(flap);
  }

  // Cozy reading cushions inside tipi (sage, slate-blue, terracotta)
  const c1 = addRoundedSlab(g, 0.34, 0.32, 0.10, 0.08, localMats.slateBlueFabric, -0.10, 0.075, -0.14, { cast: false });
  c1.rotation.y = 0.3;
  const c2 = addRoundedSlab(g, 0.30, 0.28, 0.09, 0.07, mats.sageMdf, 0.14, 0.070, -0.06, { cast: false });
  c2.rotation.y = -0.4;
  const c3 = addRoundedSlab(g, 0.26, 0.10, 0.22, 0.06, localMats.terracottaFabric, 0.0, 0.16, -0.22, { cast: false });
  c3.rotation.x = -0.22;
}

// Entelo Petit Ergonomic Growing Youth Chair (sculpted shell + swivel 5-star base, adjustable seatH!)
function buildYouthErgonomicChair(parent, x, z, rotY, seatMat, mats, seatH = 0.43) {
  const g = new THREE.Group();
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  // 5-star base with floor-seated casters (y=0.020) and vertical caster stems connecting to base arms
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const arm = addBox(g, 0.22, 0.020, 0.026, mats.whiteMdf, Math.cos(ang) * 0.11, 0.06, Math.sin(ang) * 0.11, { cast: false });
    arm.rotation.y = -ang;
    addCyl(g, 0.008, 0.008, 0.036, 8, mats.matteBlack, Math.cos(ang) * 0.20, 0.040, Math.sin(ang) * 0.20, { cast: false });
    addCyl(g, 0.020, 0.020, 0.024, 8, mats.matteBlack, Math.cos(ang) * 0.20, 0.020, Math.sin(ang) * 0.20, { cast: false }).rotation.z = Math.PI / 2;
  }
  const stemH = Math.max(0.20, seatH - 0.09);
  addCyl(g, 0.021, 0.025, stemH, 12, mats.brushedNickel, 0, 0.06 + stemH * 0.5, 0, { cast: false });
  // Cushioned sculpted seat + ergonomic contoured back
  addRoundedSlab(g, 0.39, 0.37, 0.044, 0.08, seatMat, 0, seatH, 0);
  const backPost = addBox(g, 0.042, 0.30, 0.020, mats.whiteMdf, 0, seatH + 0.14, -0.175, { cast: false });
  backPost.rotation.x = -0.12;
  const backShell = addRoundedSlab(g, 0.38, 0.30, 0.038, 0.09, seatMat, 0, seatH + 0.26, -0.195);
  backShell.rotation.x = Math.PI / 2 - 0.10;
}

// Oak Nightstand (default 42×42×50 cm, supports slim width e.g. 24×36×50 cm) with interactive drawer
function buildOakNightstand(parent, { id, label, x, z, rotY = 0, w = 0.42, d = 0.42, mats, interactives }) {
  const g = new THREE.Group();
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const h = 0.50;
  const lxOff = w * 0.5 - 0.042;
  const lzOff = d * 0.5 - 0.048;
  // Tapered oak legs
  for (const [lx, lz] of [[-lxOff, -lzOff], [lxOff, -lzOff], [-lxOff, lzOff], [lxOff, lzOff]]) {
    addCyl(g, 0.015, 0.011, 0.22, 10, mats.naturalOak, lx, 0.11, lz);
  }
  // Box body (Y = 0.22..0.50)
  addRoundedSlab(g, w, d, 0.020, 0.02, mats.naturalOak, 0, h - 0.010, 0);
  addBox(g, w, 0.018, d, mats.naturalOak, 0, 0.229, 0);
  addBox(g, 0.018, 0.25, d, mats.naturalOak, -w * 0.5 + 0.009, 0.355, 0);
  addBox(g, 0.018, 0.25, d, mats.naturalOak, w * 0.5 - 0.009, 0.355, 0);
  addBox(g, w - 0.02, 0.25, 0.016, mats.naturalOak, 0, 0.355, -d * 0.5 + 0.008);
  // Open lower cubby divider at Y = 0.34
  addBox(g, w - 0.036, 0.014, d - 0.03, mats.naturalOak, 0, 0.34, 0, { cast: false });

  // Interactive upper drawer (slides along local +Z)
  const drDepth = Math.max(0.24, d - 0.10);
  const holder = new THREE.Group();
  holder.position.set(0, 0.415, d * 0.5 - 0.012);
  g.add(holder);
  const dr = new THREE.Group();
  holder.add(dr);
  addBox(dr, w - 0.040, 0.125, 0.018, mats.whiteMdf, 0, 0, 0);
  addCyl(dr, 0.012, 0.010, 0.018, 12, mats.brushedNickel, 0, 0, 0.016, { cast: false }).rotation.x = Math.PI / 2;
  addBox(dr, w - 0.06, 0.012, drDepth, mats.naturalOak, 0, -0.052, -drDepth * 0.5 - 0.01, { cast: false });
  addBox(dr, 0.012, 0.095, drDepth, mats.naturalOak, -(w * 0.5 - 0.036), -0.005, -drDepth * 0.5 - 0.01, { cast: false });
  addBox(dr, 0.012, 0.095, drDepth, mats.naturalOak, w * 0.5 - 0.036, -0.005, -drDepth * 0.5 - 0.01, { cast: false });
  addBox(dr, w - 0.06, 0.095, 0.012, mats.naturalOak, 0, -0.005, -drDepth - 0.01, { cast: false });

  interactives.registerOpenable({
    id,
    label,
    type: 'slideZ',
    object: dr,
    closedVal: 0,
    openVal: Math.min(0.20, drDepth * 0.65),
  });

  // Bedside book + small ceramic alarm clock
  const bookW = Math.min(0.16, w - 0.08);
  addBox(g, bookW, 0.022, 0.12, mats.sageMdf, -w * 0.10, h + 0.011, 0.04, { cast: false }).rotation.y = 0.12;
  addCyl(g, 0.032, 0.032, 0.026, 14, mats.ceramicWhite, w * 0.16, h + 0.032, -0.08, { cast: false }).rotation.x = Math.PI / 2;
}

// Cozy Kid/Teen 90×200 Bed with Fluted Rounded Upholstered Wall Headboard + Layered Bedding
function buildKidsBed(parent, {
  name,
  x,
  z,
  rotY = 0, // 0 = head at -Z (foot +Z), Math.PI = head at +Z (foot -Z)
  padW = 1.12,
  frameMat,
  headboardMat,
  duvetMat,
  throwMat,
  pillow1Mat,
  pillow2Mat,
  mats,
  safetyRail = null,  // optional { side: 'right'|'left' } -> removable Pinio Swing MDF safety guard (90×3×22 cm)
  underDrawer = null, // optional { id, label, side: 'right'|'left' }
  interactives,
}) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, Y0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const bedW = 0.96;
  const bedL = 2.05;

  // Frame rails + solid oak legs (Pinio Swing / IKEA SLÄKT silhouette)
  for (const [lx, lz] of [[-0.44, -0.98], [0.44, -0.98], [-0.44, 0.98], [0.44, 0.98]]) {
    addCyl(g, 0.022, 0.018, 0.24, 10, mats.naturalOak, lx, 0.12, lz);
  }
  addBox(g, bedW, 0.18, bedL, frameMat, 0, 0.29, 0);
  // Headboard & footboard timber caps
  addRoundedSlab(g, bedW, 0.036, 0.44, 0.04, frameMat, 0, 0.56, -bedL * 0.5 + 0.018);
  addRoundedSlab(g, bedW, 0.032, 0.22, 0.04, frameMat, 0, 0.36, bedL * 0.5 - 0.016);

  // Soft Upholstered Vertically-Fluted Wall Headboard Pad behind bed (pe es studio soft rounded capsules!)
  const numFlutes = 7;
  const fluteW = padW / numFlutes;
  for (let i = 0; i < numFlutes; i++) {
    const fx = -padW * 0.5 + (i + 0.5) * fluteW;
    const flute = addCyl(g, fluteW * 0.48, fluteW * 0.48, 0.84, 12, headboardMat, fx, 0.72, -bedL * 0.5 + 0.018);
    flute.scale.z = 0.42;
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(fluteW * 0.48, 12, 8), headboardMat);
    capTop.scale.set(1, 0.75, 0.42);
    capTop.position.set(fx, 1.14, -bedL * 0.5 + 0.018);
    capTop.castShadow = false;
    g.add(capTop);
  }

  // Mattress (90×200 cm, Y = 0.36..0.54)
  addRoundedSlab(g, 0.90, 1.98, 0.18, 0.05, mats.ceramicWhite, 0, 0.45, 0);

  // Layered Linen Duvet with soft rounded overhang
  addRoundedSlab(g, 0.98, 1.46, 0.085, 0.07, duvetMat, 0, 0.555, 0.24);
  // Side drapes
  addBox(g, 0.045, 0.16, 1.40, duvetMat, -0.49, 0.48, 0.24, { cast: false });
  addBox(g, 0.045, 0.16, 1.40, duvetMat, 0.49, 0.48, 0.24, { cast: false });

  // Folded cozy textured throw across lower third of bed
  addRoundedSlab(g, 1.01, 0.48, 0.045, 0.05, throwMat, 0, 0.605, 0.66);
  addBox(g, 0.048, 0.19, 0.46, throwMat, -0.505, 0.50, 0.66, { cast: false });
  addBox(g, 0.048, 0.19, 0.46, throwMat, 0.505, 0.50, 0.66, { cast: false });

  // Plush pillows against headboard
  const p1 = addRoundedSlab(g, 0.64, 0.18, 0.42, 0.08, pillow1Mat, 0, 0.72, -0.78);
  p1.rotation.x = -0.28;
  const p2 = addRoundedSlab(g, 0.44, 0.15, 0.32, 0.07, pillow2Mat, -0.12, 0.68, -0.60);
  p2.rotation.x = -0.34;
  p2.rotation.y = 0.14;
  // Soft bolster cushion
  const bolster = addCyl(g, 0.075, 0.075, 0.38, 14, throwMat, 0.16, 0.64, -0.54, { cast: false });
  bolster.rotation.z = Math.PI / 2;
  bolster.rotation.y = -0.18;

  // Optional Removable Pinio Swing White MDF Safety Rail (90×3×22 cm)
  if (safetyRail) {
    const dir = safetyRail.side === 'right' ? 1 : -1;
    const rx = dir * (bedW * 0.5 - 0.010);
    addRoundedSlab(g, 0.028, 0.90, 0.22, 0.04, frameMat, rx, 0.55, -0.22);
    // Crisp horizontal grip cutout (35 mm clears ExtrudeGeometry bevel 33 mm with zero z-fighting!) + slip-on brackets
    addBox(g, 0.035, 0.048, 0.60, duvetMat, rx, 0.56, -0.22, { cast: false });
    addBox(g, 0.044, 0.085, 0.040, frameMat, rx - dir * 0.008, 0.38, -0.52, { cast: false });
    addBox(g, 0.044, 0.085, 0.040, frameMat, rx - dir * 0.008, 0.38, 0.08, { cast: false });
  }

  // Optional Interactive Under-Bed Storage Drawer (IKEA SLÄKT)
  if (underDrawer && interactives) {
    const dir = underDrawer.side === 'right' ? 1 : -1;
    const holder = new THREE.Group();
    holder.position.set(dir * (bedW * 0.5 - 0.015), 0.13, 0.10);
    g.add(holder);

    const dr = new THREE.Group();
    holder.add(dr);
    addBox(dr, 0.020, 0.19, 0.92, frameMat, 0, 0, 0);
    // Cutout recessed grip handle
    addBox(dr, 0.024, 0.028, 0.16, mats.naturalOak, dir * 0.004, 0.055, 0, { cast: false });
    addBox(dr, 0.68, 0.014, 0.88, mats.naturalOak, -dir * 0.35, -0.082, 0, { cast: false });
    addBox(dr, 0.68, 0.15, 0.014, mats.naturalOak, -dir * 0.35, -0.010, -0.44, { cast: false });
    addBox(dr, 0.68, 0.15, 0.014, mats.naturalOak, -dir * 0.35, -0.010, 0.44, { cast: false });

    interactives.registerOpenable({
      id: underDrawer.id,
      label: underDrawer.label,
      type: 'slideX',
      object: dr,
      closedVal: 0,
      openVal: dir * 0.36,
    });
  }
}

// ---------- 1. GABINET PROGRAMISTY WFH (f_oos_ms: X=5.55..8.00, Z=4.17..8.15) ----------

function buildGabinet(root, { mats, interactives, localMats }) {
  const g = new THREE.Group();
  g.name = 'GabinetProgramisty';
  root.add(g);

  // Crisp 8 cm white MDF skirting along exposed wall runs ONLY (trimmed 3 cm short of door architrave, zero overlap with BILLY/Lameo/pilaster!)
  addBox(g, 0.014, 0.08, 3.98, mats.whiteMdf, 5.557, Y0 + 0.04, 6.16, { cast: false }); // West
  addBox(g, 0.014, 0.08, 0.33, mats.whiteMdf, 7.993, Y0 + 0.04, 4.335, { cast: false }); // East N (4.17..4.50)
  addBox(g, 0.014, 0.08, 0.038, mats.whiteMdf, 7.993, Y0 + 0.04, 5.319, { cast: false }); // East gap N of pilaster (5.30..5.338)
  addBox(g, 0.014, 0.08, 0.04, mats.whiteMdf, 7.993, Y0 + 0.04, 6.84, { cast: false });   // East gap Lameo-BILLY (6.82..6.86)
  addBox(g, 0.014, 0.08, 0.49, mats.whiteMdf, 7.993, Y0 + 0.04, 7.905, { cast: false });  // East S (7.66..8.15)
  addBox(g, 0.77, 0.08, 0.014, mats.whiteMdf, 5.935, Y0 + 0.04, 4.177, { cast: false }); // North W (5.55..6.32)
  addBox(g, 0.72, 0.08, 0.014, mats.whiteMdf, 7.64, Y0 + 0.04, 4.177, { cast: false });  // North E (7.28..8.00)
  addBox(g, 2.45, 0.08, 0.014, mats.whiteMdf, 6.775, Y0 + 0.04, 8.143, { cast: false }); // South

  // Soft Flat-Woven Wool Rug (140×200 cm, X=6.10..7.50, Z=5.30..7.30)
  const officeRugMat = createFlatweaveRugMaterial('#d8d0c2', '#b9ae9b', '#6d785e', 11);
  addBox(g, 1.40, 0.010, 2.00, officeRugMat, 6.80, Y0 + 0.005, 6.30, { cast: false });

  // === A. IKEA MITTZON Motorized Sit-Stand Desk (160×80×75 cm, X=5.57..6.37, Z=5.25..6.85) ===
  const desk = new THREE.Group();
  desk.name = 'Gabinet_MITTZON_160x80';
  desk.position.set(5.97, Y0, 6.05);
  g.add(desk);

  const deskH = 0.75;
  // Natural oak rounded tabletop (80 cm deep along X × 160 cm wide along Z)
  addRoundedSlab(desk, 0.80, 1.60, 0.030, 0.025, mats.naturalOak, 0, deskH - 0.015, 0);
  // Matte-black motorized T-legs + dual lifting columns + crossbeam
  for (const lz of [-0.64, 0.64]) {
    addBox(desk, 0.68, 0.026, 0.068, mats.matteBlack, 0.0, 0.013, lz); // foot bar
    addBox(desk, 0.076, 0.36, 0.076, mats.matteBlack, -0.04, 0.20, lz); // lower column
    addBox(desk, 0.064, 0.38, 0.064, mats.matteBlack, -0.04, 0.54, lz); // upper column
    addBox(desk, 0.56, 0.028, 0.050, mats.matteBlack, 0.0, deskH - 0.044, lz); // top bracket
  }
  addBox(desk, 0.055, 0.045, 1.24, mats.matteBlack, -0.04, deskH - 0.055, 0, { cast: false });
  // Under-desk steel cable tray + hanger brackets connecting to tabletop underside + height controller keypad
  addBox(desk, 0.14, 0.075, 0.96, mats.stainlessDark, -0.26, deskH - 0.10, 0, { cast: false });
  for (const bz of [-0.36, 0.36]) {
    addBox(desk, 0.024, 0.055, 0.024, mats.matteBlack, -0.26, deskH - 0.052, bz, { cast: false });
  }
  addBox(desk, 0.055, 0.018, 0.11, mats.matteBlack, 0.37, deskH - 0.036, 0.62, { cast: false });

  // Warm LED bias strip along back (West) edge of desk
  const biasLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff3dc, emissive: 0xffd599, emissiveIntensity: 1.15, roughness: 0.3,
  });
  addBox(desk, 0.012, 0.014, 1.38, biasLedMat, -0.395, deskH - 0.018, 0, { cast: false });

  // Dark wool-felt desk mat (90×40 cm)
  addBox(desk, 0.40, 0.004, 0.92, localMats.charcoalFelt, 0.14, deskH + 0.002, 0.02, { cast: false });

  // Warm-wood dual-tier monitor riser (24×104×10 cm along West edge)
  addBox(desk, 0.23, 0.018, 1.04, mats.mediumSmokedOak, -0.23, deskH + 0.095, 0.06, { cast: false });
  addBox(desk, 0.21, 0.088, 0.020, mats.matteBlack, -0.23, deskH + 0.044, -0.38, { cast: false });
  addBox(desk, 0.21, 0.088, 0.020, mats.matteBlack, -0.23, deskH + 0.044, 0.50, { cast: false });

  // Articulated dual monitor arm clamped to West edge + 2 VESA arms connecting post to uwGrp & vMon!
  addBox(desk, 0.06, 0.08, 0.07, mats.matteBlack, -0.36, deskH + 0.02, 0.08, { cast: false });
  addCyl(desk, 0.018, 0.018, 0.42, 10, mats.matteBlack, -0.34, deskH + 0.23, 0.08, { cast: false });
  {
    const addVesaArm = (pA, pB) => {
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 8), mats.matteBlack);
      armMesh.position.copy(mid);
      armMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      armMesh.castShadow = false;
      desk.add(armMesh);
    };
    addVesaArm(new THREE.Vector3(-0.34, deskH + 0.34, 0.08), new THREE.Vector3(-0.22, deskH + 0.34, -0.06));
    addVesaArm(new THREE.Vector3(-0.34, deskH + 0.38, 0.08), new THREE.Vector3(-0.15, deskH + 0.405, 0.52));
  }

  // 1) Primary 34" Curved 1800R Ultrawide Monitor (seamless single curved chassis + continuous curved IDE screen!)
  const uwScreenMat = createCodeScreenMaterial('ultrawide');
  const uwGrp = new THREE.Group();
  uwGrp.position.set(-0.22, deskH + 0.34, -0.06);
  desk.add(uwGrp);
  {
    const R = 1.80; // true 1800R curve radius
    const bendBox = new THREE.BoxGeometry(0.018, 0.358, 0.80, 1, 1, 24);
    const bPos = bendBox.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bz = bPos.getZ(i);
      const curveX = R - Math.sqrt(Math.max(0.01, R * R - bz * bz));
      bPos.setX(i, bPos.getX(i) + curveX);
    }
    bendBox.computeVertexNormals();
    const chassis = new THREE.Mesh(bendBox, mats.matteBlack);
    chassis.castShadow = false;
    chassis.receiveShadow = true;
    uwGrp.add(chassis);

    const screenGeo = new THREE.PlaneGeometry(0.776, 0.334, 24, 1);
    screenGeo.rotateY(Math.PI / 2); // width runs along Z, front normal faces East (+X) toward user
    const sPos = screenGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const sz = sPos.getZ(i);
      const curveX = R - Math.sqrt(Math.max(0.01, R * R - sz * sz));
      sPos.setX(i, 0.0105 + curveX);
    }
    screenGeo.computeVertexNormals();
    const screenMesh = new THREE.Mesh(screenGeo, uwScreenMat);
    screenMesh.castShadow = false;
    uwGrp.add(screenMesh);
  }

  // 2) Secondary 27" Vertical Code Monitor (angled inward at Z_rel = +0.52, clears oak riser cleanly!)
  const vertScreenMat = createCodeScreenMaterial('vertical');
  const vMon = new THREE.Group();
  vMon.position.set(-0.15, deskH + 0.405, 0.52);
  vMon.rotation.y = -0.32;
  desk.add(vMon);
  addBox(vMon, 0.018, 0.58, 0.34, mats.matteBlack, 0, 0, 0, { cast: false });
  addBox(vMon, 0.004, 0.555, 0.316, vertScreenMat, 0.010, 0, 0, { cast: false });

  // 65% Mechanical Keyboard (charcoal aluminum case + warm-cream/sage/terracotta keycap rows) + Mouse + Mug
  addBox(desk, 0.115, 0.016, 0.325, mats.stainlessDark, 0.14, deskH + 0.012, -0.04, { cast: false });
  addBox(desk, 0.095, 0.008, 0.285, mats.creamBoucle, 0.14, deskH + 0.023, -0.04, { cast: false });
  addBox(desk, 0.022, 0.009, 0.036, localMats.terracottaAccent, 0.11, deskH + 0.024, -0.17, { cast: false }); // Esc key
  addBox(desk, 0.022, 0.009, 0.048, mats.sageMdf, 0.14, deskH + 0.024, 0.09, { cast: false }); // Enter key
  // Ergonomic wireless mouse
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), mats.matteBlack);
  mouse.scale.set(1.35, 0.65, 0.85);
  mouse.position.set(0.14, deskH + 0.016, 0.24);
  desk.add(mouse);
  // Ceramic coffee mug + docked laptop under riser
  addCyl(desk, 0.038, 0.035, 0.088, 14, mats.ceramicWhite, 0.22, deskH + 0.044, -0.44, { cast: false });
  addBox(desk, 0.22, 0.016, 0.31, mats.brushedNickel, -0.22, deskH + 0.012, 0.24, { cast: false });
  // IKEA FORSÅ architect desk lamp at North end of desk
  addForsaDeskLamp(desk, -0.22, deskH, -0.64, -Math.PI * 0.35, mats.brushedNickel, mats.matteBlack);

  // === B. Profim LightUp 250SFL Ergonomic Mesh Office Chair (X=6.72, Z=6.05) ===
  const chair = new THREE.Group();
  chair.name = 'Gabinet_Profim_LightUp';
  chair.position.set(6.72, Y0, 6.05);
  chair.rotation.y = -Math.PI / 2 - 0.14; // Facing West toward desk
  g.add(chair);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = addBox(chair, 0.30, 0.024, 0.032, mats.matteBlack, Math.cos(a) * 0.15, 0.065, Math.sin(a) * 0.15, { cast: false });
    arm.rotation.y = -a;
    addCyl(chair, 0.024, 0.024, 0.026, 8, mats.matteBlack, Math.cos(a) * 0.28, 0.026, Math.sin(a) * 0.28, { cast: false }).rotation.z = Math.PI / 2;
  }
  addCyl(chair, 0.026, 0.030, 0.36, 12, mats.matteBlack, 0, 0.25, 0);
  // Cushioned greige/olive seat + dark-mesh lumbar backrest + armrests
  addRoundedSlab(chair, 0.49, 0.47, 0.065, 0.09, mats.oliveFabric, 0, 0.46, 0);
  // Armrests
  for (const ax of [-0.27, 0.27]) {
    addBox(chair, 0.024, 0.20, 0.034, mats.matteBlack, ax, 0.56, -0.04, { cast: false });
    addRoundedSlab(chair, 0.068, 0.24, 0.024, 0.02, mats.matteBlack, ax, 0.665, 0.0, { cast: false });
  }
  // Sculpted backrest frame + L-spine post connecting seat underside cleanly to backrest + breathable mesh panel
  addBox(chair, 0.056, 0.032, 0.26, mats.matteBlack, 0, 0.425, -0.12, { cast: false }); // horizontal spine bar under seat
  addBox(chair, 0.056, 0.20, 0.030, mats.matteBlack, 0, 0.515, -0.235, { cast: false }); // vertical spine riser into backrest
  const backGrp = new THREE.Group();
  backGrp.position.set(0, 0.78, -0.23);
  backGrp.rotation.x = -0.11;
  chair.add(backGrp);
  addBox(backGrp, 0.46, 0.032, 0.028, mats.matteBlack, 0, 0.27, 0);
  addBox(backGrp, 0.44, 0.032, 0.028, mats.matteBlack, 0, -0.26, 0);
  addBox(backGrp, 0.030, 0.54, 0.028, mats.matteBlack, -0.215, 0, 0);
  addBox(backGrp, 0.030, 0.54, 0.028, mats.matteBlack, 0.215, 0, 0);
  addBox(backGrp, 0.40, 0.50, 0.014, localMats.chairMesh, 0, 0, 0, { cast: false });
  addBox(backGrp, 0.38, 0.055, 0.022, mats.stainlessDark, 0, -0.10, 0.012, { cast: false }); // lumbar pad

  // === C. East Video-Call Backdrop Wall (X=7.69..8.00, Z=4.50..7.66) + Structural Pilaster 25×25 cm (02.pdf) ===
  // 0) Reinforced-concrete structural pilaster 25×25 cm (X=7.75..8.00, Z=5.35..5.60, Y=3.15..5.75 per 02.pdf)
  addBox(g, 0.25, CLEAR_H, 0.25, mats.wallWhite, 7.875, Y0 + CLEAR_H * 0.5, 5.475);
  // Crisp 8 cm white skirting wrap around pilaster faces
  addBox(g, 0.012, 0.08, 0.26, mats.whiteMdf, 7.744, Y0 + 0.04, 5.475, { cast: false });
  addBox(g, 0.25, 0.08, 0.012, mats.whiteMdf, 7.875, Y0 + 0.04, 5.344, { cast: false });
  addBox(g, 0.25, 0.08, 0.012, mats.whiteMdf, 7.875, Y0 + 0.04, 5.606, { cast: false });

  // 1) Center 2× Lameo Acoustic Oak Slat Panels on Black Felt (120×260 cm, Z=5.62..6.82, cleanly South of pilaster!)
  addBox(g, 0.010, CLEAR_H, 1.20, localMats.charcoalFelt, 7.994, Y0 + CLEAR_H * 0.5, 6.22, { cast: false });
  const slatCount = 24;
  const slatSpan = 1.18;
  const slatStep = slatSpan / slatCount;
  for (let i = 0; i < slatCount; i++) {
    const sz = 5.63 + (i + 0.5) * slatStep;
    addBox(g, 0.022, CLEAR_H, 0.026, mats.naturalOak, 7.978, Y0 + CLEAR_H * 0.5, sz, { cast: false });
  }
  // Two sleek smoked-oak floating display shelves mounted on North half of acoustic slat backdrop (Z=5.66..6.28)
  // leaving the South half (Z=6.34..6.80) wide open for the wall-hung electric guitar (Y0+1.15..Y0+2.18, 100% above rolling chair!)
  for (const sy of [Y0 + 1.50, Y0 + 1.98]) {
    addBox(g, 0.20, 0.028, 0.62, mats.mediumSmokedOak, 7.87, sy, 5.97);
  }
  // Tasteful Zoom-call styling on shelves (curated books, ceramic vase, small trailing plant)
  addBookRow(g, 7.86, Y0 + 1.514, 5.71, 0.30, 'z', localMats.bookPalette, 3);
  addCyl(g, 0.042, 0.054, 0.17, 14, mats.ceramicWhite, 7.86, Y0 + 1.60, 6.17, { cast: false });
  addBookRow(g, 7.86, Y0 + 1.994, 5.72, 0.28, 'z', localMats.bookPalette, 7);
  addPottedPlant(g, 7.86, Y0 + 1.994, 6.16, mats.ceramicSage, mats.oliveMdf, mats.sageMdf, 0.48);

  // 2) Flanking 2× IKEA BILLY / OXBERG 80×30×202 cm (North Z=4.50..5.30 + South Z=6.86..7.66, framing pilaster & Lameo!)
  //    South BILLY features a dedicated open lower Amplifier Bay cutout (Y0+0.075..Y0+0.56, 76×48.5×28 cm) flush in the carcass
  //    so the guitar combo amp sits 100% recessed with ZERO floor obstruction behind the rolling Profim office chair!
  const buildBillyOxberg = (zStart, idPrefix, mode) => {
    const bw = 0.80;
    const bd = 0.30;
    const bh = 2.02;
    const zMid = zStart + bw * 0.5;
    const xFront = 7.70;
    const xBack = 8.00;
    const isAmpBay = mode === 'amp';
    const withSafe = mode === 'safe';

    // Carcass (natural oak veneer) — recessed back panel with rear ventilation/socket cutout behind amp bay!
    if (isAmpBay) {
      addBox(g, 0.016, bh - 0.56, bw, mats.naturalOak, xBack - 0.008, Y0 + 0.56 + (bh - 0.56) * 0.5, zMid); // upper back
      // Slim rear frame cheek strips flanking open ventilated socket/cable cutout behind amp (Y0+0.075..0.56)
      addBox(g, 0.016, 0.485, 0.14, mats.naturalOak, xBack - 0.008, Y0 + 0.3175, zStart + 0.07, { cast: false });
      addBox(g, 0.016, 0.485, 0.14, mats.naturalOak, xBack - 0.008, Y0 + 0.3175, zStart + bw - 0.07, { cast: false });
    } else {
      addBox(g, 0.016, bh, bw, mats.naturalOak, xBack - 0.008, Y0 + bh * 0.5, zMid);
    }
    addBox(g, bd, 0.075, bw, mats.naturalOak, xFront + bd * 0.5, Y0 + 0.0375, zMid);
    addBox(g, bd, 0.022, bw, mats.naturalOak, xFront + bd * 0.5, Y0 + bh - 0.011, zMid);
    addBox(g, bd, bh, 0.020, mats.naturalOak, xFront + bd * 0.5, Y0 + bh * 0.5, zStart + 0.010);
    addBox(g, bd, bh, 0.020, mats.naturalOak, xFront + bd * 0.5, Y0 + bh * 0.5, zStart + bw - 0.010);

    // Horizontal shelves
    const shelfYs = isAmpBay ? [0.56, 1.18, 1.60] : [0.48, 0.98, 1.32, 1.66];
    for (const sy of shelfYs) {
      addBox(g, bd - 0.02, 0.022, bw - 0.04, mats.naturalOak, xFront + bd * 0.5 + 0.002, Y0 + sy, zMid, { cast: false });
    }

    // Books & storage boxes on upper open shelves
    if (isAmpBay) {
      addBookRow(g, xFront + 0.15, Y0 + 1.19, zStart + 0.06, 0.50, 'z', localMats.bookPalette, 5);
      addBox(g, 0.24, 0.22, 0.30, mats.greigeMdf, xFront + 0.15, Y0 + 1.72, zStart + 0.24, { cast: false });
      addBox(g, 0.24, 0.22, 0.30, mats.creamBoucle, xFront + 0.15, Y0 + 1.72, zStart + 0.58, { cast: false });
      // Organized vertical binders inside middle closed cabinet (Y0+0.57..1.17)
      addBookRow(g, xFront + 0.15, Y0 + 0.575, zStart + 0.08, 0.62, 'z', [mats.greigeMdf, mats.sageMdf, mats.oliveMdf], 2);
    } else {
      addBookRow(g, xFront + 0.15, Y0 + 0.99, zStart + 0.05, 0.44, 'z', localMats.bookPalette, 1);
      addBookRow(g, xFront + 0.15, Y0 + 1.33, zStart + 0.22, 0.50, 'z', localMats.bookPalette, 4);
      addBox(g, 0.24, 0.22, 0.30, mats.greigeMdf, xFront + 0.15, Y0 + 1.78, zStart + 0.24, { cast: false });
      addBox(g, 0.24, 0.22, 0.30, mats.creamBoucle, xFront + 0.15, Y0 + 1.78, zStart + 0.58, { cast: false });
      // Inside lower cabinet: Yale YSV/200/DB2 electronic home safe (31×20×20 cm) in North unit!
      const safe = new THREE.Group();
      safe.position.set(xFront + 0.16, Y0 + 0.59, zMid);
      g.add(safe);
      addBox(safe, 0.20, 0.20, 0.31, mats.matteBlack, 0, 0, 0, { cast: false });
      addBox(safe, 0.008, 0.075, 0.095, mats.stainlessDark, -0.102, 0.01, -0.04, { cast: false });
      addCyl(safe, 0.014, 0.014, 0.016, 12, mats.brushedNickel, -0.105, 0.01, 0.075, { cast: false }).rotation.z = Math.PI / 2;
      addBox(safe, 0.006, 0.012, 0.012, localMats.ledGreen, -0.105, 0.036, -0.04, { cast: false });
    }

    // Two Interactive OXBERG Doors (North: Y0+0.08..0.98; South above amp cutout: Y0+0.56..1.18!)
    const oxW = 0.388;
    const oxY0 = isAmpBay ? 0.56 : 0.08;
    const oxH = isAmpBay ? 0.62 : 0.90;
    for (const [suffix, hz, dir, openVal] of [
      ['1', zStart + 0.010, 1, -1.50],
      ['2', zStart + bw - 0.010, -1, withSafe ? 1.50 : 1.12],
    ]) {
      const piv = new THREE.Group();
      piv.position.set(xFront - 0.009, Y0 + oxY0, hz);
      g.add(piv);
      addBox(piv, 0.018, oxH, oxW, mats.greigeMdf, 0, oxH * 0.5, dir * oxW * 0.5);
      const kz = dir * (oxW - 0.035);
      addCyl(piv, 0.013, 0.011, 0.020, 12, mats.brushedNickel, -0.018, oxH - 0.11, kz, { cast: false }).rotation.z = Math.PI / 2;

      interactives.registerOpenable({
        id: `${idPrefix}_${suffix}`,
        label: withSafe ? `Szafka BILLY/OXBERG (sejf) ${suffix}` : `Szafka BILLY/OXBERG nad piecem ${suffix}`,
        type: 'hingeY',
        object: piv,
        closedVal: 0,
        openVal,
      });
    }
  };
  buildBillyOxberg(4.50, 'office_billy_n', 'safe');
  buildBillyOxberg(6.86, 'office_billy_s', 'amp');

  // === D. IKEA LYCKSELE LÖVÅS Fold-Out Sleeper Armchair (80×100 cm folded -> 80×188 cm guest bed!) ===
  // Back against West wall (X=5.58..6.54, Z=7.12..7.92); interactive pull-out segment slides East to X=7.46 (24 cm clear of BILLY & 27 cm clear of MITTZON!)
  {
    const sl = new THREE.Group();
    sl.name = 'Gabinet_LYCKSELE_SleeperChair';
    sl.position.set(6.06, Y0, 7.52); // X=5.58..6.54, Z=7.12..7.92
    g.add(sl);

    const chairW = 0.80;
    const foldedD = 0.96;

    // Matte-black steel scissor-fold base frame + four cylindrical legs
    for (const [lx, lz] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) {
      addCyl(sl, 0.015, 0.014, 0.19, 10, mats.matteBlack, lx, 0.095, lz);
    }
    addBox(sl, foldedD - 0.06, 0.032, 0.032, mats.matteBlack, 0, 0.19, -0.36, { cast: false });
    addBox(sl, foldedD - 0.06, 0.032, 0.032, mats.matteBlack, 0, 0.19, 0.36, { cast: false });
    addBox(sl, 0.032, 0.032, chairW - 0.08, mats.matteBlack, -0.42, 0.19, 0, { cast: false });

    // Tailored warm sand-greige/bouclé slipcover seat & sloped backrest cushions (LYCKSELE silhouette!)
    addRoundedSlab(sl, 0.68, chairW, 0.11, 0.05, mats.creamBoucle, 0.12, 0.395, 0);
    // Tailored lower side skirts covering base rails cleanly
    addBox(sl, 0.90, 0.24, 0.018, mats.creamBoucle, 0.0, 0.23, -chairW * 0.5 + 0.009, { cast: false });
    addBox(sl, 0.90, 0.24, 0.018, mats.creamBoucle, 0.0, 0.23, chairW * 0.5 - 0.009, { cast: false });
    addBox(sl, 0.018, 0.44, chairW, mats.creamBoucle, -0.465, 0.34, 0, { cast: false });
    // Plump reclined backrest cushion (H = 0.85 m, clears window sill cleanly!)
    const slBack = addRoundedSlab(sl, 0.15, chairW, 0.48, 0.06, mats.creamBoucle, -0.33, 0.62, 0);
    slBack.rotation.z = 0.20;
    // Warm caramel accent lumbar pillow
    const slPil = addRoundedSlab(sl, 0.11, 0.42, 0.26, 0.06, mats.caramelWoven, -0.17, 0.55, 0, { cast: false });
    slPil.rotation.z = 0.22;

    // INTERACTIVE pull-out guest sleeping extension (slides East +X by 0.92 m -> full 80×188 cm guest bed!)
    const extHolder = new THREE.Group();
    extHolder.position.set(0, 0, 0);
    sl.add(extHolder);
    const extBed = new THREE.Group();
    extBed.name = 'Gabinet_LYCKSELE_PullOut';
    extHolder.add(extBed);
    // Support frame + front casters tucked cleanly under main seat cushion (Y=0.00..0.33, zero z-fighting!)
    addBox(extBed, 0.90, 0.028, chairW - 0.06, mats.matteBlack, 0.02, 0.195, 0, { cast: false });
    for (const lz of [-0.33, 0.33]) {
      addCyl(extBed, 0.014, 0.014, 0.17, 8, mats.matteBlack, 0.43, 0.105, lz, { cast: false });
      addCyl(extBed, 0.018, 0.018, 0.020, 8, mats.matteBlack, 0.43, 0.018, lz, { cast: false }).rotation.x = Math.PI / 2;
    }
    // Quilted 12 cm guest mattress section + neatly folded sage throw blanket
    addRoundedSlab(extBed, 0.90, chairW - 0.04, 0.115, 0.04, mats.creamBoucle, 0.02, 0.270, 0);
    addRoundedSlab(extBed, 0.34, chairW - 0.06, 0.026, 0.02, mats.sageMdf, 0.28, 0.335, 0, { cast: false });
    // Front fabric pull tab on East edge
    addBox(extBed, 0.014, 0.028, 0.12, mats.caramelWoven, 0.478, 0.265, 0, { cast: false });

    interactives.registerOpenable({
      id: 'gabinet_sleeper_chair',
      label: 'Rozkładany fotel do spania LYCKSELE (80×188 cm) — Gabinet',
      type: 'slideX',
      object: extBed,
      closedVal: 0,
      openVal: 0.92,
    });
  }

  // Compact Round Smoked-Oak Side Table (Ø36×50 cm at X=6.72, Z=6.80 — clears unfolded LYCKSELE, MITTZON & Profim!)
  const tbl = new THREE.Group();
  tbl.position.set(6.72, Y0, 6.80);
  g.add(tbl);
  addCyl(tbl, 0.18, 0.18, 0.022, 22, mats.mediumSmokedOak, 0, 0.49, 0);
  addCyl(tbl, 0.022, 0.026, 0.475, 12, mats.matteBlack, 0, 0.245, 0);
  addCyl(tbl, 0.13, 0.14, 0.016, 20, mats.matteBlack, 0, 0.008, 0);
  addBox(tbl, 0.16, 0.020, 0.12, mats.wallWhite, -0.02, 0.511, 0.01, { cast: false }).rotation.y = 0.3;

  // Slim Matte-Black & Linen Warm Floor Lamp in SE corner (X=7.74, Z=7.88 — clears cFlankE, BILLY S & unfolded LYCKSELE!)
  const fl = new THREE.Group();
  fl.position.set(7.74, Y0, 7.88);
  g.add(fl);
  addCyl(fl, 0.13, 0.14, 0.018, 18, mats.matteBlack, 0, 0.009, 0);
  addCyl(fl, 0.010, 0.012, 1.38, 10, mats.matteBlack, 0, 0.70, 0, { cast: false });
  addCyl(fl, 0.13, 0.18, 0.24, 18, mats.creamBoucle, 0, 1.44, 0, { cast: false });

  // Tall potted indoor plant in NE corner beside BILLY N (X=7.72, Z=4.34 — photogenic Zoom corner, clears door & BILLY!)
  addPottedPlant(g, 7.72, Y0, 4.34, mats.ceramicWhite, mats.oliveMdf, mats.sageMdf, 0.96);

  // === D2. BenchK 210B Wall Bars + Pull-Up Bar & 3-Segment Folding Mat on 25 cm Load-Bearing West Wall (X=5.55, Z=4.36..5.03) ===
  {
    const gym = new THREE.Group();
    gym.name = 'Gabinet_BenchK210B_GymZone';
    g.add(gym);

    // 2 matte-black steel rectangular uprights (4×5×230 cm) anchored to 25 cm structural West masonry wall X=5.55
    const zMid = 4.695;
    for (const uz of [4.38, 5.01]) {
      addBox(gym, 0.050, 2.30, 0.040, mats.matteBlack, 5.615, Y0 + 1.15, uz);
      // Top, mid & bottom steel wall mounting brackets flush to X=5.55
      for (const by of [0.20, 1.15, 2.12]) {
        addBox(gym, 0.045, 0.070, 0.036, mats.matteBlack, 5.572, Y0 + by, uz, { cast: false });
      }
    }
    // 8 oiled-oak/beech oval horizontal rungs (Ø3.6 cm)
    for (let i = 0; i < 8; i++) {
      const ry = Y0 + 0.24 + i * 0.255;
      const rung = addCyl(gym, 0.018, 0.018, 0.60, 12, mats.naturalOak, 5.615, ry, zMid, { cast: false });
      rung.rotation.x = Math.PI / 2;
    }
    // Integrated BenchK 210B matte-black steel upper pull-up bar (Y=5.38, projecting East to X=6.02 — 33 cm clear of door!)
    const barY = Y0 + 2.23; // 5.38 m
    for (const uz of [4.38, 5.01]) {
      addBox(gym, 0.42, 0.036, 0.036, mats.matteBlack, 5.81, barY, uz, { cast: false });
      // Diagonal brace strut down to upright
      const brace = addBox(gym, 0.34, 0.024, 0.024, mats.matteBlack, 5.75, barY - 0.14, uz, { cast: false });
      brace.rotation.z = 0.72;
    }
    const pullBar = addCyl(gym, 0.015, 0.015, 0.67, 12, mats.matteBlack, 6.01, barY, zMid, { cast: false });
    pullBar.rotation.x = Math.PI / 2;
    // Neutral parallel grip handles
    for (const gz of [4.54, 4.85]) {
      const grip = addCyl(gym, 0.014, 0.014, 0.14, 10, mats.stainlessDark, 5.95, barY - 0.01, gz, { cast: false });
      grip.rotation.z = Math.PI / 2;
    }

    // BenchK B2 3-Segment Foldable Gymnastics Mat (180×60×5 cm neatly folded 3× -> 60×60×15 cm at X=5.72..6.32, Z=4.39..4.99!)
    // Stays 3 cm clear of North door swing X>=6.35 & 26 cm clear of MITTZON desk Z>=5.25!
    const matFold = new THREE.Group();
    matFold.name = 'Gabinet_BenchK_B2_FoldingMat';
    matFold.position.set(6.02, Y0, zMid);
    gym.add(matFold);
    for (let s = 0; s < 3; s++) {
      const sy = 0.025 + s * 0.050;
      addRoundedSlab(matFold, 0.60, 0.60, 0.046, 0.02, localMats.charcoalFelt, 0, sy, 0, { cast: s === 0 });
    }
    // Visible stitched fold hinges on alternating West/East edges + woven sage carry handle on East side
    addBox(matFold, 0.010, 0.016, 0.56, mats.sageMdf, -0.302, 0.050, 0, { cast: false });
    addBox(matFold, 0.010, 0.016, 0.56, mats.sageMdf, 0.302, 0.100, 0, { cast: false });
    addBox(matFold, 0.014, 0.020, 0.16, mats.sageMdf, 0.306, 0.075, 0, { cast: false });
  }

  // Framed watercolor "SKRZYPY" by Marta Konieczny hangs here via martaKoniecznyArt.js (X=5.555, Y=4.71, Z=7.30)!

  // === D3. Wall-Hung Electric Guitar on Lameo Oak Slats + Recessed Combo Amp in South BILLY Cutout ===
  // 100% ZERO floor obstruction behind the rolling Profim office chair!
  // - Electric Guitar hung high on walnut wall hanger on Lameo slats: X=7.89..7.97, Z=6.38..6.70, Y=Y0+1.16..Y0+2.14 (above chair backrest!)
  // - Guitar Combo Amp (46×42×24 cm) recessed cleanly inside South BILLY lower open bay: X=7.71..7.96, Z=6.88..7.64, Y=Y0+0.075..Y0+0.55!
  {
    const music = new THREE.Group();
    music.name = 'Gabinet_ElectricGuitar_And_Amp';
    g.add(music);

    const wineGlossMat = new THREE.MeshStandardMaterial({ color: 0x5c1a24, roughness: 0.24, metalness: 0.22 });
    const pickguardCreamMat = new THREE.MeshStandardMaterial({ color: 0xf1eadb, roughness: 0.36, metalness: 0.04 });
    const mapleNeckMat = new THREE.MeshStandardMaterial({ color: 0xdcc092, roughness: 0.38, metalness: 0.04 });
    const rosewoodMat = new THREE.MeshStandardMaterial({ color: 0x331f16, roughness: 0.48, metalness: 0.04 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.18, metalness: 0.90 });
    const tolexMat = new THREE.MeshStandardMaterial({ color: 0x1e1f21, roughness: 0.82, metalness: 0.06 });
    const ampGrilleMat = new THREE.MeshStandardMaterial({ color: 0xcabca5, roughness: 0.94, metalness: 0.02 });
    const brassPlateMat = new THREE.MeshStandardMaterial({ color: 0xc4a46a, roughness: 0.28, metalness: 0.80 });
    const jewelAmberMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8c1a, emissiveIntensity: 1.8, roughness: 0.18 });

    // --- 1) Wall-Mounted Strat-Style Electric Guitar on Walnut Hanger (Lameo slats X=7.967, Z=6.55, Y=Y0+1.16..2.14) ---
    const eg = new THREE.Group();
    eg.name = 'Gabinet_WallElectricGuitar';
    eg.position.set(7.912, Y0 + 1.38, 6.55); // local z=-0.055 sits flush on Lameo oak slats X=7.967!
    eg.rotation.y = -Math.PI / 2;            // local +Z faces West (-X) into Gabinet!
    music.add(eg);

    // Smoked-oak wall hanger plaque anchored on Lameo slats + matte-black padded U-yoke catching headstock nut (y=0.59)
    addBox(eg, 0.072, 0.115, 0.018, mats.mediumSmokedOak, 0, 0.610, -0.046, { cast: false });
    const hStem = addCyl(eg, 0.0065, 0.0065, 0.060, 8, mats.matteBlack, 0, 0.592, -0.012, { cast: false });
    hStem.rotation.x = Math.PI / 2;
    const hBar = addCyl(eg, 0.006, 0.006, 0.056, 8, mats.matteBlack, 0, 0.592, 0.015, { cast: false });
    hBar.rotation.z = Math.PI / 2;
    for (const sx of [-0.026, 0.026]) {
      const pr = addCyl(eg, 0.006, 0.006, 0.046, 8, mats.matteBlack, sx, 0.592, 0.036, { cast: false });
      pr.rotation.x = Math.PI / 2;
    }

    // Classic asymmetric Strat-style double-cutaway solid body silhouette (45 cm tall × 32.5 cm wide × 4.2 cm thick)
    const eShape = new THREE.Shape();
    eShape.moveTo(0.0, -0.220);
    eShape.bezierCurveTo(0.125, -0.220, 0.165, -0.155, 0.160, -0.075);
    eShape.bezierCurveTo(0.155, -0.015, 0.112, 0.025, 0.114, 0.070);
    eShape.bezierCurveTo(0.116, 0.122, 0.145, 0.148, 0.130, 0.175);
    eShape.bezierCurveTo(0.115, 0.195, 0.075, 0.145, 0.036, 0.152);
    eShape.lineTo(-0.034, 0.158);
    eShape.bezierCurveTo(-0.068, 0.158, -0.092, 0.232, -0.125, 0.225);
    eShape.bezierCurveTo(-0.158, 0.215, -0.132, 0.125, -0.118, 0.068);
    eShape.bezierCurveTo(-0.105, 0.015, -0.165, -0.025, -0.162, -0.105);
    eShape.bezierCurveTo(-0.158, -0.180, -0.105, -0.220, 0.0, -0.220);

    const eBodyGeo = new THREE.ExtrudeGeometry(eShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 20,
    });
    const eBody = new THREE.Mesh(eBodyGeo, wineGlossMat);
    eBody.position.z = -0.018;
    eBody.castShadow = false;
    eBody.receiveShadow = true;
    eg.add(eBody);

    // Cream 3-ply contoured Strat pickguard
    const pg = new THREE.Shape();
    pg.moveTo(-0.032, 0.150);
    pg.lineTo(0.032, 0.148);
    pg.quadraticCurveTo(0.095, 0.115, 0.105, 0.025);
    pg.quadraticCurveTo(0.118, -0.085, 0.062, -0.125);
    pg.quadraticCurveTo(-0.015, -0.112, -0.058, -0.055);
    pg.quadraticCurveTo(-0.072, 0.055, -0.092, 0.145);
    pg.quadraticCurveTo(-0.065, 0.165, -0.032, 0.150);
    const pgMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(pg, { depth: 0.003, bevelEnabled: false, curveSegments: 14 }), pickguardCreamMat);
    pgMesh.position.z = 0.0235;
    pgMesh.castShadow = false;
    eg.add(pgMesh);

    // 3 White Single-Coil Pickups + chrome tremolo bridge + 3 knobs + output jack
    addBox(eg, 0.070, 0.018, 0.006, pickguardCreamMat, 0.0, 0.082, 0.029, { cast: false });
    addBox(eg, 0.070, 0.018, 0.006, pickguardCreamMat, 0.0, 0.026, 0.029, { cast: false });
    const bridgePu = addBox(eg, 0.070, 0.018, 0.006, pickguardCreamMat, 0.0, -0.036, 0.029, { cast: false });
    bridgePu.rotation.z = 0.18;
    addBox(eg, 0.074, 0.038, 0.007, chromeMat, 0.0, -0.092, 0.028, { cast: false });
    const whammy = addCyl(eg, 0.0022, 0.0022, 0.115, 6, chromeMat, 0.048, -0.105, 0.044, { cast: false });
    whammy.rotation.z = -0.35;
    whammy.rotation.x = 0.25;
    for (const [kx, ky] of [[0.064, -0.018], [0.078, -0.056], [0.072, -0.094]]) {
      const kn = addCyl(eg, 0.0095, 0.0105, 0.012, 10, pickguardCreamMat, kx, ky, 0.031, { cast: false });
      kn.rotation.x = Math.PI / 2;
    }
    const jackPlate = addBox(eg, 0.018, 0.046, 0.006, chromeMat, 0.112, -0.118, 0.025, { cast: false });
    jackPlate.rotation.z = -0.38;

    // Satin maple neck + dark rosewood fretboard + 16 nickel frets + pearloid inlays + bone nut
    addBox(eg, 0.044, 0.445, 0.020, mapleNeckMat, 0, 0.365, 0.012, { cast: false });
    addBox(eg, 0.046, 0.465, 0.006, rosewoodMat, 0, 0.355, 0.025, { cast: false });
    for (let f = 0; f < 16; f++) {
      addBox(eg, 0.044, 0.0016, 0.002, chromeMat, 0, 0.135 + f * 0.028, 0.0288, { cast: false });
    }
    for (const fy of [0.22, 0.30, 0.38, 0.46, 0.54]) {
      const dot = addCyl(eg, 0.0026, 0.0026, 0.0015, 8, pickguardCreamMat, 0, fy, 0.0285, { cast: false });
      dot.rotation.x = Math.PI / 2;
    }
    addBox(eg, 0.044, 0.004, 0.005, pickguardCreamMat, 0, 0.588, 0.0285, { cast: false });

    // Classic 6-in-line Fender-inspired maple headstock + 6 chrome inline tuners
    const hsShape = new THREE.Shape();
    hsShape.moveTo(-0.022, 0);
    hsShape.lineTo(0.022, 0);
    hsShape.quadraticCurveTo(0.038, 0.070, 0.028, 0.145);
    hsShape.quadraticCurveTo(0.005, 0.178, -0.026, 0.165);
    hsShape.quadraticCurveTo(-0.042, 0.140, -0.028, 0.085);
    hsShape.lineTo(-0.022, 0);
    const hsMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(hsShape, { depth: 0.015, bevelEnabled: false, curveSegments: 12 }), mapleNeckMat);
    hsMesh.position.set(0, 0.588, 0.006);
    hsMesh.castShadow = false;
    eg.add(hsMesh);
    for (let t = 0; t < 6; t++) {
      const ty = 0.614 + t * 0.0235;
      const post = addCyl(eg, 0.0028, 0.0028, 0.016, 6, chromeMat, -0.014, ty, 0.024, { cast: false });
      post.rotation.x = Math.PI / 2;
      const btn = addCyl(eg, 0.006, 0.006, 0.012, 8, chromeMat, -0.034, ty, 0.012, { cast: false });
      btn.rotation.z = Math.PI / 2;
    }
    for (let s = 0; s < 6; s++) {
      const u = s / 5 - 0.5;
      const pA = new THREE.Vector3(u * 0.052, -0.092, 0.0335);
      const pB = new THREE.Vector3(u * 0.036, 0.588, 0.0315);
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.00075, 0.00075, dir.length(), 4), chromeMat);
      st.position.copy(pA).addScaledVector(dir, 0.5);
      st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      st.castShadow = false;
      eg.add(st);
    }

    // --- 2) Boutique Combo Guitar Amplifier Recessed Flush inside South BILLY Cutout (X=7.71..7.98, Z=7.19, Y=Y0+0.075..0.51) ---
    const amp = new THREE.Group();
    amp.name = 'Gabinet_GuitarComboAmp';
    amp.position.set(7.850, Y0 + 0.075, 7.19); // 100% flush inside 76×48.5×28 cm open lower bay of South BILLY!
    amp.rotation.y = -Math.PI / 2;             // Faces West (-X) cleanly flush with cabinet front!
    music.add(amp);

    for (const [fx, fz] of [[-0.19, -0.09], [0.19, -0.09], [-0.19, 0.09], [0.19, 0.09]]) {
      addCyl(amp, 0.016, 0.018, 0.014, 10, mats.matteBlack, fx, 0.007, fz, { cast: false });
    }
    addBox(amp, 0.46, 0.405, 0.24, tolexMat, 0, 0.2165, 0, { cast: false });
    for (const sx of [-0.226, 0.226]) {
      for (const sy of [0.022, 0.410]) {
        for (const sz of [-0.116, 0.116]) {
          addBox(amp, 0.018, 0.022, 0.018, chromeMat, sx, sy, sz, { cast: false });
        }
      }
    }
    addBox(amp, 0.415, 0.305, 0.012, ampGrilleMat, 0, 0.193, 0.118, { cast: false });
    const coneShadow = addCyl(amp, 0.125, 0.125, 0.004, 24, tolexMat, 0, 0.190, 0.121, { cast: false });
    coneShadow.rotation.x = Math.PI / 2;
    addBox(amp, 0.412, 0.302, 0.004, ampGrilleMat, 0, 0.193, 0.1235, { cast: false });
    addBox(amp, 0.095, 0.018, 0.006, pickguardCreamMat, -0.135, 0.313, 0.126, { cast: false });
    // Brushed-brass upper front control faceplate (6 knobs + glowing amber jewel + chrome INPUT jack)
    addBox(amp, 0.415, 0.048, 0.010, brassPlateMat, 0, 0.374, 0.119, { cast: false });
    for (let k = 0; k < 6; k++) {
      const kx = -0.095 + k * 0.038;
      const knob = addCyl(amp, 0.009, 0.010, 0.014, 10, mats.matteBlack, kx, 0.374, 0.130, { cast: false });
      knob.rotation.x = Math.PI / 2;
      addBox(amp, 0.002, 0.008, 0.002, pickguardCreamMat, kx, 0.379, 0.1375, { cast: false });
    }
    const jewel = addCyl(amp, 0.007, 0.007, 0.008, 10, jewelAmberMat, 0.165, 0.374, 0.127, { cast: false });
    jewel.rotation.x = Math.PI / 2;
    const inJack = addCyl(amp, 0.0065, 0.0065, 0.008, 10, chromeMat, -0.165, 0.374, 0.127, { cast: false });
    inJack.rotation.x = Math.PI / 2;
    // Leather top handle (4.5 cm clear below Y0+0.56 shelf!)
    addBox(amp, 0.18, 0.012, 0.026, mats.matteBlack, 0, 0.431, 0, { cast: false });
    for (const hx of [-0.095, 0.095]) {
      addBox(amp, 0.022, 0.016, 0.032, chromeMat, hx, 0.425, 0, { cast: false });
    }

    // Coiled black woven 6.3 mm instrument cable + compact overdrive pedal tucked cleanly side-by-side beside the amp inside the niche (Z=7.47..7.60)!
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 8, 20), mats.matteBlack);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(7.90, Y0 + 0.081, 7.535);
    coil.castShadow = false;
    music.add(coil);
    addBox(music, 0.072, 0.034, 0.110, mats.sageMdf, 7.765, Y0 + 0.092, 7.535, { cast: false }); // Boutique overdrive pedal!
    addCyl(music, 0.006, 0.006, 0.010, 8, chromeMat, 7.765, Y0 + 0.114, 7.505, { cast: false }); // Footswitch
    for (const kz of [7.552, 7.574]) {
      addCyl(music, 0.006, 0.006, 0.010, 8, mats.matteBlack, 7.765, Y0 + 0.114, kz, { cast: false }); // Tone/gain knobs
    }
  }

  // === E. Ceiling-Mounted Sheer + Oatmeal Linen Curtains framing ext_f_s4 (X=5.60..7.35, Z=8.15) ===
  addBox(g, 2.02, 0.016, 0.036, mats.whiteMdf, 6.58, Y_CEIL - 0.008, 8.05, { cast: false });
  const cSheer = createPleatedCurtain(1.76, 2.565, 0.028, 10, mats.curtainSheer);
  cSheer.position.set(6.48, Y0 + 0.02, 8.08);
  g.add(cSheer);
  const cFlankW = createPleatedCurtain(0.26, 2.565, 0.055, 3, mats.curtainBeige);
  cFlankW.position.set(5.69, Y0 + 0.02, 8.02);
  g.add(cFlankW);
  const cFlankE = createPleatedCurtain(0.36, 2.565, 0.055, 4, mats.curtainBeige);
  cFlankE.position.set(7.38, Y0 + 0.02, 8.02);
  g.add(cFlankE);
}

// ---------- 2. POKÓJ CHŁOPCA 5 LAT — PŁN.-ZACH. (f_oos_nw: X=0.00..3.38, Z=0.00..3.93, 1:1 wg 02.pdf!) ----------

function buildPokojDziecka1(root, { mats, interactives, localMats }) {
  const g = new THREE.Group();
  g.name = 'PokojDziecka1';
  root.add(g);

  // White MDF 8 cm skirting along solid wall runs (door_oos_f_nw at Z=2.28..3.18 per 02.pdf!)
  addBox(g, 3.38, 0.08, 0.014, mats.whiteMdf, 1.69, Y0 + 0.04, 3.923, { cast: false }); // South
  addBox(g, 1.28, 0.08, 0.014, mats.whiteMdf, 0.64, Y0 + 0.04, 0.007, { cast: false }); // North W
  addBox(g, 0.90, 0.08, 0.014, mats.whiteMdf, 2.93, Y0 + 0.04, 0.007, { cast: false }); // North E
  addBox(g, 0.014, 0.08, 2.28, mats.whiteMdf, 0.007, Y0 + 0.04, 1.14, { cast: false }); // West N
  addBox(g, 0.014, 0.08, 0.75, mats.whiteMdf, 0.007, Y0 + 0.04, 3.555, { cast: false }); // West S
  addBox(g, 0.014, 0.08, 2.25, mats.whiteMdf, 3.373, Y0 + 0.04, 1.125, { cast: false }); // East N (0.00..2.25, clears architrave!)
  addBox(g, 0.014, 0.08, 0.72, mats.whiteMdf, 3.373, Y0 + 0.04, 3.57, { cast: false });  // East S (3.21..3.93, clears architrave!)

  // Soft Flat-Woven Play Rug (Benuta Mia 140×195 cm, oatmeal + sage/terracotta woven border, centered cleanly clear of door swing!)
  const rug1Mat = createFlatweaveRugMaterial('#dfd7c9', '#c4b8a4', '#b87659', 23);
  addBox(g, 1.40, 0.010, 1.95, rug1Mat, 1.76, Y0 + 0.005, 2.22, { cast: false });

  // Wooden Brio-style oval railway loop + wooden train & blocks centered on play rug (castShadow=false)
  buildWoodenTrainTrack(g, 1.76, 2.24, mats, localMats);

  // === A. IKEA PAX / GRIMO Szarozielony (Sage) 100×58×236 cm in SE Alcove Corner (X=2.34..3.34, Z=3.31..3.91, #208!) ===
  // 2× 50 cm interactive sage shaker doors facing North (-Z), cleanly 13 cm behind open door_oos_f_nw (Z=3.18)!
  {
    const pax100 = new THREE.Group();
    pax100.name = 'kid1_PAX_100x58x236';
    pax100.position.set(2.84, Y0, 3.61); // X=2.34..3.34, Z=3.32..3.90 (back at Z=3.90, front doors Z=3.31!)
    pax100.rotation.y = -Math.PI / 2; // local -X -> North (-Z), local +X -> South (+Z), local Z -> -X
    g.add(pax100);

    const paxW = 1.00;
    const paxD = 0.58;
    const paxH = 2.36;
    // White melamine carcass
    addBox(pax100, 0.020, paxH, paxW, mats.whiteMdf, paxD * 0.5 - 0.010, paxH * 0.5, 0);
    addBox(pax100, paxD - 0.02, 0.075, paxW, mats.whiteMdf, 0, 0.0375, 0);
    addBox(pax100, paxD - 0.02, 0.022, paxW, mats.whiteMdf, 0, paxH - 0.011, 0);
    for (const dz of [-paxW * 0.5 + 0.010, paxW * 0.5 - 0.010]) {
      addBox(pax100, paxD - 0.02, paxH, 0.020, mats.whiteMdf, 0, paxH * 0.5, dz);
    }
    // KOMPLEMENT interior (shelves, 3 drawers, brushed-nickel rail + hangers & clothes)
    addBox(pax100, 0.54, 0.020, 0.96, mats.whiteMdf, 0, 1.92, 0, { cast: false });
    addBox(pax100, 0.54, 0.020, 0.96, mats.whiteMdf, 0, 0.72, 0, { cast: false });
    for (let i = 0; i < 3; i++) {
      addBox(pax100, 0.50, 0.175, 0.46, mats.whiteMdf, 0, 0.1625 + i * 0.18, -0.24, { cast: false });
      addBox(pax100, 0.50, 0.175, 0.46, mats.whiteMdf, 0, 0.1625 + i * 0.18, 0.24, { cast: false });
    }
    const rod = addCyl(pax100, 0.011, 0.011, 0.96, 10, mats.brushedNickel, 0, 1.76, 0, { cast: false });
    rod.rotation.x = Math.PI / 2;
    const gMats = [mats.creamBoucle, localMats.terracottaFabric, mats.oliveFabric, mats.greigeMdf];
    for (let i = 0; i < 6; i++) {
      const gz = -0.37 + i * 0.145;
      addCyl(pax100, 0.003, 0.003, 0.065, 6, mats.brushedNickel, 0, 1.732, gz, { cast: false });
      addBox(pax100, 0.34, 0.014, 0.014, mats.naturalOak, 0, 1.70, gz, { cast: false });
      addBox(pax100, 0.36, 0.58, 0.048, gMats[i % gMats.length], 0, 1.415, gz, { cast: false });
    }
    addBox(pax100, 0.36, 0.22, 0.36, mats.creamBoucle, 0, 2.04, -0.23, { cast: false });
    addBox(pax100, 0.36, 0.22, 0.36, mats.greigeMdf, 0, 2.04, 0.23, { cast: false });

    // 2× 50 cm INTERACTIVE GRIMO sage shaker doors facing North (-Z)
    const doorW = 0.496;
    const doorH = paxH - 0.085;
    const xDoor = -paxD * 0.5 - 0.010;
    const buildLeaf100 = (leafParent, dirSign, pullZ) => {
      const zc = dirSign * doorW * 0.5;
      addBox(leafParent, 0.020, doorH, doorW, mats.sageMdf, 0, doorH * 0.5, zc);
      const st = 0.055;
      addBox(leafParent, 0.005, doorH - 0.01, st, mats.sageMdf, -0.012, doorH * 0.5, zc - doorW * 0.5 + st * 0.5, { cast: false });
      addBox(leafParent, 0.005, doorH - 0.01, st, mats.sageMdf, -0.012, doorH * 0.5, zc + doorW * 0.5 - st * 0.5, { cast: false });
      addBox(leafParent, 0.005, st, doorW - st * 2, mats.sageMdf, -0.012, doorH - st * 0.5, zc, { cast: false });
      addBox(leafParent, 0.005, st, doorW - st * 2, mats.sageMdf, -0.012, st * 0.5, zc, { cast: false });
      addCyl(leafParent, 0.006, 0.006, 0.335, 10, mats.brushedNickel, -0.036, 1.05, pullZ, { cast: false });
      for (const dy of [-0.145, 0.145]) {
        const stand = addCyl(leafParent, 0.0045, 0.0045, 0.026, 8, mats.brushedNickel, -0.023, 1.05 + dy, pullZ, { cast: false });
        stand.rotation.z = Math.PI / 2;
      }
    };
    const dL = new THREE.Group();
    dL.position.set(xDoor, 0.075, -0.498);
    buildLeaf100(dL, 1, doorW - 0.042);
    pax100.add(dL);
    interactives.registerOpenable({
      id: 'kid1_pax_1',
      label: 'Szafa PAX 100 — Pokój Chłopca (5 l.) (drzwi P)',
      type: 'hingeY',
      object: dL,
      closedVal: 0,
      openVal: -0.92,
    });
    const dR = new THREE.Group();
    dR.position.set(xDoor, 0.075, 0.498);
    buildLeaf100(dR, -1, -(doorW - 0.042));
    pax100.add(dR);
    interactives.registerOpenable({
      id: 'kid1_pax_2',
      label: 'Szafa PAX 100 — Pokój Chłopca (5 l.) (drzwi L)',
      type: 'hingeY',
      object: dR,
      closedVal: 0,
      openVal: 1.48,
    });
  }

  // === B. HUGE SW CAR PLAY & DISPLAY GALLERY "Autka, Auta i Auteczka" (X=0.12..2.12, Z=3.47..3.92, #208!) ===
  // 2× IKEA TROFAST (94×44×52 cm) side by side -> 194 cm continuous toy-car play counter (F_SKT_23 free at X=2.20!)
  buildIkeaTrofast(g, {
    name: 'Kid1_TROFAST_W_94x44x52',
    x: 0.59,
    z: 3.69,
    rotY: Math.PI, // X=0.12..1.06, Z=3.47..3.91
    binCols: [mats.whiteMdf, mats.creamBoucle, mats.sageMdf],
    mats,
    localMats,
    topStyle: 'none',
  });
  buildIkeaTrofast(g, {
    name: 'Kid1_TROFAST_E_94x44x52',
    x: 1.59,
    z: 3.69,
    rotY: Math.PI, // X=1.12..2.06, Z=3.47..3.91
    binCols: [mats.sageMdf, mats.whiteMdf, mats.creamBoucle],
    mats,
    localMats,
    topStyle: 'none',
  });
  // Toy car & truck materials (harmonious muted playful palette, 0 transmission, castShadow=false)
  {
    const carGallery = new THREE.Group();
    carGallery.name = 'Kid1_CarsPlayAndGallery';
    g.add(carGallery);

    const carRed = new THREE.MeshStandardMaterial({ color: 0xb93b32, roughness: 0.46, metalness: 0.05 });
    const carMustard = new THREE.MeshStandardMaterial({ color: 0xd19c38, roughness: 0.48, metalness: 0.04 });
    const carNavy = new THREE.MeshStandardMaterial({ color: 0x354d6b, roughness: 0.48, metalness: 0.06 });
    const carOrange = new THREE.MeshStandardMaterial({ color: 0xc96c36, roughness: 0.48, metalness: 0.04 });
    const carPalette = [carRed, carMustard, carNavy, mats.sageMdf, carOrange, mats.naturalOak, localMats.terracottaAccent, localMats.slateBlueMdf];

    const addMiniCar = (cx, cy, cz, len, h, bodyMat, style = 'racer') => {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      carGallery.add(cg);
      addBox(cg, len, h * 0.52, 0.044, bodyMat, 0, 0.012 + h * 0.26, 0, { cast: false });
      if (style === 'truck') {
        addBox(cg, len * 0.36, h * 0.56, 0.042, bodyMat, len * 0.28, 0.012 + h * 0.66, 0, { cast: false });
        addBox(cg, len * 0.52, h * 0.46, 0.040, mats.creamBoucle, -len * 0.20, 0.012 + h * 0.62, 0, { cast: false });
      } else {
        addBox(cg, len * 0.50, h * 0.46, 0.038, mats.wallWhite, -len * 0.04, 0.012 + h * 0.66, 0, { cast: false });
      }
      for (const wx of [-len * 0.30, len * 0.30]) {
        for (const wz of [-0.022, 0.022]) {
          addCyl(cg, 0.011, 0.011, 0.008, 8, mats.matteBlack, wx, 0.011, wz, { cast: false }).rotation.x = Math.PI / 2;
        }
      }
    };

    const yTop = Y0 + 0.52;
    // 1) Multi-level wooden 3-tier toy parking garage with curved ramp on left TROFAST (X=0.22..0.76, Z=3.54..3.88)
    for (let fl = 0; fl < 3; fl++) {
      addBox(carGallery, 0.46, 0.016, 0.30, mats.naturalOak, 0.46, yTop + 0.008 + fl * 0.125, 3.72, { cast: false });
    }
    for (const [px, pz] of [[0.26, 3.60], [0.66, 3.60], [0.26, 3.84], [0.66, 3.84]]) {
      addCyl(carGallery, 0.010, 0.010, 0.26, 8, mats.naturalOak, px, yTop + 0.13, pz, { cast: false });
    }
    // Helipad 'H' on top deck + wooden car ramp descending East
    addCyl(carGallery, 0.075, 0.075, 0.004, 14, carNavy, 0.46, yTop + 0.268, 3.72, { cast: false });
    const ramp1 = addBox(carGallery, 0.24, 0.012, 0.085, mats.naturalOak, 0.78, yTop + 0.19, 3.72, { cast: false });
    ramp1.rotation.z = -0.52;
    const ramp2 = addBox(carGallery, 0.24, 0.012, 0.085, mats.naturalOak, 0.78, yTop + 0.065, 3.62, { cast: false });
    ramp2.rotation.z = -0.52;
    addMiniCar(0.38, yTop + 0.141, 3.70, 0.095, 0.046, carRed, 'racer');
    addMiniCar(0.54, yTop + 0.141, 3.74, 0.095, 0.046, carMustard, 'racer');

    // 2) Hero big wooden/painted trucks on right TROFAST counter (X=1.08..1.98): Fire Truck, Excavator & Dump Truck!
    // Fire Truck (red + extendable white ladder)
    addMiniCar(1.24, yTop, 3.68, 0.24, 0.11, carRed, 'truck');
    const fireLad = addBox(carGallery, 0.20, 0.016, 0.036, mats.whiteMdf, 1.20, yTop + 0.135, 3.68, { cast: false });
    fireLad.rotation.z = 0.22;
    // Mustard Excavator with articulated boom
    addBox(carGallery, 0.16, 0.032, 0.095, mats.matteBlack, 1.56, yTop + 0.016, 3.70, { cast: false });
    addBox(carGallery, 0.13, 0.075, 0.085, carMustard, 1.55, yTop + 0.068, 3.70, { cast: false });
    const boom1 = addBox(carGallery, 0.16, 0.022, 0.024, carMustard, 1.66, yTop + 0.12, 3.70, { cast: false });
    boom1.rotation.z = 0.65;
    const boom2 = addBox(carGallery, 0.12, 0.020, 0.022, mats.matteBlack, 1.75, yTop + 0.10, 3.70, { cast: false });
    boom2.rotation.z = -0.95;
    // Orange/Terracotta Dump Truck
    addMiniCar(1.90, yTop, 3.69, 0.19, 0.095, carOrange, 'truck');

    // 3) Wall Display Gallery "Autka, Auta i Auteczka": 3× IKEA MOSSLANDA oak display ledges (left, X=0.14..1.28)
    //    + Wall-Mounted Wooden 3×4 Car Cubby Garage Grid (right, X=1.38..2.08) holding ~22 colorful miniature vehicles!
    const ledgeYs = [Y0 + 0.86, Y0 + 1.18, Y0 + 1.50];
    ledgeYs.forEach((ly, row) => {
      // IKEA MOSSLANDA 115×12 cm oak picture/car display ledge flush to South wall Z=3.92
      addBox(carGallery, 1.14, 0.016, 0.115, mats.naturalOak, 0.71, ly, 3.862, { cast: false });
      addBox(carGallery, 1.14, 0.070, 0.014, mats.naturalOak, 0.71, ly + 0.035, 3.913, { cast: false });
      addBox(carGallery, 1.14, 0.022, 0.014, mats.naturalOak, 0.71, ly + 0.011, 3.812, { cast: false });
      // 5 colorful toy cars/trucks parked neatly along each ledge (15 vehicles!)
      for (let i = 0; i < 5; i++) {
        const cx = 0.27 + i * 0.22;
        const matC = carPalette[(row * 5 + i) % carPalette.length];
        addMiniCar(cx, ly + 0.008, 3.86, 0.115 + (i % 2) * 0.02, 0.052, matC, (i + row) % 3 === 0 ? 'truck' : 'racer');
      }
    });

    // Wall-mounted wooden 3×3 car cubby grid ("Garaż ścienny", X=1.38..2.08, Y=Y0+0.86..Y0+1.58, Z=3.81..3.92)
    const gx0 = 1.38;
    const gy0 = Y0 + 0.86;
    const gw = 0.70;
    const gh = 0.72;
    const gd = 0.11;
    // Outer frame + 2 horizontal + 2 vertical cubby dividers
    addBox(carGallery, gw, 0.016, gd, mats.naturalOak, gx0 + gw * 0.5, gy0 + 0.008, 3.865, { cast: false });
    addBox(carGallery, gw, 0.016, gd, mats.naturalOak, gx0 + gw * 0.5, gy0 + gh - 0.008, 3.865, { cast: false });
    addBox(carGallery, 0.016, gh, gd, mats.naturalOak, gx0 + 0.008, gy0 + gh * 0.5, 3.865, { cast: false });
    addBox(carGallery, 0.016, gh, gd, mats.naturalOak, gx0 + gw - 0.008, gy0 + gh * 0.5, 3.865, { cast: false });
    for (let d = 1; d <= 2; d++) {
      addBox(carGallery, gw - 0.02, 0.012, gd - 0.01, mats.naturalOak, gx0 + gw * 0.5, gy0 + (gh / 3) * d, 3.865, { cast: false });
      addBox(carGallery, 0.012, gh - 0.02, gd - 0.01, mats.naturalOak, gx0 + (gw / 3) * d, gy0 + gh * 0.5, 3.865, { cast: false });
    }
    // 9 collectible cars parked inside the 3×3 wooden garage cubbies!
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = gx0 + (c + 0.5) * (gw / 3);
        const cy = gy0 + r * (gh / 3) + (r === 0 ? 0.016 : 0.006);
        addMiniCar(cx, cy, 3.862, 0.125, 0.056, carPalette[(r * 3 + c + 2) % carPalette.length], (r + c) % 2 === 0 ? 'racer' : 'truck');
      }
    }
  }

  // === C. Pinio Swing 90×200 Bed + Removable Safety Rail in NW Corner (X=0.06..1.02, Z=0.02..2.07 per 02.pdf!) ===
  // Head against North pier (Z=0.02), tucked along West solid pier (21 cm clear of ext_f_w1 at Z=2.28!).
  buildKidsBed(g, {
    name: 'Kid1_PinioSwing_Bed',
    x: 0.54,
    z: 1.045,
    rotY: 0, // Head at North wall Z=0.02, foot faces South (+Z)
    padW: 0.98,
    frameMat: mats.whiteMdf,
    headboardMat: localMats.terracottaFabric,
    duvetMat: localMats.warmLinenBed,
    throwMat: mats.sageMdf,
    pillow1Mat: mats.creamBoucle,
    pillow2Mat: localMats.terracottaFabric,
    mats,
    safetyRail: { side: 'right' }, // Exposed East edge X=1.01 (local +X under rotY=0)!
    interactives,
  });

  // === D. Slim Oak Bedside Table (24×36×50 cm) on East Side of Bed on North Pier (X=1.03..1.27, Z=0.03..0.39) ===
  // Sits 100% on the solid NW masonry pier (X<=1.27 < ext_f_n1 X=1.28) directly under bedside sconce F1_17B!
  buildOakNightstand(g, {
    id: 'kid1_nightstand_drawer',
    label: 'Szuflada stolika nocnego — Pokój Chłopca (5 l.)',
    x: 1.15,
    z: 0.21,
    rotY: 0, // Drawer slides South (+Z)
    w: 0.24,
    d: 0.36,
    mats,
    interactives,
  });

  // === E. IKEA PÅHL Adjustable Growing Desk (96×58×59 cm) on East Wall North Pier (X=2.78..3.36, Z=0.30..1.26 per 02.pdf!) ===
  // Natural daylight from North window ext_f_n1 on the right; centered over future teen F_SKT_22 (4×230V) & F_SKT_23 (2×RJ45)!
  buildIkeaPahlDesk(g, {
    id: 'kid1_desk_drawer',
    label: 'Szuflada biurka rosnącego PÅHL — Pokój Chłopca (5 l.)',
    mats,
    localMats,
    interactives,
    x: 3.07,
    z: 0.78,
    rotY: -Math.PI / 2, // Front faces West (-X) into room!
  });
  buildYouthErgonomicChair(g, 2.48, 0.78, Math.PI / 2 - 0.16, mats.sageMdf, mats, 0.35);

  // Floating oak wall shelf above desk (X=3.17..3.37, Z=0.33..1.23, Y=4.35) + oak peg rail on NE North pier (X=2.78..3.20)
  addBox(g, 0.20, 0.026, 0.90, mats.naturalOak, 3.27, Y0 + 1.20, 0.78);
  addBookRow(g, 3.27, Y0 + 1.213, 0.39, 0.38, 'z', localMats.bookPalette, 2);
  addPottedPlant(g, 3.27, Y0 + 1.213, 1.07, mats.ceramicWhite, mats.sageMdf, mats.oliveMdf, 0.44);
  addBox(g, 0.42, 0.065, 0.018, mats.naturalOak, 2.99, Y0 + 1.24, 0.010, { cast: false });
  for (let p = 0; p < 4; p++) {
    addCyl(g, 0.011, 0.011, 0.055, 10, mats.naturalOak, 2.84 + p * 0.10, Y0 + 1.24, 0.036, { cast: false }).rotation.x = Math.PI / 2;
  }

  // === F. BenchK 110 Oiled Beech Gymnastic Wall Ladder (64×15×220 cm) on East Wall South of Desk (X=3.23..3.375, Z=1.38..2.02) ===
  // Leaves Z=2.03..2.28 (25 cm) completely open for light switch F1_17A, cleaning socket F_SKT_25 (Z=2.15) & door_oos_f_nw architrave!
  buildBenchkWallLadder(g, { x: 3.375, z: 1.70, rotY: -Math.PI / 2, mats, localMats });

  // === G. Ceiling-Mounted Sheer + Linen Curtains framing ext_f_n1 (Z=0, X=1.28..2.48) & ext_f_w1 (X=0, Z=2.28..3.18) ===
  addBox(g, 1.38, 0.016, 0.036, mats.whiteMdf, 1.97, Y_CEIL - 0.008, 0.09, { cast: false });
  const nSheer = createPleatedCurtain(1.20, 2.565, 0.028, 8, mats.curtainSheer);
  nSheer.position.set(1.88, Y0 + 0.02, 0.06);
  g.add(nSheer);
  // West flank neatly inside window reveal edge (X=1.28..1.46) to stay clear of NW slim nightstand (X<=1.27)
  const nFlankW = createPleatedCurtain(0.18, 2.565, 0.048, 3, mats.curtainBeige);
  nFlankW.position.set(1.37, Y0 + 0.02, 0.11);
  g.add(nFlankW);
  // East flank (X=2.44..2.66) stays 12 cm clear of East desk & NE peg rail (X>=2.78)
  const nFlankE = createPleatedCurtain(0.22, 2.565, 0.052, 3, mats.curtainBeige);
  nFlankE.position.set(2.55, Y0 + 0.02, 0.11);
  g.add(nFlankE);

  addBox(g, 0.036, 0.016, 1.18, mats.whiteMdf, 0.09, Y_CEIL - 0.008, 2.70, { cast: false });
  const wSheer = createPleatedCurtain(0.90, 2.565, 0.028, 6, mats.curtainSheer);
  wSheer.rotation.y = Math.PI / 2;
  wSheer.position.set(0.06, Y0 + 0.02, 2.73);
  g.add(wSheer);
  // North flank (Z=2.11..2.29) stays 4 cm clear of NW bed foot (Z<=2.07)
  const wFlankN = createPleatedCurtain(0.18, 2.565, 0.048, 3, mats.curtainBeige);
  wFlankN.rotation.y = Math.PI / 2;
  wFlankN.position.set(0.11, Y0 + 0.02, 2.20);
  g.add(wFlankN);
  // South flank (Z=3.15..3.29) stays 2 cm clear of South PAX wardrobe (Z>=3.31)
  const wFlankS = createPleatedCurtain(0.14, 2.565, 0.044, 3, mats.curtainBeige);
  wFlankS.rotation.y = Math.PI / 2;
  wFlankS.position.set(0.10, Y0 + 0.02, 3.22);
  g.add(wFlankS);
}

// ---------- 3. POKÓJ CHŁOPCA 2 LATA — PŁD.-ZACH. (f_oos_sw: X=0.00..3.38, Z=4.05..8.15) ----------

function buildPokojDziecka2(root, { mats, interactives, localMats }) {
  const g = new THREE.Group();
  g.name = 'PokojDziecka2';
  root.add(g);

  // White MDF 8 cm skirting along exposed solid wall runs (door_oos_f_sw Z=4.40..5.30 per 02.pdf, trimmed 3 cm for architraves, split around TROFAST!)
  addBox(g, 3.38, 0.08, 0.014, mats.whiteMdf, 1.69, Y0 + 0.04, 4.057, { cast: false }); // North
  addBox(g, 2.73, 0.08, 0.014, mats.whiteMdf, 2.015, Y0 + 0.04, 8.143, { cast: false }); // South (East of West wardrobe)
  addBox(g, 0.014, 0.08, 0.85, mats.whiteMdf, 0.007, Y0 + 0.04, 4.475, { cast: false }); // West N
  addBox(g, 0.014, 0.08, 0.32, mats.whiteMdf, 3.373, Y0 + 0.04, 4.21, { cast: false });  // East N (4.05..4.37, clears door architrave)
  addBox(g, 0.014, 0.08, 0.22, mats.whiteMdf, 3.373, Y0 + 0.04, 5.44, { cast: false });  // East mid (5.33..5.55, stops before TROFAST)
  addBox(g, 0.014, 0.08, 1.66, mats.whiteMdf, 3.373, Y0 + 0.04, 7.32, { cast: false });  // East S (6.49..8.15, resumes after TROFAST)

  // Soft Flat-Woven Wool Rug (Westwing/Benuta 160×230 cm, centered cleanly in open play center between NW bed, West PAX & East storage!)
  const rug2Mat = createFlatweaveRugMaterial('#e1d9cb', '#bdb3a2', '#6f8496', 41);
  addBox(g, 1.60, 0.010, 2.30, rug2Mat, 1.80, Y0 + 0.005, 6.10, { cast: false });

  // === A. WEST-WALL BUILT-IN PAX/FORSAND WARDROBE (235×63×240 cm) CONCEALING 2-FLUE CHIMNEY/PIPE SHAFT (02.pdf!) ===
  // Bounds: X=0.00..0.64 (clears South window ext_f_s1 X=0.65 & oak sill X=0.64!), Z=5.80..8.15, Y=3.15..5.55
  {
    const wg = new THREE.Group();
    wg.name = 'Kid2_WestWardrobe_PipeConceal_235x65x240';
    g.add(wg);

    const zStart = 5.80;
    const wLen = 2.35; // Z = 5.80..8.15
    const wDepth = 0.63; // X = 0.00..0.63 (flush to West wall X=0.00!)
    const wH = 2.40; // Y = 3.15..5.55
    const zMid = zStart + wLen * 0.5;
    const xFront = 0.625; // Door front X=0.615..0.635 + shaker X=0.635..0.640 (clears ext_f_s1 sill X=0.64!)

    // 1) Actual 2-Flue Masonry Chimney / Pipe Shaft rising from Kotłownia NW (X=0.00..0.36, Z=6.12..6.75, Y=3.15..5.75 per 02.pdf!)
    //    Visible inside the wardrobe when the user clicks doors 1 & 2 open!
    addBox(wg, 0.34, wH, 0.025, mats.wallWhite, 0.17, Y0 + wH * 0.5, 6.1325, { cast: false }); // N shaft cheek (6.120..6.145)
    addBox(wg, 0.34, wH, 0.025, mats.wallWhite, 0.17, Y0 + wH * 0.5, 6.7375, { cast: false }); // S shaft cheek (6.725..6.750)
    addBox(wg, 0.020, wH, 0.63, mats.wallWhite, 0.010, Y0 + wH * 0.5, 6.435, { cast: false }); // rear plaster
    // Two vertical Ø140 mm stainless/PVC flue & vent pipes capped at Y=5.53 (cleanly under 5.55..5.75 cap!) + wall-mounted collars
    const pipeH = 2.38;
    addCyl(wg, 0.072, 0.072, pipeH, 16, mats.stainlessDark, 0.19, Y0 + pipeH * 0.5, 6.29, { cast: false });
    addCyl(wg, 0.072, 0.072, pipeH, 16, mats.greigeMdf, 0.19, Y0 + pipeH * 0.5, 6.57, { cast: false });
    for (const cy of [Y0 + 0.65, Y0 + 1.45, Y0 + 2.20]) {
      addCyl(wg, 0.082, 0.082, 0.026, 14, mats.matteBlack, 0.19, cy, 6.29, { cast: false });
      addCyl(wg, 0.082, 0.082, 0.026, 14, mats.matteBlack, 0.19, cy, 6.57, { cast: false });
      // Wall standoff mounting brackets anchoring collars cleanly into rear plaster X=0.01
      addBox(wg, 0.12, 0.022, 0.022, mats.matteBlack, 0.07, cy, 6.29, { cast: false });
      addBox(wg, 0.12, 0.022, 0.022, mats.matteBlack, 0.07, cy, 6.57, { cast: false });
    }
    // Clean white enclosure cap above wardrobe (Y=5.55..5.75) continuing shaft cleanly to ceiling!
    addBox(wg, 0.36, CLEAR_H - wH, 0.63, mats.wallWhite, 0.18, Y0 + wH + (CLEAR_H - wH) * 0.5, 6.435, { cast: false });

    // 2) PAX / FORSAND Carcass wrapping the shaft (X=0.00..0.63, Z=5.80..8.15, Y=3.15..5.55)
    addBox(wg, wDepth, 0.075, wLen, mats.whiteMdf, 0.315, Y0 + 0.0375, zMid); // plinth
    addBox(wg, wDepth, 0.022, wLen, mats.whiteMdf, 0.315, Y0 + wH - 0.011, zMid); // top
    addBox(wg, wDepth, wH, 0.020, mats.whiteMdf, 0.315, Y0 + wH * 0.5, zStart + 0.010); // North gable
    addBox(wg, wDepth, wH, 0.020, mats.whiteMdf, 0.315, Y0 + wH * 0.5, zStart + wLen - 0.010); // South gable
    addBox(wg, wDepth, wH, 0.020, mats.whiteMdf, 0.315, Y0 + wH * 0.5, zMid); // center partition dividing shaft bay from clothes bay

    // Shallow front utility shelves in front of shaft (X=0.34..0.60, Z=5.820..6.965 — contacts gable, partition & shaft!)
    for (const sy of [0.48, 0.92, 1.38, 1.84]) {
      addBox(wg, 0.26, 0.018, 1.145, mats.whiteMdf, 0.47, Y0 + sy, 6.3925, { cast: false });
    }
    addBox(wg, 0.18, 0.18, 0.32, mats.creamBoucle, 0.47, Y0 + 1.019, 6.08, { cast: false });
    addBox(wg, 0.18, 0.18, 0.32, localMats.slateBlueFabric, 0.47, Y0 + 1.479, 6.66, { cast: false });

    // Full-depth KOMPLEMENT hanging rail & shelves in South bay (Z=6.985..8.130 — contacts partition & South gable!)
    addBox(wg, 0.58, 0.020, 1.145, mats.whiteMdf, 0.315, Y0 + 1.94, 7.5575, { cast: false });
    addBox(wg, 0.58, 0.020, 1.145, mats.whiteMdf, 0.315, Y0 + 0.72, 7.5575, { cast: false });
    const rod = addCyl(wg, 0.011, 0.011, 1.145, 10, mats.brushedNickel, 0.33, Y0 + 1.78, 7.5575, { cast: false });
    rod.rotation.x = Math.PI / 2;
    const gMats = [localMats.slateBlueFabric, mats.creamBoucle, mats.oliveFabric, mats.caramelWoven];
    for (let i = 0; i < 6; i++) {
      const gz = 7.12 + i * 0.16;
      addCyl(wg, 0.003, 0.003, 0.065, 6, mats.brushedNickel, 0.33, Y0 + 1.752, gz, { cast: false });
      addBox(wg, 0.32, 0.014, 0.014, mats.naturalOak, 0.33, Y0 + 1.72, gz, { cast: false });
      addBox(wg, 0.34, 0.56, 0.048, gMats[i % gMats.length], 0.33, Y0 + 1.445, gz, { cast: false });
    }

    // 3) Four FORSAND Greige Shaker Doors facing East (+X at X=0.64) + BAGGANÄS Stainless Pulls
    //    Left pair (Doors 0 & 1 covering the 2-flue pipe shaft!) are INTERACTIVE so users can inspect the concealed pipes!
    const doorW = (wLen - 0.016) / 4; // 0.5835 m
    const doorH = wH - 0.085; // 2.315 m
    const buildWestPaxLeaf = (leafParent, dirSign, pullZ) => {
      const zc = dirSign * doorW * 0.5;
      addBox(leafParent, 0.020, doorH, doorW, mats.greigeMdf, 0, doorH * 0.5, zc);
      // Shaker stiles & rails facing East (+X)
      const st = 0.055;
      addBox(leafParent, 0.005, doorH - 0.01, st, mats.greigeMdf, 0.012, doorH * 0.5, zc - doorW * 0.5 + st * 0.5, { cast: false });
      addBox(leafParent, 0.005, doorH - 0.01, st, mats.greigeMdf, 0.012, doorH * 0.5, zc + doorW * 0.5 - st * 0.5, { cast: false });
      addBox(leafParent, 0.005, st, doorW - st * 2, mats.greigeMdf, 0.012, doorH - st * 0.5, zc, { cast: false });
      addBox(leafParent, 0.005, st, doorW - st * 2, mats.greigeMdf, 0.012, st * 0.5, zc, { cast: false });
      // BAGGANÄS 335 mm stainless bar pull facing East (+X)
      addCyl(leafParent, 0.006, 0.006, 0.335, 10, mats.brushedNickel, 0.036, 1.05, pullZ, { cast: false });
      for (const dy of [-0.145, 0.145]) {
        const stand = addCyl(leafParent, 0.0045, 0.0045, 0.026, 8, mats.brushedNickel, 0.023, 1.05 + dy, pullZ, { cast: false });
        stand.rotation.z = Math.PI / 2;
      }
    };

    // Door 0 (North-most, hinged at Z=5.804, swings East +X -> openVal: +1.48) — reveals 2-flue pipe shaft!
    const d0 = new THREE.Group();
    d0.position.set(xFront, Y0 + 0.075, zStart + 0.004);
    buildWestPaxLeaf(d0, 1, doorW - 0.042);
    wg.add(d0);
    interactives.registerOpenable({
      id: 'kid2_pax_1',
      label: 'Szafa PAX (moduł maskujący komin/rury L) — Pokój Chłopca (2 l.)',
      type: 'hingeY',
      object: d0,
      closedVal: 0,
      openVal: 1.48,
    });

    // Door 1 (Second from North, hinged at Z=6.972, swings East +X -> openVal: -1.48) — reveals 2-flue pipe shaft!
    const d1 = new THREE.Group();
    d1.position.set(xFront, Y0 + 0.075, zStart + doorW * 2 + 0.006);
    buildWestPaxLeaf(d1, -1, -(doorW - 0.042));
    wg.add(d1);
    interactives.registerOpenable({
      id: 'kid2_pax_2',
      label: 'Szafa PAX (moduł maskujący komin/rury P) — Pokój Chłopca (2 l.)',
      type: 'hingeY',
      object: d1,
      closedVal: 0,
      openVal: -1.28,
    });

    // Doors 2 & 3 (South clothes bay, static shaker fronts)
    const d2 = new THREE.Group();
    d2.position.set(xFront, Y0 + 0.075, zStart + doorW * 2 + 0.010);
    buildWestPaxLeaf(d2, 1, doorW - 0.042);
    wg.add(d2);

    const d3 = new THREE.Group();
    d3.position.set(xFront, Y0 + 0.075, zStart + wLen - 0.004);
    buildWestPaxLeaf(d3, -1, -(doorW - 0.042));
    wg.add(d3);
  }

  // === B. Montessori Wooden Floor Bed 200×120 cm (outer 206×126 cm: X=0.06..2.12, Z=4.08..5.34, #209!) ===
  // Low natural-pine Montessori frame at floor level + plush 200×120×16 cm mattress + slatted guard rail with wide climb-in entry!
  // Leaves 36 cm clear to open door_oos_f_sw (X=2.48) and 46 cm niche (Z=5.34..5.80) before West PAX!
  {
    const fb = new THREE.Group();
    fb.name = 'Kid2_Montessori_FloorBed_200x120';
    fb.position.set(1.09, Y0, 4.71); // X=0.06..2.12 (2.06 m), Z=4.08..5.34 (1.26 m)
    g.add(fb);

    const fL = 2.06;
    const fW = 1.26;
    const railH = 0.36;
    const postT = 0.036;

    // Low perimeter floor frame rails (Y = 0.00..0.07)
    addBox(fb, fL, 0.07, 0.030, mats.naturalOak, 0, 0.035, -fW * 0.5 + 0.015); // North
    addBox(fb, fL, 0.07, 0.030, mats.naturalOak, 0, 0.035, fW * 0.5 - 0.015);  // South
    addBox(fb, 0.030, 0.07, fW - 0.06, mats.naturalOak, -fL * 0.5 + 0.015, 0.035, 0); // West
    addBox(fb, 0.030, 0.07, fW - 0.06, mats.naturalOak, fL * 0.5 - 0.015, 0.035, 0);  // East
    // Corner posts + entry post on South rail (wide 92 cm open entry on East half of South rail!)
    for (const [px, pz] of [
      [-fL * 0.5 + 0.018, -fW * 0.5 + 0.018],
      [fL * 0.5 - 0.018, -fW * 0.5 + 0.018],
      [-fL * 0.5 + 0.018, fW * 0.5 - 0.018],
      [fL * 0.5 - 0.018, fW * 0.5 - 0.018],
      [0.06, fW * 0.5 - 0.018], // end post of South guard rail (leaves X_local=0.06..0.99 = 93 cm open climb-in entry!)
    ]) {
      addBox(fb, postT, railH, postT, mats.naturalOak, px, railH * 0.5, pz);
    }
    // Top horizontal guard rails (North full, West full, East full, South West-half only)
    addBox(fb, fL, 0.028, 0.028, mats.naturalOak, 0, railH - 0.014, -fW * 0.5 + 0.018);
    addBox(fb, 0.028, 0.028, fW, mats.naturalOak, -fL * 0.5 + 0.018, railH - 0.014, 0);
    addBox(fb, 0.028, 0.028, fW, mats.naturalOak, fL * 0.5 - 0.018, railH - 0.014, 0);
    addBox(fb, 1.11, 0.028, 0.028, mats.naturalOak, -0.475, railH - 0.014, fW * 0.5 - 0.018);
    // Vertical round Montessori safety spindles (castShadow = false)
    for (let sx = -0.92; sx <= 0.92; sx += 0.105) {
      addCyl(fb, 0.008, 0.008, railH - 0.08, 8, mats.naturalOak, sx, 0.06 + (railH - 0.08) * 0.5, -fW * 0.5 + 0.018, { cast: false });
      if (sx <= 0.00) {
        addCyl(fb, 0.008, 0.008, railH - 0.08, 8, mats.naturalOak, sx, 0.06 + (railH - 0.08) * 0.5, fW * 0.5 - 0.018, { cast: false });
      }
    }
    for (let sz = -0.52; sz <= 0.52; sz += 0.115) {
      addCyl(fb, 0.008, 0.008, railH - 0.08, 8, mats.naturalOak, -fL * 0.5 + 0.018, 0.06 + (railH - 0.08) * 0.5, sz, { cast: false });
      addCyl(fb, 0.008, 0.008, railH - 0.08, 8, mats.naturalOak, fL * 0.5 - 0.018, 0.06 + (railH - 0.08) * 0.5, sz, { cast: false });
    }

    // Thick plush 200×120×16 cm mattress (Y = 0.05..0.21) + layered warm linen duvet & slate-blue throw
    addRoundedSlab(fb, 1.98, 1.18, 0.16, 0.05, mats.ceramicWhite, 0, 0.13, 0);
    addRoundedSlab(fb, 1.44, 1.14, 0.065, 0.05, localMats.warmLinenBed, 0.24, 0.235, 0);
    addRoundedSlab(fb, 0.44, 1.15, 0.036, 0.04, localMats.slateBlueFabric, 0.72, 0.275, 0, { cast: false });
    // Cozy sleeping pillows along West headboard side
    const p1 = addRoundedSlab(fb, 0.16, 0.62, 0.34, 0.07, mats.creamBoucle, -0.78, 0.31, -0.18, { cast: false });
    p1.rotation.z = -0.26;
    const p2 = addRoundedSlab(fb, 0.14, 0.42, 0.28, 0.06, localMats.slateBlueFabric, -0.74, 0.29, 0.26, { cast: false });
    p2.rotation.z = -0.32;
    const p3 = addRoundedSlab(fb, 0.11, 0.34, 0.22, 0.06, mats.oliveFabric, -0.60, 0.27, -0.02, { cast: false });
    p3.rotation.z = -0.36;
  }

  // === C. Compact Low Toddler Bedside Table (36×36×36 cm) in 46 cm Niche before PAX (X=0.08..0.44, Z=5.38..5.74) ===
  buildOakNightstand(g, {
    id: 'kid2_nightstand_drawer',
    label: 'Szuflada stolika nocnego — Pokój Chłopca (2 l.)',
    x: 0.26,
    z: 5.56,
    rotY: Math.PI / 2, // Drawer slides East (+X) into room!
    w: 0.36,
    d: 0.36,
    mats,
    interactives,
  });

  // === D. Sunny South Play Zone: IKEA FLISAT Sensory Table (83×58×48 cm) + 2 Stools under South Window ext_f_s1 ===
  // Positioned directly before future teen 4×230V (F_SKT_26) & 2×RJ45 (F_SKT_27) at Z=8.14!
  buildIkeaFlisatSensoryTable(g, {
    id: 'kid2_sensory_lid',
    label: 'Pokrywa stolika sensorycznego FLISAT — Pokój Chłopca (2 l.)',
    x: 1.38,
    z: 7.62, // X=0.965..1.795, Z=7.33..7.91 (clears open kid2_pax_2 & West PAX X=0.64!)
    rotY: Math.PI, // Front & 2 stools face North (-Z) into room!
    mats,
    localMats,
    interactives,
  });

  // === E. Moi Mili Natural Linen Reading Tipi (Ø96×158 cm) in Sunny South-East Zone (X=1.86..2.82, Z=6.88..7.84) ===
  // Leaves the entire center play rug & NW entry zone 100% open!
  buildLinenTipi(g, {
    x: 2.34,
    z: 7.36,
    openAngle: -2.45, // Opening faces NW toward open center play rug!
    mats,
    localMats,
  });

  // === F. EAST-WALL TODDLER STORAGE (IKEA TROFAST 94×44×52 + IKEA KALLAX 2×2 77×39×77 + 2× FLISAT Book Ledges) ===
  // Relocated onto the newly freed East wall South of door_oos_f_sw (Z=5.45..7.90, 40 cm clear of door Z<=5.15!)
  buildIkeaTrofast(g, {
    name: 'Kid2_TROFAST_94x44x52',
    x: 3.16,
    z: 6.02, // X=2.94..3.38, Z=5.55..6.49
    rotY: -Math.PI / 2, // Bins face West (-X) into room!
    binCols: [mats.whiteMdf, localMats.slateBlueMdf, mats.creamBoucle],
    mats,
    localMats,
    topStyle: 'stacker',
  });

  // IKEA KALLAX 2×2 (77×39×77 cm) right beside TROFAST on East wall (X=2.97..3.36, Z=6.62..7.39)
  const kal = new THREE.Group();
  kal.name = 'Kid2_KALLAX_2x2_77x39x77';
  kal.position.set(3.165, Y0, 7.005);
  g.add(kal);
  const kw = 0.77;
  const kd = 0.39;
  const kh = 0.77;
  addBox(kal, kd, 0.036, kw, mats.naturalOak, 0, kh - 0.018, 0);
  addBox(kal, kd, 0.036, kw, mats.naturalOak, 0, 0.018, 0);
  addBox(kal, kd, kh, 0.036, mats.naturalOak, 0, kh * 0.5, -kw * 0.5 + 0.018);
  addBox(kal, kd, kh, 0.036, mats.naturalOak, 0, kh * 0.5, kw * 0.5 - 0.018);
  addBox(kal, kd - 0.01, 0.018, kw - 0.072, mats.naturalOak, 0, kh * 0.5, 0, { cast: false });
  addBox(kal, kd - 0.01, kh - 0.072, 0.018, mats.naturalOak, 0, kh * 0.5, 0, { cast: false });
  addBox(kal, 0.33, 0.31, 0.32, mats.paperCordBeige, -0.01, 0.191, -0.18, { cast: false });
  addBox(kal, 0.33, 0.31, 0.32, mats.creamBoucle, -0.01, 0.191, 0.18, { cast: false });
  addBookRow(kal, 0.0, 0.395, -0.32, 0.28, 'z', localMats.bookPalette, 6);
  addPottedPlant(kal, 0.0, kh, -0.16, mats.ceramicWhite, mats.oliveMdf, mats.sageMdf, 0.52);
  addBox(kal, 0.12, 0.12, 0.12, localMats.slateBlueFabric, 0.0, kh + 0.06, 0.18, { cast: false });

  // Woven seagrass soft-toy / blanket basket in open SE corner (X=3.08, Z=7.78)
  addCyl(g, 0.19, 0.16, 0.36, 16, mats.paperCordBeige, 3.08, Y0 + 0.18, 7.78, { cast: false });

  // 2× IKEA FLISAT Front-Facing Picture-Book Shelves (70×9×16 cm) on East wall above TROFAST (Y=4.02 & 4.38)
  buildFlisatBookShelf(g, { x: 3.325, y: Y0 + 0.87, z: 6.02, rotY: -Math.PI / 2, mats, bookMats: localMats.bookPalette, seed: 3 });
  buildFlisatBookShelf(g, { x: 3.325, y: Y0 + 1.23, z: 6.02, rotY: -Math.PI / 2, mats, bookMats: localMats.bookPalette, seed: 7 });

  // Framed Nordic art prints on East wall cleanly above upper FLISAT shelf & KALLAX (zero overlap!)
  addFramedArt(g, 0.44, 0.54, mats.naturalOak, createFramedArtMaterial('kid2'), 3.365, Y0 + 1.88, 6.02, -Math.PI / 2);
  addFramedArt(g, 0.38, 0.46, mats.naturalOak, createFramedArtMaterial('kid1'), 3.365, Y0 + 1.84, 7.00, -Math.PI / 2);
  // Oak peg rail on East wall above SE basket (X=3.365, Z=7.55..7.97 — 100% clear of 200×120 NW bed & door!)
  addBox(g, 0.018, 0.065, 0.42, mats.naturalOak, 3.368, Y0 + 1.24, 7.76, { cast: false });
  for (let p = 0; p < 4; p++) {
    addCyl(g, 0.011, 0.011, 0.055, 10, mats.naturalOak, 3.342, Y0 + 1.24, 7.61 + p * 0.10, { cast: false }).rotation.z = Math.PI / 2;
  }

  // === G. Ceiling-Mounted Sheer + Linen Curtains framing ext_f_w2 (X=0, Z=4.90..5.80) & ext_f_s1 (Z=8.15, X=0.65..2.15) ===
  // West window ext_f_w2 (slim sheer tucked cleanly at X=0.04 behind NW bed & bedside table!)
  addBox(g, 0.036, 0.016, 0.90, mats.whiteMdf, 0.045, Y_CEIL - 0.008, 5.35, { cast: false });
  const wSheer = createPleatedCurtain(0.88, 2.565, 0.020, 6, mats.curtainSheer);
  wSheer.rotation.y = Math.PI / 2;
  wSheer.position.set(0.035, Y0 + 0.02, 5.34);
  g.add(wSheer);

  // South window ext_f_s1 (starting cleanly East of West wardrobe X=0.65, clearing oak sill & sFlankE!)
  addBox(g, 1.78, 0.016, 0.036, mats.whiteMdf, 1.56, Y_CEIL - 0.008, 8.08, { cast: false });
  const sSheer = createPleatedCurtain(1.42, 2.565, 0.024, 9, mats.curtainSheer);
  sSheer.position.set(1.38, Y0 + 0.02, 8.085);
  g.add(sSheer);
  const sFlankE = createPleatedCurtain(0.32, 2.565, 0.048, 3, mats.curtainBeige);
  sFlankE.position.set(2.26, Y0 + 0.02, 8.08);
  g.add(sFlankE);
}

// ---------- Module Export ----------

export function buildOfficeAndKidsRooms({ mats, interactives }) {
  const group = new THREE.Group();
  group.name = 'OfficeAndKidsRooms';

  // Lightweight local pe es studio accent materials (zero transmission, calibrated to ACES Filmic)
  const localMats = {
    charcoalFelt: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.94, metalness: 0 }),
    chairMesh: new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.84, metalness: 0.04 }),
    terracottaFabric: new THREE.MeshStandardMaterial({ color: 0xb77459, roughness: 0.90, metalness: 0 }),
    terracottaAccent: new THREE.MeshStandardMaterial({ color: 0xb4694c, roughness: 0.65, metalness: 0.02 }),
    slateBlueFabric: new THREE.MeshStandardMaterial({ color: 0x6f8394, roughness: 0.89, metalness: 0 }),
    slateBlueMdf: new THREE.MeshStandardMaterial({ color: 0x768998, roughness: 0.56, metalness: 0.02 }),
    warmLinenBed: new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.92, metalness: 0 }),
    ledGreen: new THREE.MeshStandardMaterial({ color: 0x45d477, emissive: 0x2bbf5e, emissiveIntensity: 1.2, roughness: 0.4 }),
    bookPalette: [
      mats.creamBoucle,
      mats.sageMdf,
      mats.greigeMdf,
      new THREE.MeshStandardMaterial({ color: 0xb5755a, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x6f8292, roughness: 0.82 }),
      mats.oliveMdf,
      mats.wallWhite,
    ],
  };

  buildGabinet(group, { mats, interactives, localMats });
  buildPokojDziecka1(group, { mats, interactives, localMats });
  buildPokojDziecka2(group, { mats, interactives, localMats });

  return group;
}

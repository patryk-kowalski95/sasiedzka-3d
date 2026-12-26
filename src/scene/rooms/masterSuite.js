import * as THREE from 'three';
import { LEVELS, cm } from '../../data/blueprint.js';

const Y0 = LEVELS.PIETRO_FFL; // 3.15
const Y_CEIL = LEVELS.PIETRO_CEIL; // 5.75
const CLEAR_H = LEVELS.PIETRO_CLEAR_H; // 2.60

// ---------- Geometry & Texture Helpers ----------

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

// World-space proportional UV remapper so wallpaperLinen weave density matches across all boxes & ExtrudeGeometry walls
function applyWorldUVs(geom, tileSize = 1.2, cx = 0, cy = 0, cz = 0) {
  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const uv = geom.attributes.uv;
  if (!pos || !norm || !uv) return geom;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wy = cy + pos.getY(i);
    const wz = cz + pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let u, v;
    if (nx > 0.5) {
      u = wz / tileSize;
      v = wy / tileSize;
    } else if (ny > 0.5) {
      u = wx / tileSize;
      v = wz / tileSize;
    } else {
      u = wx / tileSize;
      v = wy / tileSize;
    }
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geom;
}

function addWallpaperBox(parent, w, h, d, mat, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  applyWorldUVs(geo, 1.2, x, y, z);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createPleatedCurtain(width, height, depth, folds, mat) {
  const shape = new THREE.Shape();
  const steps = Math.max(16, folds * 10);
  const thick = 0.008;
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
  applyWorldUVs(geo, 0.85, 0, 0, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

// Procedural slubbed oatmeal linen curtain material (natural woven texture, soft translucent feel)
function createOatmealLinenMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xdfd7c8, roughness: 0.92, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e0d8ca';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven linen warp/weft & organic horizontal slubs
  for (let y = 0; y < 256; y += 2) {
    const shade = ((y * 37) % 19) - 9;
    ctx.fillStyle = shade > 0 ? `rgba(255,250,242,${0.04 + shade * 0.006})` : `rgba(145,132,115,${0.04 + (-shade) * 0.007})`;
    ctx.fillRect(0, y, 256, 1.2);
  }
  for (let x = 0; x < 256; x += 3) {
    const shade = ((x * 53) % 17) - 8;
    ctx.fillStyle = shade > 0 ? 'rgba(250,244,234,0.06)' : 'rgba(138,125,108,0.07)';
    ctx.fillRect(x, 0, 1.2, 256);
  }
  // Organic thicker linen slub threads
  for (let i = 0; i < 42; i++) {
    const sy = (i * 47 + 13) % 256;
    const sx = (i * 89) % 210;
    const sw = 24 + (i * 19) % 52;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(168,154,136,0.16)' : 'rgba(248,243,235,0.18)';
    ctx.fillRect(sx, sy, sw, 1.8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
}

// Procedural Orla flat woven sandy-oatmeal rug with subtle tonal scalloped wave border printed inside
function createOrlaRugMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xd2c6b0, roughness: 0.96, metalness: 0 });
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Warm sandy-oatmeal woven base (#d2c6b0)
  ctx.fillStyle = '#d2c6b0';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle tonal woven canvas grain
  for (let y = 0; y < 384; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(166,150,126,0.11)' : 'rgba(242,235,222,0.09)';
    ctx.fillRect(0, y, 512, 1.5);
  }
  for (let x = 0; x < 512; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(155,140,118,0.08)' : 'rgba(245,238,225,0.06)';
    ctx.fillRect(x, 0, 1.5, 384);
  }

  // Printed subtle tonal scalloped wave border (#bcae94) inset cleanly inside the rectangular rug
  ctx.strokeStyle = '#bcae94';
  ctx.fillStyle = '#c5b79e';
  ctx.lineWidth = 7;
  const pad = 26;
  const drawWaveEdge = (x0, y0, x1, y1, count, amp, nx, ny) => {
    ctx.beginPath();
    const steps = count * 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wave = Math.sin(t * count * Math.PI * 2) * amp;
      const px = x0 + (x1 - x0) * t + nx * wave;
      const py = y0 + (y1 - y0) * t + ny * wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  // Soft inner border band + scalloped wave motif
  ctx.strokeStyle = 'rgba(188, 174, 148, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 512 - 24, 384 - 24);
  ctx.strokeStyle = '#bcae94';
  ctx.lineWidth = 6.5;
  drawWaveEdge(pad, pad, 512 - pad, pad, 12, 6.5, 0, 1);
  drawWaveEdge(pad, 384 - pad, 512 - pad, 384 - pad, 12, 6.5, 0, -1);
  drawWaveEdge(pad, pad, pad, 384 - pad, 9, 6.5, 1, 0);
  drawWaveEdge(512 - pad, pad, 512 - pad, 384 - pad, 9, 6.5, -1, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96, metalness: 0 });
}

// Repainted figurative canvas matching sypialniamaster2.jpg (seated woman in cream striped shirt & rust-brown trousers in warm beige armchair)
function createFigurativeCanvasMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.85 });
  }
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 540;
  const ctx = c.getContext('2d');

  // Warm plaster-ivory & soft sand canvas background
  const bg = ctx.createLinearGradient(0, 0, 0, 540);
  bg.addColorStop(0, '#eee7da');
  bg.addColorStop(0.65, '#e7dfd0');
  bg.addColorStop(1, '#dfd5c3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 360, 540);

  // Subtle floor plane shadow
  ctx.fillStyle = '#d3c7b4';
  ctx.fillRect(0, 410, 360, 130);

  // Warm beige sculptural lounge armchair behind figure
  ctx.fillStyle = '#cbbca6';
  ctx.beginPath();
  ctx.roundRect(58, 196, 244, 232, [46, 46, 22, 22]);
  ctx.fill();
  // Armchair inner seat cushion & curved side arms
  ctx.fillStyle = '#d9ccb8';
  ctx.beginPath();
  ctx.roundRect(78, 250, 204, 152, 26);
  ctx.fill();
  ctx.fillStyle = '#bea98e';
  ctx.beginPath();
  ctx.roundRect(50, 262, 48, 155, 22);
  ctx.roundRect(262, 262, 48, 155, 22);
  ctx.fill();
  // Short dark walnut chair legs
  ctx.fillStyle = '#5a4636';
  ctx.fillRect(76, 422, 16, 46);
  ctx.fillRect(268, 422, 16, 46);

  // Seated woman — rust-brown relaxed wide-leg trousers
  ctx.fillStyle = '#9a4f33';
  ctx.beginPath();
  ctx.moveTo(132, 312);
  ctx.quadraticCurveTo(180, 300, 232, 316);
  ctx.bezierCurveTo(256, 368, 252, 430, 220, 464);
  ctx.lineTo(182, 458);
  ctx.bezierCurveTo(192, 412, 188, 376, 174, 362);
  ctx.bezierCurveTo(156, 392, 146, 434, 152, 468);
  ctx.lineTo(112, 464);
  ctx.bezierCurveTo(108, 410, 114, 355, 132, 312);
  ctx.closePath();
  ctx.fill();
  // Subtle rust shadow folds on trousers
  ctx.strokeStyle = '#733720';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(174, 358);
  ctx.quadraticCurveTo(205, 386, 206, 456);
  ctx.moveTo(146, 356);
  ctx.quadraticCurveTo(135, 404, 138, 462);
  ctx.stroke();

  // Cream relaxed shirt with warm terracotta/taupe horizontal stripes
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(144, 184);
  ctx.quadraticCurveTo(180, 176, 214, 188);
  ctx.bezierCurveTo(238, 215, 242, 272, 230, 320);
  ctx.lineTo(128, 320);
  ctx.bezierCurveTo(118, 274, 122, 216, 144, 184);
  ctx.closePath();
  ctx.fillStyle = '#f2ece0';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = '#9b836b';
  ctx.lineWidth = 4.2;
  for (let sy = 196; sy <= 314; sy += 15) {
    ctx.beginPath();
    ctx.moveTo(114, sy);
    ctx.quadraticCurveTo(180, sy + 5, 248, sy - 2);
    ctx.stroke();
  }
  ctx.restore();

  // Neck, serene tilted head & dark espresso swept hair
  ctx.fillStyle = '#dcb99b';
  ctx.fillRect(168, 162, 22, 24);
  ctx.beginPath();
  ctx.ellipse(180, 136, 26, 33, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Dark warm brown painterly hair silhouette
  ctx.fillStyle = '#3c2e26';
  ctx.beginPath();
  ctx.ellipse(178, 118, 30, 24, -0.1, Math.PI * 0.9, Math.PI * 2.15);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(152, 138, 14, 0, Math.PI * 2);
  ctx.fill();

  // Expressive warm charcoal contour linework
  ctx.strokeStyle = 'rgba(48, 38, 32, 0.72)';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(144, 186);
  ctx.bezierCurveTo(116, 218, 108, 266, 126, 316);
  ctx.moveTo(214, 188);
  ctx.bezierCurveTo(242, 222, 244, 272, 228, 318);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.02 });
}

// Brighter veined green marble (#5c7354) with warm terracotta-russet + cream mineral veins (roughness 0.14, garderobamaster1)
function createGreenMarbleMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0x5c7354, roughness: 0.14, metalness: 0.04 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#5c7354');
  grad.addColorStop(0.45, '#68805f');
  grad.addColorStop(0.78, '#4e6547');
  grad.addColorStop(1, '#607858');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Soft mineral variation patches
  ctx.fillStyle = 'rgba(42, 58, 38, 0.22)';
  ctx.beginPath();
  ctx.ellipse(84, 150, 78, 105, 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(164, 96, 66, 0.16)';
  ctx.beginPath();
  ctx.ellipse(175, 345, 72, 95, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Warm terracotta-russet + cream mineral veins
  ctx.lineCap = 'round';
  const veins = [
    { pts: [[16, 0], [84, 118], [148, 236], [218, 368], [248, 512]], w: 3.4, col: 'rgba(242, 238, 226, 0.60)' },
    { pts: [[24, 12], [90, 128], [156, 246], [224, 378], [252, 512]], w: 2.2, col: 'rgba(176, 94, 62, 0.56)' },
    { pts: [[172, 0], [128, 146], [92, 294], [48, 424], [18, 512]], w: 2.6, col: 'rgba(166, 86, 56, 0.52)' },
    { pts: [[0, 210], [88, 246], [178, 296], [256, 332]], w: 2.0, col: 'rgba(244, 240, 230, 0.55)' },
    { pts: [[224, 58], [164, 178], [192, 314], [116, 482]], w: 1.6, col: 'rgba(148, 76, 48, 0.44)' },
  ];
  for (const v of veins) {
    ctx.strokeStyle = v.col;
    ctx.lineWidth = v.w;
    ctx.beginPath();
    ctx.moveTo(v.pts[0][0], v.pts[0][1]);
    for (let i = 1; i < v.pts.length; i++) {
      ctx.lineTo(v.pts[i][0], v.pts[i][1]);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.14, metalness: 0.04 });
}

function addHalfPillHandle(parent, x, y, z, facingAxis, side, mat) {
  // Exact CSV flush-mounted flat D-shaped / half-pill veined green marble slab pull (H = 32 cm, r = 3.6 cm -> 7.2 cm paired width!)
  const hGrp = new THREE.Group();
  hGrp.position.set(x, y, z);
  if (facingAxis === '+x') hGrp.rotation.y = Math.PI / 2;
  else if (facingAxis === '-x') hGrp.rotation.y = -Math.PI / 2;
  else if (facingAxis === '-z') hGrp.rotation.y = Math.PI;
  const r = 0.036;
  const halfStraight = 0.124; // total H = 2 * (0.124 + 0.036) = 0.320 m
  const s = new THREE.Shape();
  if (side === 'right') {
    s.moveTo(0, -halfStraight - r);
    s.absarc(0, -halfStraight, r, -Math.PI * 0.5, 0, false);
    s.lineTo(r, halfStraight);
    s.absarc(0, halfStraight, r, 0, Math.PI * 0.5, false);
    s.lineTo(0, -halfStraight - r);
  } else {
    s.moveTo(0, halfStraight + r);
    s.absarc(0, halfStraight, r, Math.PI * 0.5, Math.PI, false);
    s.lineTo(-r, -halfStraight);
    s.absarc(0, -halfStraight, r, Math.PI, Math.PI * 1.5, false);
    s.lineTo(0, halfStraight + r);
  }
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.0018,
    bevelSegments: 2,
    curveSegments: 18,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  hGrp.add(mesh);
  parent.add(hGrp);
}

// ---------- 1. ANTRESOLA / KORYTARZ PIĘTRO (X = 5.55..12.40, Z = 2.80..4.05) ----------

function buildAntresola(root, { mats }) {
  const g = new THREE.Group();
  g.name = 'AntresolaCorridor';
  root.add(g);

  // Pure warm-white gallery walls (green cladding REMOVED!) with crisp 8 cm white MDF skirting boards
  // Exact doorway cutouts matching shellAndStairs.js: [6.30..7.20], [8.98..9.88], [11.30..12.20]
  const southSolids = [
    [5.55, 6.30],
    [7.20, 8.98],
    [9.88, 11.30],
    [12.20, 12.40],
  ];
  for (const [x0, x1] of southSolids) {
    const w = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    addBox(g, w, 0.10, 0.014, mats.whiteMdf, cx, Y0 + 0.05, 4.038, { cast: false });
  }
  // East gallery end wall white MDF skirting (X = 12.388, Z = 2.80..4.05)
  addBox(g, 0.014, 0.10, 1.25, mats.whiteMdf, 12.388, Y0 + 0.05, 3.425, { cast: false });

  // --- East Gallery End (X = 12.298, Z = 3.42): Slim Burgundy 3-Slab Console flush to East wall X = 12.40 ---
  const cons = new THREE.Group();
  cons.name = 'GalleryBurgundyConsole';
  cons.position.set(12.298, Y0, 3.42);
  g.add(cons);

  // Flush thin 1.8 cm burgundy console top plate (80x20x1.8 cm at Y_rel = 0.882..0.900) with softly rounded front corners
  const cTopShape = new THREE.Shape();
  const cTr = 0.036;
  cTopShape.moveTo(0.10, -0.40);
  cTopShape.lineTo(-0.10 + cTr, -0.40);
  cTopShape.quadraticCurveTo(-0.10, -0.40, -0.10, -0.40 + cTr);
  cTopShape.lineTo(-0.10, 0.40 - cTr);
  cTopShape.quadraticCurveTo(-0.10, 0.40, -0.10 + cTr, 0.40);
  cTopShape.lineTo(0.10, 0.40);
  cTopShape.closePath();
  const cTopGeo = new THREE.ExtrudeGeometry(cTopShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 16,
  });
  cTopGeo.rotateX(Math.PI / 2);
  const cTopMesh = new THREE.Mesh(cTopGeo, mats.burgundyLacquer);
  cTopMesh.position.y = 0.898; // top surface flush at Y_rel = 0.900, thickness = 0.018 m
  cTopMesh.castShadow = true;
  cTopMesh.receiveShadow = true;
  cons.add(cTopMesh);

  // Three slim rounded-bottom vertical burgundy slab legs (R = 0.10 m -> 20 cm wide along Z, slim depth = 0.035 m along X, H = 88.2 cm)
  const slabR = 0.10;
  const slabH = 0.882;
  const slabLegShape = new THREE.Shape();
  slabLegShape.moveTo(-slabR, slabR);
  slabLegShape.absarc(0, slabR, slabR, Math.PI, Math.PI * 2, false);
  slabLegShape.lineTo(slabR, slabH);
  slabLegShape.lineTo(-slabR, slabH);
  slabLegShape.closePath();
  const slabLegGeo = new THREE.ExtrudeGeometry(slabLegShape, {
    depth: 0.031,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 24,
  });
  slabLegGeo.rotateY(-Math.PI / 2); // shape X (width) -> +Z, shape Y (height) -> +Y, extrude depth -> -X (total depth 0.035 m)
  for (const lz of [-0.28, 0.0, 0.28]) {
    const leg = new THREE.Mesh(slabLegGeo, mats.burgundyLacquer);
    leg.position.set(0.0175, 0.002, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    cons.add(leg);
  }
  // Concealed slim rear mounting cleat under top (flush to East wall X = 12.40)
  addBox(cons, 0.022, 0.028, 0.72, mats.burgundyLacquer, 0.091, 0.866, 0);

  // White ceramic planter + fuller lush trailing leafy green plant on East console (nudged -1.5 cm from East wall so leaves stay <= X=12.397)
  const planter = new THREE.Group();
  planter.position.set(-0.015, 0.90, -0.22);
  cons.add(planter);
  addCyl(planter, 0.072, 0.058, 0.155, 18, mats.ceramicWhite, 0, 0.0775, 0);
  addCyl(planter, 0.064, 0.064, 0.012, 14, mats.darkOak, 0, 0.150, 0, { cast: false });
  const leafAngles = [
    [0.0, 0.29, 0.0, 0.15, 0.2],
    [-0.055, 0.25, 0.035, -0.5, 0.6],
    [0.055, 0.26, -0.035, 0.5, -0.4],
    [-0.045, 0.21, -0.05, -0.4, -0.6],
    [0.045, 0.22, 0.05, 0.4, 0.6],
    [0.0, 0.35, -0.02, 0.1, -0.3],
    [-0.07, 0.21, 0.01, -0.6, 0.85],
    [0.02, 0.30, 0.055, 0.35, 0.25],
    [-0.03, 0.31, -0.045, -0.3, -0.55],
    [0.06, 0.20, 0.02, 0.55, 0.5],
    [-0.02, 0.24, 0.07, -0.2, 0.7],
    [-0.065, 0.28, -0.025, -0.45, -0.45],
  ];
  for (let li = 0; li < leafAngles.length; li++) {
    const [lx, ly, lz, rx, rz] = leafAngles[li];
    const matLeaf = li % 3 === 0 ? mats.sageMdf : mats.oliveMdf;
    const stem = addCyl(planter, 0.0038, 0.0046, ly - 0.11, 6, mats.oliveMdf, lx * 0.5, 0.12 + (ly - 0.11) * 0.5, lz * 0.5, { cast: false });
    stem.rotation.set(rx * 0.4, 0, rz * 0.4);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), matLeaf);
    leaf.scale.set(0.78, 1.38, 0.22);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.set(rx, rz * 1.2, rz);
    leaf.castShadow = true;
    planter.add(leaf);
  }
  // 3 graceful trailing vines cascading gently over the front (-X) & side of the console
  const cVines = [
    [[-0.04, 0.15, 0.03], [-0.095, 0.10, 0.055], [-0.118, -0.02, 0.07], [-0.124, -0.16, 0.08]],
    [[-0.05, 0.15, -0.03], [-0.105, 0.08, -0.055], [-0.122, -0.06, -0.065], [-0.116, -0.20, -0.075]],
    [[-0.02, 0.15, -0.05], [-0.06, 0.09, -0.105], [-0.08, -0.04, -0.135], [-0.085, -0.15, -0.15]],
  ];
  for (const vp of cVines) {
    const vc = new THREE.CatmullRomCurve3(vp.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    planter.add(new THREE.Mesh(new THREE.TubeGeometry(vc, 12, 0.0032, 6, false), mats.oliveMdf));
    for (let k = 1; k <= 5; k++) {
      const pt = vc.getPoint(k / 5.2);
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), k % 2 === 0 ? mats.sageMdf : mats.oliveMdf);
      lf.scale.set(0.72, 1.28, 0.28);
      lf.position.copy(pt);
      lf.rotation.set(0.3, k * 0.8, 0.35);
      planter.add(lf);
    }
  }
  // Small sculptural catch-all dish
  addCyl(cons, 0.075, 0.055, 0.028, 18, mats.countertopCream, -0.01, 0.914, 0.22);

  // --- Split 2-Piece Asymmetric Backlit Mirror above console (flush on East wall X = 12.40, Y = 4.70, Z = 3.42) ---
  // Left/North exact asymmetric half-arch D-cut clear mirror (straight vertical right edge) meeting right/South deep smoked-black semicircle + clean single perimeter LED halo
  const mirGrp = new THREE.Group();
  mirGrp.position.set(12.40, 4.70, 3.42);
  g.add(mirGrp);

  const smokedMirrorMat = new THREE.MeshStandardMaterial({
    color: 0x1b1918,
    roughness: 0.05,
    metalness: 0.90,
  });
  const haloLedMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    emissive: 0xfff0d6,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });

  // Asymmetric half-arch D-cut mirror shape (straight vertical right edge at u = 0, arching leftward -u toward North/-Z)
  const makeHalfArchDCutShape = (w, h) => {
    const r = Math.min(w, h * 0.46);
    const halfH = h * 0.5;
    const s = new THREE.Shape();
    s.moveTo(0, -halfH);
    s.lineTo(0, halfH); // crisp straight vertical right edge meeting smoked semicircle!
    s.absarc(0, halfH - r, r, Math.PI * 0.5, Math.PI, false);
    s.lineTo(-r, -halfH + r);
    s.absarc(0, -halfH + r, r, Math.PI, Math.PI * 1.5, false);
    s.closePath();
    return s;
  };

  // Right/South semicircular disc shape (straight vertical left edge at u = 0, semicircle curving +u toward South/+Z)
  const makeSemiDiscShape = (r) => {
    const s = new THREE.Shape();
    s.moveTo(0, -r);
    s.absarc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    s.closePath();
    return s;
  };

  const seamZ = 0.06; // vertical meeting seam between D-cut clear mirror & smoked semicircular disc
  // 1) Clean single perimeter LED halo behind BOTH pieces, back flush at X = 12.400 (zero floating gap!)
  const dHaloGeo = new THREE.ExtrudeGeometry(makeHalfArchDCutShape(0.49, 1.19), { depth: 0.005, bevelEnabled: false, curveSegments: 32 });
  const dHalo = new THREE.Mesh(dHaloGeo, haloLedMat);
  dHalo.rotation.y = -Math.PI / 2;
  dHalo.position.set(0.0, 0.02, seamZ + 0.008);
  mirGrp.add(dHalo);

  const semiHaloGeo = new THREE.ExtrudeGeometry(makeSemiDiscShape(0.365), { depth: 0.005, bevelEnabled: false, curveSegments: 32 });
  const semiHalo = new THREE.Mesh(semiHaloGeo, haloLedMat);
  semiHalo.rotation.y = -Math.PI / 2;
  semiHalo.position.set(0.0, -0.07, seamZ - 0.004);
  mirGrp.add(semiHalo);

  // 2) Offset right/South deep smoked-black semicircular disc (R = 0.35 m) meeting vertical seam cleanly
  const semiMirGeo = new THREE.ExtrudeGeometry(makeSemiDiscShape(0.35), { depth: 0.007, bevelEnabled: false, curveSegments: 32 });
  const semiMir = new THREE.Mesh(semiMirGeo, smokedMirrorMat);
  semiMir.rotation.y = -Math.PI / 2;
  semiMir.position.set(-0.006, -0.07, seamZ + 0.004);
  semiMir.castShadow = true;
  mirGrp.add(semiMir);

  // 3) Tall left/North asymmetric half-arch D-cut clear mirror (W = 0.47 m, H = 1.16 m) with straight vertical right edge at seamZ!
  const tallMirGeo = new THREE.ExtrudeGeometry(makeHalfArchDCutShape(0.47, 1.16), { depth: 0.008, bevelEnabled: false, curveSegments: 32 });
  const tallMir = new THREE.Mesh(tallMirGeo, mats.mirror);
  tallMir.rotation.y = -Math.PI / 2;
  tallMir.position.set(-0.013, 0.02, seamZ);
  tallMir.castShadow = true;
  mirGrp.add(tallMir);
}

// ---------- 2. SYPIALNIA MASTER (X = 11.10..15.15, Z = 4.59..8.15) ----------

function buildSypialniaMaster(root, { mats, interactives }) {
  const g = new THREE.Group();
  g.name = 'SypialniaMaster';
  root.add(g);

  const smokedOak = mats.mediumSmokedOak || mats.darkOak;

  // === A. Woven Beige Linen Wallpaper cladding interior walls with uniform world-space UVs (full 260 cm height into hollow pelmet cove) ===
  // East wall (X = 15.144): window ext_f_e3 is Z = 4.87..6.37 (Y = 3.15..5.50)
  addWallpaperBox(g, 0.008, CLEAR_H, 0.28, mats.wallpaperLinen, 15.144, Y0 + CLEAR_H * 0.5, 4.73); // Z = 4.59..4.87
  addWallpaperBox(g, 0.008, CLEAR_H, 1.78, mats.wallpaperLinen, 15.144, Y0 + CLEAR_H * 0.5, 7.26); // Z = 6.37..8.15
  addWallpaperBox(g, 0.008, 0.25, 1.50, mats.wallpaperLinen, 15.144, 5.625, 5.62); // above East window (Y = 5.50..5.75)

  // West wall (X = 11.106): exact 80 cm Master Bath doorway cutout Z = 7.10..7.90 (Y = 3.15..5.25)
  addWallpaperBox(g, 0.008, CLEAR_H, 2.93, mats.wallpaperLinen, 11.106, Y0 + CLEAR_H * 0.5, 5.635); // Z = 4.17..7.10
  addWallpaperBox(g, 0.008, CLEAR_H, 0.25, mats.wallpaperLinen, 11.106, Y0 + CLEAR_H * 0.5, 8.025); // Z = 7.90..8.15
  addWallpaperBox(g, 0.008, 0.50, 0.80, mats.wallpaperLinen, 11.106, Y_CEIL - 0.25, 7.50); // header over bath door (Y = 5.25..5.75)

  // South wall below window ext_f_s6 (X = 11.10..12.00, Y = 3.15..4.00) & above window (Y = 5.50..5.75)
  addWallpaperBox(g, 0.90, 0.85, 0.008, mats.wallpaperLinen, 11.55, Y0 + 0.425, 8.144);
  addWallpaperBox(g, 0.90, 0.25, 0.008, mats.wallpaperLinen, 11.55, 5.625, 8.144);

  // North wall (Z = 4.591..4.595, X = 12.40..15.15) with crisp semicircular arched cutout + uniform world-space UVs!
  const northShape = new THREE.Shape();
  northShape.moveTo(12.40, 0);
  northShape.lineTo(14.095, 0);
  northShape.lineTo(14.095, 1.65);
  northShape.absarc(14.55, 1.65, 0.455, Math.PI, 0, true);
  northShape.lineTo(15.005, 0);
  northShape.lineTo(15.15, 0);
  northShape.lineTo(15.15, CLEAR_H);
  northShape.lineTo(12.40, CLEAR_H);
  northShape.closePath();

  const northWallGeo = new THREE.ExtrudeGeometry(northShape, { depth: 0.004, bevelEnabled: false, curveSegments: 28 });
  applyWorldUVs(northWallGeo, 1.2, 0, Y0, 4.591);
  const northWallpaper = new THREE.Mesh(northWallGeo, mats.wallpaperLinen);
  northWallpaper.position.set(0, Y0, 4.591);
  northWallpaper.receiveShadow = true;
  g.add(northWallpaper);

  // 10 cm crisp white skirting boards (mats.whiteMdf) along wallpapered bedroom walls
  addBox(g, 0.014, 0.10, 0.28, mats.whiteMdf, 15.134, Y0 + 0.05, 4.73, { cast: false });
  addBox(g, 0.014, 0.10, 1.762, mats.whiteMdf, 15.134, Y0 + 0.05, 7.251, { cast: false });
  addBox(g, 0.014, 0.10, 2.93, mats.whiteMdf, 11.116, Y0 + 0.05, 5.635, { cast: false }); // full West wall Z = 4.17..7.10
  addBox(g, 0.014, 0.10, 0.25, mats.whiteMdf, 11.116, Y0 + 0.05, 8.025, { cast: false }); // Z = 7.90..8.15
  addBox(g, 0.90, 0.10, 0.014, mats.whiteMdf, 11.55, Y0 + 0.05, 8.134, { cast: false });
  addBox(g, 1.695, 0.10, 0.014, mats.whiteMdf, 13.2475, Y0 + 0.05, 4.602, { cast: false });
  addBox(g, 0.145, 0.10, 0.014, mats.whiteMdf, 15.0775, Y0 + 0.05, 4.602, { cast: false });

  // Entry neck (X = 11.10..12.40): North wall Z = 4.17 cut cleanly around door_syp_master (X = 11.30..12.20, Y = 3.15..5.25)
  // + East wall X = 12.40 (Z = 4.17..4.59) — linen wallpaper + 10 cm white skirting on solid piers only!
  addWallpaperBox(g, 0.20, CLEAR_H, 0.008, mats.wallpaperLinen, 11.20, Y0 + CLEAR_H * 0.5, 4.174);   // West pier X = 11.10..11.30
  addWallpaperBox(g, 0.20, CLEAR_H, 0.008, mats.wallpaperLinen, 12.30, Y0 + CLEAR_H * 0.5, 4.174);   // East pier X = 12.20..12.40
  addWallpaperBox(g, 0.90, 0.50, 0.008, mats.wallpaperLinen, 11.75, Y_CEIL - 0.25, 4.174);           // Header above door Y = 5.25..5.75
  addWallpaperBox(g, 0.008, CLEAR_H, 0.42, mats.wallpaperLinen, 12.396, Y0 + CLEAR_H * 0.5, 4.38);   // East neck wall Z = 4.17..4.59
  addBox(g, 0.19, 0.10, 0.014, mats.whiteMdf, 11.195, Y0 + 0.05, 4.184, { cast: false });            // Skirting West pier
  addBox(g, 0.19, 0.10, 0.014, mats.whiteMdf, 12.305, Y0 + 0.05, 4.184, { cast: false });            // Skirting East pier
  addBox(g, 0.014, 0.10, 0.399, mats.whiteMdf, 12.386, Y0 + 0.05, 4.3905, { cast: false });          // Skirting East neck wall

  // === B. South Headboard Feature Wall (STOLARKA Arkusz 52: X = 12.00..15.15, Z = 8.132..8.150, 18 mm thick, full 260 cm height!) ===
  // Exact 5-panel split: 68 | 60 | 60 | 60 | 68 cm (seams at X = 12.68, 13.28, 13.88, 14.48)
  // 3 recessed linen bays centered in the 3×60 cm panels: 44 cm wide (8 cm stiles), 234 cm tall (Y_rel = 0.08..2.42), all 4 corners R40!
  const bayBot = 0.08;
  const bayTop = 2.42;
  const bayR = 0.04;
  const bayRanges = [
    [12.76, 13.20], // centered in 12.68..13.28
    [13.36, 13.80], // centered in 13.28..13.88
    [13.96, 14.40], // centered in 13.88..14.48
  ];

  // Recessed woven-linen backing behind each of the 3 bays (Z = 8.145..8.149, cleanly recessed 13 mm behind 8.132, zero Z-fighting with wall 8.150!)
  const hbBackingGrp = new THREE.Group();
  hbBackingGrp.name = 'MasterHeadboardLinenBays';
  g.add(hbBackingGrp);
  for (const [bx0, bx1] of bayRanges) {
    const bw = (bx1 - bx0) + 0.008;
    const bh = (bayTop - bayBot) + 0.008;
    addWallpaperBox(hbBackingGrp, bw, bh, 0.004, mats.wallpaperLinen, (bx0 + bx1) * 0.5, Y0 + (bayBot + bayTop) * 0.5, 8.147);
  }

  const hbShape = new THREE.Shape();
  hbShape.moveTo(12.00, 0);
  hbShape.lineTo(15.15, 0);
  hbShape.lineTo(15.15, CLEAR_H);
  hbShape.lineTo(12.00, CLEAR_H);
  hbShape.closePath();

  const addRecessedBay = (x0, x1, r = bayR) => {
    const hole = new THREE.Path();
    hole.moveTo(x0 + r, bayBot);
    hole.lineTo(x1 - r, bayBot);
    hole.absarc(x1 - r, bayBot + r, r, -Math.PI * 0.5, 0, false);
    hole.lineTo(x1, bayTop - r);
    hole.absarc(x1 - r, bayTop - r, r, 0, Math.PI * 0.5, false);
    hole.lineTo(x0 + r, bayTop);
    hole.absarc(x0 + r, bayTop - r, r, Math.PI * 0.5, Math.PI, false);
    hole.lineTo(x0, bayBot + r);
    hole.absarc(x0 + r, bayBot + r, r, Math.PI, Math.PI * 1.5, false);
    hole.closePath();
    hbShape.holes.push(hole);
  };
  for (const [bx0, bx1] of bayRanges) {
    addRecessedBay(bx0, bx1, bayR);
  }

  const hbGeo = new THREE.ExtrudeGeometry(hbShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 20,
  });
  const hbPanel = new THREE.Mesh(hbGeo, smokedOak);
  hbPanel.name = 'MasterHeadboardCladding';
  hbPanel.position.set(0, Y0, 8.132);
  hbPanel.castShadow = true;
  hbPanel.receiveShadow = true;
  g.add(hbPanel);

  // Subtle architectural vertical panel seam lines at exact 68 | 60 | 60 | 60 | 68 cm joints (12.68, 13.28, 13.88, 14.48)
  for (const sx of [12.68, 13.28, 13.88, 14.48]) {
    addBox(g, 0.003, CLEAR_H, 0.002, mats.matteBlack, sx, Y0 + CLEAR_H * 0.5, 8.131, { cast: false });
  }

  // === DETAL 7: Curtain Pelmet (thin 10 cm × 2 cm smoked-oak fascia mounted at 20 cm stand-off from walls, open 18 cm hollow curtain cove!) ===
  const pelmetGrp = new THREE.Group();
  pelmetGrp.name = 'MasterCurtainPelmet';
  g.add(pelmetGrp);
  // South fascia: X = 11.10..14.97 (387 cm), Z = 7.95..7.97 (20 cm from South wall 8.15), Y = 5.65..5.75 (10 cm tall)
  addBox(pelmetGrp, 3.87, 0.10, 0.02, smokedOak, 13.035, Y_CEIL - 0.05, 7.96);
  // East fascia: X = 14.95..14.97 (20 cm from East wall 15.15), Z = 4.79..7.95 (East leg 336 cm from South wall 8.15, stopping 20 cm short of North wall 4.59!)
  addBox(pelmetGrp, 0.02, 0.10, 3.16, smokedOak, 14.96, Y_CEIL - 0.05, 6.37);
  // North return cap closing East pelmet into East wall at Z = 4.79..4.81 (X = 14.97..15.15)
  addBox(pelmetGrp, 0.18, 0.10, 0.02, smokedOak, 15.06, Y_CEIL - 0.05, 4.80);
  // Recessed ceiling curtain rails inside the open 18 cm hollow cove (Y = 5.742)
  addBox(pelmetGrp, 3.87, 0.012, 0.018, mats.whiteMdf, 13.035, Y_CEIL - 0.006, 8.055, { cast: false });
  addBox(pelmetGrp, 0.018, 0.012, 3.24, mats.whiteMdf, 15.055, Y_CEIL - 0.006, 6.43, { cast: false });

  // --- Two Wall-Hung Tip-On Smoked-Oak Nightstands (STOLARKA Arkusz 52: 36 × 35 × 27 cm, 25 cm floor clearance Y_rel = 0.25..0.52) ---
  // Flush with outer edges of cladding: West X = 12.00..12.36 (cx = 12.18), East X = 14.79..15.15 (cx = 14.97) -> 12 cm gap to bed!
  // Horizontal XZ wave (9 × 4 cm, 2 cm wave amplitude) on BOTH drawer front AND front edge of 2 cm top slab; flat horizontal bottom!
  const makeWavyXZSlabGeo = (width, backY, baseDepth, waveAmp, waveCount, height) => {
    const halfW = width * 0.5;
    const waveW = width / waveCount;
    const segsPerWave = 12;
    const shape = new THREE.Shape();
    shape.moveTo(-halfW, backY);
    shape.lineTo(halfW, backY);
    for (let i = waveCount - 1; i >= 0; i--) {
      const cx = -halfW + (i + 0.5) * waveW;
      const startK = (i === waveCount - 1) ? 0 : 1;
      for (let k = startK; k <= segsPerWave; k++) {
        const ang = (k / segsPerWave) * Math.PI;
        const px = cx + Math.cos(ang) * (waveW * 0.5);
        const py = baseDepth + Math.sin(ang) * waveAmp;
        shape.lineTo(px, py);
      }
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    // rotateX(-PI/2): shape X -> +X, shape Y -> -Z (forward into room), extrude Z -> +Y (height)
    geo.rotateX(-Math.PI / 2);
    return geo;
  };

  const nsTopGeo = makeWavyXZSlabGeo(0.36, 0.0, 0.33, 0.02, 9, 0.020);
  const nsFrontGeo = makeWavyXZSlabGeo(0.36, 0.31, 0.33, 0.02, 9, 0.248);

  const nsSpecs = [
    { id: 'master_nightstand_w', name: 'MasterNightstand_W', label: 'Szuflada stolika nocnego (L)', x: 12.18 },
    { id: 'master_nightstand_e', name: 'MasterNightstand_E', label: 'Szuflada stolika nocnego (P)', x: 14.97 },
  ];
  for (const ns of nsSpecs) {
    const nsGrp = new THREE.Group();
    nsGrp.name = ns.name;
    // Back flush to headboard cladding Z = 8.132, bottom at Y0 + 0.25 (25 cm floor clearance, top at Y0 + 0.52 = 27 cm carcass)
    nsGrp.position.set(ns.x, Y0 + 0.25, 8.132);
    g.add(nsGrp);

    // 2 cm wavy smoked-oak top slab (Y_local = 0.250..0.270, Z_local = 0..-0.35)
    const topMesh = new THREE.Mesh(nsTopGeo, smokedOak);
    topMesh.position.y = 0.250;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    nsGrp.add(topMesh);

    // Flat horizontal-bottom smoked-oak carcass behind drawer front (Y_local = 0.000..0.250, Z_local = 0..-0.31)
    addBox(nsGrp, 0.020, 0.250, 0.310, smokedOak, -0.170, 0.125, -0.155); // Left cheek
    addBox(nsGrp, 0.020, 0.250, 0.310, smokedOak, 0.170, 0.125, -0.155);  // Right cheek
    addBox(nsGrp, 0.320, 0.020, 0.310, smokedOak, 0, 0.010, -0.155);      // Flat bottom panel
    addBox(nsGrp, 0.320, 0.210, 0.020, smokedOak, 0, 0.135, -0.010);      // Back panel

    // Tip-on sliding drawer assembly (XZ-wavy front + smoked-oak matching interior box)
    const holder = new THREE.Group();
    nsGrp.add(holder);

    const dr = new THREE.Group();
    holder.add(dr);

    const frontMesh = new THREE.Mesh(nsFrontGeo, smokedOak);
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    dr.add(frontMesh);

    // Matching smoked-oak laminate drawer interior (NOT light naturalOak!)
    addBox(dr, 0.300, 0.014, 0.270, smokedOak, 0, 0.039, -0.175);      // Drawer bottom
    addBox(dr, 0.014, 0.190, 0.270, smokedOak, -0.143, 0.127, -0.175); // Left box wall
    addBox(dr, 0.014, 0.190, 0.270, smokedOak, 0.143, 0.127, -0.175);  // Right box wall
    addBox(dr, 0.272, 0.190, 0.014, smokedOak, 0, 0.127, -0.047);      // Back box wall

    interactives.registerOpenable({
      id: ns.id,
      label: ns.label,
      type: 'slideZ',
      object: dr,
      closedVal: 0,
      openVal: -0.22,
    });

    addBox(nsGrp, 0.16, 0.022, 0.12, mats.creamBoucle, -0.04, 0.281, -0.16);
    addCyl(nsGrp, 0.036, 0.042, 0.11, 14, mats.ceramicWhite, 0.07, 0.325, -0.20);
  }

  // === C. Bed & Plush Realistic Textiles (X = 12.48..14.68, Z = 5.94..8.08) ===
  const bed = new THREE.Group();
  bed.name = 'MasterBed';
  bed.position.set(13.58, Y0, 7.01);
  g.add(bed);

  // Flat Rectangular Orla Area Rug (288 x 198 cm) with warm sandy-oatmeal woven texture (#d2c6b0) & printed subtle tonal wave border (#bcae94)
  const orlaRugMat = createOrlaRugMaterial();
  const rugGeo = new THREE.BoxGeometry(2.88, 0.011, 1.98);
  const rugMesh = new THREE.Mesh(rugGeo, orlaRugMat);
  rugMesh.position.set(0, 0.0055, -0.28);
  rugMesh.castShadow = false;
  rugMesh.receiveShadow = true;
  bed.add(rugMesh);

  // Low smoked-oak bed feet + light greige upholstered bed base (200x200 cm mattress footprint)
  for (const [fx, fz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
    addCyl(bed, 0.032, 0.024, 0.06, 12, smokedOak, fx, 0.03, fz);
  }
  addBox(bed, 2.12, 0.28, 2.08, mats.creamBoucle, 0, 0.20, -0.01);

  // Gently Scalloped / Wavy Headboard with thin grey-taupe fabric piping (r = 0.008 m)
  const hbW = 2.20;
  const waveShape = new THREE.Shape();
  const waveCurvePts = [];
  waveShape.moveTo(-hbW * 0.5, 0.26);
  waveShape.lineTo(hbW * 0.5, 0.26);
  waveShape.lineTo(hbW * 0.5, 0.87);
  waveCurvePts.push(new THREE.Vector3(hbW * 0.5, 0.26, 0.972));
  const waveSegs = 40;
  for (let i = 0; i <= waveSegs; i++) {
    const t = i / waveSegs;
    const x = hbW * 0.5 - t * hbW;
    const y = 0.91 + Math.sin(t * Math.PI * 5) * 0.055 - Math.pow((t - 0.5) * 2, 4) * 0.04;
    waveShape.lineTo(x, y);
    waveCurvePts.push(new THREE.Vector3(x, y, 0.972));
  }
  waveCurvePts.push(new THREE.Vector3(-hbW * 0.5, 0.26, 0.972));
  waveShape.closePath();

  const hbBedGeo = new THREE.ExtrudeGeometry(waveShape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014, bevelSegments: 3 });
  const hbBedMesh = new THREE.Mesh(hbBedGeo, mats.creamBoucle);
  hbBedMesh.position.z = 0.97;
  hbBedMesh.castShadow = true;
  hbBedMesh.receiveShadow = true;
  bed.add(hbBedMesh);

  const taupePipingMat = new THREE.MeshStandardMaterial({ color: 0x9b9286, roughness: 0.92, metalness: 0 });
  const pipeCurve = new THREE.CatmullRomCurve3(waveCurvePts);
  const pipeMesh = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 56, 0.008, 10, false), taupePipingMat);
  pipeMesh.castShadow = false;
  bed.add(pipeMesh);

  // Plump mattress (200x200 cm, Y_rel = 0.34..0.58)
  addBox(bed, 2.00, 0.24, 1.98, mats.ceramicWhite, 0, 0.46, -0.02);

  // Soft Rounded Greige Duvet (NO top brown plank bar!) with soft rounded front overhang + thin dark-taupe bottom hem only
  const duvetGreigeMat = new THREE.MeshStandardMaterial({ color: 0xd8d1c5, roughness: 0.92, metalness: 0 });
  const duvetThinHemMat = new THREE.MeshStandardMaterial({ color: 0x7a6f64, roughness: 0.92, metalness: 0 });
  {
    // Sculpted rounded-shoulder duvet saddle profile (YZ extruded along X for soft rounded foot overhang)
    const dProf = new THREE.Shape();
    dProf.moveTo(0.56, 0.56);
    dProf.quadraticCurveTo(0.56, 0.655, 0.44, 0.660);
    dProf.bezierCurveTo(0.10, 0.672, -0.58, 0.668, -0.94, 0.654);
    dProf.quadraticCurveTo(-1.045, 0.648, -1.048, 0.565);
    dProf.bezierCurveTo(-1.050, 0.48, -1.055, 0.41, -1.052, 0.355);
    dProf.lineTo(-0.995, 0.355);
    dProf.lineTo(-0.995, 0.56);
    dProf.closePath();
    const dGeo = new THREE.ExtrudeGeometry(dProf, {
      depth: 2.08,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.018,
      bevelSegments: 4,
      curveSegments: 20,
    });
    dGeo.rotateY(-Math.PI / 2); // shape X -> +Z, shape Y -> +Y, extrude +Z -> -X
    const dMesh = new THREE.Mesh(dGeo, duvetGreigeMat);
    dMesh.position.set(1.04, 0, 0);
    dMesh.castShadow = true;
    dMesh.receiveShadow = true;
    bed.add(dMesh);

    // Soft side drapes of greige duvet wrapping over West & East mattress edges
    for (const sx of [-1.045, 1.045]) {
      const sideDrape = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.24, 1.54), duvetGreigeMat);
      sideDrape.position.set(sx, 0.485, -0.23);
      sideDrape.castShadow = true;
      sideDrape.receiveShadow = true;
      bed.add(sideDrape);
    }
    // Thin subtle dark-taupe bottom hem border along foot edge ONLY
    addBox(bed, 2.13, 0.048, 0.042, duvetThinHemMat, 0, 0.378, -1.042);
    addBox(bed, 0.072, 0.048, 1.56, duvetThinHemMat, -1.046, 0.378, -0.23);
    addBox(bed, 0.072, 0.048, 1.56, duvetThinHemMat, 1.046, 0.378, -0.23);
  }

  // Sculpted Olive Throw across UPPER-MID bed (Z_rel = -0.36..+0.28) with 6 soft horizontal draped folds!
  {
    const foldCount = 6;
    const zStart = -0.36;
    const zEnd = 0.28;
    const stepZ = (zEnd - zStart) / foldCount;
    for (let fi = 0; fi < foldCount; fi++) {
      const fz = zStart + (fi + 0.5) * stepZ;
      const loft = 0.014 + 0.008 * Math.sin(fi * 1.15);
      const flare = 0.012 * Math.sin(fi * 0.9);
      const fShape = new THREE.Shape();
      fShape.moveTo(-1.116 - flare, 0.335);
      fShape.bezierCurveTo(-1.112 - flare, 0.44, -1.098, 0.55, -1.095, 0.620);
      fShape.quadraticCurveTo(-1.092, 0.686 + loft, -0.970, 0.692 + loft);
      fShape.bezierCurveTo(-0.46, 0.706 + loft, 0.46, 0.704 + loft, 0.970, 0.692 + loft);
      fShape.quadraticCurveTo(1.092, 0.686 + loft, 1.095, 0.620);
      fShape.bezierCurveTo(1.098, 0.55, 1.112 + flare, 0.44, 1.116 + flare, 0.335);
      fShape.quadraticCurveTo(1.098 + flare, 0.324, 1.078 + flare, 0.338);
      fShape.bezierCurveTo(1.070, 0.44, 1.060, 0.54, 1.058, 0.606);
      fShape.quadraticCurveTo(1.055, 0.660, 0.962, 0.662);
      fShape.lineTo(-0.962, 0.662);
      fShape.quadraticCurveTo(-1.055, 0.660, -1.058, 0.606);
      fShape.bezierCurveTo(-1.060, 0.54, -1.070, 0.44, -1.078 - flare, 0.338);
      fShape.quadraticCurveTo(-1.098 - flare, 0.324, -1.116 - flare, 0.335);
      fShape.closePath();

      const fGeo = new THREE.ExtrudeGeometry(fShape, {
        depth: stepZ * 0.78,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.010,
        bevelSegments: 4,
        curveSegments: 16,
      });
      const fMesh = new THREE.Mesh(fGeo, mats.oliveFabric);
      fMesh.position.set(0, 0, fz - stepZ * 0.39);
      fMesh.castShadow = true;
      fMesh.receiveShadow = true;
      bed.add(fMesh);
    }
  }

  // Plush Rounded-Rectangle Flanged Cushions (NO oval Easter eggs!) with subtly pinched corners + thin dark charcoal-taupe piping (0x4c4640)
  const lightGreyPillowMat = new THREE.MeshStandardMaterial({ color: 0xd4d0c8, roughness: 0.92, metalness: 0 });
  const darkTaupePillowMat = new THREE.MeshStandardMaterial({ color: 0x7d7368, roughness: 0.92, metalness: 0 });
  const cushionPipeMat = new THREE.MeshStandardMaterial({ color: 0x4c4640, roughness: 0.90, metalness: 0 });

  const buildFlangedCushion = (w, h, d, x, y, z, rotX, fillMat, pipeMat) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(x, y, z);
    pGrp.rotation.x = rotX;

    // Rounded-rectangle cushion with pinched-corner organic loft using subdivided BoxGeometry deformed into a plump down cushion
    const geo = new THREE.BoxGeometry(w, h, d, 18, 16, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i) / (w * 0.5); // -1..1
      const ny = pos.getY(i) / (h * 0.5); // -1..1
      const nz = pos.getZ(i) / (d * 0.5); // -1..1
      // Plump pillow loft peaking at center, tapering cleanly into tailored flanged perimeter & gently pinched corners
      const cx = Math.cos(nx * Math.PI * 0.5);
      const cy = Math.cos(ny * Math.PI * 0.5);
      const puff = 0.22 + 0.95 * Math.pow(Math.max(0, cx * cy), 0.58);
      // Softly round corners while keeping subtle tailored cushion ears/pinch
      const cornerPinch = 1.0 - 0.055 * (nx * nx * ny * ny);
      const edgeTuck = 1.0 - 0.04 * (1 - Math.abs(nz)) * (nx * nx + ny * ny);
      pos.setX(i, pos.getX(i) * cornerPinch * edgeTuck);
      pos.setY(i, pos.getY(i) * cornerPinch * edgeTuck);
      pos.setZ(i, pos.getZ(i) * puff);
    }
    geo.computeVertexNormals();
    const cushionMesh = new THREE.Mesh(geo, fillMat);
    cushionMesh.castShadow = true;
    cushionMesh.receiveShadow = true;
    pGrp.add(cushionMesh);

    // Crisp thin dark charcoal-taupe perimeter piping cord hugging the rounded-rectangle flanged seam
    const hw = w * 0.482;
    const hh = h * 0.482;
    const cr = Math.min(w, h) * 0.14;
    const pPts = [];
    const addCornerArc = (cx, cy, a0, a1) => {
      for (let k = 0; k <= 5; k++) {
        const a = a0 + (a1 - a0) * (k / 5);
        pPts.push(new THREE.Vector3(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr, 0));
      }
    };
    addCornerArc(hw - cr, hh - cr, 0, Math.PI * 0.5);
    addCornerArc(-hw + cr, hh - cr, Math.PI * 0.5, Math.PI);
    addCornerArc(-hw + cr, -hh + cr, Math.PI, Math.PI * 1.5);
    addCornerArc(hw - cr, -hh + cr, Math.PI * 1.5, Math.PI * 2);
    const pCurve = new THREE.CatmullRomCurve3(pPts, true);
    const pCord = new THREE.Mesh(new THREE.TubeGeometry(pCurve, 56, 0.007, 8, true), pipeMat);
    pGrp.add(pCord);

    bed.add(pGrp);
  };

  for (const px of [-0.46, 0.46]) {
    // 2 light-grey flanged back squares (0xd4d0c8)
    buildFlangedCushion(0.66, 0.54, 0.16, px, 0.80, 0.80, 0.22, lightGreyPillowMat, cushionPipeMat);
    // 2 darker taupe flanged front squares (0x7d7368)
    buildFlangedCushion(0.52, 0.46, 0.15, px * 0.86, 0.76, 0.61, 0.27, darkTaupePillowMat, cushionPipeMat);
  }

  // === D. North Foot-of-Bed Wall (Z = 4.59) ===
  // High-Gloss Olive Lacquer Console (MeshPhysicalMaterial clearcoat 1.0, roughness 0.08) with thicker asymmetric U-legs (r = 0.036, NO bottom stretcher!)
  const glossOliveMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c624d,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const fCons = new THREE.Group();
  fCons.name = 'MasterFootConsole';
  fCons.position.set(13.29, Y0, 4.74); // 100x30 cm, 39 cm from corridor, flush to North wall Z=4.59 (sheet 04)
  g.add(fCons);

  // Rounded-end glossy olive top deck (1.00 x 0.055 x 0.30 m at Y_rel = 0.745..0.80)
  addBox(fCons, 0.70, 0.055, 0.30, glossOliveMat, 0, 0.822, 0);
  addCyl(fCons, 0.15, 0.15, 0.055, 22, glossOliveMat, -0.35, 0.822, 0);
  addCyl(fCons, 0.15, 0.15, 0.055, 22, glossOliveMat, 0.35, 0.822, 0);

  // Thicker asymmetric tubular U-legs (r = 0.036 m): West leg parallel to Z, East leg parallel to X (bottom stretcher REMOVED!)
  const westLegPts = [
    new THREE.Vector3(-0.34, 0, -0.10),
    new THREE.Vector3(-0.34, 0.67, -0.10),
    new THREE.Vector3(-0.34, 0.78, -0.055),
    new THREE.Vector3(-0.34, 0.795, 0),
    new THREE.Vector3(-0.34, 0.78, 0.055),
    new THREE.Vector3(-0.34, 0.67, 0.10),
    new THREE.Vector3(-0.34, 0, 0.10),
  ];
  const westUTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(westLegPts), 28, 0.036, 16, false), glossOliveMat);
  westUTube.castShadow = true;
  westUTube.receiveShadow = true;
  fCons.add(westUTube);

  const eastLegPts = [
    new THREE.Vector3(0.34 - 0.10, 0, 0),
    new THREE.Vector3(0.34 - 0.10, 0.67, 0),
    new THREE.Vector3(0.34 - 0.055, 0.78, 0),
    new THREE.Vector3(0.34, 0.795, 0),
    new THREE.Vector3(0.34 + 0.055, 0.78, 0),
    new THREE.Vector3(0.34 + 0.10, 0.67, 0),
    new THREE.Vector3(0.34 + 0.10, 0, 0),
  ];
  const eastUTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eastLegPts), 28, 0.036, 16, false), glossOliveMat);
  eastUTube.castShadow = true;
  eastUTube.receiveShadow = true;
  fCons.add(eastUTube);

  // Minimalist console styling: 2 stacked white hardcover books ONLY
  addBox(fCons, 0.27, 0.028, 0.19, mats.whiteMdf, 0.14, 0.864, 0.005);
  const topBook = addBox(fCons, 0.22, 0.024, 0.16, mats.wallWhite, 0.12, 0.890, 0.008);
  topBook.rotation.y = 0.12;

  // Large FRAMELESS Stretched Figurative Canvas Art (80x120 cm, X = 12.85..13.65, Y = 4.15..5.35, sypialniamaster2.jpg)
  const artGrp = new THREE.Group();
  artGrp.position.set(13.25, 4.75, 4.614);
  g.add(artGrp);
  const canvasSideMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.88, metalness: 0 });
  const canvasFrontMat = createFigurativeCanvasMaterial();
  const canvasBox = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.20, 0.032), [
    canvasSideMat, canvasSideMat, canvasSideMat, canvasSideMat, canvasFrontMat, canvasSideMat,
  ]);
  canvasBox.castShadow = true;
  canvasBox.receiveShadow = true;
  artGrp.add(canvasBox);

  // White Samsung-style wall-mounted AC indoor unit above arched closet doorway (X = 14.55, Y = 5.48, Z = 4.62)
  const ac = new THREE.Group();
  ac.position.set(14.55, 5.48, 4.69);
  g.add(ac);
  addBox(ac, 0.82, 0.24, 0.19, mats.whiteMdf, 0, 0, 0);
  addBox(ac, 0.78, 0.030, 0.012, mats.matteBlack, 0, -0.082, 0.096, { cast: false });
  addBox(ac, 0.78, 0.010, 0.008, mats.greigeMdf, 0, 0.035, 0.096, { cast: false });

  // === E. Slubbed Oatmeal Linen Flank Drapes at East & South Windows (hanging cleanly inside 18 cm hollow pelmet cove!) ===
  const oatmealLinenMat = createOatmealLinenMaterial();
  const curtH = 2.56; // Y = 3.17..5.73 (tucked up inside hollow 10 cm pelmet cove!)
  // East window (Z = 4.87..6.37): softly gathered linen drapes pulled cleanly to North & South flanks (Z >= 4.81 inside pelmet!)
  const eFlankN = createPleatedCurtain(0.36, curtH, 0.064, 4, oatmealLinenMat);
  eFlankN.rotation.y = -Math.PI / 2;
  eFlankN.position.set(15.055, Y0 + 0.02, 5.00);
  g.add(eFlankN);

  const eFlankS = createPleatedCurtain(0.48, curtH, 0.064, 4, oatmealLinenMat);
  eFlankS.rotation.y = -Math.PI / 2;
  eFlankS.position.set(15.055, Y0 + 0.02, 6.42);
  g.add(eFlankS);

  // South window (X = 11.10..12.00): linen drape gathered cleanly to West flank inside hollow South cove
  const sFlankW = createPleatedCurtain(0.38, curtH, 0.064, 4, oatmealLinenMat);
  sFlankW.position.set(11.31, Y0 + 0.02, 8.055);
  g.add(sFlankW);
}

// ---------- 3. GARDEROBA MASTER (X = 12.52..15.15, Z = 2.67..4.47, STOLARKA sheets 54-55) ----------

function addLoweredFrontDrawerStack(parent, cx, yBase, cz, width, depth, facingAxis, mats, runnerGap = 0.015) {
  // STOLARKA DETAL 10: 3 stacked drawers with straight flat rectangular 20 cm lowered fronts,
  // uniform 3 cm horizontal finger gap (23 cm vertical pitch), and mats.greigeMdf laminate boxes!
  for (let i = 0; i < 3; i++) {
    const dy = yBase + i * 0.23 + 0.10; // 20 cm front: [yBase + i*0.23 .. yBase + i*0.23 + 0.20]
    const dg = new THREE.Group();
    dg.position.set(cx, dy, cz);
    if (facingAxis === '+x') dg.rotation.y = Math.PI / 2;
    else if (facingAxis === '-x') dg.rotation.y = -Math.PI / 2;

    const boxD = depth - 0.018;
    // Laminate drawer box (mats.greigeMdf, matching interior & fronts per STOLARKA note 1)
    addBox(dg, width, 0.016, boxD, mats.greigeMdf, 0, -0.092, -0.009);
    addBox(dg, 0.016, 0.184, boxD, mats.greigeMdf, -width * 0.5 + 0.008, -0.008, -0.009);
    addBox(dg, 0.016, 0.184, boxD, mats.greigeMdf, width * 0.5 - 0.008, -0.008, -0.009);
    addBox(dg, width - 0.032, 0.184, 0.016, mats.greigeMdf, 0, -0.008, -depth * 0.5 + 0.008);
    // Side runner guide rails bridging drawer box cleanly to carcass walls (zero floating gap!)
    if (runnerGap > 0.002) {
      addBox(dg, runnerGap, 0.028, boxD - 0.02, mats.brushedNickel, -width * 0.5 - runnerGap * 0.5, -0.048, -0.009, { cast: false });
      addBox(dg, runnerGap, 0.028, boxD - 0.02, mats.brushedNickel, width * 0.5 + runnerGap * 0.5, -0.048, -0.009, { cast: false });
    }
    // Straight flat rectangular 20 cm lowered front (18 mm thick, ZERO U-cutout!) facing +Z
    addBox(dg, width, 0.20, 0.018, mats.greigeMdf, 0, 0, depth * 0.5 - 0.009);
    parent.add(dg);
  }
}

function addWardrobeGarment(parent, x, y, z, mat, rotY = 0, hookMat = null, length = 0.68) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Wire hanger hook connecting bar at y=-0.07 cleanly onto hanging rod at y=0 (zero floating gap!)
  const hm = hookMat || mat;
  addCyl(g, 0.003, 0.003, 0.072, 8, hm, 0, -0.035, 0, { cast: false });
  const hookLoop = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 14, Math.PI * 1.4), hm);
  hookLoop.rotation.y = Math.PI * 0.5;
  hookLoop.position.set(0, 0.002, 0);
  g.add(hookLoop);
  addBox(g, 0.36, 0.014, 0.016, mat, 0, -0.07, 0, { cast: false });
  addBox(g, 0.38, length, 0.055, mat, 0, -0.08 - length * 0.5, 0);
  parent.add(g);
}

function buildGarderobaMaster(root, { mats, interactives }) {
  const g = new THREE.Group();
  g.name = 'GarderobaMaster';
  root.add(g);

  // Custom pe es studio L-wardrobe banks wrapped separately so IKEA PAX variant toggles cleanly
  // while keeping South wall mirror (D) and Olive Velvet Waterfall Bench (E) visible in BOTH variants!
  const cab = new THREE.Group();
  cab.name = 'GarderobaMasterCustomGroup';
  g.add(cab);

  const greenMarbleMat = createGreenMarbleMaterial();
  // Exact STOLARKA vertical rhythm: 10 cm flush plinth (Y0..Y0+0.10) + 240 cm front doors (Y0+0.10..Y0+2.50) + 10 cm flush ceiling blenda (Y0+2.50..Y0+2.60) = 260 cm!
  const doorH = 2.40;
  const doorBaseY = Y0 + 0.10;
  const deckY = Y0 + 0.11;  // 2 cm bottom deck (top at Y0 + 0.12 = 3.270)
  const topY = Y0 + 2.49;   // 2 cm top deck (bottom at Y0 + 2.48)

  // === A. North Bank (X = 12.52..14.55 = 203 cm, Z = 2.67..3.27, facing +Z — 1:1 synced with STOLARKA Arkusz 54!) ===
  addBox(cab, 2.03, CLEAR_H, 0.020, mats.greigeMdf, 13.535, Y0 + CLEAR_H * 0.5, 2.680); // Continuous North back
  addBox(cab, 2.03, 0.10, 0.60, mats.greigeMdf, 13.535, Y0 + 0.05, 2.97);               // 10 cm flush bottom plinth (front Z = 3.27)
  addBox(cab, 2.03, 0.020, 0.56, mats.greigeMdf, 13.535, deckY, 2.97);                  // 2 cm bottom deck
  addBox(cab, 2.03, 0.020, 0.56, mats.greigeMdf, 13.535, topY, 2.97);                   // 2 cm top deck
  addBox(cab, 2.03, 0.10, 0.60, mats.greigeMdf, 13.535, Y_CEIL - 0.05, 2.97);           // 10 cm flush ceiling blenda (front Z = 3.27)

  // Vertical carcass walls: West cheek (12.53), N1|N2 (13.61), N2|N3 double wall 2+2 cm (14.05 & 14.07), N3|East double wall 2+2 cm (14.52 & 14.54)
  addBox(cab, 0.020, doorH, 0.56, mats.greigeMdf, 12.53, doorBaseY + doorH * 0.5, 2.97);
  addBox(cab, 0.020, doorH - 0.04, 0.56, mats.greigeMdf, 13.61, Y0 + 1.30, 2.97);
  addBox(cab, 0.020, doorH - 0.04, 0.56, mats.greigeMdf, 14.05, Y0 + 1.30, 2.97);
  addBox(cab, 0.020, doorH - 0.04, 0.56, mats.greigeMdf, 14.07, Y0 + 1.30, 2.97);
  addBox(cab, 0.020, doorH, 0.56, mats.greigeMdf, 14.52, doorBaseY + doorH * 0.5, 2.97);
  addBox(cab, 0.020, doorH, 0.56, mats.greigeMdf, 14.54, doorBaseY + doorH * 0.5, 2.97);

  // Bay N1 + NW Corner ("szafa z dostępem do narożnika", X = 12.54..13.60 = 106 cm): 2 hanging rods (Y0+1.10 & Y0+2.01) + 1 top shelf (Y0+2.09)
  addBox(cab, 1.06, 0.020, 0.54, mats.greigeMdf, 13.07, Y0 + 2.09, 2.96);
  for (const ry of [1.10, 2.01]) {
    const rod = addCyl(cab, 0.011, 0.011, 1.04, 12, mats.brushedNickel, 13.07, Y0 + ry, 2.97);
    rod.rotation.z = Math.PI / 2;
  }
  addWardrobeGarment(cab, 13.24, Y0 + 2.01, 2.97, mats.creamBoucle, Math.PI / 2, mats.brushedNickel);
  addWardrobeGarment(cab, 13.40, Y0 + 2.01, 2.97, mats.oliveFabric, Math.PI / 2, mats.brushedNickel);
  addWardrobeGarment(cab, 13.28, Y0 + 1.10, 2.97, mats.burgundyVelvet, Math.PI / 2, mats.brushedNickel);
  addWardrobeGarment(cab, 13.44, Y0 + 1.10, 2.97, mats.caramelWoven, Math.PI / 2, mats.brushedNickel);

  // Bay N2 (X = 13.62..14.04 = 42 cm): 6 shelves (7 bays: 31 / 31 / 31 / 31 / 31 / 30 / 39 cm), ZERO drawers!
  for (const sy of [0.44, 0.77, 1.10, 1.43, 1.76, 2.08]) {
    addBox(cab, 0.42, 0.020, 0.54, mats.greigeMdf, 13.83, Y0 + sy, 2.96);
  }
  addBox(cab, 0.28, 0.12, 0.30, mats.creamBoucle, 13.83, Y0 + 0.84, 2.98, { cast: false });
  addBox(cab, 0.27, 0.13, 0.30, mats.oliveFabric, 13.83, Y0 + 1.175, 2.98, { cast: false });
  addBox(cab, 0.26, 0.11, 0.28, mats.caramelWoven, 13.83, Y0 + 1.495, 2.98, { cast: false });

  // Bay N3 (X = 14.08..14.51 = 43 cm, behind 2+2 cm double wall 14.04..14.08): 23 cm bottom shelf + 3×20 cm Detal 10 drawers + 4 upper shelves (34/34/29/39 cm)!
  addBox(cab, 0.43, 0.020, 0.54, mats.greigeMdf, 14.295, Y0 + 0.34, 2.96);
  addLoweredFrontDrawerStack(cab, 14.295, Y0 + 0.35, 2.97, 0.40, 0.48, '+z', mats, 0.015);
  for (const sy of [1.05, 1.41, 1.77, 2.08]) {
    addBox(cab, 0.43, 0.020, 0.54, mats.greigeMdf, 14.295, Y0 + sy, 2.96);
  }
  addBox(cab, 0.29, 0.13, 0.32, mats.creamBoucle, 14.295, Y0 + 1.125, 2.98, { cast: false });
  addBox(cab, 0.27, 0.12, 0.30, mats.burgundyVelvet, 14.295, Y0 + 1.48, 2.98, { cast: false });

  // Flush 4 cm NW corner North blenda (X = 13.12..13.16, Z = 3.248..3.270) & 4 cm NE corner North blenda (X = 14.51..14.55, Z = 3.248..3.270)
  // Slightly extended 22 mm behind the corner edge so inside L-corners seal airtight with zero light leak
  addBox(cab, 0.062, doorH, 0.022, mats.greigeMdf, 13.129, doorBaseY + doorH * 0.5, 3.259);
  addBox(cab, 0.062, doorH, 0.022, mats.greigeMdf, 14.541, doorBaseY + doorH * 0.5, 3.259);

  // North Bank Doors (143 cm exposed: 4 cm NW + 3 × 45 cm interactive doors + 4 cm NE):
  // N1 (13.16..13.61, hinge W 13.16), N2 (13.61..14.06, hinge WEST 13.61, paired handle with N3 at 14.06!), N3 (14.06..14.51, hinge E 14.51)
  const northDoors = [
    { id: 'master_wardrobe_n1', name: 'MasterWardrobeDoor_N1', label: 'Szafa garderoby Master — północ L (narożna z drążkami)', hx: 13.16, w: 0.45, dir: 1 },
    { id: 'master_wardrobe_n2', name: 'MasterWardrobeDoor_N2', label: 'Szafa garderoby Master — północ Ś (6 półek)', hx: 13.61, w: 0.45, dir: 1 },
    { id: 'master_wardrobe_n3', name: 'MasterWardrobeDoor_N3', label: 'Szafa garderoby Master — północ P (szuflady + półki)', hx: 14.51, w: 0.45, dir: -1 },
  ];
  for (const nd of northDoors) {
    const piv = new THREE.Group();
    piv.name = nd.name;
    piv.position.set(nd.hx, doorBaseY, 3.270);
    cab.add(piv);
    addBox(piv, nd.w - 0.002, doorH, 0.022, mats.greigeMdf, nd.dir * nd.w * 0.5, doorH * 0.5, -0.011);
    const pullX = nd.dir === 1 ? nd.w - 0.004 : -nd.w + 0.004;
    const pullSide = nd.dir === 1 ? 'left' : 'right';
    addHalfPillHandle(piv, pullX, 1.10, 0.0, '+z', pullSide, greenMarbleMat);

    interactives.registerOpenable({
      id: nd.id,
      label: nd.label,
      type: 'hingeY',
      object: piv,
      closedVal: 0,
      openVal: nd.dir === 1 ? -1.48 : 1.48,
    });
  }

  // === B. West Bank (X = 12.52..13.12, Z = 3.27..4.47 = 120 cm, front facing +X — 1:1 synced with STOLARKA Arkusz 55 WIDOK C-C!) ===
  addBox(cab, 0.020, CLEAR_H, 1.20, mats.greigeMdf, 12.530, Y0 + CLEAR_H * 0.5, 3.87); // West back
  addBox(cab, 0.58, doorH, 0.020, mats.greigeMdf, 12.83, doorBaseY + doorH * 0.5, 3.28); // North side wall (Z = 3.27..3.29)
  addBox(cab, 0.56, doorH - 0.04, 0.020, mats.greigeMdf, 12.82, Y0 + 1.30, 3.30);        // North inner hinge wall (Z = 3.29..3.31)
  addBox(cab, 0.58, CLEAR_H, 0.020, mats.greigeMdf, 12.83, Y0 + CLEAR_H * 0.5, 4.46);   // South end cheek (Z = 4.45..4.47)
  addBox(cab, 0.60, 0.10, 1.20, mats.greigeMdf, 12.82, Y0 + 0.05, 3.87);                // 10 cm flush plinth (front X = 13.12)
  addBox(cab, 0.56, 0.020, 1.16, mats.greigeMdf, 12.82, deckY, 3.87);                   // 2 cm bottom deck
  addBox(cab, 0.56, 0.020, 1.16, mats.greigeMdf, 12.82, topY, 3.87);                    // 2 cm top deck
  addBox(cab, 0.60, 0.10, 1.20, mats.greigeMdf, 12.82, Y_CEIL - 0.05, 3.87);            // 10 cm flush ceiling blenda (front X = 13.12)
  addBox(cab, 0.558, doorH - 0.04, 0.020, mats.greigeMdf, 12.819, Y0 + 1.30, 3.69);     // Divider at Z = 3.69 (37 cm N bay | 75 cm S bay)

  // West North 37 cm bay (Z = 3.31..3.68, cz = 3.495): 23 cm bottom shelf + 3×20 cm Detal 10 drawers + 4 upper shelves (34/34/29/39 cm)!
  addBox(cab, 0.54, 0.020, 0.37, mats.greigeMdf, 12.82, Y0 + 0.34, 3.495);
  addLoweredFrontDrawerStack(cab, 12.83, Y0 + 0.35, 3.495, 0.34, 0.48, '+x', mats, 0.015);
  for (const sy of [1.05, 1.41, 1.77, 2.08]) {
    addBox(cab, 0.54, 0.020, 0.37, mats.greigeMdf, 12.82, Y0 + sy, 3.495);
  }
  addBox(cab, 0.32, 0.13, 0.26, mats.creamBoucle, 12.84, Y0 + 1.125, 3.495, { cast: false });
  addBox(cab, 0.32, 0.12, 0.26, mats.oliveFabric, 12.84, Y0 + 1.48, 3.495, { cast: false });

  // West South 75 cm corner bay (Z = 3.70..4.45, cz = 4.075): 1 high hanging rod (Y0+2.01, 189 cm open space for long dresses/coats!) + 1 top shelf (Y0+2.09)
  // ZERO drawers and ZERO lower shelves!
  addBox(cab, 0.54, 0.020, 0.75, mats.greigeMdf, 12.82, Y0 + 2.09, 4.075);
  {
    const wLongRod = addCyl(cab, 0.011, 0.011, 0.73, 12, mats.brushedNickel, 12.83, Y0 + 2.01, 4.075);
    wLongRod.rotation.x = Math.PI / 2;
  }
  {
    const wLowRod = addCyl(cab, 0.011, 0.011, 0.73, 12, mats.brushedNickel, 12.83, Y0 + 1.10, 4.075);
    wLowRod.rotation.x = Math.PI / 2;
  }
  addWardrobeGarment(cab, 12.83, Y0 + 2.01, 3.86, mats.oliveFabric, 0, mats.brushedNickel, 1.12);
  addWardrobeGarment(cab, 12.83, Y0 + 2.01, 4.04, mats.creamBoucle, 0, mats.brushedNickel, 1.24);
  addWardrobeGarment(cab, 12.83, Y0 + 2.01, 4.22, mats.burgundyVelvet, 0, mats.brushedNickel, 1.05);

  // West Bank Fronts (facing +X, outer face X = 13.120, Z = 3.27..4.47 = 4 cm NW blenda + 38 cm W1 + 38 cm W2 + 40 cm fixed South panel):
  // 4 cm NW corner West blenda (Z = 3.27..3.31)
  addBox(cab, 0.022, doorH, 0.04, mats.greigeMdf, 13.109, doorBaseY + doorH * 0.5, 3.29);
  // Fixed 40 cm South panel behind Olive Velvet Waterfall Bench (Z = 4.07..4.47)
  addBox(cab, 0.022, doorH, 0.40, mats.greigeMdf, 13.109, doorBaseY + doorH * 0.5, 4.27);
  // W1 (38 cm, Z = 3.31..3.69, hinge NORTH 3.31, swings outward +X, handle paired with W2 at Z = 3.69!)
  // W2 (38 cm, Z = 3.69..4.07, hinge SOUTH 4.07, swings outward +X, handle paired with W1 at Z = 3.69!)
  const wDoorW = 0.38;
  const westDoors = [
    { id: 'master_wardrobe_w1', name: 'MasterWardrobeDoor_W1', label: 'Szafa garderoby Master — zachód P (szuflady + półki)', hz: 3.31, dir: 1, openVal: 1.48 },
    { id: 'master_wardrobe_w2', name: 'MasterWardrobeDoor_W2', label: 'Szafa garderoby Master — zachód L (długie ubrania)', hz: 4.07, dir: -1, openVal: -1.48 },
  ];
  for (const wd of westDoors) {
    const piv = new THREE.Group();
    piv.name = wd.name;
    piv.position.set(13.120, doorBaseY, wd.hz);
    cab.add(piv);
    addBox(piv, 0.022, doorH, wDoorW - 0.002, mats.greigeMdf, -0.011, doorH * 0.5, wd.dir * wDoorW * 0.5);
    const pullZ = wd.dir === 1 ? wDoorW - 0.004 : -wDoorW + 0.004;
    const pullSide = wd.dir === 1 ? 'right' : 'left'; // facing +X: 'right' curves -Z (North onto W1), 'left' curves +Z (South onto W2)
    addHalfPillHandle(piv, 0.0, 1.10, pullZ, '+x', pullSide, greenMarbleMat);

    interactives.registerOpenable({
      id: wd.id,
      label: wd.label,
      type: 'hingeY',
      object: piv,
      closedVal: 0,
      openVal: wd.openVal,
    });
  }

  // === C. East-North Bank ("szafa z dostępem do narożnika", X = 14.55..15.15, Z = 2.67..3.87 = 120 cm — STOLARKA Arkusz 55 WIDOK B-B!) ===
  // 10 cm flush plinth + 2 cm bottom deck (Y0+0.12) + 98 cm open bottom zone + 2 hanging rods (Y0+1.10 & Y0+2.01) + 1 top shelf (Y0+2.09)!
  // Back HDF panel omitted in lower safe zone (Y0+0.12..Y0+0.65) so Konsmetal Koliber 2.0 43 bolts FLUSH to 25 cm East masonry wall!
  addBox(cab, 0.60, CLEAR_H, 0.020, mats.greigeMdf, 14.85, Y0 + CLEAR_H * 0.5, 2.680); // North back cheek
  addBox(cab, 0.60, CLEAR_H, 0.020, mats.greigeMdf, 14.85, Y0 + CLEAR_H * 0.5, 3.860); // South end cheek (clears window Z>=3.87!)
  addBox(cab, 0.60, 0.10, 1.20, mats.greigeMdf, 14.85, Y0 + 0.05, 3.27);               // 10 cm flush plinth (front X = 14.55)
  addBox(cab, 0.58, 0.020, 1.16, mats.greigeMdf, 14.86, deckY, 3.27);                  // 2 cm bottom deck (top Y0+0.12)
  addBox(cab, 0.58, 0.020, 1.16, mats.greigeMdf, 14.86, topY, 3.27);                   // 2 cm top deck
  addBox(cab, 0.60, 0.10, 1.20, mats.greigeMdf, 14.85, Y_CEIL - 0.05, 3.27);           // 10 cm flush ceiling blenda (front X = 14.55)
  // Upper HDF back panel ONLY above safe zone (Y0+0.65..Y0+2.48) -> exposed masonry behind safe!
  addBox(cab, 0.012, 1.83, 1.16, mats.greigeMdf, 15.144, Y0 + 1.565, 3.27);
  // Single high top shelf at Y0 + 2.09 (39 cm headroom) + 2 hanging rods (Y0+1.10 & Y0+2.01) running North-South!
  addBox(cab, 0.56, 0.020, 1.16, mats.greigeMdf, 14.86, Y0 + 2.09, 3.27);
  for (const ry of [1.10, 2.01]) {
    const eRod = addCyl(cab, 0.011, 0.011, 1.14, 12, mats.brushedNickel, 14.85, Y0 + ry, 3.27);
    eRod.rotation.x = Math.PI / 2;
  }
  // Garments hanging neatly on upper rod (Y0+2.01) + lower rod in back/North corner (clearing safe below!)
  addWardrobeGarment(cab, 14.85, Y0 + 2.01, 3.00, mats.oliveFabric, 0, mats.brushedNickel);
  addWardrobeGarment(cab, 14.85, Y0 + 2.01, 3.24, mats.creamBoucle, 0, mats.brushedNickel);
  addWardrobeGarment(cab, 14.85, Y0 + 2.01, 3.50, mats.burgundyVelvet, 0, mats.brushedNickel);
  addWardrobeGarment(cab, 14.85, Y0 + 1.10, 2.94, mats.caramelWoven, 0, mats.brushedNickel);
  addWardrobeGarment(cab, 14.85, Y0 + 1.10, 3.16, mats.greigeMdf, 0, mats.brushedNickel);

  // East Bank Front (facing -X, outer face X = 14.550, Z = 3.27..3.87 = 4 cm NE blenda + 54 cm E1 door + 2 cm East-window blenda):
  // 4 cm NE corner East blenda (Z = 3.27..3.31)
  addBox(cab, 0.022, doorH, 0.04, mats.greigeMdf, 14.561, doorBaseY + doorH * 0.5, 3.29);
  // 2 cm East-window blenda (Z = 3.85..3.87)
  addBox(cab, 0.022, doorH, 0.02, mats.greigeMdf, 14.561, doorBaseY + doorH * 0.5, 3.86);
  // Interactive 54 cm West-facing door leaf (Z = 3.31..3.85, hinged South at Z = 3.85 -> swings West -X exposing safe & rods!)
  const eDoorW = 0.54;
  const eDoorPiv = new THREE.Group();
  eDoorPiv.name = 'MasterWardrobeDoor_E1';
  eDoorPiv.position.set(14.550, doorBaseY, 3.85);
  cab.add(eDoorPiv);
  addBox(eDoorPiv, 0.022, doorH, eDoorW - 0.002, mats.greigeMdf, 0.011, doorH * 0.5, -eDoorW * 0.5);
  addHalfPillHandle(eDoorPiv, 0.0, 1.10, -eDoorW + 0.004, '-x', 'right', greenMarbleMat);
  interactives.registerOpenable({
    id: 'master_wardrobe_e1',
    label: 'Szafa garderoby Master — wschód (drążki + sejf S1)',
    type: 'hingeY',
    object: eDoorPiv,
    closedVal: 0,
    openVal: 1.52,
  });

  // === C2. Certified Class S1 Safe (EXACT Konsmetal Koliber 2.0 43 EL: 37.3 W × 43.2 H × 35.3 D cm) ===
  // Shared in BOTH pe es & IKEA variants! Bolted FLUSH against 25 cm load-bearing East masonry wall (X=15.145)
  // seated solidly on bottom deck Y = Y0 + 0.12 = 3.27, centered in front door opening (Z = 3.37..3.743) for easy PIN access!
  {
    const safeGrp = new THREE.Group();
    safeGrp.name = 'GarderobaMaster_Safe_S1';
    g.add(safeGrp);

    const safeSteelMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.44, metalness: 0.62 });
    const safeDoorMat = new THREE.MeshStandardMaterial({ color: 0x2f3339, roughness: 0.38, metalness: 0.68 });
    const safeFeltMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.94, metalness: 0.02 });
    const keypadMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.25, metalness: 0.22 });
    const safeLedGreen = new THREE.MeshStandardMaterial({ color: 0x4ef078, emissive: 0x26d852, emissiveIntensity: 1.8, roughness: 0.2 });
    const folderCreamMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.82, metalness: 0.02 });
    const jewelBoxMat = new THREE.MeshStandardMaterial({ color: 0x5c2432, roughness: 0.72, metalness: 0.04 });
    const goldAccentMat = new THREE.MeshStandardMaterial({ color: 0xd9b664, roughness: 0.24, metalness: 0.88 });

    const safeD = 0.353; // 353 mm depth (plus ~27 mm keypad/handle -> 380 mm total)
    const safeH = 0.432; // 432 mm height
    const safeW = 0.373; // 373 mm width
    const sx1 = 15.145;  // FLUSH against 25 cm structural East masonry wall (X=15.15)!
    const sx0 = sx1 - safeD; // 14.792
    const sy0 = Y0 + 0.12;   // 3.270 (seated flush on bottom deck!)
    const sy1 = sy0 + safeH; // 3.702
    const szMid = 3.555;
    const sz0 = szMid - safeW * 0.5; // 3.3685
    const sz1 = szMid + safeW * 0.5; // 3.7415
    const wt = 0.022;

    // 5-sided steel safe carcass (back East, top, bottom, North & South walls) + felt liner & internal shelf
    addBox(safeGrp, wt, safeH, safeW, safeSteelMat, sx1 - wt * 0.5, (sy0 + sy1) * 0.5, szMid, { cast: false }); // Back
    addBox(safeGrp, safeD, wt, safeW, safeSteelMat, (sx0 + sx1) * 0.5, sy1 - wt * 0.5, szMid, { cast: false }); // Top
    addBox(safeGrp, safeD, wt, safeW, safeSteelMat, (sx0 + sx1) * 0.5, sy0 + wt * 0.5, szMid, { cast: false }); // Bottom
    addBox(safeGrp, safeD, safeH, wt, safeSteelMat, (sx0 + sx1) * 0.5, (sy0 + sy1) * 0.5, sz0 + wt * 0.5, { cast: false }); // North
    addBox(safeGrp, safeD, safeH, wt, safeSteelMat, (sx0 + sx1) * 0.5, (sy0 + sy1) * 0.5, sz1 - wt * 0.5, { cast: false }); // South
    // Internal felt mat + mid removable steel shelf + A4 folder + burgundy jewelry box + spare key
    addBox(safeGrp, safeD - 0.05, 0.006, safeW - 0.05, safeFeltMat, sx0 + safeD * 0.5, sy0 + wt + 0.003, szMid, { cast: false });
    addBox(safeGrp, safeD - 0.07, 0.010, safeW - 0.05, safeSteelMat, sx0 + safeD * 0.52, sy0 + 0.22, szMid, { cast: false });
    addBox(safeGrp, 0.23, 0.038, 0.305, folderCreamMat, sx0 + safeD * 0.5, sy0 + wt + 0.025, szMid, { cast: false }); // A4 folder flat!
    addBox(safeGrp, 0.14, 0.070, 0.12, jewelBoxMat, sx0 + safeD * 0.5, sy0 + 0.260, szMid - 0.075, { cast: false });  // Jewelry box
    addBox(safeGrp, 0.04, 0.008, 0.02, goldAccentMat, sx0 + safeD * 0.5 - 0.07, sy0 + 0.260, szMid - 0.075, { cast: false });
    addBox(safeGrp, 0.068, 0.016, 0.032, keypadMat, sx0 + safeD * 0.45, sy0 + 0.233, szMid + 0.085, { cast: false }); // Spare key
    // Two visible M10 masonry anchor bolt heads inside rear wall bolted flush into 25 cm East structural masonry!
    for (const az of [szMid - 0.085, szMid + 0.085]) {
      const bolt = addCyl(safeGrp, 0.009, 0.009, 0.014, 6, mats.brushedNickel, sx1 - wt - 0.007, sy0 + 0.13, az, { cast: false });
      bolt.rotation.z = Math.PI / 2;
    }

    // Interactive heavy 40 mm steel safe door (hinged South at sz1 - 0.015, facing -X, opens outward West!)
    const safeDoorPiv = new THREE.Group();
    safeDoorPiv.position.set(sx0 + 0.012, sy0 + 0.015, sz1 - 0.015);
    safeGrp.add(safeDoorPiv);
    const sdW = safeW - 0.030;
    const sdH = safeH - 0.030;
    addBox(safeDoorPiv, 0.036, sdH, sdW, safeDoorMat, 0, sdH * 0.5, -sdW * 0.5, { cast: false });
    // Electronic Class-A PIN Keypad + green LED + brushed-nickel locking handle
    addBox(safeDoorPiv, 0.014, 0.105, 0.078, keypadMat, -0.024, sdH * 0.54, -sdW * 0.54, { cast: false });
    addBox(safeDoorPiv, 0.006, 0.010, 0.010, safeLedGreen, -0.032, sdH * 0.65, -sdW * 0.54, { cast: false });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        addBox(safeDoorPiv, 0.004, 0.010, 0.012, mats.brushedNickel, -0.032, sdH * 0.43 + r * 0.016, -sdW * 0.60 + c * 0.020, { cast: false });
      }
    }
    addBox(safeDoorPiv, 0.024, 0.020, 0.020, mats.brushedNickel, -0.028, sdH * 0.52, -sdW * 0.28, { cast: false });
    addBox(safeDoorPiv, 0.012, 0.016, 0.072, mats.brushedNickel, -0.038, sdH * 0.52, -sdW * 0.35, { cast: false });
    for (const by of [0.11, 0.29]) {
      const bolt = addCyl(safeDoorPiv, 0.010, 0.010, 0.028, 10, mats.brushedNickel, 0.008, by, -sdW - 0.012, { cast: false });
      bolt.rotation.x = Math.PI / 2;
    }

    interactives.registerOpenable({
      id: 'master_safe_s1_door',
      label: 'Sejf kl. S1 (Konsmetal Koliber 2.0 43 — zamek elektroniczny)',
      type: 'hingeY',
      object: safeDoorPiv,
      closedVal: 0,
      openVal: 1.56,
    });
  }

  // === D. Full-Height Glued Wall Mirror on South Wall of Garderoba Master (X = 13.12..15.15, Z = 4.46, Y = 3.15..5.75) ===
  // Single continuous ExtrudeGeometry mirror panel with exact R45 semicircular cutout around the arched doorway (X = 14.10..15.00)!
  const gardMirrorShape = new THREE.Shape();
  gardMirrorShape.moveTo(13.12, 0);
  gardMirrorShape.lineTo(14.095, 0);
  gardMirrorShape.lineTo(14.095, 1.65);
  gardMirrorShape.absarc(14.55, 1.65, 0.455, Math.PI, 0, true);
  gardMirrorShape.lineTo(15.005, 0);
  gardMirrorShape.lineTo(15.15, 0);
  gardMirrorShape.lineTo(15.15, CLEAR_H);
  gardMirrorShape.lineTo(13.12, CLEAR_H);
  gardMirrorShape.closePath();

  const gardMirrorGeo = new THREE.ExtrudeGeometry(gardMirrorShape, { depth: 0.008, bevelEnabled: false, curveSegments: 28 });
  const gardMirrorMesh = new THREE.Mesh(gardMirrorGeo, mats.mirror);
  gardMirrorMesh.position.set(0, Y0, 4.456);
  gardMirrorMesh.castShadow = false;
  gardMirrorMesh.receiveShadow = true;
  gardMirrorMesh.name = 'GarderobaMaster_SouthMirror';
  g.add(gardMirrorMesh);

  // 10 cm white skirting flush in front of South mirror piers (clear of arched doorway X = 14.10..15.00!)
  addBox(g, 0.975, 0.10, 0.012, mats.whiteMdf, 13.6075, Y0 + 0.05, 4.448, { cast: false });
  addBox(g, 0.145, 0.10, 0.012, mats.whiteMdf, 15.0775, Y0 + 0.05, 4.448, { cast: false });

  // === E. Olive Velvet Waterfall Bench (62x34x46 cm at X = 13.55, Z = 4.16, mats.oliveFabric) ===
  // Footprint including 1.5 cm bevel: X = 13.24..13.86 (exposes F_SKT_16 at 13.92!), Z = 3.99..4.33, lifted +0.017 so 15 mm bevel sits cleanly on floor_f_gard!
  const bench = new THREE.Group();
  bench.name = 'OliveVelvetWaterfallBench';
  bench.position.set(13.61, Y0 + 0.017, 4.145);
  g.add(bench);

  // Continuous waterfall inverted-U silhouette in XY extruded along Z (total width 62 cm, depth 34 cm with bevel)
  const bw = 0.58;
  const bh = 0.428;
  const thick = 0.095;
  const rOut = 0.080;
  const rIn = 0.036;
  const wfShape = new THREE.Shape();
  wfShape.moveTo(-bw * 0.5, 0);
  wfShape.lineTo(-bw * 0.5, bh - rOut);
  wfShape.quadraticCurveTo(-bw * 0.5, bh, -bw * 0.5 + rOut, bh);
  wfShape.lineTo(bw * 0.5 - rOut, bh);
  wfShape.quadraticCurveTo(bw * 0.5, bh, bw * 0.5, bh - rOut);
  wfShape.lineTo(bw * 0.5, 0);
  wfShape.lineTo(bw * 0.5 - thick, 0);
  wfShape.lineTo(bw * 0.5 - thick, bh - thick - rIn);
  wfShape.quadraticCurveTo(bw * 0.5 - thick, bh - thick, bw * 0.5 - thick - rIn, bh - thick);
  wfShape.lineTo(-bw * 0.5 + thick + rIn, bh - thick);
  wfShape.quadraticCurveTo(-bw * 0.5 + thick, bh - thick, -bw * 0.5 + thick, bh - thick - rIn);
  wfShape.lineTo(-bw * 0.5 + thick, 0);
  wfShape.closePath();

  const wfGeo = new THREE.ExtrudeGeometry(wfShape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 });
  wfGeo.translate(0, 0, -0.19);
  const wfMesh = new THREE.Mesh(wfGeo, mats.oliveFabric);
  wfMesh.castShadow = true;
  wfMesh.receiveShadow = true;
  bench.add(wfMesh);

  return cab;
}

export function buildMasterSuite({ mats, interactives }) {
  const group = new THREE.Group();
  group.name = 'MasterSuite';
  void cm;

  buildAntresola(group, { mats });
  buildSypialniaMaster(group, { mats, interactives });
  const garderobaMasterCustomGroup = buildGarderobaMaster(group, { mats, interactives });
  group.garderobaMasterCustomGroup = garderobaMasterCustomGroup;
  group.userData.garderobaMasterCustomGroup = garderobaMasterCustomGroup;

  return group;
}

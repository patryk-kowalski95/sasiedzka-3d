import * as THREE from 'three';
import { LEVELS, cm } from '../../data/blueprint.js';

// ---------- Geometry & Texture Helpers ----------

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, recv = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  parent.add(mesh);
  return mesh;
}

function addWorldUVBox(parent, w, h, d, mat, x, y, z, scaleU, scaleV = scaleU, { cast = true, recv = true } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = x + pos.getX(i);
    const wy = y + pos.getY(i);
    const wz = z + pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, wx * scaleU, wz * scaleV);
    } else if (nx >= nz) {
      uv.setXY(i, wz * scaleU, wy * scaleV);
    } else {
      uv.setXY(i, wx * scaleU, wy * scaleV);
    }
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, mat);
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

function createRoundedRectShape(w, h, r) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function createPleatedCurtain(width, height, depth, folds, mat) {
  const shape = new THREE.Shape();
  const steps = Math.max(12, folds * 8);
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
  // Extrude runs along +Z; rotate so extrusion height goes along +Y
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

function createSepiaPrintMaterial(variant) {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xc9b9a3, roughness: 0.8 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Warm parchment sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#ebe1d0');
  sky.addColorStop(0.55, '#dcd0bc');
  sky.addColorStop(1, '#c4b196');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 256);

  // Soft distant hills
  ctx.fillStyle = variant % 2 === 0 ? '#9c866d' : '#8d7a64';
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.bezierCurveTo(60, 130 + variant * 8, 160, 195 - variant * 10, 256, 150);
  ctx.lineTo(256, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();

  // Midground sepia ridge
  ctx.fillStyle = '#6f5a46';
  ctx.beginPath();
  ctx.moveTo(0, 205);
  ctx.bezierCurveTo(85, 175 + (variant % 3) * 10, 180, 215 - (variant % 2) * 18, 256, 188);
  ctx.lineTo(256, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();

  // Stylized botanical / tree silhouette
  ctx.fillStyle = '#4c3c2e';
  const tx = 58 + variant * 44;
  ctx.fillRect(tx - 3, 128, 6, 86);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(tx + Math.cos(i * 1.1) * 18, 118 + Math.sin(i * 1.4) * 14, 16 + (i % 3) * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft sepia sun / mist disc
  ctx.fillStyle = 'rgba(248, 240, 224, 0.45)';
  ctx.beginPath();
  ctx.arc(195 - variant * 28, 72 + variant * 6, 20, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 });
}

function scaleGeoUVs(geo, sx, sy = sx) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  }
  uv.needsUpdate = true;
  return geo;
}

function createBWPhotoMaterial(variant) {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xb0b0b0, roughness: 0.7 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Fine-art high-contrast B&W gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, variant === 0 ? '#e6e6e6' : '#dcdcdc');
  bg.addColorStop(1, variant === 0 ? '#9c9c9c' : '#8a8a8a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  if (variant === 0) {
    // Minimalist architectural shadow/arch B&W composition
    ctx.fillStyle = '#252525';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 128);
    ctx.arc(128, 128, 84, Math.PI, 0, false);
    ctx.lineTo(256, 128);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#efefef';
    ctx.beginPath();
    ctx.arc(128, 134, 54, Math.PI, 0, false);
    ctx.lineTo(182, 256);
    ctx.lineTo(74, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(20,20,20,0.28)';
    ctx.beginPath();
    ctx.moveTo(74, 256);
    ctx.lineTo(165, 118);
    ctx.lineTo(182, 118);
    ctx.lineTo(182, 256);
    ctx.closePath();
    ctx.fill();
  } else {
    // Organic monochrome botanical stem / horizon composition
    ctx.fillStyle = '#2e2e2e';
    ctx.fillRect(0, 178, 256, 78);
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(96, 236);
    ctx.quadraticCurveTo(118, 145, 162, 54);
    ctx.stroke();

    ctx.fillStyle = '#1f1f1f';
    const leaves = [
      [115, 165, 22, 9, -0.5],
      [136, 132, 24, 10, 0.45],
      [126, 105, 20, 8, -0.6],
      [152, 84, 22, 9, 0.35],
      [164, 54, 16, 7, -0.2],
    ];
    for (const [lx, ly, rx, ry, rot] of leaves) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.02 });
}

function createVeinedMarbleMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xf0ede8, roughness: 0.24, metalness: 0.03 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(0, 0, 256, 256);

  // Soft cloudy warm-grey mineral wash
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, 'rgba(215, 210, 202, 0.25)');
  grad.addColorStop(0.5, 'rgba(250, 248, 244, 0.1)');
  grad.addColorStop(1, 'rgba(195, 190, 182, 0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Delicate diagonal marble veining
  ctx.lineCap = 'round';
  for (let v = 0; v < 9; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(130, 126, 120, 0.32)' : 'rgba(165, 158, 148, 0.22)';
    ctx.lineWidth = v % 3 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    const y0 = v * 30 - 15;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(75, y0 + 28 + (v % 3) * 10, 170, y0 - 16, 256, y0 + 46);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.22, metalness: 0.04 });
}

function createBlackVeinedMarbleMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.18, metalness: 0.05 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5f3ef';
  ctx.fillRect(0, 0, 256, 256);

  // Crisp high-contrast dark-charcoal/black dramatic marble veins
  ctx.lineCap = 'round';
  for (let v = 0; v < 8; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(28, 30, 34, 0.72)' : 'rgba(68, 70, 74, 0.42)';
    ctx.lineWidth = v % 3 === 0 ? 3.2 : 1.5;
    ctx.beginPath();
    const y0 = v * 34 - 18;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(68, y0 + 36 + (v % 3) * 14, 165, y0 - 24, 256, y0 + 52);
    ctx.stroke();

    // Fine branching fracture capillary vein
    ctx.strokeStyle = 'rgba(34, 36, 40, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(92 + (v % 3) * 24, y0 + 18);
    ctx.quadraticCurveTo(148, y0 + 44, 215, y0 + 26);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.05 });
}

function createRossoLevantoMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0x4b151e, roughness: 0.16, metalness: 0.05 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  // Rich oxblood / Rosso Levanto burgundy marble base
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#531823');
  grad.addColorStop(0.5, '#3e1018');
  grad.addColorStop(1, '#4c1620');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp white & pale-rose crystalline veins
  ctx.lineCap = 'round';
  for (let v = 0; v < 9; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(244, 236, 232, 0.72)' : 'rgba(218, 184, 180, 0.42)';
    ctx.lineWidth = v % 3 === 0 ? 2.8 : 1.2;
    ctx.beginPath();
    const y0 = v * 28 - 10;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(80, y0 + 30, 175, y0 - 18, 256, y0 + 40);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.16, metalness: 0.05 });
}

function addMarbleCylinderLamp(parent, x, y, z, scale, mats, marbleMat) {
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);
  // White-veined marble cylinder body
  addCyl(lamp, 0.062 * scale, 0.064 * scale, 0.24 * scale, 22, marbleMat, 0, 0.12 * scale, 0);
  // Slim brushed-nickel neck collar
  addCyl(lamp, 0.015 * scale, 0.018 * scale, 0.04 * scale, 12, mats.brushedNickel, 0, 0.255 * scale, 0, { cast: false });
  // Natural linen drum shade (open-ended cylinder feel with crisp top/bottom rim)
  const shadeMat = mats.curtainBeige || mats.creamBoucle;
  const shadeGeo = new THREE.CylinderGeometry(0.152 * scale, 0.165 * scale, 0.22 * scale, 26, 1, true);
  const shade = new THREE.Mesh(shadeGeo, shadeMat);
  shade.position.y = 0.36 * scale;
  shade.castShadow = true;
  shade.receiveShadow = true;
  lamp.add(shade);
  // Subtle warm inner diffuser disc
  addCyl(lamp, 0.148 * scale, 0.148 * scale, 0.008 * scale, 24, mats.wallWhite, 0, 0.43 * scale, 0, { cast: false });
  parent.add(lamp);
  return lamp;
}

function createFrameTVArtMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.14 });
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d');
  // Subtle dark matte Frame-TV standby screen with soft architectural sheen
  const g = ctx.createLinearGradient(0, 0, 512, 288);
  g.addColorStop(0, '#17191c');
  g.addColorStop(0.5, '#111316');
  g.addColorStop(1, '#1c1f22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 288);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.14, metalness: 0.25 });
}

const SHARED_HOOK_MAT = new THREE.MeshStandardMaterial({ color: 0xc0c5cc, metalness: 0.85, roughness: 0.3 });
const EDITORIAL_BOOK_MATS = [
  0xd8cfc2, 0xc4a46c, 0x86927c, 0xb57c62, 0x6c7880, 0xe4ddd0,
].map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 }));

function addBookRow(parent, x, y, z, length, alongAxis, heightRange, seed = 1) {
  let cursor = -length * 0.5 + 0.015;
  let i = 0;
  while (cursor < length * 0.5 - 0.025) {
    const thick = 0.018 + ((i * 7 + seed * 3) % 4) * 0.006;
    const h = heightRange[0] + ((i * 11 + seed * 5) % 10) / 10 * (heightRange[1] - heightRange[0]);
    const depth = 0.14 + ((i * 5 + seed) % 3) * 0.015;
    const bMat = EDITORIAL_BOOK_MATS[(i + seed) % EDITORIAL_BOOK_MATS.length];
    if (alongAxis === 'x') {
      addBox(parent, thick - 0.002, h, depth, bMat, x + cursor + thick * 0.5, y + h * 0.5, z);
    } else {
      addBox(parent, depth, h, thick - 0.002, bMat, x, y + h * 0.5, z + cursor + thick * 0.5);
    }
    cursor += thick + 0.002;
    i++;
  }
}

function addHangerCoat(parent, x, y, z, mat, rotateY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotateY;
  // Hook & hanger bar (shared metallic material — zero per-coat allocation)
  addCyl(g, 0.004, 0.004, 0.09, 6, SHARED_HOOK_MAT, 0, -0.04, 0, { cast: false });
  addBox(g, 0.38, 0.014, 0.018, mat, 0, -0.09, 0, { cast: false });
  // Stylized draped coat silhouette
  addBox(g, 0.40, 0.74, 0.065, mat, 0, -0.47, 0);
  parent.add(g);
}

// ---------- 1. WIATROŁAP (X = 5.55..7.75, Z = 5.60..8.15) ----------

function buildWiatrolap(root, { mats, interactives }) {
  const g = new THREE.Group();
  g.name = 'Wiatrolap';
  root.add(g);

  // --- East wall (X = 7.75, Z = 5.60..8.15): ONLY wall with linen wallpaper + tileCocoVerd 15 cm skirting ---
  const eastLen = 8.15 - 5.60;
  const eastMidZ = (5.60 + 8.15) * 0.5;
  // Vertical glossy olive tile skirting (Y = 0..0.15) with true world-space UV mapping (1.40 m tile scale -> crisp vertical tiles, never squashed!)
  addWorldUVBox(g, 0.012, 0.15, eastLen, mats.tileCocoVerd, 7.743, 0.075, eastMidZ, 1 / 1.40, 1 / 1.40, { cast: false });
  addBox(g, 0.016, 0.012, eastLen, mats.naturalOak, 7.741, 0.156, eastMidZ, { cast: false });
  // Woven beige linen wallpaper (Y = 0.15..2.50) with world-space UV mapping (1.20 m scale)
  addWorldUVBox(g, 0.008, 2.35, eastLen, mats.wallpaperLinen, 7.745, 1.325, eastMidZ, 1 / 1.20, 1 / 1.20, { cast: false });
  // Deep olive upper wall band (Y = 2.50..2.80)
  addBox(g, 0.010, 0.30, eastLen, mats.wallOliveVestibule, 7.744, 2.65, eastMidZ, { cast: false });

  // --- West wall (X = 5.55, Z = 5.60..8.15, Y = 0..2.50): Flat vertical naturalOak cladding across West wall ---
  // Respects Garderoba pocket doorway Z = 6.55..7.35 (Y = 0..2.50, oak jamb to 7.355) & recessed bench cabinet Z = 7.40..8.15
  const westOakSegs = [
    [5.60, 6.55],
    [7.355, 7.40],
  ];
  for (const [z0, z1] of westOakSegs) {
    const len = z1 - z0;
    const mid = (z0 + z1) * 0.5;
    addBox(g, 0.012, 2.50, len, mats.naturalOak, 5.556, 1.25, mid, { cast: false });
  }

  // --- South (Wiatrołap) face of Portal Piers (Z = 5.60, Y = 0..2.50, X = 5.55..5.90 & 7.40..7.75): flat vertical naturalOak cladding ---
  // Extruded cleanly around the exact R20 portal opening (X = 5.90..7.40, H = 2.48, R = 0.20) so the rounded reveal stays white plaster
  const portalOakShape = new THREE.Shape();
  portalOakShape.moveTo(5.55, 0);
  portalOakShape.lineTo(5.90, 0);
  portalOakShape.lineTo(5.90, 2.28);
  portalOakShape.absarc(6.10, 2.28, 0.20, Math.PI, Math.PI * 0.5, true);
  portalOakShape.lineTo(7.20, 2.48);
  portalOakShape.absarc(7.20, 2.28, 0.20, Math.PI * 0.5, 0, true);
  portalOakShape.lineTo(7.40, 0);
  portalOakShape.lineTo(7.75, 0);
  portalOakShape.lineTo(7.75, 2.50);
  portalOakShape.lineTo(5.55, 2.50);
  portalOakShape.closePath();
  const portalOakGeo = scaleGeoUVs(new THREE.ExtrudeGeometry(portalOakShape, { depth: 0.010, bevelEnabled: false, curveSegments: 20 }), 0.5, 0.45);
  const portalOakMesh = new THREE.Mesh(portalOakGeo, mats.naturalOak);
  portalOakMesh.position.set(0, 0, 5.601);
  portalOakMesh.castShadow = false;
  portalOakMesh.receiveShadow = true;
  g.add(portalOakMesh);

  // 10 cm white baseboards (mats.whiteMdf) on Wiatrołap oak cladding: South pillar (X = 7.50..7.75 at Z = 8.15 face), West wall oak segments, North piers
  addBox(g, 0.25, 0.10, 0.014, mats.whiteMdf, 7.625, 0.05, 8.143, { cast: false });
  for (const [z0, z1] of westOakSegs) {
    addBox(g, 0.014, 0.10, z1 - z0, mats.whiteMdf, 5.563, 0.05, (z0 + z1) * 0.5, { cast: false });
  }
  addBox(g, 0.35, 0.10, 0.014, mats.whiteMdf, 5.725, 0.05, 5.613, { cast: false });
  addBox(g, 0.35, 0.10, 0.014, mats.whiteMdf, 7.575, 0.05, 5.613, { cast: false });

  // Continuous deep olive upper band around Wiatrołap perimeter (Y = 2.50..2.80)
  addBox(g, 0.010, 0.30, eastLen, mats.wallOliveVestibule, 5.556, 2.65, eastMidZ, { cast: false });
  addBox(g, 2.20, 0.30, 0.010, mats.wallOliveVestibule, 6.65, 2.65, 8.144, { cast: false });
  addBox(g, 2.20, 0.30, 0.010, mats.wallOliveVestibule, 6.65, 2.65, 5.606, { cast: false });

  // --- East Wall Tall Rounded Black-Framed Mirror behind Console (W = 1.32, H = 1.94, R = 0.18, Y = 0.44..2.38, X = 7.736) ---
  const mirrorGrp = new THREE.Group();
  mirrorGrp.position.set(7.736, 1.36, 6.875); // 150 x 200 cm, Y = 0.36..2.36
  mirrorGrp.rotation.y = -Math.PI / 2; // Local +Z points toward -X (into Wiatrołap)
  const frameShape = createRoundedRectShape(1.50, 2.00, 0.20);
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 20 });
  const frameMesh = new THREE.Mesh(frameGeo, mats.matteBlack);
  frameMesh.castShadow = true;
  mirrorGrp.add(frameMesh);

  const glassShape = createRoundedRectShape(1.468, 1.968, 0.184);
  const glassMesh = new THREE.Mesh(new THREE.ShapeGeometry(glassShape, 20), mats.mirror);
  glassMesh.position.z = 0.024;
  mirrorGrp.add(glassMesh);
  g.add(mirrorGrp);

  // --- East Wall Sidney Oak Console (114x43x82 cm, Z = 6.12..7.26, X = 7.275..7.705, clear of front door & mirror!) ---
  // Flush continuous C-curved wrap-around monolith ends (Y = 0..0.82) enclosing 2 handleless drawers & hollow carcass recess
  const cons = new THREE.Group();
  cons.position.set(7.715, 0, 6.875); // 120 x 45 cm, Z = 6.275..7.475, X = 7.265..7.715 (clear of mirror)
  g.add(cons);

  const cHalf = 0.60;   // total Z span = 1.20 m (Z = 6.275..7.475)
  const cDepth = 0.45;  // total X depth = 0.45 m
  const cR = 0.205;     // sweeping C-curve wrap-around end radius
  const cavHalf = cHalf - cR; // 0.375 -> 0.75 m open center span between monolith ends

  // Flush top slab (Y = 0.790..0.820) matching exact outer C-curved contour
  const sidneyPlan = new THREE.Shape();
  sidneyPlan.moveTo(0, -cHalf);
  sidneyPlan.lineTo(-cDepth + cR, -cHalf);
  sidneyPlan.absarc(-cDepth + cR, -cHalf + cR, cR, -Math.PI * 0.5, -Math.PI, true);
  sidneyPlan.lineTo(-cDepth, cHalf - cR);
  sidneyPlan.absarc(-cDepth + cR, cHalf - cR, cR, Math.PI, Math.PI * 0.5, true);
  sidneyPlan.lineTo(0, cHalf);
  sidneyPlan.closePath();

  const topGeo = scaleGeoUVs(new THREE.ExtrudeGeometry(sidneyPlan, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 24,
  }), 0.85, 0.85);
  topGeo.rotateX(Math.PI / 2);
  const topSlab = new THREE.Mesh(topGeo, mats.naturalOak);
  topSlab.position.y = 0.816;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  cons.add(topSlab);

  // Continuous flush C-curved wrap-around monolith end legs (Y = 0..0.792) on North & South ends
  const makeMonolithEnd = (isSouth) => {
    const sh = new THREE.Shape();
    if (!isSouth) {
      sh.moveTo(0, -cHalf);
      sh.lineTo(-cDepth + cR, -cHalf);
      sh.absarc(-cDepth + cR, -cHalf + cR, cR, -Math.PI * 0.5, -Math.PI, true);
      sh.lineTo(-cDepth, -cavHalf);
      sh.lineTo(0, -cavHalf);
    } else {
      sh.moveTo(0, cavHalf);
      sh.lineTo(-cDepth, cavHalf);
      sh.lineTo(-cDepth, cHalf - cR);
      sh.absarc(-cDepth + cR, cHalf - cR, cR, Math.PI, Math.PI * 0.5, true);
      sh.lineTo(0, cHalf);
    }
    sh.closePath();
    const geo = scaleGeoUVs(new THREE.ExtrudeGeometry(sh, { depth: 0.792, bevelEnabled: false, curveSegments: 24 }), 0.75, 0.75);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mats.naturalOak);
    mesh.position.y = 0.792;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  cons.add(makeMonolithEnd(false));
  cons.add(makeMonolithEnd(true));

  // Hollow drawer carcass between the two monolith ends (Y = 0.605..0.792, Z = -0.375..+0.375)
  addBox(cons, cDepth - 0.01, 0.018, cavHalf * 2, mats.naturalOak, -(cDepth - 0.01) * 0.5, 0.614, 0); // carcass floor
  addBox(cons, 0.022, 0.175, cavHalf * 2, mats.naturalOak, -0.011, 0.706, 0);                         // carcass back
  addBox(cons, cDepth - 0.03, 0.170, 0.016, mats.naturalOak, -(cDepth - 0.03) * 0.5, 0.706, 0);      // center divider

  // Two interactive flush HANDLELESS drawers in the flat front span (slideX toward -X)
  const drawerSpecs = [
    { id: 'wiatrolap_console_drawer_n', label: 'Szuflada konsoli wiatrołapu (L)', z: -0.197 },
    { id: 'wiatrolap_console_drawer_s', label: 'Szuflada konsoli wiatrołapu (P)', z: 0.197 },
  ];
  for (const ds of drawerSpecs) {
    const holder = new THREE.Group();
    holder.position.set(0, 0.705, ds.z);
    cons.add(holder);

    const drawer = new THREE.Group();
    holder.add(drawer);
    // Flush handleless oak front face with crisp 3 mm shadow reveal (zero nickel knobs)
    addBox(drawer, 0.020, 0.162, 0.380, mats.naturalOak, -cDepth + 0.010, 0, 0);
    // Drawer box interior (clears hollow carcass cleanly when opened)
    addBox(drawer, 0.34, 0.016, 0.344, mats.naturalOak, -0.24, -0.062, 0);
    addBox(drawer, 0.34, 0.12, 0.016, mats.naturalOak, -0.24, -0.006, -0.164);
    addBox(drawer, 0.34, 0.12, 0.016, mats.naturalOak, -0.24, -0.006, 0.164);
    addBox(drawer, 0.016, 0.12, 0.344, mats.naturalOak, -0.075, -0.006, 0);

    interactives.registerOpenable({
      id: ds.id,
      label: ds.label,
      type: 'slideX',
      object: drawer,
      closedVal: 0,
      openVal: -0.24,
    });
  }

  // Console top styling (ceramic tray + olive ceramic vase)
  addCyl(cons, 0.095, 0.085, 0.018, 20, mats.ceramicWhite, -0.21, 0.829, 0.28);
  addCyl(cons, 0.032, 0.052, 0.17, 18, mats.ceramicSage, -0.20, 0.905, -0.31);

  // --- 3-Tier Stacked Caramel Round Woven Pouf (mats.caramelWoven) tucked beneath console ---
  const pouf = new THREE.Group();
  pouf.position.set(7.44, 0, 6.875);
  g.add(pouf);
  const tierRadii = [0.225, 0.215, 0.205];
  tierRadii.forEach((r, idx) => {
    const ty = 0.060 + idx * 0.118;
    addCyl(pouf, r * 0.96, r * 0.96, 0.12, 24, mats.caramelWoven, 0, ty, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, 0.055, 10, 24), mats.caramelWoven);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ty;
    ring.castShadow = true;
    ring.receiveShadow = true;
    pouf.add(ring);
  });

  // --- West Wall Recessed Oak Bench Cabinet (Arkusz 43 — P05: X = 5.15..5.55, Z = 7.40..8.15, Y = 0..2.50) ---
  // Entire 40 cm cabinet recessed INTO Garderoba with front FLUSH at X = 5.55 (ZERO protrusion into Wiatrołap!)
  // Layout: 4 cm N blenda (7.40..7.44) + 67 cm clear opening (7.44..8.11) + 4 cm S blenda (8.11..8.15) + 4 cm top blenda (Y = 2.46..2.50)
  const niche = new THREE.Group();
  niche.name = 'WiatrolapRecessedBench';
  niche.position.set(5.55, 0, 7.775); // Local X = -0.40..0.00 (world 5.15..5.55), Local Z = -0.375..+0.375 (world 7.40..8.15)
  g.add(niche);

  const nClearW = 0.67;
  const nHalfClear = nClearW * 0.5; // 0.335 (local Z = -0.335..+0.335 -> world Z = 7.44..8.11)
  // Carcass back panel (X_local = -0.40..-0.38), side cheeks & top soffit
  addBox(niche, 0.020, 2.50, 0.75, mats.naturalOak, -0.390, 1.25, 0);                 // Back panel (world X = 5.15..5.17)
  addBox(niche, 0.380, 2.46, 0.020, mats.naturalOak, -0.190, 1.23, -nHalfClear - 0.01); // North inner cheek
  addBox(niche, 0.380, 2.46, 0.020, mats.naturalOak, -0.190, 1.23, nHalfClear + 0.01);  // South inner cheek
  addBox(niche, 0.400, 0.040, 0.75, mats.naturalOak, -0.200, 2.480, 0);                 // Top 4 cm blenda & cap (Y = 2.46..2.50)
  // Flush 4 cm North & South front blendas (flush at X_local = 0 -> world X = 5.55)
  addBox(niche, 0.020, 2.46, 0.040, mats.naturalOak, -0.010, 1.23, -0.355);             // N blenda (Z = 7.40..7.44)
  addBox(niche, 0.020, 2.46, 0.040, mats.naturalOak, -0.010, 1.23, 0.355);              // S blenda (Z = 8.11..8.15)
  // Bottom deck (Y = 0..0.02) & seat structural deck (Y = 0.38..0.40) recessed behind 2 cm drawer fronts
  addBox(niche, 0.360, 0.020, nClearW, mats.naturalOak, -0.200, 0.010, 0);
  addBox(niche, 0.360, 0.020, nClearW, mats.naturalOak, -0.200, 0.390, 0);

  // Two interactive 20 + 20 cm (67 cm wide, 40 cm deep) flush oak tip-on drawers below seat (Y = 0..0.40)
  const benchDrawers = [
    { id: 'wiatrolap_bench_drawer_bot', label: 'Szuflada dolna siedziska (wiatrołap)', y: 0.100 },
    { id: 'wiatrolap_bench_drawer_top', label: 'Szuflada górna siedziska (wiatrołap)', y: 0.300 },
  ];
  for (const bd of benchDrawers) {
    const holder = new THREE.Group();
    holder.position.set(0, bd.y, 0);
    niche.add(holder);

    const drw = new THREE.Group();
    holder.add(drw);
    // Flush oak tip-on front (front face at X_local = 0 -> world X = 5.55, 2 mm reveals)
    addBox(drw, 0.020, 0.196, nClearW - 0.004, mats.naturalOak, -0.010, 0, 0);
    // Hollow oak drawer box (34 cm deep inside carcass)
    addBox(drw, 0.340, 0.016, nClearW - 0.036, mats.naturalOak, -0.190, -0.072, 0, { cast: false });
    addBox(drw, 0.340, 0.136, 0.016, mats.naturalOak, -0.190, -0.012, -(nClearW - 0.052) * 0.5, { cast: false });
    addBox(drw, 0.340, 0.136, 0.016, mats.naturalOak, -0.190, -0.012, (nClearW - 0.052) * 0.5, { cast: false });
    addBox(drw, 0.016, 0.136, nClearW - 0.036, mats.naturalOak, -0.352, -0.012, 0, { cast: false });

    interactives.registerOpenable({
      id: bd.id,
      label: bd.label,
      type: 'slideX',
      object: drw,
      closedVal: 0,
      openVal: 0.28,
    });
  }

  // 10 cm cream bouclé seat cushion (Y = 0.40..0.50) & 25 cm tall upholstered backrest (Y = 0.50..0.75)
  addBox(niche, 0.376, 0.100, nClearW - 0.004, mats.creamBoucle, -0.190, 0.450, 0);
  addBox(niche, 0.050, 0.250, nClearW - 0.004, mats.creamBoucle, -0.355, 0.625, 0);

  // 4 round brushed-nickel coat hooks (Ø4 cm, 13 cm spacing) at Y = 1.80
  for (let i = 0; i < 4; i++) {
    const hz = -0.195 + i * 0.13;
    const stem = addCyl(niche, 0.007, 0.007, 0.032, 10, mats.brushedNickel, -0.364, 1.80, hz, { cast: false });
    stem.rotation.z = Math.PI / 2;
    const knob = addCyl(niche, 0.020, 0.020, 0.014, 16, mats.brushedNickel, -0.342, 1.80, hz, { cast: false });
    knob.rotation.z = Math.PI / 2;
  }

  // Upper interactive 67 × 31 × 40 cm flush oak tip-on cabinet above hooks (Y = 2.15..2.46, hollow inside!)
  addBox(niche, 0.360, 0.020, nClearW, mats.naturalOak, -0.200, 2.160, 0); // Bottom shelf (Y = 2.15..2.17)
  addBox(niche, 0.360, 0.020, nClearW, mats.naturalOak, -0.200, 2.450, 0); // Top board (Y = 2.44..2.46)
  {
    const upperDoorW = nClearW - 0.004; // 0.666 m
    const upperDoorH = 0.306;           // Y = 2.152..2.458 (fits cleanly in 2.15..2.46)
    const upperPivot = new THREE.Group();
    upperPivot.position.set(-0.010, 2.152, -upperDoorW * 0.5); // Hinged on North side, swings +X into Wiatrołap
    niche.add(upperPivot);
    addBox(upperPivot, 0.020, upperDoorH, upperDoorW, mats.naturalOak, 0, upperDoorH * 0.5, upperDoorW * 0.5);

    interactives.registerOpenable({
      id: 'wiatrolap_bench_upper_door',
      label: 'Szafka górna nad siedziskiem (wiatrołap)',
      type: 'hingeY',
      object: upperPivot,
      closedVal: 0,
      openVal: 1.48,
    });
  }
}

// ---------- 2. GARDEROBA PARTER (X = 4.08..5.45, Z = 5.47..8.15) — Arkusz 43 (P05) ----------

function buildGarderobaParter(root, { mats, interactives }) {
  const g = new THREE.Group();
  g.name = 'GarderobaParter';
  root.add(g);

  const H = LEVELS.PARTER_CEIL; // 2.80
  const lightSandMat = new THREE.MeshStandardMaterial({ color: 0xddd4c6, roughness: 0.86, metalness: 0 });
  const warmIvoryMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe1, roughness: 0.88, metalness: 0 });

  // Helper: North wing tapered shelf/deck slab (Z = 5.47..6.07 for X = 4.08..5.09, tapering to 45 cm depth Z = 5.92 at X = 5.45,
  // notched cleanly around 17 × 19 cm NE plumbing shaft at X = 5.28..5.45, Z = 5.47..5.66)
  const addNorthWingSlab = (yCenter, thick = 0.020, xMin = 4.10, zMin = 5.49) => {
    const sh = new THREE.Shape();
    sh.moveTo(xMin, zMin);
    sh.lineTo(5.28, zMin);
    sh.lineTo(5.28, 5.66);
    sh.lineTo(5.43, 5.66);
    sh.lineTo(5.43, 5.92);
    sh.lineTo(5.09, 6.07);
    sh.lineTo(xMin, 6.07);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mats.greigeMdf);
    mesh.position.y = yCenter + thick * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  };

  // --- 10 cm white baseboards on East partition (X = 5.45 face, Garderoba side) ---
  addBox(g, 0.014, 0.10, 0.48, mats.whiteMdf, 5.443, 0.05, 6.31, { cast: false });  // Z = 6.07..6.55
  addBox(g, 0.014, 0.10, 0.05, mats.whiteMdf, 5.443, 0.05, 7.375, { cast: false }); // Z = 7.35..7.40

  // --- 17 × 19 cm NE Plumbing Shaft Enclosure (X = 5.28..5.45, Z = 5.47..5.66, full height Y = 0..2.80) ---
  addBox(g, 0.17, H, 0.19, mats.greigeMdf, 5.365, H * 0.5, 5.565);

  // --- Garderoba SE Enclosure above recessed Wiatrołap bench (X = 5.15..5.45, Z = 7.40..8.15, Y = 2.50..2.80) ---
  addBox(g, 0.30, 0.30, 0.75, mats.greigeMdf, 5.30, 2.65, 7.775);

  // --- Back Panels & Outer End Cheeks (rectangular 60 | 44 | 60 | 44 | 60 cm layout, ZERO 45° chamfers!) ---
  addBox(g, 0.020, H, 2.68, mats.greigeMdf, 4.090, H * 0.5, 6.81);     // Full West back panel (Z = 5.47..8.15)
  addBox(g, 1.20, H, 0.020, mats.greigeMdf, 4.680, H * 0.5, 5.480);    // North wing back panel (X = 4.08..5.28)
  addBox(g, 1.07, H, 0.020, mats.greigeMdf, 4.615, H * 0.5, 8.140);    // South wing back panel (shortened to 107 cm: X = 4.08..5.15!)
  addBox(g, 0.020, H, 0.26, mats.greigeMdf, 5.440, H * 0.5, 5.79);     // North wing East end cheek (Z = 5.66..5.92)
  addBox(g, 0.020, H, 0.60, mats.greigeMdf, 5.140, H * 0.5, 7.85);     // South wing East end cheek against recessed bench (X = 5.13..5.15)

  // --- Continuous 2 cm Bottom Deck (Y = 0..0.02) & Top Cap (Y = 2.78..2.80) across entire U-layout ---
  addNorthWingSlab(0.010, 0.020, 4.08, 5.47);                          // North wing bottom deck
  addNorthWingSlab(H - 0.010, 0.020, 4.08, 5.47);                      // North wing top cap
  addBox(g, 0.60, 0.020, 1.48, mats.greigeMdf, 4.38, 0.010, 6.81);     // West run bottom deck (Z = 6.07..7.55)
  addBox(g, 0.60, 0.020, 1.48, mats.greigeMdf, 4.38, H - 0.010, 6.81); // West run top cap (Z = 6.07..7.55)
  addBox(g, 1.07, 0.020, 0.60, mats.greigeMdf, 4.615, 0.010, 7.85);    // South wing bottom deck (X = 4.08..5.15, Z = 7.55..8.15)
  addBox(g, 1.07, 0.020, 0.60, mats.greigeMdf, 4.615, H - 0.010, 7.85);// South wing top cap

  // --- Full Vertical Dividers at Z = 6.07 (6.07..6.09) & Z = 7.55 (7.53..7.55), plus Central Tower Cheeks (6.51..6.53 & 7.09..7.11) ---
  // Exact 60 | 44 | 60 | 44 | 60 cm layout along Z = 5.47..8.15
  addBox(g, 0.58, H - 0.04, 0.020, mats.greigeMdf, 4.39, H * 0.5, 6.080); // North wing / NW bay divider (Z = 6.07..6.09)
  addBox(g, 0.58, H - 0.04, 0.020, mats.greigeMdf, 4.39, H * 0.5, 6.520); // Central tower North cheek (Z = 6.51..6.53)
  addBox(g, 0.58, H - 0.04, 0.020, mats.greigeMdf, 4.39, H * 0.5, 7.100); // Central tower South cheek (Z = 7.09..7.11)
  addBox(g, 0.58, H - 0.04, 0.020, mats.greigeMdf, 4.39, H * 0.5, 7.540); // SW bay / South wing divider (Z = 7.53..7.55)

  // --- Central Drawer Tower (60 cm outer, 56 cm clear Z = 6.53..7.09, X = 4.10..4.68) ---
  // 30 cm bottom open boot bay (Y = 0.02..0.32) + 2 cm deck (Y = 0.32..0.34)
  addBox(g, 0.58, 0.020, 0.56, mats.greigeMdf, 4.39, 0.330, 6.81);
  // Counter deck above 4 drawers (Y = 1.14..1.16)
  addBox(g, 0.58, 0.020, 0.56, mats.greigeMdf, 4.39, 1.150, 6.81);
  // Tall boots & shoes neatly placed inside the 30 cm open bottom boot bay
  for (const [bz, bh, bm] of [[6.62, 0.22, lightSandMat], [6.73, 0.22, lightSandMat], [6.89, 0.14, warmIvoryMat], [7.00, 0.14, warmIvoryMat]]) {
    addBox(g, 0.24, bh, 0.090, bm, 4.39, 0.020 + bh * 0.5, bz, { cast: false });
  }

  // ALL 4 interactive 20 cm tip-on drawers (Y = 0.34..1.14, 56 cm clear width)
  const gardDrawerMeta = [
    { id: 'garderoba_p_drawer_4', label: 'Szuflada garderoby parter (4 — dolna)', y: 0.440 },
    { id: 'garderoba_p_drawer_3', label: 'Szuflada garderoby parter (3)', y: 0.640 },
    { id: 'garderoba_p_drawer_2', label: 'Szuflada garderoby parter (2)', y: 0.840 },
    { id: 'garderoba_p_drawer_1', label: 'Szuflada garderoby parter (1 — górna)', y: 1.040 },
  ];
  for (const dm of gardDrawerMeta) {
    const holder = new THREE.Group();
    holder.position.set(4.668, dm.y, 6.81);
    g.add(holder);

    const dr = new THREE.Group();
    holder.add(dr);
    // Clean handleless 56 cm greige tip-on drawer front
    addBox(dr, 0.020, 0.194, 0.556, mats.greigeMdf, 0, 0, 0);
    // Full drawer box
    addBox(dr, 0.50, 0.016, 0.520, mats.greigeMdf, -0.26, -0.075, 0, { cast: false });
    addBox(dr, 0.50, 0.140, 0.016, mats.greigeMdf, -0.26, -0.010, -0.252, { cast: false });
    addBox(dr, 0.50, 0.140, 0.016, mats.greigeMdf, -0.26, -0.010, 0.252, { cast: false });
    addBox(dr, 0.016, 0.140, 0.520, mats.greigeMdf, -0.502, -0.010, 0, { cast: false });

    interactives.registerOpenable({
      id: dm.id,
      label: dm.label,
      type: 'slideX',
      object: dr,
      closedVal: 0,
      openVal: 0.30,
    });
  }

  // 3 shelves above central drawers (38 / 38 / 45 / 35 cm bays -> decks at Y = 1.54, 1.94, 2.41; centers 1.55, 1.95, 2.42)
  for (const sy of [1.55, 1.95, 2.42]) {
    addBox(g, 0.58, 0.020, 0.56, mats.greigeMdf, 4.39, sy, 6.81);
  }
  // Folded cream/beige knitwear & boxes on central shelves
  addBox(g, 0.30, 0.12, 0.24, mats.creamBoucle, 4.39, 1.62, 6.68, { cast: false });
  addBox(g, 0.28, 0.10, 0.22, warmIvoryMat, 4.39, 1.73, 6.68, { cast: false });
  addBox(g, 0.30, 0.14, 0.24, lightSandMat, 4.39, 2.03, 6.92, { cast: false });
  addBox(g, 0.34, 0.20, 0.24, mats.whiteMdf, 4.39, 2.53, 6.68, { cast: false });
  addBox(g, 0.34, 0.20, 0.24, mats.creamBoucle, 4.39, 2.53, 6.94, { cast: false });

  // --- Aligned Shelves (Y = 0.33, 0.65, 1.95, 2.42) & 128 cm Hanging Rods (Y = 1.885) across ALL 4 Flanking/Wing Zones ---
  const alignedYs = [0.33, 0.65, 1.95, 2.42];
  for (const sy of alignedYs) {
    // North wing tapered shelves (Z = 5.49..6.07, X = 4.10..5.43)
    addNorthWingSlab(sy, 0.020, 4.10, 5.49);
    // NW 42 cm bay shelves (Z = 6.09..6.51)
    addBox(g, 0.58, 0.020, 0.42, mats.greigeMdf, 4.39, sy, 6.30);
    // SW 42 cm bay shelves (Z = 7.11..7.53)
    addBox(g, 0.58, 0.020, 0.42, mats.greigeMdf, 4.39, sy, 7.32);
    // South wing shelves (shortened to 107 cm: X = 4.10..5.13, Z = 7.55..8.13)
    addBox(g, 1.03, 0.020, 0.58, mats.greigeMdf, 4.615, sy, 7.84);
  }

  // 1) North wing hanging rod (Y = 1.885, 128 cm bay Y = 0.66..1.94) + coats
  const nRod = addCyl(g, 0.012, 0.012, 1.30, 12, mats.brushedNickel, 4.76, 1.885, 5.77);
  nRod.rotation.z = Math.PI / 2;
  addHangerCoat(g, 4.54, 1.885, 5.77, warmIvoryMat, Math.PI / 2);
  addHangerCoat(g, 4.74, 1.885, 5.77, mats.creamBoucle, Math.PI / 2);
  addHangerCoat(g, 4.94, 1.885, 5.77, lightSandMat, Math.PI / 2);
  addHangerCoat(g, 5.14, 1.885, 5.77, mats.curtainBeige, Math.PI / 2);

  // 2) NW 42 cm bay hanging rod (Y = 1.885, Z = 6.09..6.51) + coats
  const nwRod = addCyl(g, 0.012, 0.012, 0.42, 12, mats.brushedNickel, 4.39, 1.885, 6.30);
  nwRod.rotation.x = Math.PI / 2;
  addHangerCoat(g, 4.39, 1.885, 6.23, mats.creamBoucle, 0);
  addHangerCoat(g, 4.39, 1.885, 6.38, warmIvoryMat, 0);

  // 3) SW 42 cm bay hanging rod (Y = 1.885, Z = 7.11..7.53) + coats
  const swRod = addCyl(g, 0.012, 0.012, 0.42, 12, mats.brushedNickel, 4.39, 1.885, 7.32);
  swRod.rotation.x = Math.PI / 2;
  addHangerCoat(g, 4.39, 1.885, 7.25, lightSandMat, 0);
  addHangerCoat(g, 4.39, 1.885, 7.40, mats.curtainBeige, 0);

  // 4) South wing hanging rod (Y = 1.885, X = 4.10..5.13 behind recessed Wiatrołap bench) + coats
  const sRod = addCyl(g, 0.012, 0.012, 1.03, 12, mats.brushedNickel, 4.615, 1.885, 7.84);
  sRod.rotation.z = Math.PI / 2;
  addHangerCoat(g, 4.52, 1.885, 7.84, mats.creamBoucle, Math.PI / 2);
  addHangerCoat(g, 4.74, 1.885, 7.84, warmIvoryMat, Math.PI / 2);
  addHangerCoat(g, 4.94, 1.885, 7.84, lightSandMat, Math.PI / 2);

  // Upper shelf storage boxes (resting cleanly on Y = 1.96 & Y = 2.43)
  const boxSpecs = [
    [4.75, 2.07, 7.84, warmIvoryMat],
    [4.99, 2.07, 7.84, mats.creamBoucle],
    [4.80, 2.54, 5.77, lightSandMat],
    [5.08, 2.54, 5.77, mats.whiteMdf],
    [4.39, 2.07, 7.32, mats.creamBoucle],
    [4.39, 2.07, 6.30, warmIvoryMat],
  ];
  for (const [bx, by, bz, bm] of boxSpecs) {
    addBox(g, 0.22, 0.20, 0.28, bm, bx, by, bz, { cast: false });
  }

  return g;
}

// ---------- 3. HOL / KORYTARZ (X = 2.42..8.00, Z = 2.80..5.35) ----------

function buildHolAndCorridor(root, { mats, interactives }) {
  const g = new THREE.Group();
  g.name = 'HolCorridor';
  root.add(g);

  // === A. Corridor Utility Closet (Arkusz 46 — P08: strictly X = 3.69..5.30, Z = 3.35..3.95, 161x60x280 cm) ===
  const closet = new THREE.Group();
  closet.name = 'CorridorUtilityCloset';
  g.add(closet);

  const H = LEVELS.PARTER_CEIL; // 2.80
  // Outer carcass (recessed 2.2 cm behind flush door plane Z = 3.95)
  addBox(closet, 1.61, H, 0.020, mats.whiteMdf, 4.495, H * 0.5, 3.360);           // Back panel
  addBox(closet, 0.020, 2.60, 0.558, mats.whiteMdf, 3.700, 1.40, 3.649);          // West outer carcass wall (X = 3.69..3.71)
  addBox(closet, 0.020, 2.60, 0.558, mats.whiteMdf, 5.290, 1.40, 3.649);          // East outer carcass wall (X = 5.28..5.30)
  addBox(closet, 1.57, 0.100, 0.530, mats.whiteMdf, 4.495, 0.050, 3.635);         // 10 cm recessed plinth (Y = 0..0.10)
  addBox(closet, 1.57, 0.020, 0.558, mats.whiteMdf, 4.495, 0.110, 3.649);         // 2 cm bottom deck (Y = 0.10..0.12)
  addBox(closet, 1.57, 0.020, 0.558, mats.whiteMdf, 4.495, 2.690, 3.649);         // 2 cm top carcass deck (Y = 2.68..2.70)
  // Flush 10 cm top blenda (Y = 2.70..2.80) & flush 2 cm side blendas (Y = 0.10..2.70) at Z = 3.95
  addBox(closet, 1.61, 0.100, 0.580, mats.whiteMdf, 4.495, 2.750, 3.660);         // Top blenda & ceiling closure flush at Z = 3.95
  addBox(closet, 0.020, 2.60, 0.022, mats.whiteMdf, 3.700, 1.400, 3.939);         // West 2 cm flush side blenda
  addBox(closet, 0.020, 2.60, 0.022, mats.whiteMdf, 5.290, 1.400, 3.939);         // East 2 cm flush side blenda
  // Center 2 + 2 = 4 cm double carcass divider (X = 4.48..4.52, Y = 0.12..2.68)
  addBox(closet, 0.020, 2.56, 0.550, mats.whiteMdf, 4.490, 1.400, 3.645);
  addBox(closet, 0.020, 2.56, 0.550, mats.whiteMdf, 4.510, 1.400, 3.645);

  // LEFT/WEST MODULE (X = 3.71..4.48): full-width top shelf at Y = 2.33..2.35 (33 cm top bay Y = 2.35..2.68)
  addBox(closet, 0.77, 0.020, 0.54, mats.whiteMdf, 4.095, 2.340, 3.64);
  // Internal vertical divider (X = 4.00..4.02, Y = 0.12..2.33) splitting 29 cm left col & center mop/shelf col
  addBox(closet, 0.020, 2.21, 0.54, mats.whiteMdf, 4.010, 1.225, 3.64);
  // Left 29 cm column (X = 3.71..4.00): 178 cm tall ironing-board/drying-rack niche (Y = 0.12..1.90) + shelf + 41 cm bay
  addBox(closet, 0.29, 0.020, 0.54, mats.whiteMdf, 3.855, 1.910, 3.64);
  // Folded ironing board leaning neatly inside 29 cm left column
  const boardGrp = new THREE.Group();
  boardGrp.position.set(3.855, 0.12, 3.56);
  boardGrp.rotation.x = -0.06;
  addBox(boardGrp, 0.23, 1.28, 0.032, mats.creamBoucle, 0, 0.66, 0, { cast: false });
  addCyl(boardGrp, 0.009, 0.009, 1.16, 8, mats.brushedNickel, -0.06, 0.58, 0.03, { cast: false });
  addCyl(boardGrp, 0.009, 0.009, 1.16, 8, mats.brushedNickel, 0.06, 0.58, 0.03, { cast: false });
  closet.add(boardGrp);

  // Center column (X = 4.02..4.48): 88 cm mop/bucket niche (Y = 0.12..1.00) + 3×28 cm bays + 41 cm bay
  for (const sy of [1.01, 1.31, 1.61, 1.91]) {
    addBox(closet, 0.46, 0.020, 0.54, mats.whiteMdf, 4.250, sy, 3.64);
  }
  // Mop & bucket neatly fitted inside 88 cm mop niche (Y = 0.12..1.00)
  const mopPole = addCyl(closet, 0.010, 0.010, 0.80, 10, mats.naturalOak, 4.18, 0.54, 3.55, { cast: false });
  mopPole.rotation.z = 0.06;
  addBox(closet, 0.20, 0.055, 0.08, mats.greigeMdf, 4.20, 0.15, 3.55, { cast: false });
  addCyl(closet, 0.11, 0.090, 0.22, 16, mats.sageMdf, 4.32, 0.23, 3.68, { cast: false });

  // RIGHT/EAST MODULE (X = 4.52..5.28, 76 cm clear): 7 inner shelves (6×28 cm + 41 cm + 33 cm = 8 bays)
  for (const sy of [0.41, 0.71, 1.01, 1.31, 1.61, 1.91, 2.34]) {
    addBox(closet, 0.76, 0.020, 0.54, mats.whiteMdf, 4.900, sy, 3.64);
  }
  // Stacked white linens & storage boxes inside right shelving module
  addBox(closet, 0.34, 0.16, 0.32, mats.creamBoucle, 4.74, 1.40, 3.62, { cast: false });
  addBox(closet, 0.32, 0.18, 0.34, mats.greigeMdf, 5.06, 1.11, 3.62, { cast: false });
  addBox(closet, 0.36, 0.22, 0.36, mats.caramelWoven, 4.88, 2.03, 3.62, { cast: false });

  // 4 Equal 39 × 260 cm Matte White Doors (Y = 0.10..2.70) with R16 Opposing Arches (4 cm gap Y = 1.08..1.12)
  const doorW = 0.390;
  const doorH = 2.600;
  const knobFromSeam = 0.058;
  const doorSpecs = [
    { id: 'hol_closet_door_1', label: 'Szafa w korytarzu — skrzydło 1', x0: 3.712, hingeSide: 'L', knobX: doorW - knobFromSeam },
    { id: 'hol_closet_door_2', label: 'Szafa w korytarzu — skrzydło 2', x0: 4.104, hingeSide: 'R', knobX: -(doorW - knobFromSeam) },
    { id: 'hol_closet_door_3', label: 'Szafa w korytarzu — skrzydło 3', x0: 4.496, hingeSide: 'L', knobX: doorW - knobFromSeam },
    { id: 'hol_closet_door_4', label: 'Szafa w korytarzu — skrzydło 4', x0: 4.888, hingeSide: 'R', knobX: -(doorW - knobFromSeam) },
  ];

  // Double-tier R16 opposing arches: 4 cm stiles -> 31 cm panel width (R = 0.155), 4 cm gap at Y_world = 1.08..1.12 (Y_rel = 0.98..1.02)
  const archW = 0.310;
  const archR = archW * 0.5; // 0.155 (~R16)
  const moldingShape = new THREE.Shape();
  moldingShape.moveTo(-doorW * 0.5, 0);
  moldingShape.lineTo(doorW * 0.5, 0);
  moldingShape.lineTo(doorW * 0.5, doorH);
  moldingShape.lineTo(-doorW * 0.5, doorH);
  moldingShape.closePath();

  // Upper tier: downward-U arch (Y_world = 1.12..2.66 -> Y_rel = 1.02..2.56, 154 cm tall)
  const upperArcCY = 1.02 + archR;
  const upperTopY = 2.56;
  const upperArchHole = new THREE.Path();
  upperArchHole.moveTo(-archR, upperTopY);
  upperArchHole.lineTo(-archR, upperArcCY);
  upperArchHole.absarc(0, upperArcCY, archR, Math.PI, Math.PI * 2, false);
  upperArchHole.lineTo(archR, upperTopY);
  upperArchHole.closePath();
  moldingShape.holes.push(upperArchHole);

  // Lower tier: upward-U arch (Y_world = 0.14..1.08 -> Y_rel = 0.04..0.98, 94 cm tall)
  const lowerBotY = 0.04;
  const lowerArcCY = 0.98 - archR;
  const lowerArchHole = new THREE.Path();
  lowerArchHole.moveTo(-archR, lowerBotY);
  lowerArchHole.lineTo(archR, lowerBotY);
  lowerArchHole.lineTo(archR, lowerArcCY);
  lowerArchHole.absarc(0, lowerArcCY, archR, 0, Math.PI, false);
  lowerArchHole.closePath();
  moldingShape.holes.push(lowerArchHole);

  const closetMoldGeo = new THREE.ExtrudeGeometry(moldingShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 22,
  });

  const rossoLevantoMat = createRossoLevantoMaterial();
  const closetKnobGeo = new THREE.SphereGeometry(0.025, 18, 14);

  for (const ds of doorSpecs) {
    const pivot = new THREE.Group();
    const hingeX = ds.hingeSide === 'L' ? ds.x0 : ds.x0 + doorW;
    const dir = ds.hingeSide === 'L' ? 1 : -1;
    pivot.position.set(hingeX, 0.10, 3.939);
    closet.add(pivot);

    // Main door slab (front face flush at Z = 3.950)
    addBox(pivot, doorW, doorH, 0.022, mats.whiteMdf, dir * doorW * 0.5, doorH * 0.5, 0);

    // Double-tier opposing R16 arches relief frame on front (+Z face)
    const moldMesh = new THREE.Mesh(closetMoldGeo, mats.whiteMdf);
    moldMesh.position.set(dir * doorW * 0.5, 0, 0.011);
    moldMesh.castShadow = true;
    moldMesh.receiveShadow = true;
    pivot.add(moldMesh);

    // Paired round veined Rosso Levanto burgundy marble knob at world Y = 1.10 (Y_rel = 1.00), 5.8 cm from seam
    const stem = addCyl(pivot, 0.008, 0.008, 0.022, 10, mats.brushedNickel, ds.knobX, 1.00, 0.022, { cast: false });
    stem.rotation.x = Math.PI / 2;
    const knob = new THREE.Mesh(closetKnobGeo, rossoLevantoMat);
    knob.scale.set(1, 1, 0.62);
    knob.position.set(ds.knobX, 1.00, 0.038);
    knob.castShadow = false;
    pivot.add(knob);

    // Swing outward into +Z capped at ±1.48 rad
    interactives.registerOpenable({
      id: ds.id,
      label: ds.label,
      type: 'hingeY',
      object: pivot,
      closedVal: 0,
      openVal: dir === 1 ? -1.48 : 1.48,
    });
  }

  // === A2. Two Vertically Stacked Oak-Framed Square B&W Photos on East Face of Stair Spine Wall (X = 6.652) ===
  const spinePhotos = [[1.35, 2.395], [1.60, 1.855], [1.90, 1.315]]; // 30x30 cm, staggered above stairs 2/4/6
  spinePhotos.forEach(([py, pz], idx) => {
    const pf = new THREE.Group();
    pf.position.set(6.652, py, pz);
    g.add(pf);
    // Natural oak 38x38 cm frame facing +X (East toward ascending stair flight & Jadalnia)
    addBox(pf, 0.022, 0.30, 0.30, mats.naturalOak, 0.011, 0, 0);
    // White passe-partout mat
    addBox(pf, 0.005, 0.26, 0.26, mats.wallWhite, 0.021, 0, 0, { cast: false });
    // High-contrast monochrome B&W photography print
    addBox(pf, 0.003, 0.20, 0.20, createBWPhotoMaterial(idx), 0.024, 0, 0, { cast: false });
  });

  // === B. Full South Hol Dotted-Wave Wallpaper (X = 5.55..9.49, around & above Wiatrołap R20 portal) ===
  const holSouthWallShape = new THREE.Shape();
  holSouthWallShape.moveTo(5.55, 0);
  holSouthWallShape.lineTo(5.90, 0);
  holSouthWallShape.lineTo(5.90, 2.28);
  holSouthWallShape.absarc(6.10, 2.28, 0.20, Math.PI, Math.PI * 0.5, true);
  holSouthWallShape.lineTo(7.20, 2.48);
  holSouthWallShape.absarc(7.20, 2.28, 0.20, Math.PI * 0.5, 0, true);
  holSouthWallShape.lineTo(7.40, 0);
  holSouthWallShape.lineTo(10.17, 0);
  holSouthWallShape.lineTo(10.17, H);
  holSouthWallShape.lineTo(5.55, H);
  holSouthWallShape.closePath();
  const holSouthWallGeo = scaleGeoUVs(
    new THREE.ExtrudeGeometry(holSouthWallShape, { depth: 0.006, bevelEnabled: false, curveSegments: 20 }),
    0.55,
    0.36
  );
  const holSouthWallpaper = new THREE.Mesh(holSouthWallGeo, mats.wallpaperCorridor);
  holSouthWallpaper.position.set(0, 0, 5.342);
  holSouthWallpaper.castShadow = false;
  holSouthWallpaper.receiveShadow = true;
  g.add(holSouthWallpaper);

  // === B2. 10 cm Matte White Baseboards (mats.whiteMdf) along Hol, Korytarz & Under-Stair Walls ===
  const addWhiteBaseboardX = (x0, x1, zFace, signZ) => {
    const len = x1 - x0;
    if (len < 0.02) return;
    addBox(g, len, 0.10, 0.014, mats.whiteMdf, (x0 + x1) * 0.5, 0.05, zFace + signZ * 0.007, { cast: false });
  };
  const addWhiteBaseboardZ = (z0, z1, xFace, signX) => {
    const len = z1 - z0;
    if (len < 0.02) return;
    addBox(g, 0.014, 0.10, len, mats.whiteMdf, xFace + signX * 0.007, 0.05, (z0 + z1) * 0.5, { cast: false });
  };
  // Hol South wall (sideboard wall + West of portal, replacing oak baseboard)
  addWhiteBaseboardX(5.55, 5.90, 5.342, -1);
  addWhiteBaseboardX(7.40, 10.17, 5.342, -1);
  // Hol West wall behind burgundy console (Z = 3.05..3.95, clearing R=0.25 corner fillet at 5.55,2.80) & under-stair South closure wall (X = 5.80..6.65)
  addWhiteBaseboardZ(3.05, 3.95, 5.55, 1);
  addWhiteBaseboardX(5.80, 6.65, 2.80, 1);
  // (Stepped under-stair East baseboard at X=7.75 is already built cleanly in shellAndStairs.js)
  // Korytarz South wall (respecting Guest Bath door X = 2.51..3.41 and corridor arch pier X = 5.30)
  addWhiteBaseboardX(2.42, 2.51, 5.35, -1);
  addWhiteBaseboardX(3.41, 5.30, 5.35, -1);
  // Korytarz North wall (respecting NW door X = 2.52..3.42 and closet X = 3.69..5.30)
  addWhiteBaseboardX(2.42, 2.52, 3.95, 1);
  addWhiteBaseboardX(3.42, 3.69, 3.95, 1);
  // Korytarz West wall (respecting utility door Z = 4.14..5.04)
  addWhiteBaseboardZ(3.95, 4.14, 2.42, 1);
  addWhiteBaseboardZ(5.04, 5.35, 2.42, 1);

  // Shared white-veined marble material for sideboard & burgundy console cylinder lamps
  const marbleMat = createVeinedMarbleMaterial();

  // Dark Smoked-Oak Sideboard (172x40x80 cm, X = 7.76..9.48, centered at X = 8.62, Z = 5.14, facing -Z)
  // Low recessed 4.5 cm dark-oak plinth; handleless doors (Y = 0.06..0.77) with alternating interlocking up-arches & down-arches
  const sb = new THREE.Group();
  sb.name = 'SmokedOakSideboard';
  sb.position.set(8.78, 0, 5.14); // 200 x 40 x 80 cm, X = 7.78..9.78
  g.add(sb);

  // Low recessed 4.5 cm dark-oak plinth (Y = 0..0.045)
  addBox(sb, 1.94, 0.045, 0.34, mats.darkOak, 0, 0.0225, 0.02);

  // Carcass (Y = 0.045..0.80): top, bottom, back, left/right ends, interior divider & shelf
  addBox(sb, 2.00, 0.026, 0.40, mats.darkOak, 0, 0.787, 0);
  addBox(sb, 2.00, 0.020, 0.40, mats.darkOak, 0, 0.055, 0);
  addBox(sb, 1.98, 0.71, 0.02, mats.darkOak, 0, 0.42, 0.19);
  addBox(sb, 0.024, 0.71, 0.40, mats.darkOak, -0.988, 0.42, 0);
  addBox(sb, 0.024, 0.71, 0.40, mats.darkOak, 0.988, 0.42, 0);
  addBox(sb, 0.020, 0.70, 0.36, mats.darkOak, 0, 0.42, 0.01);
  addBox(sb, 1.94, 0.020, 0.34, mats.darkOak, 0, 0.42, 0.02); // interior shelf

  // Shared carved alternating interlocking UP-arch & DOWN-arch relief geometry (doors Y = 0.06..0.77 -> H = 0.71)
  const sbDoorW = 0.484;
  const sbDoorH = 0.71;
  const reliefShape = new THREE.Shape();
  reliefShape.moveTo(-sbDoorW * 0.5 + 0.004, 0.004);
  reliefShape.lineTo(sbDoorW * 0.5 - 0.004, 0.004);
  reliefShape.lineTo(sbDoorW * 0.5 - 0.004, sbDoorH - 0.004);
  reliefShape.lineTo(-sbDoorW * 0.5 + 0.004, sbDoorH - 0.004);
  reliefShape.closePath();

  const flutesPerDoor = 4;
  const flutePitch = (sbDoorW - 0.028) / flutesPerDoor;
  const fluteHalfW = flutePitch * 0.40;
  for (let f = 0; f < flutesPerDoor; f++) {
    const cx = -sbDoorW * 0.5 + 0.014 + (f + 0.5) * flutePitch;
    const isUpArch = f % 2 === 0;
    const hPath = new THREE.Path();
    if (isUpArch) {
      // Interlocking UP-arch: square/gently-rounded base near bottom, tall semicircular arch crowning near top
      const yBot = 0.036;
      const yArc = sbDoorH - 0.072 - fluteHalfW;
      hPath.moveTo(cx - fluteHalfW, yBot);
      hPath.lineTo(cx + fluteHalfW, yBot);
      hPath.lineTo(cx + fluteHalfW, yArc);
      hPath.absarc(cx, yArc, fluteHalfW, 0, Math.PI, false);
      hPath.closePath();
    } else {
      // Interlocking DOWN-arch: straight top near upper edge, inverted semicircular arch sweeping down near bottom
      const yTop = sbDoorH - 0.036;
      const yArc = 0.072 + fluteHalfW;
      hPath.moveTo(cx - fluteHalfW, yTop);
      hPath.lineTo(cx - fluteHalfW, yArc);
      hPath.absarc(cx, yArc, fluteHalfW, Math.PI, Math.PI * 2, false);
      hPath.lineTo(cx + fluteHalfW, yTop);
      hPath.closePath();
    }
    reliefShape.holes.push(hPath);
  }
  const carvedFrontGeo = new THREE.ExtrudeGeometry(reliefShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 16,
  });

  // 4 Handleless Carved Interlocking-Arch Doors facing -Z (Y = 0.06..0.77, interactive hingeY, zero nickel pulls)
  const sbSpecs = [
    { id: 'hol_sideboard_door_1', label: 'Komoda w holu — drzwiczki 1', x0: -0.972, hinge: 'L' },
    { id: 'hol_sideboard_door_2', label: 'Komoda w holu — drzwiczki 2', x0: -0.486, hinge: 'R' },
    { id: 'hol_sideboard_door_3', label: 'Komoda w holu — drzwiczki 3', x0: 0.004, hinge: 'L' },
    { id: 'hol_sideboard_door_4', label: 'Komoda w holu — drzwiczki 4', x0: 0.490, hinge: 'R' },
  ];
  for (const s of sbSpecs) {
    const piv = new THREE.Group();
    const hx = s.hinge === 'L' ? s.x0 : s.x0 + sbDoorW;
    const dir = s.hinge === 'L' ? 1 : -1;
    piv.position.set(hx, 0.06, -0.192);
    sb.add(piv);

    // Backing door leaf
    addBox(piv, sbDoorW, sbDoorH, 0.015, mats.darkOak, dir * sbDoorW * 0.5, sbDoorH * 0.5, 0);
    // Carved interlocking up/down arch relief frame on front (-Z face)
    const reliefMesh = new THREE.Mesh(carvedFrontGeo, mats.darkOak);
    reliefMesh.position.set(dir * sbDoorW * 0.5, 0, -0.019);
    reliefMesh.castShadow = true;
    reliefMesh.receiveShadow = true;
    piv.add(reliefMesh);

    // Subtle sculptural vertical flute spine inside each alternating arch recess for crisp shadow depth
    for (let f = 0; f < flutesPerDoor; f++) {
      const fx = dir * sbDoorW * 0.5 - sbDoorW * 0.5 + 0.014 + (f + 0.5) * flutePitch;
      const isUp = f % 2 === 0;
      const spineH = sbDoorH - 0.14;
      addCyl(
        piv,
        isUp ? fluteHalfW * 0.34 : fluteHalfW * 0.48,
        isUp ? fluteHalfW * 0.48 : fluteHalfW * 0.34,
        spineH,
        10,
        mats.darkOak,
        fx,
        isUp ? 0.05 + spineH * 0.5 : sbDoorH - 0.05 - spineH * 0.5,
        -0.010,
        { cast: false }
      );
    }

    // Facing -Z capped at ±1.48 rad (clears adjacent leaves cleanly)
    interactives.registerOpenable({
      id: s.id,
      label: s.label,
      type: 'hingeY',
      object: piv,
      closedVal: 0,
      openVal: dir === 1 ? 1.48 : -1.48,
    });
  }

  // Sideboard top decor: White-veined marble cylinder lamp + linen drum shade (left) & tall flared brushed-silver goblet vase (right)
  addMarbleCylinderLamp(sb, -0.66, 0.80, 0.0, 1.0, mats, marbleMat);

  // Tall flared brushed-silver goblet vase (right, H = 0.34 m)
  const gobletPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.022, 0.055),
    new THREE.Vector2(0.018, 0.115),
    new THREE.Vector2(0.036, 0.145),
    new THREE.Vector2(0.072, 0.215),
    new THREE.Vector2(0.092, 0.295),
    new THREE.Vector2(0.104, 0.340),
    new THREE.Vector2(0.095, 0.340),
    new THREE.Vector2(0.078, 0.280),
    new THREE.Vector2(0.052, 0.200),
    new THREE.Vector2(0.0, 0.155),
  ];
  const goblet = new THREE.Mesh(new THREE.LatheGeometry(gobletPts, 28), mats.brushedNickel);
  goblet.position.set(0.64, 0.80, -0.01);
  goblet.castShadow = true;
  goblet.receiveShadow = true;
  sb.add(goblet);

  // Subtle low art-book stack near center
  addBox(sb, 0.28, 0.028, 0.20, mats.creamBoucle, 0.02, 0.814, 0.01);
  addBox(sb, 0.24, 0.024, 0.17, mats.whiteMdf, 0.01, 0.840, 0.0);

  // 2x2 Grid of Four 60x60 cm Dark-Framed Gallery Frames above Hol Sideboard (Y = 1.15..2.45, Z = 5.325)
  // Genuine Marta Konieczny paintings are mounted flush inside these 4 passe-partout frames by martaKoniecznyArt.js!
  const printCoords = [
    [8.44, 2.13],
    [9.12, 2.13],
    [8.44, 1.45],
    [9.12, 1.45],
  ];
  printCoords.forEach(([px, py]) => {
    const fr = new THREE.Group();
    fr.position.set(px, py, 5.325);
    g.add(fr);
    // Dark wood frame
    addBox(fr, 0.60, 0.60, 0.028, mats.darkOak, 0, 0, 0);
    // Cream passe-partout mat
    addBox(fr, 0.54, 0.54, 0.008, mats.wallWhite, 0, 0, -0.014, { cast: false });
  });

  // === C. Sculptural Undulating Peanut/Wave Burgundy Console (105x45x120 cm, STOLARKA sheet 56 & WIDOKI sheet 31) ===
  // Tucked cleanly against under-stair spine corner (X = 5.565..6.615, Z = 2.805..3.255, clearing East stair flight & open dining view)
  const bCons = new THREE.Group();
  bCons.name = 'SculpturalBurgundyConsole';
  bCons.position.set(6.04, 0, 3.29);
  bCons.rotation.y = Math.PI / 4; // Angled 45 deg facing SE into Hol (RZUTY Sheet 03)
  g.add(bCons);

  // True C1-smooth peanut/wave plan profile: W = 1.05, rounded outer ends R = 0.225, center waist pinch depth 0.45 -> 0.35
  const peanutXC = 0.30;   // lobe centers at x = ±0.30 -> outer ends at ±0.525 (W = 1.05)
  const peanutR = 0.225;   // lobe depth = 0.45 m
  const waistHalf = 0.175; // center waist depth = 0.35 m
  const peanutYFront = (x) => (peanutR + waistHalf) * 0.5 - (peanutR - waistHalf) * 0.5 * Math.cos(Math.PI * x / peanutXC);

  const makePeanutShape = (inset = 0) => {
    const r = peanutR - inset;
    const wHalf = waistHalf - inset;
    const yF = (x) => (r + wHalf) * 0.5 - (r - wHalf) * 0.5 * Math.cos(Math.PI * x / peanutXC);
    const sh = new THREE.Shape();
    sh.moveTo(peanutXC, -r);
    sh.absarc(peanutXC, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    const segs = 28;
    for (let i = 1; i <= segs; i++) {
      const x = peanutXC - (i / segs) * (peanutXC * 2);
      sh.lineTo(x, yF(x));
    }
    sh.absarc(-peanutXC, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    for (let i = 1; i < segs; i++) {
      const x = -peanutXC + (i / segs) * (peanutXC * 2);
      sh.lineTo(x, -yF(x));
    }
    sh.closePath();
    return sh;
  };

  // 4 recessed cylindrical MDF legs (Ø10 cm, r = 0.050, Y = 0..0.30 m; 15|10|55|10|15 -> lx = ±0.325, lz = ±0.075)
  for (const lx of [-0.325, 0.325]) {
    for (const lz of [-0.075, 0.075]) {
      addCyl(bCons, 0.050, 0.050, 0.30, 20, mats.burgundyLacquer, lx, 0.15, lz);
    }
  }

  // Flush 105 × 45 cm top & bottom 2 cm plates (ZERO overhang: Y = 0.30..0.32 & Y = 1.18..1.20)
  const pPlateGeo = new THREE.ExtrudeGeometry(makePeanutShape(0), {
    depth: 0.020,
    bevelEnabled: false,
    curveSegments: 26,
  });
  pPlateGeo.rotateX(Math.PI / 2);
  const bBase = new THREE.Mesh(pPlateGeo, mats.burgundyLacquer);
  bBase.position.y = 0.320; // Y = 0.300..0.320
  bBase.castShadow = true;
  bBase.receiveShadow = true;
  bCons.add(bBase);

  const bTop = new THREE.Mesh(pPlateGeo, mats.burgundyLacquer);
  bTop.position.y = 1.200; // Y = 1.180..1.200
  bTop.castShadow = true;
  bTop.receiveShadow = true;
  bCons.add(bTop);

  // Genuinely hollow peanut cabinet shell (97 cm clear width, 31–41 cm clear depth, front door opening X = -0.26..+0.26!)
  const bcDoorHalf = 0.26;
  const innerXC = 0.28;
  const innerR = 0.205;      // 2 × 0.205 = 41 cm lobe depth; 2 × (0.28 + 0.205) = 97 cm interior width!
  const innerWaist = 0.155;  // 2 × 0.155 = 31 cm waist depth!
  const innerYFront = (x) => (innerR + innerWaist) * 0.5 - (innerR - innerWaist) * 0.5 * Math.cos(Math.PI * x / innerXC);

  const shellShape = new THREE.Shape();
  const sSegs = 24;
  // Outer contour: start at front-right jamb (+0.26) -> right lobe -> back -> left lobe -> front-left jamb (-0.26)
  shellShape.moveTo(bcDoorHalf, peanutYFront(bcDoorHalf));
  for (let i = 1; i <= 4; i++) {
    const x = bcDoorHalf + (i / 4) * (peanutXC - bcDoorHalf);
    shellShape.lineTo(x, peanutYFront(x));
  }
  shellShape.absarc(peanutXC, 0, peanutR, Math.PI * 0.5, -Math.PI * 0.5, true);
  for (let i = 1; i <= sSegs; i++) {
    const x = peanutXC - (i / sSegs) * (peanutXC * 2);
    shellShape.lineTo(x, -peanutYFront(x));
  }
  shellShape.absarc(-peanutXC, 0, peanutR, -Math.PI * 0.5, -Math.PI * 1.5, true);
  for (let i = 1; i <= 4; i++) {
    const x = -peanutXC + (i / 4) * (peanutXC - bcDoorHalf);
    shellShape.lineTo(x, peanutYFront(x));
  }
  // Step inward along left jamb & trace inner hollow peanut cavity back to right jamb
  shellShape.lineTo(-bcDoorHalf, innerYFront(-bcDoorHalf));
  shellShape.lineTo(-innerXC, innerR);
  shellShape.absarc(-innerXC, 0, innerR, Math.PI * 0.5, Math.PI * 1.5, false);
  for (let i = 1; i <= sSegs; i++) {
    const x = -innerXC + (i / sSegs) * (innerXC * 2);
    shellShape.lineTo(x, -innerYFront(x));
  }
  shellShape.absarc(innerXC, 0, innerR, -Math.PI * 0.5, Math.PI * 0.5, false);
  shellShape.lineTo(bcDoorHalf, innerYFront(bcDoorHalf));
  shellShape.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(shellShape, { depth: 0.860, bevelEnabled: false, curveSegments: 24 });
  shellGeo.rotateX(Math.PI / 2);
  const bShell = new THREE.Mesh(shellGeo, mats.burgundyLacquer);
  bShell.position.y = 1.180; // Y = 0.320..1.180
  bShell.castShadow = true;
  bShell.receiveShadow = true;
  bCons.add(bShell);

  // Full-width peanut-shaped interior shelves (2 cm thick at Y = 0.59..0.61 & Y = 0.86..0.88 + 2 cm inner base/crown liners -> 25/25/28 cm bays)
  const makeInnerPeanutShape = (clear = 0.002) => {
    const r = innerR - clear;
    const w = innerWaist - clear;
    const yF = (x) => (r + w) * 0.5 - (r - w) * 0.5 * Math.cos(Math.PI * x / innerXC);
    const sh = new THREE.Shape();
    sh.moveTo(innerXC, -r);
    sh.absarc(innerXC, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    for (let i = 1; i <= 24; i++) {
      const x = innerXC - (i / 24) * (innerXC * 2);
      sh.lineTo(x, yF(x));
    }
    sh.absarc(-innerXC, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    for (let i = 1; i < 24; i++) {
      const x = -innerXC + (i / 24) * (innerXC * 2);
      sh.lineTo(x, -yF(x));
    }
    sh.closePath();
    return sh;
  };
  const innerShelfGeo = new THREE.ExtrudeGeometry(makeInnerPeanutShape(0.003), { depth: 0.020, bevelEnabled: false, curveSegments: 22 });
  innerShelfGeo.rotateX(Math.PI / 2);
  for (const syTop of [0.340, 0.610, 0.880, 1.180]) {
    const shMesh = new THREE.Mesh(innerShelfGeo, mats.burgundyLacquer);
    shMesh.position.y = syTop;
    shMesh.castShadow = false;
    shMesh.receiveShadow = true;
    bCons.add(shMesh);
  }

  // Two curved handleless tip-on interactive doors (26 cm each: X = -0.26..+0.26, Y = 0.321..1.179)
  const bcDoorH = 0.858;
  const bcDoorThick = 0.020;
  const buildCurvedTipOnDoor = (isLeft) => {
    const hx = isLeft ? -bcDoorHalf : bcDoorHalf;
    const hz = peanutYFront(bcDoorHalf) - 0.008;
    const xStart = isLeft ? -bcDoorHalf + 0.002 : 0.002;
    const xEnd = isLeft ? -0.002 : bcDoorHalf - 0.002;
    const dShape = new THREE.Shape();
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const x = xStart + (i / steps) * (xEnd - xStart);
      const y = peanutYFront(x) - hz;
      if (i === 0) dShape.moveTo(x - hx, y);
      else dShape.lineTo(x - hx, y);
    }
    for (let i = steps; i >= 0; i--) {
      const x = xStart + (i / steps) * (xEnd - xStart);
      const y = peanutYFront(x) - bcDoorThick - hz;
      dShape.lineTo(x - hx, y);
    }
    dShape.closePath();
    const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: bcDoorH, bevelEnabled: false });
    dGeo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(dGeo, mats.burgundyLacquer);
    mesh.position.y = bcDoorH;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { hx, hz, mesh };
  };

  const bcSpecs = [
    { id: 'hol_burgundy_console_l', label: 'Konsola bordowa (tip-on) — drzwiczki L', isLeft: true },
    { id: 'hol_burgundy_console_r', label: 'Konsola bordowa (tip-on) — drzwiczki P', isLeft: false },
  ];
  for (const bs of bcSpecs) {
    const built = buildCurvedTipOnDoor(bs.isLeft);
    const piv = new THREE.Group();
    piv.position.set(built.hx, 0.321, built.hz);
    piv.add(built.mesh);
    bCons.add(piv);

    interactives.registerOpenable({
      id: bs.id,
      label: bs.label,
      type: 'hingeY',
      object: piv,
      closedVal: 0,
      openVal: bs.isLeft ? -1.55 : 1.55,
    });
  }

  // Top decor: High-contrast black-veined white marble cylinder lamp (left) & white bubble ceramic vase with lush green leafy stems (right)
  const blackVeinedMarbleMat = createBlackVeinedMarbleMaterial();
  addMarbleCylinderLamp(bCons, -0.26, 1.20, 0.0, 0.80, mats, blackVeinedMarbleMat);

  // White bubble ceramic vase (right, clustered organic spheres + slim rim + lush arching green foliage)
  const bubbleVase = new THREE.Group();
  bubbleVase.position.set(0.26, 1.20, 0.0);
  bCons.add(bubbleVase);
  addCyl(bubbleVase, 0.044, 0.046, 0.016, 16, mats.ceramicWhite, 0, 0.008, 0);
  const bubbleGeo = new THREE.SphereGeometry(0.036, 14, 12);
  const bubbleTiers = [
    { y: 0.046, r: 0.034, count: 6, s: 1.0 },
    { y: 0.104, r: 0.042, count: 7, s: 1.05 },
    { y: 0.162, r: 0.036, count: 6, s: 0.96 },
  ];
  bubbleTiers.forEach((tier, ti) => {
    for (let i = 0; i < tier.count; i++) {
      const ang = (i / tier.count) * Math.PI * 2 + ti * 0.5;
      const b = new THREE.Mesh(bubbleGeo, mats.ceramicWhite);
      b.scale.setScalar(tier.s);
      b.position.set(Math.cos(ang) * tier.r, tier.y, Math.sin(ang) * tier.r);
      b.castShadow = true;
      b.receiveShadow = true;
      bubbleVase.add(b);
    }
  });
  // Core column & flared top neck collar
  addCyl(bubbleVase, 0.038, 0.042, 0.18, 16, mats.ceramicWhite, 0, 0.10, 0);
  addCyl(bubbleVase, 0.036, 0.028, 0.042, 16, mats.ceramicWhite, 0, 0.21, 0);

  // Lush green leafy stems emerging gracefully from white bubble vase (SALON_KUCHNIA_HOL_14/17)
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b4f30, roughness: 0.72, metalness: 0.02 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x455c38, roughness: 0.52, metalness: 0.02 });
  const leafMidMat = new THREE.MeshStandardMaterial({ color: 0x587046, roughness: 0.54, metalness: 0.02 });
  const leafGeo = new THREE.SphereGeometry(0.026, 10, 8);
  const stemSpecs = [
    { ang: 0.2, spread: 0.14, h: 0.34 },
    { ang: 1.1, spread: 0.16, h: 0.31 },
    { ang: 2.0, spread: 0.13, h: 0.36 },
    { ang: 2.9, spread: 0.17, h: 0.29 },
    { ang: 3.9, spread: 0.14, h: 0.35 },
    { ang: 4.8, spread: 0.15, h: 0.32 },
    { ang: 5.6, spread: 0.12, h: 0.38 },
  ];
  stemSpecs.forEach((sp, si) => {
    const dx = Math.cos(sp.ang) * sp.spread;
    const dz = Math.sin(sp.ang) * sp.spread;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx * 0.08, 0.20, dz * 0.08),
      new THREE.Vector3(dx * 0.42, 0.20 + sp.h * 0.52, dz * 0.42),
      new THREE.Vector3(dx * 0.85, 0.20 + sp.h * 0.90, dz * 0.85),
      new THREE.Vector3(dx * 1.05, 0.20 + sp.h * 0.98, dz * 1.05),
    ]);
    const stMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0028, 6, false), stemMat);
    stMesh.castShadow = false;
    bubbleVase.add(stMesh);

    for (let li = 0; li < 4; li++) {
      const t = 0.42 + li * 0.18;
      const pt = curve.getPoint(t);
      const side = (li % 2 === 0 ? 1 : -1) * 0.022;
      const leaf = new THREE.Mesh(leafGeo, (si + li) % 2 === 0 ? leafDarkMat : leafMidMat);
      leaf.scale.set(1.35, 0.22, 0.72);
      leaf.position.set(
        pt.x - Math.sin(sp.ang) * side,
        pt.y + 0.008,
        pt.z + Math.cos(sp.ang) * side
      );
      leaf.rotation.set(0.35 * (li % 2 === 0 ? 1 : -1), -sp.ang + side * 14, 0.28);
      leaf.castShadow = false;
      bubbleVase.add(leaf);
    }
  });
}

// ---------- 4. SALON & JADALNIA (X = 8.00..15.15, Z = 0..5.35) ----------

function buildDiningChair(mats) {
  const chair = new THREE.Group();
  // Open-back oak elbow chair: 2 splayed front legs + 2 taller rear legs rising cleanly to support curved cord-wrapped elbow rail
  for (const sx of [-1, 1]) {
    // Front splayed tapered oak legs (Y = 0..0.44)
    const fLeg = addCyl(chair, 0.017, 0.013, 0.45, 10, mats.naturalOak, sx * 0.195, 0.225, 0.195);
    fLeg.rotation.z = -sx * 0.05;
    fLeg.rotation.x = -0.05;
    // Rear splayed legs rising continuously above seat to meet the wrap-around elbow rail (Y = 0..0.72)
    const bLeg = addCyl(chair, 0.018, 0.013, 0.73, 10, mats.naturalOak, sx * 0.20, 0.36, -0.195);
    bLeg.rotation.z = -sx * 0.04;
    bLeg.rotation.x = 0.07;
    // Short angled side arm-support struts connecting seat rail to elbow rail (leaving center back completely OPEN!)
    const strut = addCyl(chair, 0.013, 0.013, 0.26, 8, mats.naturalOak, sx * 0.225, 0.56, 0.04);
    strut.rotation.z = -sx * 0.06;
    strut.rotation.x = -0.16;
  }

  // Slim natural oak seat frame + warm natural flax/oat paper-cord seat (Y = 0.45)
  const cordMat = mats.paperCordBeige || mats.naturalOak;
  addBox(chair, 0.44, 0.030, 0.42, mats.naturalOak, 0, 0.44, 0);
  addBox(chair, 0.41, 0.026, 0.39, cordMat, 0, 0.464, 0.006);

  // Thick curved cord-wrapped wrap-around backrest / elbow rail (opening toward +Z, zero vertical back spindles!)
  const arcPts = [];
  for (let i = 0; i <= 20; i++) {
    const ang = -Math.PI * 0.14 + (i / 20) * (Math.PI * 1.28); // wraps around -Z back from +X to -X
    const r = 0.238;
    const x = Math.cos(ang) * r;
    const z = -Math.sin(ang) * r + 0.035;
    const y = 0.695 + Math.sin(ang) * 0.075; // rises cleanly to Y = 0.77 at back, dips into armrests at Y = 0.67
    arcPts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(arcPts);
  // Thick sculpted cord-wrapped elbow rail in warm paperCordBeige tone-on-tone with light oak frame
  const cordRail = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.028, 12, false), cordMat);
  cordRail.castShadow = true;
  cordRail.receiveShadow = true;
  chair.add(cordRail);
  // Crisp natural oak end-caps at the front tips of the armrests
  for (const t of [0, 1]) {
    const p = curve.getPoint(t);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), mats.naturalOak);
    cap.position.copy(p);
    cap.castShadow = true;
    chair.add(cap);
  }
  return chair;
}

function buildSalonAndJadalnia(root, { mats, interactives }) {
  const g = new THREE.Group();
  g.name = 'SalonAndJadalnia';
  root.add(g);

  // 10 cm Matte White Baseboards along Salon & Jadalnia solid perimeter wall segments
  const addSalonBaseboardX = (x0, x1, zFace, signZ) => {
    addBox(g, x1 - x0, 0.10, 0.014, mats.whiteMdf, (x0 + x1) * 0.5, 0.05, zFace + signZ * 0.007, { cast: false });
  };
  const addSalonBaseboardZ = (z0, z1, xFace, signX) => {
    addBox(g, 0.014, 0.10, z1 - z0, mats.whiteMdf, xFace + signX * 0.007, 0.05, (z0 + z1) * 0.5, { cast: false });
  };
  addSalonBaseboardX(7.75, 8.55, 0.0, 1);   // North wall West of dining window
  addSalonBaseboardX(10.95, 11.15, 0.0, 1); // North wall between dining window & RTV
  addSalonBaseboardX(14.15, 14.35, 0.0, 1); // North wall between RTV & NE window
  addSalonBaseboardZ(0.00, 3.55, 15.15, -1); // East wall North of HST slider

  // === A. Dining Zone (X = 8.60..11.00, Z = 0.80..3.60) ===
  const tableGrp = new THREE.Group();
  tableGrp.name = 'DiningTable';
  tableGrp.position.set(9.88, 0, 2.16);
  g.add(tableGrp);

  // Rounded-corner tabletop (200 cm along Z, 90 cm along X, H = 76 cm; clean floating underside without visible apron box)
  const topShape = createRoundedRectShape(0.90, 2.00, 0.12);
  const topGeo = new THREE.ExtrudeGeometry(topShape, { depth: 0.042, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3 });
  topGeo.rotateX(Math.PI / 2);
  const tabletop = new THREE.Mesh(topGeo, mats.naturalOak);
  tabletop.position.y = 0.76;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  tableGrp.add(tabletop);

  // Asymmetric sculptural legs:
  // 2 turned bobbin legs (flared foot -> torus -> tall elongated ovoid bulb r = 0.088 m -> torus -> collar)
  const bobbinPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.066, 0.040),
    new THREE.Vector2(0.044, 0.088),
    new THREE.Vector2(0.062, 0.114),
    new THREE.Vector2(0.043, 0.140),
    new THREE.Vector2(0.064, 0.190),
    new THREE.Vector2(0.079, 0.250),
    new THREE.Vector2(0.086, 0.310),
    new THREE.Vector2(0.088, 0.360),
    new THREE.Vector2(0.086, 0.415),
    new THREE.Vector2(0.078, 0.475),
    new THREE.Vector2(0.062, 0.535),
    new THREE.Vector2(0.044, 0.572),
    new THREE.Vector2(0.062, 0.598),
    new THREE.Vector2(0.046, 0.624),
    new THREE.Vector2(0.064, 0.656),
    new THREE.Vector2(0.066, 0.720),
    new THREE.Vector2(0.0, 0.720),
  ];
  const bobbinGeo = new THREE.LatheGeometry(bobbinPts, 28);
  for (const [lx, lz] of [[-0.31, -0.74], [0.31, 0.74]]) {
    const leg = new THREE.Mesh(bobbinGeo, mats.naturalOak);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    tableGrp.add(leg);
  }
  // 2 thickened smooth cylinder legs (r = 0.082 m)
  for (const [lx, lz] of [[0.31, -0.74], [-0.31, 0.74]]) {
    addCyl(tableGrp, 0.082, 0.082, 0.72, 28, mats.naturalOak, lx, 0.36, lz);
  }

  // Table centerpiece
  addCyl(tableGrp, 0.055, 0.082, 0.24, 18, mats.ceramicWhite, 0.02, 0.88, -0.10);
  addCyl(tableGrp, 0.13, 0.09, 0.055, 18, mats.countertopCream, -0.05, 0.79, 0.28);

  // Six open-back oak elbow dining chairs arranged as 2W + 2E + 1N head + 1S head
  const chairLayout = [
    { x: 9.20, z: 1.78, rot: Math.PI / 2 + 0.04 },   // West North
    { x: 9.22, z: 2.54, rot: Math.PI / 2 - 0.05 },   // West South
    { x: 10.56, z: 1.78, rot: -Math.PI / 2 - 0.04 }, // East North
    { x: 10.54, z: 2.54, rot: -Math.PI / 2 + 0.05 }, // East South
    { x: 9.88, z: 0.90, rot: 0.03 },                 // North Head (facing South +Z)
    { x: 9.88, z: 3.42, rot: Math.PI - 0.03 },       // South Head (facing North -Z)
  ];
  for (const cl of chairLayout) {
    const ch = buildDiningChair(mats);
    ch.position.set(cl.x, 0, cl.z);
    ch.rotation.y = cl.rot;
    g.add(ch);
  }

  // === B. TV Feature Wall (Arkusz 53 — P15: Z = 0..0.35, X = 11.15..14.15) ===
  // Protruding R10 rounded-edge limewash plaster media volume: 240 × 25 cm (X = 11.75..14.15, Z = 0..0.25, Y = 0.70..2.80 m)
  // Bottom at Y = 0.70 m (30 cm above Y = 0.40 RTV countertop) exposes P_7B warm LED cleanly underneath!
  const mediaPlan = new THREE.Shape();
  const mw = 2.40;
  const md = 0.25;
  const mr = 0.10; // exact R10 front corners
  mediaPlan.moveTo(-mw * 0.5, 0);
  mediaPlan.lineTo(mw * 0.5, 0);
  mediaPlan.lineTo(mw * 0.5, md - mr);
  mediaPlan.absarc(mw * 0.5 - mr, md - mr, mr, 0, Math.PI * 0.5, false);
  mediaPlan.lineTo(-mw * 0.5 + mr, md);
  mediaPlan.absarc(-mw * 0.5 + mr, md - mr, mr, Math.PI * 0.5, Math.PI, false);
  mediaPlan.closePath();
  const mediaGeo = scaleGeoUVs(
    new THREE.ExtrudeGeometry(mediaPlan, { depth: 2.10, bevelEnabled: false, curveSegments: 24 }),
    0.42,
    0.42
  );
  mediaGeo.rotateX(Math.PI / 2);
  const mediaVol = new THREE.Mesh(mediaGeo, mats.limewashSand);
  mediaVol.position.set(12.95, 2.80, 0.0); // Y = 0.70..2.80, Z = 0.00..0.25
  mediaVol.castShadow = true;
  mediaVol.receiveShadow = true;
  g.add(mediaVol);

  // Wall-mounted 65" Frame TV at X = 12.95, Y = 1.48, Z = 0.266 (flush against mediaVol front Z = 0.25)
  const tv = new THREE.Group();
  tv.position.set(12.95, 1.48, 0.266);
  g.add(tv);
  addBox(tv, 1.46, 0.84, 0.032, mats.matteBlack, 0, 0, 0);
  addBox(tv, 1.42, 0.80, 0.006, createFrameTVArtMaterial(), 0, 0, 0.016, { cast: false });

  // 300 × 35 × 40 cm low matte olive-green handleless tip-on RTV cabinet (X = 11.15..14.15, Z = 0..0.35, Y = 0..0.40, flush from floor!)
  const rtv = new THREE.Group();
  rtv.name = 'OliveRTVCabinet';
  g.add(rtv);
  // Hollow olive carcass (2 cm bottom deck Y = 0..0.02 + 2 cm top panel Y = 0.36..0.38, recessed to Z = 0..0.33 behind 2 cm fronts)
  addBox(rtv, 3.00, 0.020, 0.33, mats.oliveMdf, 12.65, 0.010, 0.165);   // bottom deck (Y = 0..0.02)
  addBox(rtv, 3.00, 0.020, 0.33, mats.oliveMdf, 12.65, 0.370, 0.165);   // top panel under counter (Y = 0.36..0.38)
  // Back panel (Z = 0..0.02) with discrete cable/socket service cutout around P_SKT_21 (X = 12.71..13.19, Y = 0.10..0.33)
  addBox(rtv, 1.56, 0.340, 0.020, mats.oliveMdf, 11.93, 0.190, 0.010);  // West back span (X = 11.15..12.71)
  addBox(rtv, 0.96, 0.340, 0.020, mats.oliveMdf, 13.67, 0.190, 0.010);  // East back span (X = 13.19..14.15)
  addBox(rtv, 0.48, 0.080, 0.020, mats.oliveMdf, 12.95, 0.060, 0.010);  // Below P_SKT_21 cutout (Y = 0.02..0.10)
  addBox(rtv, 0.48, 0.030, 0.020, mats.oliveMdf, 12.95, 0.345, 0.010);  // Above P_SKT_21 cutout (Y = 0.33..0.36)
  // Discreet slim matte-black perimeter cable grommet trim framing the P_SKT_21 cutout
  addBox(rtv, 0.496, 0.010, 0.022, mats.matteBlack, 12.95, 0.332, 0.011, { cast: false });
  addBox(rtv, 0.496, 0.010, 0.022, mats.matteBlack, 12.95, 0.098, 0.011, { cast: false });
  addBox(rtv, 0.010, 0.234, 0.022, mats.matteBlack, 12.707, 0.215, 0.011, { cast: false });
  addBox(rtv, 0.010, 0.234, 0.022, mats.matteBlack, 13.193, 0.215, 0.011, { cast: false });
  // Outer end cheeks (2 cm) + double 2 + 2 cm internal partitions (75 | 75 | 75 | 75 cm modules)
  addBox(rtv, 0.020, 0.340, 0.33, mats.oliveMdf, 11.16, 0.190, 0.165);  // West end cheek
  addBox(rtv, 0.020, 0.340, 0.33, mats.oliveMdf, 14.14, 0.190, 0.165);  // East end cheek
  for (const px of [11.90, 12.65, 13.40]) {
    addBox(rtv, 0.020, 0.340, 0.31, mats.oliveMdf, px - 0.010, 0.190, 0.175);
    addBox(rtv, 0.020, 0.340, 0.31, mats.oliveMdf, px + 0.010, 0.190, 0.175);
  }
  // Left-center interior shelf (Bay 2: X = 11.92..12.63); Bay 3 (X = 12.67..13.38) stays open full 34 cm height for Xbox Series X!
  addBox(rtv, 0.71, 0.018, 0.29, mats.oliveMdf, 12.275, 0.190, 0.165);
  // Flush 2 cm cream countertop (300 × 35 cm, Y = 0.38..0.40)
  addBox(rtv, 3.00, 0.020, 0.35, mats.countertopCream, 12.65, 0.390, 0.175);

  // --- Discreet Matte-Black Brush Cable Grommet in RTV Cream Countertop (X=12.95, Z=0.194) ---
  addBox(rtv, 0.072, 0.004, 0.036, mats.matteBlack, 12.95, 0.401, 0.194, { cast: false });
  addBox(rtv, 0.058, 0.005, 0.018, mats.stainlessDark, 12.95, 0.4015, 0.194, { cast: false });

  // --- Designer Architectural Soundbar on RTV Countertop (Beosound Stage / Sonos Arc Ultra style: 110×7.6×9.6 cm) ---
  // Centered under 65" Frame TV at X=12.95, Z=0.275 (Z=0.227..0.323 -> 2.7 cm clear from front edge Z=0.35; 21.8 cm below mediaVol Y=0.70!)
  {
    const sb = new THREE.Group();
    sb.name = 'Salon_DesignerSoundbar';
    sb.position.set(12.95, 0.40, 0.275);
    rtv.add(sb);

    const acousticFabricMat = new THREE.MeshStandardMaterial({ color: 0x2b2927, roughness: 0.90, metalness: 0.04 });
    const soundbarLedMat = new THREE.MeshStandardMaterial({ color: 0xfff4de, emissive: 0xffdfaa, emissiveIntensity: 1.3, roughness: 0.25 });

    // Low anti-vibration rubber isolation pads (Y=0..0.005)
    for (const fx of [-0.46, 0.46]) {
      addBox(sb, 0.08, 0.005, 0.070, mats.matteBlack, fx, 0.0025, 0, { cast: false });
    }
    // Continuous smoked-oak outer architectural chassis (110×7.6×9.6 cm, Y=0.005..0.081)
    addBox(sb, 1.10, 0.010, 0.096, mats.mediumSmokedOak, 0, 0.076, 0, { cast: false }); // Top oak rail
    addBox(sb, 1.10, 0.010, 0.096, mats.mediumSmokedOak, 0, 0.010, 0, { cast: false }); // Bottom oak rail
    addBox(sb, 0.014, 0.076, 0.096, mats.mediumSmokedOak, -0.543, 0.043, 0, { cast: false }); // West cheek
    addBox(sb, 0.014, 0.076, 0.096, mats.mediumSmokedOak, 0.543, 0.043, 0, { cast: false });  // East cheek
    addBox(sb, 1.072, 0.056, 0.082, mats.matteBlack, 0, 0.043, -0.005, { cast: false });      // Acoustic inner cabinet
    // Recessed warm-charcoal woven acoustic fabric front grille
    addBox(sb, 1.068, 0.054, 0.010, acousticFabricMat, 0, 0.043, 0.040, { cast: false });
    // Subtle brushed-nickel architectural accent line & top capacitive touch bar + warm status LED
    addBox(sb, 1.068, 0.003, 0.003, mats.brushedNickel, 0, 0.0715, 0.047, { cast: false });
    addBox(sb, 0.14, 0.002, 0.016, mats.brushedNickel, 0, 0.082, 0.022, { cast: false });
    addBox(sb, 0.012, 0.003, 0.003, soundbarLedMat, 0.48, 0.0715, 0.0475, { cast: false });

    // Dual braided cables (HDMI 2.1 eARC + 230V power) curving discreetly from soundbar rear into countertop brush grommet (Z_local=-0.081)
    for (const [cx, r] of [[-0.012, 0.0036], [0.012, 0.0038]]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, 0.032, -0.046),
        new THREE.Vector3(cx, 0.026, -0.068),
        new THREE.Vector3(cx, 0.004, -0.081),
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, r, 6, false), mats.matteBlack);
      cable.castShadow = false;
      sb.add(cable);
    }
  }

  // --- Xbox Series X (Horizontal: 30.1×15.1×15.1 cm) + Controller + Media Cables inside Right-Center Bay (X=12.67..13.38, Z=0.02..0.33) ---
  // Click interactive tip-on door `salon_rtv_door_r` to inspect the console, controller dock & color-coded cabling to P_SKT_21!
  {
    const av = new THREE.Group();
    av.name = 'Salon_XboxSeriesX_MediaBay';
    rtv.add(av);

    const xboxMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.72, metalness: 0.08 });
    const xboxGreenMat = new THREE.MeshStandardMaterial({ color: 0x1d7a2b, roughness: 0.60, metalness: 0.05 });
    const xboxLogoLedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 1.5, roughness: 0.2 });
    const lanBlueMat = new THREE.MeshStandardMaterial({ color: 0x2a6699, roughness: 0.65, metalness: 0.05 });

    // Horizontal Xbox Series X on low rubber feet (bottom deck top Y=0.020 -> chassis Y=0.024..0.175, X=12.73..13.031, Z=0.140..0.291)
    const xb = new THREE.Group();
    xb.position.set(12.88, 0.020, 0.215);
    av.add(xb);
    // Low rubber horizontal rest pads
    for (const [fx, fz] of [[-0.12, -0.055], [0.12, -0.055], [-0.12, 0.055], [0.12, 0.055]]) {
      addCyl(xb, 0.008, 0.008, 0.004, 8, mats.matteBlack, fx, 0.002, fz, { cast: false });
    }
    // Main monolithic matte-black body (30.1 cm W × 15.1 cm H × 15.1 cm D)
    addBox(xb, 0.301, 0.151, 0.151, xboxMat, 0, 0.0795, 0, { cast: false });
    // Signature recessed concave circular exhaust vent on East end (+X=0.151) with green inner accent layer
    const ventRing = addCyl(xb, 0.062, 0.062, 0.005, 18, mats.matteBlack, 0.150, 0.0795, 0, { cast: false });
    ventRing.rotation.z = Math.PI / 2;
    const greenCore = addCyl(xb, 0.052, 0.052, 0.003, 18, xboxGreenMat, 0.1515, 0.0795, 0, { cast: false });
    greenCore.rotation.z = Math.PI / 2;
    for (let r = -2; r <= 2; r++) {
      addBox(xb, 0.003, 0.007, 0.094, xboxMat, 0.153, 0.0795 + r * 0.020, 0, { cast: false });
    }
    // Front face (+Z=0.076): glowing white Xbox Nexus power button, Blu-ray disc slot, USB-A & pairing button
    const pwrBtn = addCyl(xb, 0.009, 0.009, 0.003, 12, xboxLogoLedMat, 0.118, 0.128, 0.076, { cast: false });
    pwrBtn.rotation.x = Math.PI / 2;
    addBox(xb, 0.004, 0.118, 0.003, mats.matteBlack, -0.125, 0.0795, 0.076, { cast: false });
    addBox(xb, 0.012, 0.006, 0.003, mats.stainlessDark, -0.105, 0.025, 0.076, { cast: false });

    // Matte-Black Xbox Wireless Controller resting on compact charging dock beside console (X=13.21, Z=0.22)
    const ctrl = new THREE.Group();
    ctrl.position.set(13.21, 0.020, 0.220);
    ctrl.rotation.y = -0.22;
    av.add(ctrl);
    addBox(ctrl, 0.11, 0.018, 0.075, mats.matteBlack, 0, 0.009, 0, { cast: false });
    addBox(ctrl, 0.145, 0.034, 0.078, xboxMat, 0, 0.044, 0, { cast: false });
    for (const gx of [-0.062, 0.062]) {
      const grip = addCyl(ctrl, 0.020, 0.016, 0.075, 10, xboxMat, gx, 0.032, 0.024, { cast: false });
      grip.rotation.x = 0.65;
      grip.rotation.z = gx < 0 ? 0.25 : -0.25;
    }
    addCyl(ctrl, 0.008, 0.008, 0.008, 10, mats.stainlessDark, -0.036, 0.064, -0.012, { cast: false });
    addCyl(ctrl, 0.008, 0.008, 0.008, 10, mats.stainlessDark, 0.022, 0.064, 0.010, { cast: false });
    addCyl(ctrl, 0.006, 0.006, 0.003, 10, xboxLogoLedMat, 0, 0.062, -0.020, { cast: false });

    // Color-Coded Braided Media Cables routed neatly into P_SKT_21 wall cutout (X=12.95, Y=0.22, Z=0.016)
    const addCableCurve = (pts, radius, mat) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 6, false), mat);
      mesh.castShadow = false;
      av.add(mesh);
    };
    addCableCurve([[12.82, 0.072, 0.140], [12.84, 0.085, 0.082], [12.91, 0.180, 0.030], [12.93, 0.240, 0.014]], 0.0040, mats.matteBlack);
    addCableCurve([[12.88, 0.072, 0.140], [12.90, 0.095, 0.084], [12.96, 0.190, 0.032], [12.99, 0.215, 0.014]], 0.0034, lanBlueMat);
    addCableCurve([[12.94, 0.072, 0.140], [12.96, 0.090, 0.086], [12.87, 0.160, 0.032], [12.84, 0.215, 0.014]], 0.0042, mats.matteBlack);
    addCableCurve([[12.945, 0.356, 0.194], [12.945, 0.335, 0.115], [12.945, 0.285, 0.032], [12.945, 0.245, 0.014]], 0.0046, mats.matteBlack);
    // Subtle ventilation slots cut along bottom rear deck for cool intake convection
    for (let v = 0; v < 5; v++) {
      addBox(av, 0.008, 0.002, 0.065, mats.matteBlack, 12.78 + v * 0.032, 0.0205, 0.095, { cast: false });
    }
  }

  // 2 Outer interactive handleless tip-on slideZ drawers (flush from floor Y = 0.002..0.378, front face Z = 0.35)
  const rtvDrawers = [
    { id: 'salon_rtv_drawer_l', label: 'Szuflada szafki RTV (lewa)', cx: 11.525 },
    { id: 'salon_rtv_drawer_r', label: 'Szuflada szafki RTV (prawa)', cx: 13.775 },
  ];
  for (const rd of rtvDrawers) {
    const holder = new THREE.Group();
    holder.position.set(rd.cx, 0.190, 0.340);
    rtv.add(holder);

    const dr = new THREE.Group();
    holder.add(dr);
    addBox(dr, 0.746, 0.376, 0.020, mats.oliveMdf, 0, 0, 0);
    // Drawer box (27 cm deep inside 31 cm interior)
    addBox(dr, 0.68, 0.016, 0.27, mats.naturalOak, 0, -0.145, -0.145, { cast: false });
    addBox(dr, 0.016, 0.25, 0.27, mats.naturalOak, -0.332, -0.02, -0.145, { cast: false });
    addBox(dr, 0.016, 0.25, 0.27, mats.naturalOak, 0.332, -0.02, -0.145, { cast: false });
    addBox(dr, 0.68, 0.25, 0.016, mats.naturalOak, 0, -0.02, -0.275, { cast: false });

    interactives.registerOpenable({
      id: rd.id,
      label: rd.label,
      type: 'slideZ',
      object: dr,
      closedVal: 0,
      openVal: 0.25,
    });
  }

  // 2 Center interactive handleless tip-on hingeY doors (flush from floor Y = 0.002..0.378, front face Z = 0.35)
  const rtvDoors = [
    { id: 'salon_rtv_door_l', label: 'Drzwiczki szafki RTV (środek L)', hx: 11.902, dir: 1 },
    { id: 'salon_rtv_door_r', label: 'Drzwiczki szafki RTV (środek P — Xbox Series X + media)', hx: 13.398, dir: -1 },
  ];
  for (const rdoor of rtvDoors) {
    const piv = new THREE.Group();
    piv.position.set(rdoor.hx, 0.002, 0.340);
    rtv.add(piv);
    const dw = 0.746;
    addBox(piv, dw, 0.376, 0.020, mats.oliveMdf, rdoor.dir * dw * 0.5, 0.188, 0);

    interactives.registerOpenable({
      id: rdoor.id,
      label: rdoor.label,
      type: 'hingeY',
      object: piv,
      closedVal: 0,
      openVal: rdoor.dir === 1 ? -1.62 : 1.62,
    });
  }

  // --- 2 Vertical Brushed-Nickel Steel Rods (Ø2.0 cm, r = 0.010) SIDE-BY-SIDE ALONG X (X = 11.21 & 11.28, Z = 0.12) ---
  // Rising from RTV countertop Y = 0.40 to Y = 2.74, bending 90° backward into rosettes on North wall Z = 0!
  const shelfGrp = new THREE.Group();
  g.add(shelfGrp);
  const shelfLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff3dc,
    emissive: 0xffd18c,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  for (const rx of [11.21, 11.28]) {
    // Vertical steel tube (Y = 0.40..2.71) + smooth 90° bend (R = 0.03) + horizontal return to North wall (Z = 0.09..0.00 at Y = 2.74)
    const rodPts = [
      new THREE.Vector3(rx, 0.40, 0.12),
      new THREE.Vector3(rx, 2.71, 0.12),
      new THREE.Vector3(rx, 2.728, 0.114),
      new THREE.Vector3(rx, 2.737, 0.102),
      new THREE.Vector3(rx, 2.74, 0.088),
      new THREE.Vector3(rx, 2.74, 0.00),
    ];
    const rodCurve = new THREE.CatmullRomCurve3(rodPts, false, 'catmullrom', 0.15);
    const rodMesh = new THREE.Mesh(new THREE.TubeGeometry(rodCurve, 28, 0.010, 12, false), mats.brushedNickel);
    rodMesh.castShadow = true;
    rodMesh.receiveShadow = true;
    shelfGrp.add(rodMesh);
    // Countertop base flange (Y = 0.40) & North wall rosette (Z = 0.004, Y = 2.74)
    addCyl(shelfGrp, 0.018, 0.018, 0.008, 12, mats.brushedNickel, rx, 0.404, 0.12, { cast: false });
    const wallRos = addCyl(shelfGrp, 0.020, 0.020, 0.008, 12, mats.brushedNickel, rx, 2.74, 0.004, { cast: false });
    wallRos.rotation.x = Math.PI / 2;
  }

  // --- Double (2-Track) Brushed-Nickel Steel Curtain Rods (Ø2.0 cm, r = 0.010, Z = 0.06 & 0.10, Y = 2.74) ---
  // Left double rod: 376 cm (X = 7.99..11.75), anchored into North wall at X = 8.00 & side rosettes into mediaVol left cheek X = 11.75!
  for (const rz of [0.06, 0.10]) {
    const lRod = addCyl(shelfGrp, 0.010, 0.010, 3.76, 12, mats.brushedNickel, 9.87, 2.74, rz, { cast: false });
    lRod.rotation.z = Math.PI / 2;
    // Side rosette into mediaVol left cheek (X = 11.75)
    const lMediaRos = addCyl(shelfGrp, 0.018, 0.018, 0.008, 12, mats.brushedNickel, 11.746, 2.74, rz, { cast: false });
    lMediaRos.rotation.z = Math.PI / 2;
    // North wall anchor brackets at X = 8.00 & intermediate support at X = 9.75
    for (const bx of [8.00, 9.75]) {
      const br = addCyl(shelfGrp, 0.006, 0.006, rz, 8, mats.brushedNickel, bx, 2.74, rz * 0.5, { cast: false });
      br.rotation.x = Math.PI / 2;
      const wRos = addCyl(shelfGrp, 0.016, 0.016, 0.006, 10, mats.brushedNickel, bx, 2.74, 0.003, { cast: false });
      wRos.rotation.x = Math.PI / 2;
    }
    // Right double rod: 100 cm (X = 14.15..15.15), side-mounted between mediaVol right cheek & East wall!
    const rRod = addCyl(shelfGrp, 0.010, 0.010, 1.00, 12, mats.brushedNickel, 14.65, 2.74, rz, { cast: false });
    rRod.rotation.z = Math.PI / 2;
    for (const sx of [14.154, 15.146]) {
      const sRos = addCyl(shelfGrp, 0.018, 0.018, 0.008, 12, mats.brushedNickel, sx, 2.74, rz, { cast: false });
      sRos.rotation.z = Math.PI / 2;
    }
  }

  // --- 3 Veneer Shelves (X = 11.15..11.85, Z = 0..0.25, exact 4 cm thick at Y = 0.70..0.74, 1.14..1.18, 1.58..1.62) ---
  // Shaped with exact 10 cm concave R10 cutout hugging mediaVol's front-left R10 curve (ZERO triangular gap!)
  const veneerShelfShape = new THREE.Shape();
  veneerShelfShape.moveTo(11.15, 0.00);
  veneerShelfShape.lineTo(11.75, 0.00);
  veneerShelfShape.lineTo(11.75, 0.15);
  veneerShelfShape.absarc(11.85, 0.15, 0.10, Math.PI, Math.PI * 0.5, true); // hugs mediaVol R10 corner to (11.85, 0.25)
  veneerShelfShape.lineTo(11.15, 0.25);
  veneerShelfShape.closePath();
  const veneerShelfGeo = scaleGeoUVs(
    new THREE.ExtrudeGeometry(veneerShelfShape, { depth: 0.040, bevelEnabled: false, curveSegments: 24 }),
    0.85,
    0.85
  );
  veneerShelfGeo.rotateX(Math.PI / 2);

  for (const yBot of [0.70, 1.14, 1.58]) {
    const shMesh = new THREE.Mesh(veneerShelfGeo, mats.naturalOak);
    shMesh.position.y = yBot + 0.040; // spans yBot..yBot+0.04
    shMesh.castShadow = true;
    shMesh.receiveShadow = true;
    shelfGrp.add(shMesh);
    // Subtle recessed warm under-shelf LED strip along back underside
    addBox(shelfGrp, 0.56, 0.005, 0.012, shelfLedMat, 11.45, yBot - 0.0025, 0.055, { cast: false, recv: false });
  }

  // Calm neutral sculptural ceramic bowls, matte stoneware vessels & cream linen monographs seated on new shelf tops (Y = 0.74, 1.18, 1.62)
  const stonewareSandMat = new THREE.MeshStandardMaterial({ color: 0xd6cec2, roughness: 0.72, metalness: 0.02 });
  const stonewareTaupeMat = new THREE.MeshStandardMaterial({ color: 0xb5aa9b, roughness: 0.76, metalness: 0.02 });
  // Lower shelf top (Y = 0.74): stacked neutral cream monographs + wide shallow stoneware bowl
  addBox(shelfGrp, 0.21, 0.026, 0.15, mats.creamBoucle, 11.41, 0.753, 0.145, { cast: false });
  addBox(shelfGrp, 0.18, 0.022, 0.13, stonewareSandMat, 11.41, 0.777, 0.145, { cast: false });
  const bowlLathe = new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.074, 0.032),
    new THREE.Vector2(0.082, 0.064),
    new THREE.Vector2(0.075, 0.066),
    new THREE.Vector2(0.060, 0.026),
    new THREE.Vector2(0.0, 0.016),
  ], 20);
  const sBowl = new THREE.Mesh(bowlLathe, stonewareSandMat);
  sBowl.position.set(11.62, 0.740, 0.145);
  sBowl.castShadow = false;
  shelfGrp.add(sBowl);
  // Middle shelf top (Y = 1.18): tall matte ceramic bottle + rounded stoneware orb vase
  addCyl(shelfGrp, 0.034, 0.054, 0.22, 18, mats.ceramicWhite, 11.42, 1.290, 0.145, { cast: false });
  const orbVase = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), stonewareTaupeMat);
  orbVase.scale.set(1, 1.12, 1);
  orbVase.position.set(11.59, 1.237, 0.145);
  orbVase.castShadow = false;
  shelfGrp.add(orbVase);
  addCyl(shelfGrp, 0.022, 0.026, 0.036, 14, stonewareTaupeMat, 11.59, 1.302, 0.145, { cast: false });
  // Upper shelf top (Y = 1.62): sculptural footed ceramic bowl + low cream book duo
  const topBowl = new THREE.Mesh(bowlLathe, mats.ceramicWhite);
  topBowl.position.set(11.43, 1.620, 0.145);
  topBowl.castShadow = false;
  shelfGrp.add(topBowl);
  addBox(shelfGrp, 0.20, 0.024, 0.14, mats.wallWhite, 11.61, 1.632, 0.145, { cast: false });
  addBox(shelfGrp, 0.17, 0.020, 0.12, mats.creamBoucle, 11.61, 1.654, 0.145, { cast: false });

  // === C. Living Seating (X = 11.00..14.35, Z = 1.30..3.85) — shifted W (-40 cm) & N (-55 cm) clear of East HST balcony! ===
  // Plush Deep Burgundy Velvet Modular L-Shaped Sofa (world X = 11.80..14.35, Z = 1.45..3.85, 80 cm clear walkway to HST glass!)
  const sofa = new THREE.Group();
  sofa.name = 'BurgundyVelvetSofa';
  sofa.position.set(-0.40, 0, -0.55);
  g.add(sofa);

  // Recessed 1.5 cm shadow reveal plinth (Y = 0..0.015)
  addBox(sofa, 2.48, 0.015, 0.98, mats.darkOak, 13.475, 0.0075, 3.88);
  addBox(sofa, 0.90, 0.015, 1.42, mats.darkOak, 14.275, 0.0075, 2.72);

  // Tight-seam plush channel-tufted helper along X (w - 0.004 & inner backing fill -> zero harsh black vertical slits!)
  const addChannelRun = (x0, x1, y0, y1, z0, z1, channels, mat) => {
    const w = (x1 - x0) / channels;
    const h = y1 - y0;
    const d = z1 - z0;
    const cz = (z0 + z1) * 0.5;
    // Recessed solid velvet core behind channel seams so no dark gaps ever bleed through
    addBox(sofa, (x1 - x0) - 0.02, h - 0.04, d - 0.04, mat, (x0 + x1) * 0.5, y0 + h * 0.5, cz, { cast: false });
    for (let i = 0; i < channels; i++) {
      const cx = x0 + (i + 0.5) * w;
      const cw = w - 0.004;
      addBox(sofa, cw, h - 0.026, d - 0.024, mat, cx, y0 + h * 0.5, cz);
      const topCyl = addCyl(sofa, cw * 0.495, cw * 0.495, d - 0.024, 14, mat, cx, y1 - 0.024, cz);
      topCyl.rotation.x = Math.PI / 2;
      topCyl.scale.set(1, 1, 0.48);
      const frontCyl = addCyl(sofa, h * 0.46, h * 0.46, cw, 14, mat, cx, y0 + h * 0.5, z0 + 0.018);
      frontCyl.rotation.z = Math.PI / 2;
      frontCyl.scale.set(1, 1, 0.48);
    }
  };

  // Tight-seam plush channel-tufted helper along Z (continuous East chaise backrest facing -X)
  const addChannelRunZ = (x0, x1, y0, y1, z0, z1, channels, mat) => {
    const stepZ = (z1 - z0) / channels;
    const h = y1 - y0;
    const w = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    addBox(sofa, w - 0.04, h - 0.04, (z1 - z0) - 0.02, mat, cx, y0 + h * 0.5, (z0 + z1) * 0.5, { cast: false });
    for (let i = 0; i < channels; i++) {
      const cz = z0 + (i + 0.5) * stepZ;
      const cd = stepZ - 0.004;
      addBox(sofa, w - 0.024, h - 0.026, cd, mat, cx, y0 + h * 0.5, cz);
      const topCyl = addCyl(sofa, cd * 0.495, cd * 0.495, w - 0.024, 14, mat, cx, y1 - 0.024, cz);
      topCyl.rotation.z = Math.PI / 2;
      topCyl.scale.set(0.48, 1, 1);
      const innerCyl = addCyl(sofa, h * 0.46, h * 0.46, cd, 14, mat, x0 + 0.018, y0 + h * 0.5, cz);
      innerCyl.rotation.x = Math.PI / 2;
      innerCyl.scale.set(0.48, 1, 1);
    }
  };

  // Main sofa seat (X = 12.44..13.80, Z = 3.35..4.12, Y = 0.015..0.42)
  addChannelRun(12.44, 13.80, 0.015, 0.42, 3.35, 4.14, 5, mats.burgundyVelvet);
  // Chaise seat inside East backrest (X = 13.80..14.46, Z = 2.70..4.14, Y = 0.015..0.42)
  addChannelRun(13.80, 14.46, 0.015, 0.42, 2.70, 4.14, 3, mats.burgundyVelvet);
  // Open front chaise ottoman (X = 13.80..14.75, Z = 2.00..2.70 -> ~70 cm open ottoman ahead of East backrest!)
  addChannelRun(13.80, 14.75, 0.015, 0.42, 2.00, 2.70, 4, mats.burgundyVelvet);
  // Continuous tufted backrest along South (X = 12.20..14.75, Z = 4.08..4.40, Y = 0.015..0.78)
  addChannelRun(12.20, 14.75, 0.015, 0.78, 4.08, 4.40, 10, mats.burgundyVelvet);
  // Extended channel-tufted backrest along East chaise (X = 14.43..14.75, Z = 2.70..4.40, Y = 0.015..0.78)
  addChannelRunZ(14.43, 14.75, 0.015, 0.78, 2.70, 4.40, 6, mats.burgundyVelvet);
  // Left (West) wide plush armrest (X = 12.20..12.46, Z = 3.35..4.12, Y = 0.015..0.60)
  addBox(sofa, 0.25, 0.565, 0.77, mats.burgundyVelvet, 12.33, 0.2975, 3.74);
  const armTopW = addCyl(sofa, 0.125, 0.125, 0.77, 14, mats.burgundyVelvet, 12.33, 0.58, 3.74);
  armTopW.rotation.x = Math.PI / 2;
  armTopW.scale.set(1, 1, 0.45);

  // Olive-Green Low-Slung Plump Reclined Lounge Armchair (Kave Home Meghan, HOL_8, X = 11.24, Z = 1.98)
  // Deep thick rounded seat cushion (Y = 0.28..0.44), thick tapered curved cushion backrest cradling cleanly down into seat, slender tapered oak frame
  const arm = new THREE.Group();
  arm.position.set(11.24, 0, 1.98);
  arm.rotation.y = 1.22; // facing ESE toward Bruno coffee table & shifted sofa
  g.add(arm);

  for (const sx of [-0.325, 0.325]) {
    // Slender raked front oak legs (angled cleanly forward toward +Z)
    const fLeg = addCyl(arm, 0.016, 0.011, 0.535, 10, mats.naturalOak, sx, 0.26, 0.235);
    fLeg.rotation.x = -0.22;
    // Slender splayed rear oak legs (angled back toward -Z)
    const bLeg = addCyl(arm, 0.016, 0.011, 0.515, 10, mats.naturalOak, sx, 0.25, -0.225);
    bLeg.rotation.x = 0.20;
    // Slim oak side stretcher rail supporting seat platform
    const sideRail = addBox(arm, 0.024, 0.024, 0.50, mats.naturalOak, sx, 0.255, 0.005);
    sideRail.rotation.x = -0.06;
    // Slender tapered horizontal oak armrest cantilevering ~8 cm behind backrest (Z = -0.35..+0.28)
    const armBar = addBox(arm, 0.036, 0.020, 0.63, mats.naturalOak, sx, 0.515, -0.035);
    armBar.rotation.x = -0.04;
  }
  // Hidden under-seat oak crossbars
  addBox(arm, 0.64, 0.022, 0.030, mats.naturalOak, 0, 0.28, 0.16);
  addBox(arm, 0.64, 0.022, 0.030, mats.naturalOak, 0, 0.24, -0.18);

  // Low-slung deep thick plump rounded seat cushion (Y = 0.28..0.44, gently reclined for lounge ergonomics)
  const seatSh = createRoundedRectShape(0.60, 0.58, 0.14);
  const seatGeo = new THREE.ExtrudeGeometry(seatSh, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.030,
    bevelSize: 0.026,
    bevelSegments: 4,
    curveSegments: 20,
  });
  seatGeo.rotateX(Math.PI / 2);
  const seatMesh = new THREE.Mesh(seatGeo, mats.oliveFabric);
  seatMesh.position.set(0, 0.41, 0.03);
  seatMesh.rotation.x = -0.07;
  seatMesh.castShadow = true;
  seatMesh.receiveShadow = true;
  arm.add(seatMesh);

  // Thick tapered curved cushion backrest cradling cleanly DOWN into the rear of the seat cushion (Y = 0.34..0.72, ZERO floating gap!)
  const backSh = new THREE.Shape();
  const bkOuterR = 0.33;
  const bkInnerR = 0.20;
  const bkSegs = 22;
  const bkStart = Math.PI * 0.14;
  const bkEnd = Math.PI * 0.86;
  for (let i = 0; i <= bkSegs; i++) {
    const a = bkStart + (i / bkSegs) * (bkEnd - bkStart);
    const px = Math.cos(a) * bkOuterR;
    const py = -Math.sin(a) * bkOuterR * 0.72; // gentle embracing arc rather than deep stiff bucket
    if (i === 0) backSh.moveTo(px, py);
    else backSh.lineTo(px, py);
  }
  for (let i = bkSegs; i >= 0; i--) {
    const a = bkStart + (i / bkSegs) * (bkEnd - bkStart);
    const px = Math.cos(a) * bkInnerR;
    const py = -Math.sin(a) * bkInnerR * 0.72;
    backSh.lineTo(px, py);
  }
  backSh.closePath();
  const backGeo = new THREE.ExtrudeGeometry(backSh, {
    depth: 0.33,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 4,
    curveSegments: 20,
  });
  backGeo.rotateX(Math.PI / 2);
  const backMesh = new THREE.Mesh(backGeo, mats.oliveFabric);
  backMesh.position.set(0, 0.695, -0.045);
  backMesh.rotation.x = -0.24; // inviting reclined lounge pitch cradling directly into rear seat at Y ~ 0.34
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  arm.add(backMesh);

  // Table4U Bruno 120 cm Coffee Table (Kolekcja Berlin, lite drewno mango, kolor karmel: 120 x 60 x 45 cm, nogi 20 cm)
  // Positioned comfortably close to Burgundy sofa (52 cm legroom from Z=2.80 seat edge -> X=11.95..13.15, Z=1.68..2.28!)
  const ct = new THREE.Group();
  ct.name = 'CoffeeTable_Table4U_Bruno_120';
  ct.position.set(12.55, 0, 1.98);
  g.add(ct);

  const caramelMangoMat = new THREE.MeshStandardMaterial({
    color: 0xa16a3e,
    roughness: 0.56,
    metalness: 0.02,
  });
  const caramelGrooveMat = new THREE.MeshStandardMaterial({
    color: 0x734928,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Helper: stadium (pill/oval) shape W=1.20 along X, D=0.60 along Z (semicircular ends r=0.30)
  const makeStadiumShape = (w, d) => {
    const r = d * 0.5;
    const straight = Math.max(0.01, (w - d) * 0.5);
    const sh = new THREE.Shape();
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    return sh;
  };

  // 4 sturdy 20 cm solid mango-wood tapered cylindrical legs (wysokość nóżek = 20 cm, Y = 0..0.20)
  for (const [lx, lz] of [[-0.36, -0.16], [0.36, -0.16], [-0.36, 0.16], [0.36, 0.16]]) {
    const leg = addCyl(ct, 0.026, 0.019, 0.205, 16, caramelMangoMat, lx, 0.1025, lz);
    leg.rotation.z = lx > 0 ? 0.04 : -0.04;
    leg.rotation.x = lz > 0 ? -0.04 : 0.04;
  }

  // Oval/stadium bottom shelf rail (Y = 0.200..0.222) & beveled tabletop (Y = 0.428..0.450 -> H = 45 cm!)
  const brunoTopGeo = new THREE.ExtrudeGeometry(makeStadiumShape(1.20, 0.60), {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 24,
  });
  brunoTopGeo.rotateX(Math.PI / 2);
  const brunoTop = new THREE.Mesh(brunoTopGeo, caramelMangoMat);
  brunoTop.position.y = 0.446;
  brunoTop.castShadow = true;
  brunoTop.receiveShadow = true;
  ct.add(brunoTop);

  const brunoBotGeo = new THREE.ExtrudeGeometry(makeStadiumShape(1.18, 0.58), {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 24,
  });
  brunoBotGeo.rotateX(Math.PI / 2);
  const brunoBot = new THREE.Mesh(brunoBotGeo, caramelMangoMat);
  brunoBot.position.y = 0.222;
  brunoBot.castShadow = true;
  brunoBot.receiveShadow = true;
  ct.add(brunoBot);

  // Inner dark-caramel core drum creating crisp shadow grooves between vertical wooden lamellas (Y = 0.222..0.428)
  const coreGeo = new THREE.ExtrudeGeometry(makeStadiumShape(1.155, 0.555), {
    depth: 0.206,
    bevelEnabled: false,
    curveSegments: 24,
  });
  coreGeo.rotateX(Math.PI / 2);
  const coreMesh = new THREE.Mesh(coreGeo, caramelGrooveMat);
  coreMesh.position.y = 0.428;
  coreMesh.castShadow = false;
  coreMesh.receiveShadow = true;
  ct.add(coreMesh);

  // Characteristic Berlin/Bruno vertical rounded caramel lamellas wrapping both semicircular ends (castShadow=false)
  const slatH = 0.206;
  const slatY = 0.325;
  const slatGeo = new THREE.CylinderGeometry(0.011, 0.011, slatH, 8);
  for (const side of [-1, 1]) {
    const cx = side * 0.30;
    const endSlats = 17;
    for (let i = 0; i < endSlats; i++) {
      const t = i / (endSlats - 1);
      const ang = side > 0 ? -Math.PI * 0.5 + t * Math.PI : Math.PI * 0.5 + t * Math.PI;
      const sx = cx + Math.cos(ang) * 0.278;
      const sz = Math.sin(ang) * 0.278;
      const sm = new THREE.Mesh(slatGeo, caramelMangoMat);
      sm.position.set(sx, slatY, sz);
      sm.castShadow = false;
      sm.receiveShadow = true;
      ct.add(sm);
    }
  }

  // 2 Interactive Fluted Pull-Out Drawers (North -Z & South +Z, 56 cm wide each with matching vertical lamellas!)
  for (const dir of [-1, 1]) {
    const drw = new THREE.Group();
    drw.name = dir > 0 ? 'bruno_drawer_south' : 'bruno_drawer_north';
    ct.add(drw);
    const zFace = dir * 0.280;
    // Recessed drawer tray box (slides cleanly out of corpus when clicked)
    addBox(drw, 0.54, 0.165, 0.24, caramelGrooveMat, 0, 0.320, dir * 0.145, { cast: false });
    addBox(drw, 0.51, 0.014, 0.22, caramelMangoMat, 0, 0.248, dir * 0.145, { cast: false });
    // Fluted drawer front plate + 18 crisp vertical caramel lamellas
    addBox(drw, 0.56, 0.196, 0.018, caramelGrooveMat, 0, slatY, zFace - dir * 0.006, { cast: false });
    for (let i = 0; i < 18; i++) {
      const lx = -0.264 + (i / 17) * 0.528;
      const sl = new THREE.Mesh(slatGeo, caramelMangoMat);
      sl.position.set(lx, slatY, zFace);
      sl.castShadow = false;
      sl.receiveShadow = true;
      drw.add(sl);
    }
    interactives?.registerOpenable({
      id: dir > 0 ? 'salon_bruno_drawer_south' : 'salon_bruno_drawer_north',
      label: dir > 0 ? 'Szuflada stolika Bruno (od kanapy)' : 'Szuflada stolika Bruno (od TV)',
      type: 'slideZ',
      object: drw,
      closedVal: 0,
      openVal: dir * 0.22,
    });
  }

  // Coffee table styling resting cleanly atop Bruno tabletop (Y = 0.450 m, ZERO transmission!)
  addBox(ct, 0.26, 0.026, 0.19, mats.wallWhite, -0.22, 0.463, 0.04, { cast: false }).rotation.y = 0.18;
  const amberGlassMat = new THREE.MeshStandardMaterial({
    color: 0xb86820,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
  });
  const amberPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.068, 0.055),
    new THREE.Vector2(0.072, 0.115),
    new THREE.Vector2(0.044, 0.165),
    new THREE.Vector2(0.036, 0.205),
    new THREE.Vector2(0.042, 0.215),
    new THREE.Vector2(0.034, 0.215),
    new THREE.Vector2(0.030, 0.160),
    new THREE.Vector2(0.0, 0.020),
  ];
  const amberVase = new THREE.Mesh(new THREE.LatheGeometry(amberPts, 20), amberGlassMat);
  amberVase.position.set(0.24, 0.450, -0.05);
  amberVase.castShadow = false;
  ct.add(amberVase);
  addCyl(ct, 0.038, 0.034, 0.065, 14, mats.countertopCream, 0.08, 0.482, -0.10, { cast: false });

  // Tall Ringed Espresso Walnut Side Table (By Boo Basco) in inside L-corner of shifted sofa (X = 13.05, Z = 2.40, Ø45 cm, H = 52 cm)
  // Kept in code behind toggle per user request (flip to true to restore in scene)
  const SHOW_ESPRESSO_SIDE_TABLE = false;
  if (SHOW_ESPRESSO_SIDE_TABLE) {
    const espressoWalnutMat = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.38, metalness: 0.04 });
    const st = new THREE.Group();
    st.position.set(13.05, 0, 2.40);
    g.add(st);
    // Stacked horizontal turned rings along column (Y = 0..0.49)
    const stPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.145, 0.0),
      new THREE.Vector2(0.140, 0.026),
      new THREE.Vector2(0.072, 0.048),
    ];
    const ringCount = 6;
    const ringStartY = 0.048;
    const ringSpan = 0.422;
    const ringH = ringSpan / ringCount;
    for (let r = 0; r < ringCount; r++) {
      const y0 = ringStartY + r * ringH;
      const rPeak = 0.112 - r * 0.003;
      const rPinch = 0.066 - r * 0.002;
      stPts.push(new THREE.Vector2(rPeak * 0.92, y0 + ringH * 0.24));
      stPts.push(new THREE.Vector2(rPeak, y0 + ringH * 0.50));
      stPts.push(new THREE.Vector2(rPeak * 0.92, y0 + ringH * 0.76));
      stPts.push(new THREE.Vector2(rPinch, y0 + ringH));
    }
    stPts.push(new THREE.Vector2(0.115, 0.492));
    stPts.push(new THREE.Vector2(0.0, 0.492));
    const stBase = new THREE.Mesh(new THREE.LatheGeometry(stPts, 28), espressoWalnutMat);
    stBase.castShadow = true;
    stBase.receiveShadow = true;
    st.add(stBase);
    addCyl(st, 0.225, 0.225, 0.030, 30, espressoWalnutMat, 0, 0.507, 0);
    // Side table styling: small cream tray + clear glass decanter & 2 glasses
    addCyl(st, 0.135, 0.125, 0.012, 24, mats.countertopCream, 0.0, 0.528, 0.0);
    const decPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.048, 0.06),
      new THREE.Vector2(0.045, 0.11),
      new THREE.Vector2(0.018, 0.145),
      new THREE.Vector2(0.022, 0.185),
      new THREE.Vector2(0.018, 0.190),
      new THREE.Vector2(0.0, 0.190),
    ];
    const decanter = new THREE.Mesh(new THREE.LatheGeometry(decPts, 18), mats.clearGlass);
    decanter.position.set(-0.042, 0.534, -0.015);
    st.add(decanter);
    const stopper = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), mats.clearGlass);
    stopper.position.set(-0.042, 0.735, -0.015);
    st.add(stopper);
    addCyl(st, 0.024, 0.021, 0.072, 14, mats.clearGlass, 0.048, 0.570, 0.032, { cast: false });
    addCyl(st, 0.024, 0.021, 0.072, 14, mats.clearGlass, 0.056, 0.570, -0.036, { cast: false });
  }

  // === D. NE Salon Kids' Reading Corner — Floating 2-Col x 3-Row Faceted/Zigzag Natural Oak Cubby Bookcase ===
  // Exact span: X = 15.14 (wall flush, D = 0.28 -> X = 14.86..15.14), Z = 0.55..1.59 (W = 1.04), Y = 0.72..1.87 (H = 1.15)
  const bkGrp = new THREE.Group();
  bkGrp.name = 'NESalonScallopedBookcase';
  bkGrp.position.set(15.14, 0.72, 1.07); // local X extends toward -X, local Y = 0..1.15, local Z = -0.52..+0.52
  g.add(bkGrp);

  const bkW = 1.04;
  const bkH = 1.15;
  const bkD = 0.28;
  const rowH = bkH / 3; // ~0.3833 m per cubby tier
  const panelT = 0.020;

  // Back panel flush against East wall
  addBox(bkGrp, 0.016, bkH, bkW, mats.naturalOak, -0.008, bkH * 0.5, 0);

  // Sawtooth / angled hopper profile for outer side cheeks (z = ±0.51) & center divider (z = 0)
  // Shape in (x_depth, y_height), extruded along Z by panelT
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(0, 0);
  for (let r = 0; r < 3; r++) {
    const y0 = r * rowH;
    const yMid = y0 + 0.115; // flares forward to full D = 0.28 at top of 10 cm scalloped retaining rail
    const y1 = (r + 1) * rowH;
    cheekShape.lineTo(-0.20, y0);
    cheekShape.lineTo(-bkD, yMid);
    cheekShape.lineTo(-0.185, y1);
  }
  cheekShape.lineTo(0, bkH);
  cheekShape.closePath();

  const cheekGeo = scaleGeoUVs(new THREE.ExtrudeGeometry(cheekShape, { depth: panelT, bevelEnabled: false }), 0.85, 0.85);
  for (const cz of [-bkW * 0.5, -panelT * 0.5, bkW * 0.5 - panelT]) {
    const cheekMesh = new THREE.Mesh(cheekGeo, mats.naturalOak);
    cheekMesh.position.set(0, 0, cz);
    cheekMesh.castShadow = true;
    cheekMesh.receiveShadow = true;
    bkGrp.add(cheekMesh);
  }

  // Horizontal cubby shelves + top cap + 10 cm scalloped-top fluted oak retaining rails across all 6 cubbies
  const cubbyW = (bkW - panelT * 3) * 0.5; // 0.49 m per column
  const buildScallopedFlutedRail = (len) => {
    const railGrp = new THREE.Group();
    const scallops = 5;
    const sw = len / scallops;
    const rBaseH = 0.068;
    const scShape = new THREE.Shape();
    scShape.moveTo(-len * 0.5, 0);
    scShape.lineTo(len * 0.5, 0);
    scShape.lineTo(len * 0.5, rBaseH);
    for (let i = scallops - 1; i >= 0; i--) {
      const cx = -len * 0.5 + (i + 0.5) * sw;
      scShape.absarc(cx, rBaseH, sw * 0.5, 0, Math.PI, false); // reaches ~0.10..0.11 m at scallop crest
    }
    scShape.closePath();
    const scGeo = scaleGeoUVs(new THREE.ExtrudeGeometry(scShape, { depth: 0.016, bevelEnabled: false, curveSegments: 12 }), 1.2, 1.2);
    scGeo.rotateY(-Math.PI / 2); // face normal points -X into Salon
    const board = new THREE.Mesh(scGeo, mats.naturalOak);
    board.castShadow = true;
    board.receiveShadow = true;
    railGrp.add(board);

    // Subtle vertical fluted oak ribs along the front face of the scalloped rail
    const ribCount = scallops * 2;
    for (let i = 0; i < ribCount; i++) {
      const rz = -len * 0.5 + (i + 0.5) * (len / ribCount);
      addCyl(railGrp, 0.008, 0.008, 0.072, 8, mats.naturalOak, -0.017, 0.040, rz, { cast: false });
    }
    return railGrp;
  };

  // Muted editorial earth-tone book palette (cached module-level materials — zero per-book allocations!)
  // Top cap
  addBox(bkGrp, 0.185, 0.018, bkW - panelT * 2, mats.naturalOak, -0.0925, bkH - 0.009, 0);

  for (let row = 0; row < 3; row++) {
    const yBase = row * rowH;
    // Full-width shelf floor for this tier
    addBox(bkGrp, 0.20, 0.018, bkW - panelT * 2, mats.naturalOak, -0.10, yBase + 0.009, 0);

    for (let col = 0; col < 2; col++) {
      const colCenterZ = col === 0 ? -(cubbyW * 0.5 + panelT * 0.5) : (cubbyW * 0.5 + panelT * 0.5);
      // 10 cm scalloped-top fluted oak retaining rail leaning cleanly along the angled hopper lip
      const rail = buildScallopedFlutedRail(cubbyW);
      rail.position.set(-0.205, yBase + 0.012, colCenterZ);
      rail.rotation.z = 0.52; // tilts outward along the sawtooth hopper front (-0.20 -> -0.28 over 0.115 m)
      bkGrp.add(rail);

      // Muted earth-tone picture books nestled upright inside each cubby facing -X
      for (let b = 0; b < 2; b++) {
        const bm = EDITORIAL_BOOK_MATS[(row * 3 + col * 2 + b) % EDITORIAL_BOOK_MATS.length];
        const bh = 0.22 + ((row + b) % 2) * 0.04;
        const bk = addBox(bkGrp, 0.018, bh, 0.18, bm, -0.135, yBase + 0.02 + bh * 0.5, colCenterZ - 0.105 + b * 0.21);
        bk.rotation.z = -0.12;
      }
    }
  }

  // Two flower-shaped wooden stools (H = 31 cm) + Cozy Kids' Play Corner ("Kącik Zabaw"):
  // Round braided play rug + cute rounded kids' play table (46 x 64 x 48 cm) + 2-tier wooden toy car garage + toy crate!
  const kidsCorner = new THREE.Group();
  kidsCorner.name = 'Salon_KacikZabaw';
  g.add(kidsCorner);

  const kcMats = {
    rugCream: new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.95, metalness: 0.0 }),
    rugSage: new THREE.MeshStandardMaterial({ color: 0x9aa993, roughness: 0.94, metalness: 0.0 }),
    rugOchre: new THREE.MeshStandardMaterial({ color: 0xd3b27e, roughness: 0.94, metalness: 0.0 }),
    tableTop: new THREE.MeshStandardMaterial({ color: 0xf0ece3, roughness: 0.62, metalness: 0.02 }),
    toyRed: new THREE.MeshStandardMaterial({ color: 0xc2493d, roughness: 0.48, metalness: 0.05 }),
    toyBlue: new THREE.MeshStandardMaterial({ color: 0x4b7496, roughness: 0.48, metalness: 0.05 }),
    toyYellow: new THREE.MeshStandardMaterial({ color: 0xdca536, roughness: 0.48, metalness: 0.05 }),
    toySage: new THREE.MeshStandardMaterial({ color: 0x768c70, roughness: 0.52, metalness: 0.04 }),
    tireBlk: new THREE.MeshStandardMaterial({ color: 0x222529, roughness: 0.85, metalness: 0.04 }),
  };

  // 1) Soft Round Braided Cotton Play Rug (Ø114 cm centered at X=14.54, Z=0.96, clears TV console & Burgundy chaise!)
  addCyl(kidsCorner, 0.57, 0.57, 0.008, 32, kcMats.rugCream, 14.54, 0.004, 0.96, { cast: false });
  addCyl(kidsCorner, 0.46, 0.46, 0.009, 28, kcMats.rugSage, 14.54, 0.0045, 0.96, { cast: false });
  addCyl(kidsCorner, 0.41, 0.41, 0.010, 28, kcMats.rugCream, 14.54, 0.005, 0.96, { cast: false });
  addCyl(kidsCorner, 0.24, 0.24, 0.0105, 24, kcMats.rugOchre, 14.54, 0.0052, 0.96, { cast: false });
  addCyl(kidsCorner, 0.20, 0.20, 0.011, 24, kcMats.rugCream, 14.54, 0.0055, 0.96, { cast: false });

  // 2) Cute Rounded Scandinavian Kids' Play Table (44 x 62 x 48 cm, X=14.50, Z=0.88)
  const kTbl = new THREE.Group();
  kTbl.position.set(14.50, 0.0, 0.88);
  kidsCorner.add(kTbl);
  const ktShape = createRoundedRectShape(0.44, 0.62, 0.10);
  const ktGeo = new THREE.ExtrudeGeometry(ktShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  ktGeo.rotateX(Math.PI / 2);
  const ktMesh = new THREE.Mesh(ktGeo, kcMats.tableTop);
  ktMesh.position.y = 0.48;
  ktMesh.castShadow = false;
  ktMesh.receiveShadow = true;
  kTbl.add(ktMesh);
  // Subtle natural-oak rim frame & 4 gently splayed tapered wooden legs
  for (const [lx, lz] of [[-0.15, -0.22], [0.15, -0.22], [-0.15, 0.22], [0.15, 0.22]]) {
    const leg = addCyl(kTbl, 0.016, 0.011, 0.46, 10, mats.naturalOak, lx, 0.23, lz, { cast: false });
    leg.rotation.z = lx > 0 ? 0.07 : -0.07;
    leg.rotation.x = lz > 0 ? -0.07 : 0.07;
  }

  // Helper: cute miniature wooden toy car (zero castShadow)
  const addToyCar = (parent, x, y, z, mat, rotY = 0) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.y = rotY;
    addBox(c, 0.088, 0.026, 0.048, mat, 0, 0.021, 0, { cast: false });
    addBox(c, 0.048, 0.022, 0.042, mat, -0.006, 0.044, 0, { cast: false });
    for (const [wx, wz] of [[-0.028, -0.025], [0.028, -0.025], [-0.028, 0.025], [0.028, 0.025]]) {
      const w = addCyl(c, 0.011, 0.011, 0.009, 8, kcMats.tireBlk, wx, 0.011, wz, { cast: false });
      w.rotation.x = Math.PI / 2;
    }
    parent.add(c);
  };

  // 3) 2-Tier Scandinavian Wooden Toy Parking Garage + Ramp right on the kids' table (North half, Y=0.484!)
  {
    const gar = new THREE.Group();
    gar.position.set(0.0, 0.484, -0.13);
    kTbl.add(gar);
    // Base deck, 2nd floor deck & muted-sage heli-pad roof
    addBox(gar, 0.30, 0.012, 0.22, mats.naturalOak, 0, 0.006, 0, { cast: false });
    addBox(gar, 0.30, 0.012, 0.20, mats.naturalOak, 0, 0.115, -0.01, { cast: false });
    addBox(gar, 0.24, 0.012, 0.16, kcMats.toySage, -0.02, 0.220, -0.02, { cast: false });
    // Corner wooden pillars
    for (const [px, pz] of [[-0.135, -0.095], [0.135, -0.095], [-0.135, 0.085], [0.135, 0.085]]) {
      addCyl(gar, 0.008, 0.008, 0.11, 6, mats.naturalOak, px, 0.060, pz, { cast: false });
    }
    for (const [px, pz] of [[-0.125, -0.085], [0.085, -0.085], [-0.125, 0.045], [0.085, 0.045]]) {
      addCyl(gar, 0.008, 0.008, 0.105, 6, mats.naturalOak, px, 0.168, pz, { cast: false });
    }
    // Sloped wooden car ramp descending from 2nd floor toward tabletop South!
    const ramp = addBox(gar, 0.068, 0.010, 0.22, kcMats.rugOchre, 0.105, 0.062, 0.12, { cast: false });
    ramp.rotation.x = 0.50;
    // Parked wooden toy cars on garage tiers + zooming onto the tabletop!
    addToyCar(gar, -0.07, 0.012, 0.02, kcMats.toyRed, 0.12);
    addToyCar(gar, 0.01, 0.121, -0.01, kcMats.toyBlue, -0.18);
    addToyCar(gar, -0.03, 0.226, -0.02, kcMats.toyYellow, 0.40);
    // Extra toy car + tiny sketch pad & crayon cup on the South half of the kids' table
    addToyCar(kTbl, 0.07, 0.484, 0.16, kcMats.toyRed, -0.65);
    addBox(kTbl, 0.15, 0.006, 0.11, mats.wallWhite, -0.09, 0.487, 0.16, { cast: false }).rotation.y = 0.15;
    addCyl(kTbl, 0.024, 0.022, 0.065, 10, kcMats.toySage, -0.14, 0.517, 0.07, { cast: false });
  }

  // 4) Low Natural-Oak Toy & Car Storage Crate neatly underneath the floating bookcase (X=14.84..15.12, Z=1.18..1.60)
  {
    const crate = new THREE.Group();
    crate.position.set(14.98, 0.0, 1.39);
    kidsCorner.add(crate);
    addBox(crate, 0.26, 0.016, 0.42, mats.naturalOak, 0, 0.008, 0, { cast: false });
    addBox(crate, 0.26, 0.22, 0.016, mats.naturalOak, 0, 0.11, -0.202, { cast: false });
    addBox(crate, 0.26, 0.22, 0.016, mats.naturalOak, 0, 0.11, 0.202, { cast: false });
    addBox(crate, 0.016, 0.22, 0.42, mats.naturalOak, 0.122, 0.11, 0, { cast: false });
    addBox(crate, 0.016, 0.15, 0.42, mats.naturalOak, -0.122, 0.075, 0, { cast: false });
    // Mini wooden cars & blocks peeking cleanly out of the crate
    addToyCar(crate, -0.02, 0.016, -0.10, kcMats.toyYellow, 1.35);
    addToyCar(crate, 0.01, 0.016, 0.02, kcMats.toyBlue, 1.68);
    addToyCar(crate, -0.02, 0.016, 0.12, kcMats.toyRed, 1.25);
    addBox(crate, 0.055, 0.055, 0.055, kcMats.toySage, 0.05, 0.044, -0.04, { cast: false });
    addBox(crate, 0.048, 0.048, 0.048, kcMats.rugOchre, 0.05, 0.096, -0.04, { cast: false });
  }

  // Two signature flower-shaped wooden stools (H = 31 cm) tucked around the kids' play table
  const makeFlowerStool = (sx, sz) => {
    const fl = new THREE.Group();
    fl.position.set(sx, 0, sz);
    kidsCorner.add(fl);
    addCyl(fl, 0.10, 0.10, 0.028, 16, mats.naturalOak, 0, 0.296, 0, { cast: false });
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      addCyl(fl, 0.072, 0.072, 0.028, 16, mats.naturalOak, Math.cos(ang) * 0.092, 0.296, Math.sin(ang) * 0.092, { cast: false });
    }
    for (let l = 0; l < 3; l++) {
      const ang = (l / 3) * Math.PI * 2 + 0.4;
      const leg = addCyl(fl, 0.016, 0.012, 0.29, 10, mats.naturalOak, Math.cos(ang) * 0.09, 0.142, Math.sin(ang) * 0.09, { cast: false });
      leg.rotation.z = -Math.cos(ang) * 0.14;
      leg.rotation.x = Math.sin(ang) * 0.14;
    }
  };
  makeFlowerStool(14.90, 0.78);
  makeFlowerStool(14.12, 0.96);

  // === E. Glazing Drapery & Split AC Unit ===
  const curtH = 2.71;
  // North 240 cm dining window (X = 8.55..10.95): sheer on rear track (Z = 0.06) + West heavy drape on front track (Z = 0.10) under double rods at Y = 2.74
  const nSheer = createPleatedCurtain(2.40, curtH, 0.030, 16, mats.curtainSheer);
  nSheer.position.set(9.75, 0.02, 0.06);
  g.add(nSheer);
  const nDrapeL = createPleatedCurtain(0.60, curtH, 0.060, 6, mats.curtainBeige);
  nDrapeL.position.set(8.45, 0.02, 0.10);
  g.add(nDrapeL);

  // North 80 cm NE Salon window (X = 14.35..15.15): sheer on rear track (Z = 0.06) under double 100 cm rods at Y = 2.74
  const nSheer2 = createPleatedCurtain(0.78, curtH, 0.030, 6, mats.curtainSheer);
  nSheer2.position.set(14.75, 0.02, 0.06);
  g.add(nSheer2);

  // East HST window (X = 15.05, full 400 cm span Z = 3.55..7.55) tucked inside a 12 cm white ceiling curtain pelmet
  const eSheer = createPleatedCurtain(4.00, curtH, 0.035, 28, mats.curtainSheer);
  eSheer.rotation.y = -Math.PI / 2;
  eSheer.position.set(15.07, 0.02, 5.55);
  g.add(eSheer);
  // North heavy drape at Z = 3.55..3.95 (keeps switches at Z = 3.40 100% clear & clickable)
  const eDrapeN = createPleatedCurtain(0.40, curtH, 0.075, 4, mats.curtainBeige);
  eDrapeN.rotation.y = -Math.PI / 2;
  eDrapeN.position.set(15.01, 0.02, 3.75);
  g.add(eDrapeN);
  // 12 cm matte-white ceiling curtain pelmet concealing the full 400 cm East HST tracks (Y = 2.68..2.80, Z = 3.50..7.60)
  addBox(g, 0.024, 0.12, 4.10, mats.wallWhite, 14.94, 2.74, 5.55, { cast: false });
  addBox(g, 0.21, 0.12, 0.024, mats.wallWhite, 15.045, 2.74, 3.512, { cast: false });
  addBox(g, 0.21, 0.12, 0.024, mats.wallWhite, 15.045, 2.74, 7.588, { cast: false });

  // White wall-mounted AC split unit on East wall just North of East HST curtain (matching SALON_KUCHNIA_HOL_8.jpg & Sheet 13 P_SKT_24)
  // Spans Z = 2.70..3.46, Y = 2.39..2.61, X = 14.96..15.14 (31 cm clear of P_7C sconces at Z = 2.12, 9 cm clear of HST at Z = 3.55)
  const ac = new THREE.Group();
  ac.position.set(15.05, 2.50, 3.08);
  ac.rotation.y = -Math.PI / 2;
  g.add(ac);
  addBox(ac, 0.76, 0.22, 0.18, mats.whiteMdf, 0, 0, 0);
  addBox(ac, 0.72, 0.030, 0.014, mats.matteBlack, 0, -0.072, 0.090, { cast: false }); // louver vent
  addBox(ac, 0.74, 0.012, 0.008, mats.greigeMdf, 0, 0.038, 0.091, { cast: false }); // subtle bezel line
}

export function buildLivingAndHall({ mats, interactives }) {
  const group = new THREE.Group();
  group.name = 'LivingAndHall';
  void cm;

  buildWiatrolap(group, { mats, interactives });
  const garderobaParterCustomGroup = buildGarderobaParter(group, { mats, interactives });
  garderobaParterCustomGroup.name = 'GarderobaParterCustomGroup';
  group.garderobaParterCustomGroup = garderobaParterCustomGroup;
  group.userData.garderobaParterCustomGroup = garderobaParterCustomGroup;
  buildHolAndCorridor(group, { mats, interactives });
  buildSalonAndJadalnia(group, { mats, interactives });

  return group;
}

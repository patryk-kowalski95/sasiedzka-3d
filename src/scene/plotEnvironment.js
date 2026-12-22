import * as THREE from 'three';
import { LEVELS } from '../data/blueprint.js';

/**
 * Builds the complete 2001 m² Sąsiedzka plot (dz. nr 111) & surrounding neighborhood context
 * from PZT zagospodarowanie_3.pdf, 01.pdf and Opinia dendrologiczno-krajobrazowa (drone photo).
 *
 * Toggleable via store flag `showPlot` (?plot=0 or HUD "Działka" button).
 * Uses THREE.InstancedMesh for all deciduous trees (Quercus robur & Betula pendula — zero conifers
 * per dendrological report p.3!), shrubs, kitchen-garden plants/berries, and perimeter fence to keep
 * draw calls super low (ZERO castShadow, ZERO transmission!).
 *
 * Exact 5-vertex plot boundary polygon A-B-C-D-E (world meters, house coords):
 *   A (SW): [-6.95, +22.03]
 *   B (NW): [-6.95, -21.10]
 *   C (NE): [+45.22, -12.30]
 *   D (SE): [+45.22, +16.00]
 *   E (SE chamfer): [+38.60, +22.03]
 * Area = 2000.6 m² (~2001 m² exact!).
 */
export const PLOT_POLYGON = [
  [-6.95, 22.03],  // A (SW)
  [-6.95, -21.10], // B (NW)
  [45.22, -12.30], // C (NE)
  [45.22, 16.00],  // D (SE along ul. Sąsiedzka)
  [38.60, 22.03],  // E (SE chamfer to South side street)
];

export const PLOT_BOUNDS = {
  minX: -6.95,
  maxX: 45.22,
  minZ: -21.10,
  maxZ: 22.03,
  centerX: 19.1,
  centerZ: 1.5,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect = (zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function minDistToPolygonEdges(x, z, poly) {
  let minDist = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq)) : 0;
    const px = ax + t * dx;
    const pz = az + t * dz;
    const d = Math.hypot(x - px, z - pz);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

function createBirchBarkTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rand = mulberry32(7331);

  ctx.fillStyle = '#e5e1d8';
  ctx.fillRect(0, 0, 128, 256);

  const baseGrad = ctx.createLinearGradient(0, 195, 0, 256);
  baseGrad.addColorStop(0, 'rgba(54,48,42,0)');
  baseGrad.addColorStop(1, 'rgba(48,43,38,0.85)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 195, 128, 61);

  for (let i = 0; i < 85; i++) {
    const x = rand() * 128;
    const y = rand() * 245;
    const w = 10 + rand() * 34;
    const h = 1.5 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(42,39,36,0.72)' : 'rgba(92,84,74,0.45)';
    ctx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = 'rgba(38,35,32,0.78)';
    ctx.beginPath();
    ctx.ellipse(rand() * 128, 120 + rand() * 120, 6 + rand() * 10, 3 + rand() * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodlandFloorTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = mulberry32(5519);

  ctx.fillStyle = '#6c7246';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col =
      rand() > 0.55
        ? 'rgba(128,112,76,0.22)'
        : rand() > 0.3
          ? 'rgba(84,96,52,0.22)'
          : 'rgba(150,142,96,0.16)';
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(108,114,70,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCobbleTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = mulberry32(91827);

  // Dark sandy-grey mortar joints ("kocie łby" / drobnowymiarowa kostka granitowo-betonowa)
  ctx.fillStyle = '#53514b';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const cellW = size / cols;
  const cellH = size / rows;
  const shades = ['#9d9b94', '#8e8c86', '#a8a59e', '#82807a', '#96938c', '#b0ada6'];

  for (let r = 0; r < rows; r++) {
    const rowShift = (r % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * cellW + rowShift + 2.2;
      const by = r * cellH + 2.2;
      const bw = cellW - 4.4;
      const bh = cellH - 4.4;
      ctx.fillStyle = shades[(rand() * shades.length) | 0];
      ctx.beginPath();
      const rad = 3.2;
      ctx.moveTo(bx + rad, by);
      ctx.lineTo(bx + bw - rad, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + rad);
      ctx.lineTo(bx + bw, by + bh - rad);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - rad, by + bh);
      ctx.lineTo(bx + rad, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - rad);
      ctx.lineTo(bx, by + rad);
      ctx.quadraticCurveTo(bx, by, bx + rad, by);
      ctx.closePath();
      ctx.fill();

      // Subtle beveled top highlight + speckled stone grain
      ctx.fillStyle = 'rgba(255,252,245,0.14)';
      ctx.fillRect(bx + 2, by + 2, bw - 5, 3);
      ctx.fillStyle = 'rgba(40,38,34,0.16)';
      ctx.fillRect(bx + 2, by + bh - 3.5, bw - 4, 2.5);
      for (let s = 0; s < 4; s++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(35,34,30,0.14)';
        ctx.fillRect(bx + 3 + rand() * (bw - 6), by + 3 + rand() * (bh - 6), 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClinkerBrickTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = mulberry32(44109);

  // Recessed grey clinker mortar
  ctx.fillStyle = '#5c5752';
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  const brickTones = ['#8b4c3d', '#7a4134', '#975645', '#6e3a2f', '#834739', '#754137'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset + 2;
      const by = r * rowH + 2;
      const bw = colW - 4;
      const bh = rowH - 4;
      ctx.fillStyle = brickTones[(rand() * brickTones.length) | 0];
      ctx.fillRect(bx, by, bw, bh);
      // Slight burnt clinker sheen / shading
      ctx.fillStyle = rand() > 0.5 ? 'rgba(35,20,16,0.14)' : 'rgba(220,165,140,0.08)';
      ctx.fillRect(bx + 2, by + 2, bw * (0.4 + rand() * 0.5), bh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlatPoly(pointsXZ, y, mat, uvScale = 0.08) {
  const shape = new THREE.Shape();
  shape.moveTo(pointsXZ[0][0], -pointsXZ[0][1]);
  for (let i = 1; i < pointsXZ.length; i++) {
    shape.lineTo(pointsXZ[i][0], -pointsXZ[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * uvScale, pos.getY(i) * uvScale);
  }
  uv.needsUpdate = true;
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Watertight 4-corner sloped prism: top corners at (x0,z0)=y00, (x0,z1)=y01, (x1,z1)=y11, (x1,z0)=y10.
 * Allows seamless West->East, South->North, and SW-corner blended ramps into the carport slab (ZERO steps!).
 */
function makeQuadSlopedSlab(x0, x1, z0, z1, y00, y01, y11, y10, yBot, mat, name = '') {
  const verts = [
    // Top face (0..3)
    x0, y00, z0,
    x0, y01, z1,
    x1, y11, z1,
    x1, y10, z0,
    // Bottom face (4..7)
    x0, yBot, z0,
    x1, yBot, z0,
    x1, yBot, z1,
    x0, yBot, z1,
    // West face (8..11)
    x0, y00, z0,
    x0, yBot, z0,
    x0, yBot, z1,
    x0, y01, z1,
    // East face (12..15)
    x1, y11, z1,
    x1, yBot, z1,
    x1, yBot, z0,
    x1, y10, z0,
    // North face z0 (16..19)
    x1, y10, z0,
    x1, yBot, z0,
    x0, yBot, z0,
    x0, y00, z0,
    // South face z1 (20..23)
    x0, y01, z1,
    x0, yBot, z1,
    x1, yBot, z1,
    x1, y11, z1,
  ];
  const indices = [];
  for (let f = 0; f < 6; f++) {
    const b = f * 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const uvs = new Float32Array((verts.length / 3) * 2);
  for (let i = 0; i < verts.length / 3; i++) {
    uvs[i * 2] = verts[i * 3] * 0.25;
    uvs[i * 2 + 1] = verts[i * 3 + 2] * 0.25;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  return mesh;
}

/**
 * Watertight rectangular prism with linear top slope along Z from yTop0 (at z0) to yTop1 (at z1).
 */
function makeSlopedSlab(x0, x1, z0, z1, yTop0, yTop1, yBot, mat, name = '') {
  return makeQuadSlopedSlab(x0, x1, z0, z1, yTop0, yTop1, yTop1, yTop0, yBot, mat, name);
}

/**
 * Watertight sloped concave turning-radius flare between a vertical X-edge (x0) and a horizontal Z-edge (zEdge),
 * bounded by a smooth quarter-ellipse arc tangent to X=x0 (at zTip) and Z=zEdge (at xEnd).
 * Top surface height follows yFn(x) seamlessly so it joins both the West cobbles and carport slab with ZERO step!
 */
function makeSlopedArcFlare({ x0, xEnd, zEdge, zTip, xBreak = null, yFn, yBot, segments = 16, mat, name = '' }) {
  const rx = xEnd - x0;
  const rz = zTip - zEdge; // positive for South flare (zTip > zEdge), negative for North flare (zTip < zEdge)
  const isSouth = rz > 0;

  // Build ordered arc points from (x0, zTip) -> (xEnd, zEdge), injecting exact xBreak if inside (x0, xEnd)
  const angles = [];
  for (let i = 0; i <= segments; i++) angles.push((i / segments) * (Math.PI * 0.5));
  if (xBreak !== null && xBreak > x0 + 0.001 && xBreak < xEnd - 0.001) {
    const aBreak = Math.acos((xEnd - xBreak) / rx);
    angles.push(aBreak);
    angles.sort((a, b) => a - b);
  }
  const arcPts = angles.map((a) => [xEnd - rx * Math.cos(a), zTip - rz * Math.sin(a)]);

  const verts = [];
  const indices = [];
  const pushQuad = (p0, p1, p2, p3) => {
    const b = verts.length / 3;
    verts.push(
      p0[0], p0[1], p0[2],
      p1[0], p1[1], p1[2],
      p2[0], p2[1], p2[2],
      p3[0], p3[1], p3[2]
    );
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };

  // Vertical X-strips from zEdge to the arc: 100% coplanar with piecewise-linear ramp yFn(x)!
  for (let i = 0; i < arcPts.length - 1; i++) {
    const [ax, az] = arcPts[i];
    const [bx, bz] = arcPts[i + 1];
    if (Math.abs(bx - ax) < 1e-5 && Math.abs(bz - az) < 1e-5) continue;
    const ya = yFn(ax);
    const yb = yFn(bx);
    const eaT = [ax, ya, zEdge];
    const ebT = [bx, yb, zEdge];
    const aT = [ax, ya, az];
    const bT = [bx, yb, bz];
    const eaB = [ax, yBot, zEdge];
    const ebB = [bx, yBot, zEdge];
    const aB = [ax, yBot, az];
    const bB = [bx, yBot, bz];
    if (isSouth) {
      // Looking from +Y: eaT -> aT -> bT -> ebT is CCW (+Y normal!)
      pushQuad(eaT, aT, bT, ebT);
      pushQuad(eaB, ebB, bB, aB);
      pushQuad(aT, aB, bB, bT); // Outer curved vertical skirt
    } else {
      // North flare (zTip < zEdge): eaT -> ebT -> bT -> aT is CCW (+Y normal!)
      pushQuad(eaT, ebT, bT, aT);
      pushQuad(eaB, aB, bB, ebB);
      pushQuad(bT, bB, aB, aT); // Outer curved vertical skirt
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const uvs = new Float32Array((verts.length / 3) * 2);
  for (let i = 0; i < verts.length / 3; i++) {
    uvs[i * 2] = verts[i * 3] * 0.25;
    uvs[i * 2 + 1] = verts[i * 3 + 2] * 0.25;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  return mesh;
}

/**
 * Watertight 8 cm granite curb ribbon hugging the exact outer concave arc of makeSlopedArcFlare.
 */
function makeSlopedArcCurb({ x0, xEnd, zEdge, zTip, curbW = 0.08, yFn, yBot, segments = 16, mat, name = '' }) {
  const rx = xEnd - x0;
  const rz = zTip - zEdge;
  const isSouth = rz > 0;
  const inner = [];
  const outer = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * (Math.PI * 0.5);
    const ix = xEnd - rx * Math.cos(a);
    const iz = zTip - rz * Math.sin(a);
    // Outward normal of the concave fillet points toward the arc center (xEnd, zTip)!
    const nx = Math.cos(a) / rx;
    const nz = (isSouth ? 1 : -1) * (Math.sin(a) / Math.abs(rz));
    const nl = Math.hypot(nx, nz) || 1;
    inner.push([ix, iz]);
    outer.push([ix + (nx / nl) * curbW, iz + (nz / nl) * curbW]);
  }

  const verts = [];
  const indices = [];
  const pushQuad = (p0, p1, p2, p3) => {
    const b = verts.length / 3;
    verts.push(
      p0[0], p0[1], p0[2],
      p1[0], p1[1], p1[2],
      p2[0], p2[1], p2[2],
      p3[0], p3[1], p3[2]
    );
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };

  for (let i = 0; i < segments; i++) {
    const i0T = [inner[i][0], yFn(inner[i][0]), inner[i][1]];
    const i1T = [inner[i + 1][0], yFn(inner[i + 1][0]), inner[i + 1][1]];
    const o0T = [outer[i][0], yFn(outer[i][0]), outer[i][1]];
    const o1T = [outer[i + 1][0], yFn(outer[i + 1][0]), outer[i + 1][1]];
    const o0B = [outer[i][0], yBot, outer[i][1]];
    const o1B = [outer[i + 1][0], yBot, outer[i + 1][1]];
    const i0B = [inner[i][0], yBot, inner[i][1]];
    const i1B = [inner[i + 1][0], yBot, inner[i + 1][1]];
    if (isSouth) {
      pushQuad(i0T, o0T, o1T, i1T); // Top (+Y)
      pushQuad(o0T, o0B, o1B, o1T); // Outer grass face
      pushQuad(i1T, i1B, i0B, i0T); // Inner paving face
    } else {
      pushQuad(i1T, o1T, o0T, i0T); // Top (+Y)
      pushQuad(o1T, o1B, o0B, o0T); // Outer grass face
      pushQuad(i0T, i0B, i1B, i1T); // Inner paving face
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  return mesh;
}

export function buildPlotEnvironment({ mats }) {
  const group = new THREE.Group();
  group.name = 'PlotEnvironment';

  const Y0 = LEVELS.TERRAIN; // -0.25 m
  const CARPORT_TOP = -0.025; // Matches shellAndStairs.js driveway_paving_sw top
  const rand = mulberry32(2026111);

  const birchBarkTex = createBirchBarkTexture();
  const woodlandTex = createWoodlandFloorTexture();
  const cobbleTex = createCobbleTexture();
  const clinkerTex = createClinkerBrickTexture();
  const clinkerPlinthTex = clinkerTex ? clinkerTex.clone() : null;
  if (clinkerPlinthTex) {
    clinkerPlinthTex.needsUpdate = true;
    clinkerPlinthTex.repeat.set(3.2, 0.45);
  }

  // Lightweight local materials calibrated to ACES Filmic daylight (ZERO transmission!)
  const pMats = {
    surroundGrass: new THREE.MeshStandardMaterial({ color: 0x768152, roughness: 0.96, metalness: 0 }),
    woodlandFloor: new THREE.MeshStandardMaterial({
      color: woodlandTex ? 0xffffff : 0x6c7246,
      map: woodlandTex || null,
      roughness: 0.96,
      metalness: 0,
    }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x4b4e53, roughness: 0.90, metalness: 0.04 }),
    westDriveway: new THREE.MeshStandardMaterial({
      name: 'cobbleDriveway',
      color: cobbleTex ? 0xffffff : 0x8c8a84,
      map: cobbleTex || null,
      roughness: 0.90,
      metalness: 0.03,
    }),
    sidewalk: new THREE.MeshStandardMaterial({ color: 0xb7b4ac, roughness: 0.88, metalness: 0.02 }),
    fenceMetal: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.42, metalness: 0.62 }),
    fenceClinkerPillar: new THREE.MeshStandardMaterial({
      name: 'clinkerBrickPillar',
      color: clinkerTex ? 0xffffff : 0x824638,
      map: clinkerTex || null,
      roughness: 0.84,
      metalness: 0.03,
    }),
    fenceClinkerPlinth: new THREE.MeshStandardMaterial({
      name: 'clinkerBrickPlinth',
      color: clinkerPlinthTex ? 0xffffff : 0x7c4336,
      map: clinkerPlinthTex || null,
      roughness: 0.86,
      metalness: 0.03,
    }),
    fenceClinkerCoping: new THREE.MeshStandardMaterial({ color: 0x7b4235, roughness: 0.84, metalness: 0.03 }),
    fencePillarCap: new THREE.MeshStandardMaterial({ color: 0xbab8b2, roughness: 0.82, metalness: 0.04 }),
    fencePlinth: new THREE.MeshStandardMaterial({ color: 0x9c9991, roughness: 0.90, metalness: 0.02 }),
    curbStone: new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.86, metalness: 0.04 }),
    oakBark: new THREE.MeshStandardMaterial({ color: 0x4f4438, roughness: 0.95, metalness: 0 }),
    birchBark: new THREE.MeshStandardMaterial({
      color: birchBarkTex ? 0xffffff : 0xe5e1d8,
      map: birchBarkTex || null,
      roughness: 0.90,
      metalness: 0,
    }),
    foliageWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 }),
    neighborWall: new THREE.MeshStandardMaterial({ color: 0xe2dcd2, roughness: 0.90, metalness: 0 }),
    neighborBrick: new THREE.MeshStandardMaterial({ color: 0xb97149, roughness: 0.86, metalness: 0 }),
    neighborRoofRed: new THREE.MeshStandardMaterial({ color: 0x9b4d38, roughness: 0.78, metalness: 0.05 }),
    neighborRoofGrey: new THREE.MeshStandardMaterial({ color: 0x7c868e, roughness: 0.72, metalness: 0.12 }),
    trashWood: new THREE.MeshStandardMaterial({ color: 0x8b6e52, roughness: 0.82, metalness: 0.02 }),
    // Garden / greenhouse / compost materials (all lightweight, ZERO transmission!)
    compostWood: new THREE.MeshStandardMaterial({ color: 0x7d6246, roughness: 0.88, metalness: 0 }),
    shedWoodDark: new THREE.MeshStandardMaterial({ color: 0x423830, roughness: 0.86, metalness: 0.02 }),
    larchWood: new THREE.MeshStandardMaterial({ color: 0x9c744e, roughness: 0.80, metalness: 0.02 }),
    soilDark: new THREE.MeshStandardMaterial({ color: 0x3b2f25, roughness: 0.96, metalness: 0 }),
    gardenBark: new THREE.MeshStandardMaterial({ color: 0x7c6854, roughness: 0.95, metalness: 0 }),
    greenhouseFrame: new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.42, metalness: 0.55 }),
    greenhouseGlass: new THREE.MeshStandardMaterial({
      color: 0xdbe9e6,
      roughness: 0.15,
      metalness: 0.10,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    rainBarrel: new THREE.MeshStandardMaterial({ color: 0x33393e, roughness: 0.52, metalness: 0.18 }),
  };

  // =========================================================================
  // 1. TERRAIN, EXACT 2001 m² PLOT POLYGON, Ls IV WOODLAND FLOOR & ROADS
  // =========================================================================
  const horizonGround = new THREE.Mesh(new THREE.PlaneGeometry(240, 210), pMats.surroundGrass);
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.set(20, Y0 - 0.032, 2);
  horizonGround.receiveShadow = true;
  horizonGround.castShadow = false;
  horizonGround.name = 'plot_horizon_ground';
  group.add(horizonGround);

  // Exact 5-vertex plot lawn A-B-C-D-E at Y = LEVELS.TERRAIN (-0.25)
  // Mark noBatch so staticBatcher never bakes flat vertex colors onto mats.grass during ?lq=1!
  const plotLawn = makeFlatPoly(PLOT_POLYGON, Y0, mats.grass || pMats.surroundGrass, 0.09);
  plotLawn.name = 'plot_dz111_lawn';
  plotLawn.userData.noBatch = true;
  group.add(plotLawn);

  // Subtle mottled Ls IV oak-grove understory floor on East & North-East woodland side
  const lsZonePoly = [
    [21.2, -16.2],
    [44.9, -12.1],
    [44.9, 12.6],
    [22.4, 12.2],
    [20.4, -3.5],
  ];
  const lsFloor = makeFlatPoly(lsZonePoly, Y0 + 0.006, pMats.woodlandFloor, 0.08);
  lsFloor.name = 'plot_ls4_woodland_floor';
  lsFloor.userData.noBatch = true;
  group.add(lsFloor);

  const addFlatRect = (x0, x1, z0, z1, y, mat, name = '') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.02, z1 - z0), mat);
    m.position.set((x0 + x1) * 0.5, y - 0.01, (z0 + z1) * 0.5);
    m.castShadow = false;
    m.receiveShadow = true;
    if (name) m.name = name;
    group.add(m);
    return m;
  };

  const addSolidBox = (x0, x1, y0, y1, z0, z1, mat, name = '') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    m.castShadow = false;
    m.receiveShadow = true;
    if (name) m.name = name;
    group.add(m);
    return m;
  };

  // South side street (along A-E) & sidewalk
  addFlatRect(-34, 54, 23.2, 29.0, Y0 - 0.008, pMats.asphalt, 'road_south_access');
  addFlatRect(-34, 46.4, 22.03, 23.2, Y0 + 0.002, pMats.sidewalk, 'sidewalk_south');
  // East main street ul. Sąsiedzka (along C-D) & sidewalk
  addFlatRect(46.4, 52.4, -44, 38, Y0 - 0.008, pMats.asphalt, 'road_ul_sasiedzka');
  addFlatRect(45.22, 46.4, -44, 23.2, Y0 + 0.002, pMats.sidewalk, 'sidewalk_east');
  // Chamfered SE corner apron triangle (E-D to road corner [45.22, 22.03])
  const cornerApron = makeFlatPoly(
    [
      [38.60, 22.03],
      [45.22, 16.00],
      [45.22, 22.03],
    ],
    Y0 + 0.003,
    pMats.sidewalk,
    0.1
  );
  group.add(cornerApron);

  // =========================================================================
  // 2A. INTERNAL WEST UTILITY DRIVEWAY (INSIDE FENCE A-B, "KOCIE ŁBY" COBBLESTONE)
  //     + 3-BAY COMPOST + GARDEN SHED
  //     Per user photo & drone_zoom.png: existing cobbled driveway runs INSIDE West fence A-B
  //     (X=-6.80..-3.55, Z=-18.20..23.20) terminating at 3-bay compost bin & NW garden shed!
  // =========================================================================
  const driveY = Y0 + 0.016; // -0.234 (street/gate apron level)
  const westCobble = makeFlatPoly(
    [
      [-6.80, 23.20],
      [-6.80, -18.20],
      [-3.55, -18.20],
      [-3.55, 23.20],
    ],
    driveY,
    pMats.westDriveway,
    0.72
  );
  westCobble.name = 'driveway_west_internal';
  westCobble.userData.noBatch = true;
  group.add(westCobble);
  // Slim granite edge curbs framing internal cobbled West driveway (open cleanly at Z=7.90..19.30 for wide turning-radius arcs!)
  addFlatRect(-3.55, -3.47, -18.20, 7.90, driveY + 0.008, pMats.curbStone, 'curb_west_internal_e_n');
  addFlatRect(-3.55, -3.47, 19.30, 22.03, driveY + 0.008, pMats.curbStone, 'curb_west_internal_e_s');

  // Realistic 3-Bay Wooden Compost Bin at North end of West driveway (X=-6.60..-4.20, Z=-19.35..-18.40)
  const compostGroup = new THREE.Group();
  compostGroup.name = 'plot_compost_3bay';
  const cX0 = -6.60;
  const cX1 = -4.20; // 2.40 m total (3 bays x 0.80 m)
  const cZ0 = -19.35;
  const cZ1 = -18.40;
  const cH = 0.96;
  const bayW = (cX1 - cX0) / 3;
  // 8 vertical timber corner & divider posts
  for (let i = 0; i <= 3; i++) {
    const px = cX0 + i * bayW;
    for (const pz of [cZ0 + 0.04, cZ1 - 0.04]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, cH, 0.075), pMats.compostWood);
      post.position.set(px, Y0 + cH * 0.5, pz);
      post.castShadow = false;
      post.receiveShadow = true;
      compostGroup.add(post);
    }
  }
  // Horizontal breathable timber slats (back, dividers, front drop-in boards)
  for (let row = 0; row < 5; row++) {
    const sy = Y0 + 0.12 + row * 0.18;
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(cX1 - cX0, 0.12, 0.028), pMats.compostWood);
    backBoard.position.set((cX0 + cX1) * 0.5, sy, cZ0 + 0.03);
    backBoard.castShadow = false;
    compostGroup.add(backBoard);
    for (let i = 0; i <= 3; i++) {
      const px = cX0 + i * bayW;
      const divBoard = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, cZ1 - cZ0 - 0.06), pMats.compostWood);
      divBoard.position.set(px, sy, (cZ0 + cZ1) * 0.5);
      divBoard.castShadow = false;
      compostGroup.add(divBoard);
    }
    if (row < 4) {
      const frontBoard = new THREE.Mesh(new THREE.BoxGeometry(cX1 - cX0, 0.11, 0.025), pMats.compostWood);
      frontBoard.position.set((cX0 + cX1) * 0.5, sy, cZ1 - 0.03);
      frontBoard.castShadow = false;
      compostGroup.add(frontBoard);
    }
  }
  // 3 staggered dark compost soil mounds + hinged slatted lids (1 propped open!)
  const fillHeights = [0.76, 0.58, 0.40];
  for (let b = 0; b < 3; b++) {
    const bx0 = cX0 + b * bayW + 0.04;
    const bx1 = cX0 + (b + 1) * bayW - 0.04;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(bx1 - bx0, fillHeights[b], cZ1 - cZ0 - 0.10), pMats.soilDark);
    soil.position.set((bx0 + bx1) * 0.5, Y0 + fillHeights[b] * 0.5, (cZ0 + cZ1) * 0.5);
    soil.castShadow = false;
    soil.receiveShadow = true;
    compostGroup.add(soil);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(bx1 - bx0 + 0.04, 0.032, cZ1 - cZ0 + 0.04), pMats.larchWood);
    lid.position.set((bx0 + bx1) * 0.5, Y0 + cH + (b === 1 ? 0.12 : 0.02), (cZ0 + cZ1) * 0.5);
    if (b === 1) lid.rotation.x = -0.26; // Center lid slightly propped open
    lid.castShadow = false;
    compostGroup.add(lid);
  }
  group.add(compostGroup);

  // Small Dark-Timber Garden Shed beside Compost near corner B (X=-6.60..-4.70, Z=-20.58..-19.55, per drone_zoom.png)
  const shedGroup = new THREE.Group();
  shedGroup.name = 'plot_garden_shed_nw';
  const sX0 = -6.60;
  const sX1 = -4.70;
  const sZ0 = -20.43;
  const sZ1 = -19.40;
  const shedBody = new THREE.Mesh(new THREE.BoxGeometry(sX1 - sX0, 2.02, sZ1 - sZ0), pMats.shedWoodDark);
  shedBody.position.set((sX0 + sX1) * 0.5, Y0 + 1.01, (sZ0 + sZ1) * 0.5);
  shedBody.castShadow = false;
  shedBody.receiveShadow = true;
  const shedDoor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.82, 0.72), pMats.compostWood);
  shedDoor.position.set(sX1 + 0.008, Y0 + 0.91, (sZ0 + sZ1) * 0.5);
  shedDoor.castShadow = false;
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(sX1 - sX0 + 0.24, 0.09, sZ1 - sZ0 + 0.24), pMats.fenceMetal);
  shedRoof.position.set((sX0 + sX1) * 0.5, Y0 + 2.07, (sZ0 + sZ1) * 0.5);
  shedRoof.rotation.x = 0.08;
  shedRoof.castShadow = false;
  shedGroup.add(shedBody, shedDoor, shedRoof);
  group.add(shedGroup);

  // =========================================================================
  // 2B. CARPORT DRIVE-UP RAMP FROM WEST COBBLED ENTRANCE ONLY (ZERO SOUTH PAVING TO STREET!),
  //     WICKET WALKWAY & TRASH SHELTER [2] (X=-0.45..+1.55)
  //     - Cars drive straight East from West cobbled driveway (X=-6.80..-3.55) up the West ramp
  //       (X=-3.55..-1.10, Z=9.80..15.80) directly into the carport (parked East-West!).
  //     - NO paving between the carport South edge (Z=15.80) and the street (lawn only, aside from
  //       the pedestrian wicket walkway X=6.00..7.40 and trash shelter pad!).
  // =========================================================================
  // West sloped apron climbing East from cobbles (X=-3.55, Y=-0.234) up to carport West edge (X=-1.10, Y=-0.025, 8.5% slope)
  const rampYAtX = (x) => {
    const t = Math.max(0, Math.min(1, (x - (-3.55)) / ((-1.10) - (-3.55))));
    return driveY + (CARPORT_TOP - driveY) * t;
  };
  group.add(makeQuadSlopedSlab(
    -3.55, -1.10, 9.80, 15.80,
    driveY, driveY, CARPORT_TOP, CARPORT_TOP,
    Y0, mats.paving, 'carport_ramp_west'
  ));
  // Wide concave SW turning-radius flare (3.95×3.50 m arc from cobbles Z=19.30 smoothly to carport South edge X=+0.40, Z=15.80!)
  // Lets a 5 m Volvo XC90 swing right off the West cobbles into the carport without rear tires ever dropping onto the lawn!
  group.add(makeSlopedArcFlare({
    x0: -3.55, xEnd: 0.40, zEdge: 15.80, zTip: 19.30, xBreak: -1.10,
    yFn: rampYAtX, yBot: Y0, segments: 18, mat: mats.paving, name: 'carport_ramp_sw_flare',
  }));
  // Matching NW turning-radius flare (2.45×1.90 m arc from cobbles Z=7.90 smoothly to X=-1.10, Z=9.80!)
  group.add(makeSlopedArcFlare({
    x0: -3.55, xEnd: -1.10, zEdge: 9.80, zTip: 7.90,
    yFn: rampYAtX, yBot: Y0, segments: 14, mat: mats.paving, name: 'carport_ramp_nw_flare',
  }));

  // 1.4 m Pedestrian walkway from South wicket (X=6.0..7.4, Z=22.03) smoothly graded UP to carport front edge (Z=15.80, Y=-0.025)!
  group.add(makeSlopedSlab(6.00, 7.40, 15.80, 22.03, CARPORT_TOP, driveY, Y0, mats.paving, 'walkway_wicket'));

  // Crisp granite curbs hugging both curved turning flares, carport South lawn edge (X=+0.40..5.92) & wicket walkway
  group.add(makeSlopedArcCurb({
    x0: -3.55, xEnd: -1.10, zEdge: 9.80, zTip: 7.90, curbW: 0.08,
    yFn: (x) => rampYAtX(x) + 0.008, yBot: Y0, segments: 14, mat: pMats.curbStone, name: 'curb_carport_ramp_nw_arc',
  }));
  group.add(makeSlopedArcCurb({
    x0: -3.55, xEnd: 0.40, zEdge: 15.80, zTip: 19.30, curbW: 0.08,
    yFn: (x) => rampYAtX(x) + 0.008, yBot: Y0, segments: 18, mat: pMats.curbStone, name: 'curb_carport_ramp_sw_arc',
  }));
  addSolidBox(0.40, 5.92, Y0, CARPORT_TOP + 0.008, 15.80, 15.88, pMats.curbStone, 'curb_carport_south_w');
  addSolidBox(8.65, 8.73, Y0, CARPORT_TOP + 0.008, 9.25, 15.88, pMats.curbStone, 'curb_carport_east');
  addSolidBox(7.48, 8.65, Y0, CARPORT_TOP + 0.008, 15.80, 15.88, pMats.curbStone, 'curb_carport_south_e');
  group.add(makeSlopedSlab(5.92, 6.00, 15.80, 22.03, CARPORT_TOP + 0.008, driveY + 0.008, Y0, pMats.curbStone, 'curb_wicket_west'));
  group.add(makeSlopedSlab(7.40, 7.48, 15.80, 22.03, CARPORT_TOP + 0.008, driveY + 0.008, Y0, pMats.curbStone, 'curb_wicket_east'));

  // Modern Anthracite & Slat Trash Shelter ("Wiata śmietnikowa [2]", exact 01_4800.png X=-0.45..+1.55, Z=19.80..22.03)
  // Integrated directly into South fence line Z=22.03 with street-facing double access doors!
  addFlatRect(-0.52, 1.62, 19.75, 22.15, driveY, mats.paving, 'trash_shelter_pad');
  const trashGroup = new THREE.Group();
  trashGroup.name = 'trash_shelter_2';
  const tx0 = -0.45;
  const tx1 = 1.55;
  const tz0 = 19.85;
  const tz1 = 22.03;
  const tH = 1.48;
  for (const px of [tx0 + 0.03, tx1 - 0.03]) {
    for (const pz of [tz0 + 0.03, tz1 - 0.03]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, tH, 0.06), pMats.fenceMetal);
      post.position.set(px, Y0 + tH * 0.5, pz);
      post.castShadow = false;
      post.receiveShadow = true;
      trashGroup.add(post);
    }
  }
  // Louvered anthracite + warm oak side & street-door panels
  for (let s = 0; s < 7; s++) {
    const sy = Y0 + 0.22 + s * 0.175;
    const slatMat = s % 2 === 0 ? pMats.fenceMetal : pMats.trashWood;
    // Street-facing South access gate slats (Z = tz1)
    const southSlat = new THREE.Mesh(new THREE.BoxGeometry(tx1 - tx0 - 0.08, 0.09, 0.025), slatMat);
    southSlat.position.set((tx0 + tx1) * 0.5, sy, tz1 - 0.03);
    southSlat.castShadow = false;
    trashGroup.add(southSlat);
    for (const sx of [tx0 + 0.03, tx1 - 0.03]) {
      const sideSlat = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, tz1 - tz0 - 0.06), slatMat);
      sideSlat.position.set(sx, sy, (tz0 + tz1) * 0.5);
      sideSlat.castShadow = false;
      trashGroup.add(sideSlat);
    }
  }
  const trashRoof = new THREE.Mesh(new THREE.BoxGeometry(tx1 - tx0 + 0.14, 0.07, tz1 - tz0 + 0.14), pMats.fenceMetal);
  trashRoof.position.set((tx0 + tx1) * 0.5, Y0 + tH + 0.035, (tz0 + tz1) * 0.5);
  trashRoof.castShadow = false;
  trashRoof.receiveShadow = true;
  trashGroup.add(trashRoof);
  group.add(trashGroup);

  // =========================================================================
  // 2C. SUNNY SE GREENHOUSE ("SZKLARNIA") + RAISED-BED VEGETABLE GARDEN + BERRY BUSHES
  //     Per user & Opinia_dendrologiczno_krajobrazowa.pdf p.6, p.8 & drone_zoom.png!
  //     Greenhouse: X=28.2..31.4, Z=17.8..20.4; Raised beds & berries: X=24.4..37.2, Z=14.4..20.8
  //     All lightweight with InstancedMesh vegetation & ZERO transmission / ZERO castShadow!
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'plot_se_kitchen_garden';

  // Neat chamfered mulch/bark kitchen-garden ground starting at greenhouse entrance (X=27.8) and running East to SE fence!
  // Leaves the entire lawn between the house/driveway (X=22.5) and greenhouse (X=27.8) 100% clean green grass!
  const gardenGround = makeFlatPoly(
    [
      [27.8, 21.25],
      [27.8, 13.70],
      [43.1, 13.70],
      [43.1, 16.40],
      [38.2, 21.25],
    ],
    Y0 + 0.008,
    pMats.gardenBark,
    0.18
  );
  gardenGround.name = 'kitchen_garden_ground';
  group.add(gardenGround);

  // --- Black Aluminum & Glass Greenhouse (3.20 x 2.60 x 2.35 m: X=28.2..31.4, Z=15.2..17.8 — 4.23 m clear of South fence!) ---
  const gh = new THREE.Group();
  gh.name = 'plot_greenhouse_se';
  const gx0 = 28.2;
  const gx1 = 31.4;
  const gz0 = 15.2;
  const gz1 = 17.8;
  const gMidZ = (gz0 + gz1) * 0.5; // 16.5
  const gHalfD = (gz1 - gz0) * 0.5; // 1.30
  const eaveH = 1.56;
  const ridgeH = 2.34;
  const plinthH = 0.14;
  const gSlopeLen = Math.hypot(gHalfD, ridgeH - eaveH);
  const gSlopeAng = Math.atan2(ridgeH - eaveH, gHalfD);

  // Concrete plinth base perimeter
  const addGhBox = (x0, x1, y0, y1, z0, z1, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    m.castShadow = false;
    m.receiveShadow = true;
    gh.add(m);
    return m;
  };
  addGhBox(gx0, gx1, Y0, Y0 + plinthH, gz0, gz0 + 0.08, pMats.fencePlinth);
  addGhBox(gx0, gx1, Y0, Y0 + plinthH, gz1 - 0.08, gz1, pMats.fencePlinth);
  addGhBox(gx1 - 0.08, gx1, Y0, Y0 + plinthH, gz0 + 0.08, gz1 - 0.08, pMats.fencePlinth);
  addGhBox(gx0, gx0 + 0.08, Y0, Y0 + plinthH, gz0 + 0.08, gMidZ - 0.42, pMats.fencePlinth);
  addGhBox(gx0, gx0 + 0.08, Y0, Y0 + plinthH, gMidZ + 0.42, gz1 - 0.08, pMats.fencePlinth);

  // Black aluminum corner posts, side mullions (5 bays along X), eaves & ridge beams
  for (let i = 0; i <= 5; i++) {
    const px = gx0 + (i / 5) * (gx1 - gx0);
    for (const pz of [gz0 + 0.025, gz1 - 0.025]) {
      addGhBox(px - 0.022, px + 0.022, Y0 + plinthH, Y0 + eaveH, pz - 0.022, pz + 0.022, pMats.greenhouseFrame);
    }
    // Roof rafters (North & South slopes)
    for (const side of [-1, 1]) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, gSlopeLen), pMats.greenhouseFrame);
      rafter.position.set(px, Y0 + (eaveH + ridgeH) * 0.5, gMidZ + side * gHalfD * 0.5);
      rafter.rotation.x = side * gSlopeAng;
      rafter.castShadow = false;
      gh.add(rafter);
    }
  }
  // Eaves & ridge horizontal aluminum bars
  addGhBox(gx0, gx1, Y0 + eaveH - 0.025, Y0 + eaveH + 0.025, gz0, gz0 + 0.05, pMats.greenhouseFrame);
  addGhBox(gx0, gx1, Y0 + eaveH - 0.025, Y0 + eaveH + 0.025, gz1 - 0.05, gz1, pMats.greenhouseFrame);
  addGhBox(gx0, gx1, Y0 + ridgeH - 0.03, Y0 + ridgeH + 0.03, gMidZ - 0.03, gMidZ + 0.03, pMats.greenhouseFrame);
  // East & West gable crossbars + sliding front door frame (West gable X=gx0)
  for (const gx of [gx0 + 0.025, gx1 - 0.025]) {
    addGhBox(gx - 0.022, gx + 0.022, Y0 + eaveH - 0.02, Y0 + eaveH + 0.02, gz0, gz1, pMats.greenhouseFrame);
  }
  addGhBox(gx0, gx0 + 0.045, Y0 + plinthH, Y0 + eaveH, gMidZ - 0.44, gMidZ - 0.40, pMats.greenhouseFrame);
  addGhBox(gx0, gx0 + 0.045, Y0 + plinthH, Y0 + eaveH, gMidZ + 0.40, gMidZ + 0.44, pMats.greenhouseFrame);
  // Slightly ajar sliding glass door panel on West gable
  addGhBox(gx0 - 0.035, gx0 - 0.015, Y0 + 0.04, Y0 + eaveH - 0.02, gMidZ + 0.08, gMidZ + 0.86, pMats.greenhouseGlass);
  addGhBox(gx0 - 0.042, gx0 - 0.010, Y0 + 0.04, Y0 + 0.075, gMidZ + 0.08, gMidZ + 0.86, pMats.greenhouseFrame);
  addGhBox(gx0 - 0.042, gx0 - 0.010, Y0 + eaveH - 0.055, Y0 + eaveH - 0.02, gMidZ + 0.08, gMidZ + 0.86, pMats.greenhouseFrame);

  // Transparent glass walls & pitched roof panes (ZERO transmission!)
  addGhBox(gx0 + 0.02, gx1 - 0.02, Y0 + plinthH, Y0 + eaveH, gz0 + 0.02, gz0 + 0.03, pMats.greenhouseGlass);
  addGhBox(gx0 + 0.02, gx1 - 0.02, Y0 + plinthH, Y0 + eaveH, gz1 - 0.03, gz1 - 0.02, pMats.greenhouseGlass);
  addGhBox(gx1 - 0.03, gx1 - 0.02, Y0 + plinthH, Y0 + eaveH, gz0 + 0.02, gz1 - 0.02, pMats.greenhouseGlass);
  addGhBox(gx0 + 0.02, gx0 + 0.03, Y0 + plinthH, Y0 + eaveH, gz0 + 0.02, gMidZ - 0.42, pMats.greenhouseGlass);
  addGhBox(gx0 + 0.02, gx0 + 0.03, Y0 + plinthH, Y0 + eaveH, gMidZ + 0.42, gz1 - 0.02, pMats.greenhouseGlass);
  for (const side of [-1, 1]) {
    const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(gx1 - gx0 - 0.04, 0.014, gSlopeLen - 0.04), pMats.greenhouseGlass);
    roofGlass.position.set((gx0 + gx1) * 0.5, Y0 + (eaveH + ridgeH) * 0.5 + 0.01, gMidZ + side * gHalfD * 0.5);
    roofGlass.rotation.x = side * gSlopeAng;
    roofGlass.castShadow = false;
    gh.add(roofGlass);
  }
  // 2 propped-open black-framed roof ventilation windows ("lufciki")
  for (const [vx, side] of [[29.15, 1], [30.45, -1]]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.024, 0.54), pMats.greenhouseFrame);
    vent.position.set(vx, Y0 + (eaveH + ridgeH) * 0.5 + 0.22, gMidZ + side * 0.42);
    vent.rotation.x = side * (gSlopeAng - 0.34);
    vent.castShadow = false;
    gh.add(vent);
  }
  // Interior greenhouse raised soil beds (North & South benches) + center stone aisle
  addGhBox(gx0 + 0.14, gx1 - 0.14, Y0 + 0.01, Y0 + 0.36, gz0 + 0.12, gz0 + 0.86, pMats.larchWood);
  addGhBox(gx0 + 0.18, gx1 - 0.18, Y0 + 0.32, Y0 + 0.38, gz0 + 0.16, gz0 + 0.82, pMats.soilDark);
  addGhBox(gx0 + 0.14, gx1 - 0.14, Y0 + 0.01, Y0 + 0.36, gz1 - 0.86, gz1 - 0.12, pMats.larchWood);
  addGhBox(gx0 + 0.18, gx1 - 0.18, Y0 + 0.32, Y0 + 0.38, gz1 - 0.82, gz1 - 0.16, pMats.soilDark);
  addGhBox(gx0 + 0.08, gx1 - 0.12, Y0, Y0 + 0.03, gMidZ - 0.34, gMidZ + 0.34, mats.paving);

  // Anthracite Rainwater Barrel & downspout at SE corner of greenhouse (synced to gz1!)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.86, 14), pMats.rainBarrel);
  barrel.position.set(gx1 + 0.32, Y0 + 0.43, gz1 - 0.28);
  barrel.castShadow = false;
  barrel.receiveShadow = true;
  const downspout = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), pMats.greenhouseFrame);
  downspout.position.set(gx1 + 0.10, Y0 + 1.20, gz1 - 0.08);
  downspout.castShadow = false;
  gh.add(barrel, downspout);
  gardenGroup.add(gh);

  // --- 5 Oiled-Larch Raised Vegetable Beds (2.0 x 1.0 x 0.48 m each) + Instanced Plants/Berries ---
  const vegPlantMats = [];
  const vegPlantColors = [];
  const berryAccentMats = [];
  const berryAccentColors = [];
  const stakeMats = [];
  const dummy = new THREE.Object3D();

  // 7 Oiled-Larch Raised Vegetable Beds (2.0 x 1.0 x 0.48 m each) strictly BEHIND the greenhouse (between greenhouse X=31.4 & SE fence!)
  const raisedBeds = [
    { x0: 32.3, x1: 34.3, z0: 19.0, z1: 20.0, crop: 'herbs' },
    { x0: 32.3, x1: 34.3, z0: 17.0, z1: 18.0, crop: 'lettuce' },
    { x0: 32.3, x1: 34.3, z0: 15.0, z1: 16.0, crop: 'strawberry' },
    { x0: 35.4, x1: 37.4, z0: 19.0, z1: 20.0, crop: 'tomato' },
    { x0: 35.4, x1: 37.4, z0: 17.0, z1: 18.0, crop: 'lettuce' },
    { x0: 35.4, x1: 37.4, z0: 15.0, z1: 16.0, crop: 'strawberry' },
    { x0: 38.5, x1: 40.5, z0: 15.2, z1: 16.2, crop: 'tomato' },
  ];
  const vegColors = {
    lettuce: [new THREE.Color(0x6c9442), new THREE.Color(0x7ca64d), new THREE.Color(0x5b8238)],
    strawberry: [new THREE.Color(0x4b7436), new THREE.Color(0x598341)],
    tomato: [new THREE.Color(0x456d32), new THREE.Color(0x547d3b)],
    herbs: [new THREE.Color(0x5f854b), new THREE.Color(0x72965c), new THREE.Color(0x4f7340)],
    berry: [new THREE.Color(0x4a6936), new THREE.Color(0x5b7a42), new THREE.Color(0x3f5d2f)],
  };
  const redBerry = new THREE.Color(0xb8352e);
  const blueBerry = new THREE.Color(0x3b4d7c);

  for (const bed of raisedBeds) {
    const bh = 0.48;
    const bx = (bed.x0 + bed.x1) * 0.5;
    const bz = (bed.z0 + bed.z1) * 0.5;
    const bw = bed.x1 - bed.x0;
    const bd = bed.z1 - bed.z0;
    // Timber bed walls & top lip
    const frame = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), pMats.larchWood);
    frame.position.set(bx, Y0 + bh * 0.5, bz);
    frame.castShadow = false;
    frame.receiveShadow = true;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.12, 0.08, bd - 0.12), pMats.soilDark);
    soil.position.set(bx, Y0 + bh - 0.02, bz);
    soil.castShadow = false;
    soil.receiveShadow = true;
    gardenGroup.add(frame, soil);

    const pal = vegColors[bed.crop];
    const cols = bed.crop === 'tomato' ? 4 : 6;
    const rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = bed.x0 + 0.24 + (c / (cols - 1)) * (bw - 0.48);
        const pz = bed.z0 + 0.28 + r * (bd - 0.56);
        if (bed.crop === 'tomato') {
          // Timber tomato stake + multi-tier foliage + tiny red tomatoes
          dummy.position.set(px, Y0 + bh + 0.42, pz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.018, 0.86, 0.018);
          dummy.updateMatrix();
          stakeMats.push(dummy.matrix.clone());
          for (let k = 0; k < 2; k++) {
            dummy.position.set(px + (rand() - 0.5) * 0.08, Y0 + bh + 0.26 + k * 0.24, pz + (rand() - 0.5) * 0.08);
            dummy.rotation.set(rand(), rand(), rand());
            dummy.scale.set(0.18, 0.16, 0.18);
            dummy.updateMatrix();
            vegPlantMats.push(dummy.matrix.clone());
            vegPlantColors.push(pal[(rand() * pal.length) | 0]);
          }
          dummy.position.set(px + 0.09, Y0 + bh + 0.34, pz + 0.07);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.036, 0.036, 0.036);
          dummy.updateMatrix();
          berryAccentMats.push(dummy.matrix.clone());
          berryAccentColors.push(redBerry);
        } else {
          const rad = bed.crop === 'lettuce' ? 0.145 : 0.125;
          dummy.position.set(px, Y0 + bh + rad * 0.65, pz);
          dummy.rotation.set(rand(), rand(), rand());
          dummy.scale.set(rad * 1.15, rad * 0.78, rad * 1.15);
          dummy.updateMatrix();
          vegPlantMats.push(dummy.matrix.clone());
          vegPlantColors.push(pal[(rand() * pal.length) | 0]);
          if (bed.crop === 'strawberry') {
            dummy.position.set(px + 0.05, Y0 + bh + 0.07, pz + 0.05);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0.025, 0.025, 0.025);
            dummy.updateMatrix();
            berryAccentMats.push(dummy.matrix.clone());
            berryAccentColors.push(redBerry);
          }
        }
      }
    }
  }

  // Interior greenhouse seedlings (North & South beds)
  for (const bz of [gz0 + 0.48, gz1 - 0.48]) {
    for (let i = 0; i < 6; i++) {
      const px = gx0 + 0.38 + i * 0.48;
      dummy.position.set(px, Y0 + 0.54, bz);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.set(0.15, 0.22, 0.15);
      dummy.updateMatrix();
      vegPlantMats.push(dummy.matrix.clone());
      vegPlantColors.push(vegColors.tomato[i % 2]);
    }
  }

  // --- Raspberry Wooden Trellis along East fence behind expanded beds (X=42.2, Z=14.0..17.6) & Berry Bushes ---
  for (const tz of [14.0, 15.8, 17.6]) {
    dummy.position.set(42.2, Y0 + 0.74, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.065, 1.48, 0.065);
    dummy.updateMatrix();
    stakeMats.push(dummy.matrix.clone());
  }
  for (const wy of [Y0 + 0.65, Y0 + 1.25]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 3.64), pMats.larchWood);
    rail.position.set(42.2, wy, 15.8);
    rail.castShadow = false;
    gardenGroup.add(rail);
  }
  // Raspberry canes along East trellis + blueberry/currant bushes behind greenhouse along North & South borders
  const berrySpots = [
    { x: 42.2, z: 14.4, r: 0.46, h: 1.05, berry: redBerry },
    { x: 42.2, z: 15.3, r: 0.48, h: 1.15, berry: redBerry },
    { x: 42.2, z: 16.2, r: 0.46, h: 1.08, berry: redBerry },
    { x: 42.2, z: 17.1, r: 0.48, h: 1.14, berry: redBerry },
    { x: 32.8, z: 14.05, r: 0.48, h: 0.88, berry: blueBerry },
    { x: 34.6, z: 14.05, r: 0.50, h: 0.94, berry: blueBerry },
    { x: 36.4, z: 14.05, r: 0.48, h: 0.88, berry: redBerry },
    { x: 38.2, z: 14.05, r: 0.50, h: 0.92, berry: blueBerry },
    { x: 40.0, z: 14.05, r: 0.46, h: 0.88, berry: redBerry },
    { x: 33.4, z: 20.95, r: 0.46, h: 0.86, berry: blueBerry },
    { x: 35.6, z: 20.95, r: 0.48, h: 0.90, berry: redBerry },
  ];
  for (const bs of berrySpots) {
    for (let k = 0; k < 2; k++) {
      dummy.position.set(bs.x + (k - 0.5) * 0.16, Y0 + bs.h * 0.46 + k * 0.12, bs.z + (rand() - 0.5) * 0.16);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.set(bs.r, bs.h * 0.52, bs.r);
      dummy.updateMatrix();
      vegPlantMats.push(dummy.matrix.clone());
      vegPlantColors.push(vegColors.berry[(rand() * vegColors.berry.length) | 0]);
    }
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + rand() * 0.8;
      dummy.position.set(bs.x + Math.cos(ang) * bs.r * 0.72, Y0 + bs.h * (0.45 + rand() * 0.35), bs.z + Math.sin(ang) * bs.r * 0.72);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.036, 0.036, 0.036);
      dummy.updateMatrix();
      berryAccentMats.push(dummy.matrix.clone());
      berryAccentColors.push(bs.berry);
    }
  }

  const vegGeo = new THREE.IcosahedronGeometry(1.0, 0);
  const vegInst = new THREE.InstancedMesh(vegGeo, pMats.foliageWhite, vegPlantMats.length);
  vegPlantMats.forEach((m, i) => {
    vegInst.setMatrixAt(i, m);
    vegInst.setColorAt(i, vegPlantColors[i]);
  });
  vegInst.instanceMatrix.needsUpdate = true;
  if (vegInst.instanceColor) vegInst.instanceColor.needsUpdate = true;
  vegInst.castShadow = false;
  vegInst.receiveShadow = true;
  vegInst.name = 'plot_garden_plants';

  const berryInst = new THREE.InstancedMesh(vegGeo, pMats.foliageWhite, berryAccentMats.length);
  berryAccentMats.forEach((m, i) => {
    berryInst.setMatrixAt(i, m);
    berryInst.setColorAt(i, berryAccentColors[i]);
  });
  berryInst.instanceMatrix.needsUpdate = true;
  if (berryInst.instanceColor) berryInst.instanceColor.needsUpdate = true;
  berryInst.castShadow = false;
  berryInst.name = 'plot_garden_berries';

  const stakeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMats.larchWood, stakeMats.length);
  stakeMats.forEach((m, i) => stakeInst.setMatrixAt(i, m));
  stakeInst.instanceMatrix.needsUpdate = true;
  stakeInst.castShadow = false;
  stakeInst.name = 'plot_garden_stakes';

  gardenGroup.add(vegInst, berryInst, stakeInst);
  group.add(gardenGroup);

  // =========================================================================
  // 3. REALISTIC CLINKER BRICK & FORGED BLACK WROUGHT-IRON PICKET FENCE (A-B-C-D-E)
  //    Matched directly to the user's real site photo (brick pillars + pyramid concrete caps,
  //    clinker brick plinth with soldier-course coping, black spear-tip pickets, central forged
  //    square frame with twisted basket, and matching wrought-iron gates — all via InstancedMesh!)
  // =========================================================================
  const fenceRuns = [
    // South edge A -> E split around all 4 exact PZT openings
    [[-3.55, 22.03], [-0.45, 22.03]],
    [[1.55, 22.03], [6.00, 22.03]],
    [[7.40, 22.03], [17.50, 22.03]],
    [[22.50, 22.03], [38.60, 22.03]],
    // West edge A -> B (real clinker + forged iron fence next to cobbled driveway!)
    [[-6.95, 22.03], [-6.95, -21.10]],
    // North edge B -> C
    [[-6.95, -21.10], [45.22, -12.30]],
    // East edge C -> D
    [[45.22, -12.30], [45.22, 16.00]],
    // SE chamfer D -> E
    [[45.22, 16.00], [38.60, 22.03]],
  ];

  const pillarMatrices = [];
  const capMatrices = [];
  const plinthMatrices = [];
  const copingMatrices = [];
  const steelMatrices = [];
  const spearMatrices = [];

  const pillarSeen = new Set();
  const pushPillarAt = (px, pz, angle) => {
    const key = `${Math.round(px * 4)}_${Math.round(pz * 4)}`;
    if (pillarSeen.has(key)) return;
    pillarSeen.add(key);
    dummy.position.set(px, Y0 + 0.81, pz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(0.38, 1.62, 0.38);
    dummy.updateMatrix();
    pillarMatrices.push(dummy.matrix.clone());

    dummy.position.set(px, Y0 + 1.665, pz);
    dummy.rotation.set(0, angle + Math.PI / 4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capMatrices.push(dummy.matrix.clone());
  };

  // Helper to push a black steel bar in local bay coords (u along run, y above Y0, v normal)
  const bayMat4 = new THREE.Matrix4();
  const localMat4 = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const posV = new THREE.Vector3();
  const sclV = new THREE.Vector3();

  const pushBayItem = (targetArr, cx, cz, angle, u, yRel, v, sx, sy, sz, rotX = 0, rotY = 0, rotZ = 0) => {
    eul.set(0, angle, 0);
    qRot.setFromEuler(eul);
    bayMat4.compose(posV.set(cx, Y0, cz), qRot, sclV.set(1, 1, 1));
    eul.set(rotX, rotY, rotZ);
    qRot.setFromEuler(eul);
    localMat4.compose(posV.set(u, yRel, v), qRot, sclV.set(sx, sy, sz));
    targetArr.push(bayMat4.clone().multiply(localMat4));
  };

  for (const [p0, p1] of fenceRuns) {
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const bays = Math.max(1, Math.round(len / 2.75));
    const bayLen = len / bays;

    // Pillars along run
    for (let i = 0; i <= bays; i++) {
      const t = i / bays;
      pushPillarAt(p0[0] + dx * t, p0[1] + dz * t, angle);
    }

    // Continuous clinker brick plinth + soldier-course rowlock coping along run
    const midX = (p0[0] + p1[0]) * 0.5;
    const midZ = (p0[1] + p1[1]) * 0.5;
    dummy.position.set(midX, Y0 + 0.15, midZ);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(len, 0.30, 0.24);
    dummy.updateMatrix();
    plinthMatrices.push(dummy.matrix.clone());

    dummy.position.set(midX, Y0 + 0.335, midZ);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(len, 0.07, 0.27);
    dummy.updateMatrix();
    copingMatrices.push(dummy.matrix.clone());

    // Forged black wrought-iron picket bays between pillars
    for (let b = 0; b < bays; b++) {
      const tMid = (b + 0.5) / bays;
      const bx = p0[0] + dx * tMid;
      const bz = p0[1] + dz * tMid;
      const clearSpan = Math.max(0.6, bayLen - 0.36);

      // Top & bottom horizontal flat steel rails
      pushBayItem(steelMatrices, bx, bz, angle, 0, 0.48, 0, clearSpan + 0.04, 0.036, 0.032);
      pushBayItem(steelMatrices, bx, bz, angle, 0, 1.44, 0, clearSpan + 0.04, 0.036, 0.032);

      // Vertical pickets with central step-down motif around the forged square basket (matches real site photo!)
      const picketCount = Math.max(5, Math.round(clearSpan / 0.145));
      const step = clearSpan / (picketCount + 1);
      const midIdx = (picketCount - 1) * 0.5;
      for (let k = 0; k < picketCount; k++) {
        const u = -clearSpan * 0.5 + (k + 1) * step;
        const distFromMid = Math.abs(k - midIdx);
        if (distFromMid < 0.65 && clearSpan > 1.2) {
          // Center picket splits cleanly above & below the central forged square frame!
          pushBayItem(steelMatrices, bx, bz, angle, u, 0.60, 0, 0.020, 0.42, 0.020);
          pushBayItem(steelMatrices, bx, bz, angle, u, 1.38, 0, 0.020, 0.48, 0.020);
          pushBayItem(spearMatrices, bx, bz, angle, u, 1.655, 0, 0.017, 0.075, 0.017);
        } else if (distFromMid < 1.85 && clearSpan > 1.5) {
          // Adjacent inner pickets have decorative stepped gap framing the square medallion
          pushBayItem(steelMatrices, bx, bz, angle, u, 0.62, 0, 0.020, 0.46, 0.020);
          pushBayItem(steelMatrices, bx, bz, angle, u, 1.36, 0, 0.020, 0.52, 0.020);
          pushBayItem(spearMatrices, bx, bz, angle, u, 1.655, 0, 0.017, 0.075, 0.017);
        } else {
          // Full-height wrought-iron picket bar + spear tip above top rail
          pushBayItem(steelMatrices, bx, bz, angle, u, 1.01, 0, 0.020, 1.24, 0.020);
          pushBayItem(spearMatrices, bx, bz, angle, u, 1.665, 0, 0.017, 0.075, 0.017);
        }
      }

      // Centered square forged frame + twisted vertical basket ornament
      if (clearSpan > 1.15) {
        const fw = 0.28;
        const fy = 0.96;
        pushBayItem(steelMatrices, bx, bz, angle, 0, fy + fw * 0.5, 0, fw + 0.024, 0.024, 0.028);
        pushBayItem(steelMatrices, bx, bz, angle, 0, fy - fw * 0.5, 0, fw + 0.024, 0.024, 0.028);
        pushBayItem(steelMatrices, bx, bz, angle, -fw * 0.5, fy, 0, 0.024, fw, 0.028);
        pushBayItem(steelMatrices, bx, bz, angle, fw * 0.5, fy, 0, 0.024, fw, 0.028);
        // Twisted forged basket diamond inside the square frame
        pushBayItem(spearMatrices, bx, bz, angle, 0, fy + 0.045, 0, 0.044, 0.095, 0.044);
        pushBayItem(spearMatrices, bx, bz, angle, 0, fy - 0.045, 0, 0.044, 0.095, 0.044, Math.PI, 0, 0);
      }
    }
  }

  // Matching black wrought-iron gates at West cobbled driveway (-6.85..-3.55), wicket (6.0..7.4) & main car gate (17.50..22.50)
  for (const [gx0, gx1] of [[-6.85, -3.55], [6.00, 7.40], [17.50, 22.50]]) {
    const gSpan = gx1 - gx0 - 0.36;
    const gMid = (gx0 + gx1) * 0.5;
    // Gate horizontal rails & outer stiles
    pushBayItem(steelMatrices, gMid, 22.03, 0, 0, 0.24, 0, gSpan, 0.042, 0.036);
    pushBayItem(steelMatrices, gMid, 22.03, 0, 0, 1.44, 0, gSpan, 0.042, 0.036);
    pushBayItem(steelMatrices, gMid, 22.03, 0, -gSpan * 0.5, 0.84, 0, 0.045, 1.24, 0.040);
    pushBayItem(steelMatrices, gMid, 22.03, 0, gSpan * 0.5, 0.84, 0, 0.045, 1.24, 0.040);
    // Double-leaf center meeting stiles for wide vehicle gates
    if (gSpan > 2.0) {
      pushBayItem(steelMatrices, gMid, 22.03, 0, -0.025, 0.84, 0, 0.036, 1.24, 0.038);
      pushBayItem(steelMatrices, gMid, 22.03, 0, 0.025, 0.84, 0, 0.036, 1.24, 0.038);
    }
    const gCount = Math.max(6, Math.round(gSpan / 0.145));
    const gStep = gSpan / (gCount + 1);
    for (let k = 0; k < gCount; k++) {
      const u = -gSpan * 0.5 + (k + 1) * gStep;
      pushBayItem(steelMatrices, gMid, 22.03, 0, u, 0.90, 0, 0.020, 1.36, 0.020);
      pushBayItem(spearMatrices, gMid, 22.03, 0, u, 1.615, 0, 0.017, 0.075, 0.017);
    }
  }

  const fencePillars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMats.fenceClinkerPillar, pillarMatrices.length);
  pillarMatrices.forEach((m, i) => fencePillars.setMatrixAt(i, m));
  fencePillars.instanceMatrix.needsUpdate = true;
  fencePillars.castShadow = false;
  fencePillars.receiveShadow = true;
  fencePillars.name = 'fence_clinker_pillars';

  const fenceCaps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.31, 0.095, 4), pMats.fencePillarCap, capMatrices.length);
  capMatrices.forEach((m, i) => fenceCaps.setMatrixAt(i, m));
  fenceCaps.instanceMatrix.needsUpdate = true;
  fenceCaps.castShadow = false;
  fenceCaps.receiveShadow = true;
  fenceCaps.name = 'fence_pillar_caps';

  const fencePlinths = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMats.fenceClinkerPlinth, plinthMatrices.length);
  plinthMatrices.forEach((m, i) => fencePlinths.setMatrixAt(i, m));
  fencePlinths.instanceMatrix.needsUpdate = true;
  fencePlinths.castShadow = false;
  fencePlinths.receiveShadow = true;
  fencePlinths.name = 'fence_clinker_plinths';

  const fenceCopings = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMats.fenceClinkerCoping, copingMatrices.length);
  copingMatrices.forEach((m, i) => fenceCopings.setMatrixAt(i, m));
  fenceCopings.instanceMatrix.needsUpdate = true;
  fenceCopings.castShadow = false;
  fenceCopings.receiveShadow = true;
  fenceCopings.name = 'fence_clinker_coping';

  const fenceSteel = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMats.fenceMetal, steelMatrices.length);
  steelMatrices.forEach((m, i) => fenceSteel.setMatrixAt(i, m));
  fenceSteel.instanceMatrix.needsUpdate = true;
  fenceSteel.castShadow = false;
  fenceSteel.receiveShadow = true;
  fenceSteel.name = 'fence_wrought_iron_bars';

  const fenceSpears = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), pMats.fenceMetal, spearMatrices.length);
  spearMatrices.forEach((m, i) => fenceSpears.setMatrixAt(i, m));
  fenceSpears.instanceMatrix.needsUpdate = true;
  fenceSpears.castShadow = false;
  fenceSpears.receiveShadow = false;
  fenceSpears.name = 'fence_wrought_iron_spears';

  group.add(fencePillars, fenceCaps, fencePlinths, fenceCopings, fenceSteel, fenceSpears);

  // =========================================================================
  // 4. DECIDUOUS TREE STAND (QUERCUS ROBUR + BETULA PENDULA — ZERO CONIFERS!)
  //    Matched 1:1 to Opinia dendrologiczno-krajobrazowa & drone_zoom.png!
  //    Clears internal West utility driveway, house/terrace clearing, AND sunny SE kitchen garden!
  // =========================================================================
  function isInClearing(x, z) {
    // Main cleared modern-lawn, building & perpendicular driveway zone
    if (x > -6.9 && x < 23.0 && z > -6.2 && z < 21.9) return true;
    // Relocated Scandinavian playground clearing in sunny North-East garden (X=13.8..18.0, Z=-7.8..-2.6)
    if (x > 13.0 && x < 19.0 && z > -8.6 && z < -0.5) return true;
    // Internal West utility driveway, compost bin & garden shed corridor
    if (x > -6.95 && x < -3.0 && z > -21.2 && z < 22.5) return true;
    // Sunny SE greenhouse & expanded raised-bed kitchen garden zone behind greenhouse (X=27.4..43.8, Z=13.0..21.8)
    if (x > 27.4 && x < 43.8 && z > 13.0 && z < 21.8) return true;
    // Roads & sidewalks
    if (z > 21.2 && z < 30.2 && x > -34 && x < 54) return true;
    if (x > 44.6 && x < 53.6 && z > -44 && z < 38) return true;
    return false;
  }

  const oakSpecs = [
    // --- Main Ls IV East & North-East Mature Oak Grove (X=22.5..43.5, Z=-13.0..+12.2) ---
    { x: 26.2, z: -10.8, h: 17.5, r: 4.6 },
    { x: 31.4, z: -11.4, h: 18.8, r: 5.2 },
    { x: 36.8, z: -10.4, h: 16.4, r: 4.6 },
    { x: 42.0, z: -9.8, h: 15.2, r: 4.2 },
    { x: 23.4, z: -4.2, h: 18.2, r: 5.0 },
    { x: 28.8, z: -5.4, h: 19.6, r: 5.5 },
    { x: 34.6, z: -4.6, h: 17.8, r: 4.9 },
    { x: 40.8, z: -3.5, h: 16.5, r: 4.5 },
    { x: 24.2, z: 2.2, h: 16.8, r: 4.7 },
    { x: 30.5, z: 1.4, h: 19.2, r: 5.4 },
    { x: 36.2, z: 2.6, h: 17.4, r: 4.8 },
    { x: 42.2, z: 3.4, h: 15.8, r: 4.3 },
    { x: 25.8, z: 8.6, h: 16.0, r: 4.4 },
    { x: 32.4, z: 8.2, h: 17.6, r: 4.9 },
    { x: 38.8, z: 9.0, h: 15.5, r: 4.2 },
    { x: 42.6, z: 10.6, h: 14.2, r: 3.8 },
    // --- North / NW Garden Backdrop Oaks (strictly East of internal West driveway X >= -2.5!) ---
    { x: -1.8, z: -16.8, h: 15.6, r: 4.2 },
    { x: 4.6, z: -16.2, h: 16.6, r: 4.6 },
    { x: 12.8, z: -14.8, h: 15.2, r: 4.3 },
    { x: 18.8, z: -13.6, h: 16.4, r: 4.5 },
    // --- East woodland border oak North of sunny SE greenhouse/veggie garden ---
    { x: 41.2, z: 12.4, h: 13.4, r: 3.6 },
    // --- Surrounding Context Oaks outside plot ---
    { x: -16.5, z: -14.0, h: 16.0, r: 4.5 },
    { x: -19.0, z: -2.0, h: 15.0, r: 4.2 },
    { x: -24.0, z: -18.0, h: 17.0, r: 4.8 },
    { x: 4.0, z: 34.5, h: 14.5, r: 4.0 },
    { x: 22.0, z: 35.0, h: 15.2, r: 4.3 },
    { x: 38.0, z: 34.0, h: 14.0, r: 3.9 },
  ];

  const birchSpecs = [
    // --- North & NW Birch Grove (strictly East of internal West driveway X >= -2.5!) ---
    { x: -2.2, z: -11.4, h: 13.4, r: 2.9 },
    { x: 0.4, z: -14.6, h: 14.6, r: 3.1 },
    { x: 2.4, z: -10.8, h: 12.2, r: 2.6 },
    { x: 7.4, z: -13.8, h: 14.2, r: 3.0 },
    { x: 10.6, z: -10.2, h: 12.8, r: 2.7 },
    { x: 15.4, z: -13.2, h: 13.6, r: 2.9 },
    { x: 23.2, z: -13.8, h: 14.0, r: 2.9 },
    // --- Birches woven into East Ls IV Oak Stand (North of SE kitchen garden Z<=12.2!) ---
    { x: 26.8, z: -8.2, h: 14.5, r: 3.0 },
    { x: 33.4, z: -8.6, h: 13.2, r: 2.8 },
    { x: 39.4, z: -7.2, h: 14.8, r: 3.1 },
    { x: 27.6, z: 5.2, h: 13.8, r: 2.9 },
    { x: 35.4, z: 6.4, h: 12.6, r: 2.7 },
    { x: 41.5, z: -0.4, h: 13.4, r: 2.8 },
    { x: 29.2, z: 11.4, h: 11.8, r: 2.6 },
    { x: 36.2, z: 11.6, h: 12.0, r: 2.6 },
    // --- Surrounding context birches outside plot ---
    { x: -14.2, z: -8.5, h: 13.2, r: 2.8 },
    { x: -12.8, z: 2.5, h: 12.4, r: 2.6 },
    { x: 14.0, z: 34.0, h: 12.8, r: 2.7 },
  ];

  const oakTrunkMats = [];
  const oakFoliageMats = [];
  const oakFoliageColors = [];
  const oakPalette = [
    new THREE.Color(0x4a5e35),
    new THREE.Color(0x55693c),
    new THREE.Color(0x617544),
    new THREE.Color(0x435531),
    new THREE.Color(0x6c7f4b),
  ];

  for (const t of oakSpecs) {
    if (isInClearing(t.x, t.z)) continue;
    const trunkH = t.h * 0.48;
    const trunkR = 0.24 + (t.h - 13) * 0.018;
    dummy.position.set(t.x, Y0 + trunkH * 0.5, t.z);
    dummy.rotation.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
    dummy.scale.set(trunkR, trunkH, trunkR);
    dummy.updateMatrix();
    oakTrunkMats.push(dummy.matrix.clone());

    for (let b = 0; b < 2; b++) {
      const bang = b * Math.PI + rand() * 1.1;
      const bLen = t.h * 0.24;
      dummy.position.set(t.x + Math.cos(bang) * 0.75, Y0 + trunkH * 0.92 + bLen * 0.35, t.z + Math.sin(bang) * 0.75);
      dummy.rotation.set(Math.sin(bang) * 0.45, bang, -Math.cos(bang) * 0.45);
      dummy.scale.set(trunkR * 0.48, bLen, trunkR * 0.48);
      dummy.updateMatrix();
      oakTrunkMats.push(dummy.matrix.clone());
    }

    // Trimmed 0.80x in North belt Z<-8 so orange-brick Bi stays clearly visible from drone
    const rEff = t.z < -8 ? t.r * 0.80 : t.r;
    const crownBaseY = Y0 + trunkH + rEff * 0.35;
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + rand() * 0.6;
      const isTop = k === 0;
      const rad = isTop ? rEff * 0.78 : rEff * (0.56 + rand() * 0.22);
      const offR = isTop ? 0.25 : rEff * (0.42 + rand() * 0.22);
      const offY = isTop ? rEff * 0.52 : (rand() - 0.35) * rEff * 0.45;
      dummy.position.set(t.x + Math.cos(ang) * offR, crownBaseY + offY, t.z + Math.sin(ang) * offR);
      dummy.rotation.set(rand() * 1.5, rand() * 3.14, rand() * 1.5);
      dummy.scale.set(rad * (1.05 + rand() * 0.2), rad * (0.78 + rand() * 0.2), rad * (1.0 + rand() * 0.2));
      dummy.updateMatrix();
      oakFoliageMats.push(dummy.matrix.clone());
      oakFoliageColors.push(oakPalette[(rand() * oakPalette.length) | 0]);
    }
  }

  const birchTrunkMats = [];
  const birchFoliageMats = [];
  const birchFoliageColors = [];
  const birchPalette = [
    new THREE.Color(0x7d9452),
    new THREE.Color(0x8ba25d),
    new THREE.Color(0x6f8749),
    new THREE.Color(0x98ad67),
  ];

  for (const t of birchSpecs) {
    if (isInClearing(t.x, t.z)) continue;
    const trunkH = t.h * 0.58;
    const trunkR = 0.12 + (t.h - 11) * 0.01;
    dummy.position.set(t.x, Y0 + trunkH * 0.5, t.z);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    dummy.scale.set(trunkR, trunkH, trunkR);
    dummy.updateMatrix();
    birchTrunkMats.push(dummy.matrix.clone());

    const rEff = t.z < -8 ? t.r * 0.80 : t.r;
    const crownY = Y0 + trunkH + rEff * 0.2;
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + rand() * 0.8;
      const isTop = k === 0;
      const rad = isTop ? rEff * 0.72 : rEff * (0.50 + rand() * 0.20);
      const offR = isTop ? 0.15 : rEff * (0.36 + rand() * 0.20);
      const offY = isTop ? rEff * 0.65 : (rand() - 0.3) * rEff * 0.55;
      dummy.position.set(t.x + Math.cos(ang) * offR, crownY + offY, t.z + Math.sin(ang) * offR);
      dummy.rotation.set(rand() * 2, rand() * 3.14, rand() * 2);
      dummy.scale.set(rad * 0.95, rad * (1.05 + rand() * 0.25), rad * 0.95);
      dummy.updateMatrix();
      birchFoliageMats.push(dummy.matrix.clone());
      birchFoliageColors.push(birchPalette[(rand() * birchPalette.length) | 0]);
    }
  }

  // Perimeter Shrubs & Woodland Understory (strictly inside fence with >= rxz + 0.18 m clearance -> ZERO sidewalk overhang!)
  const shrubMats = [];
  const shrubColors = [];
  const shrubPalette = [
    new THREE.Color(0x56693e),
    new THREE.Color(0x697c4a),
    new THREE.Color(0x788854),
    new THREE.Color(0x4c5d37),
  ];

  for (let i = 0; i < 120; i++) {
    let sx, sz;
    if (i < 35) {
      const t = (i + 0.5) / 35;
      sx = -2.0 + t * 44.5;
      sz = -17.5 + t * 7.2 + (rand() - 0.5) * 1.2;
    } else if (i < 60) {
      const t = (i - 35 + 0.5) / 25;
      sx = 42.6 + (rand() - 0.5) * 0.8;
      sz = -10.5 + t * 23.0;
    } else {
      sx = 22.8 + rand() * 19.6;
      sz = -10.5 + rand() * 22.2;
    }
    const sr = 0.60 + rand() * 0.82;
    const scaleX = sr * (1.0 + rand() * 0.28);
    const scaleZ = sr * (1.0 + rand() * 0.28);
    const maxR = Math.max(scaleX, scaleZ);
    if (!pointInPolygon(sx, sz, PLOT_POLYGON) || isInClearing(sx, sz)) continue;
    if (minDistToPolygonEdges(sx, sz, PLOT_POLYGON) < maxR + 0.18) continue;
    // Keep all shrub canopies strictly outside the kids' playground pad (X=19.0..23.2, Z=4.0..9.2)
    if (sx - maxR < 23.35 && sx + maxR > 18.85 && sz - maxR < 9.35 && sz + maxR > 3.85) continue;

    dummy.position.set(sx, Y0 + sr * 0.42, sz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scaleX, sr * (0.68 + rand() * 0.25), scaleZ);
    dummy.updateMatrix();
    shrubMats.push(dummy.matrix.clone());
    shrubColors.push(shrubPalette[(rand() * shrubPalette.length) | 0]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.68, 1.0, 1.0, 7);
  const foliageGeo = new THREE.IcosahedronGeometry(1.0, 1);

  const oakTrunks = new THREE.InstancedMesh(trunkGeo, pMats.oakBark, oakTrunkMats.length);
  oakTrunkMats.forEach((m, i) => oakTrunks.setMatrixAt(i, m));
  oakTrunks.instanceMatrix.needsUpdate = true;
  oakTrunks.castShadow = false;
  oakTrunks.receiveShadow = true;
  oakTrunks.name = 'plot_oak_trunks';

  const oakCrowns = new THREE.InstancedMesh(foliageGeo, pMats.foliageWhite, oakFoliageMats.length);
  oakFoliageMats.forEach((m, i) => {
    oakCrowns.setMatrixAt(i, m);
    oakCrowns.setColorAt(i, oakFoliageColors[i]);
  });
  oakCrowns.instanceMatrix.needsUpdate = true;
  if (oakCrowns.instanceColor) oakCrowns.instanceColor.needsUpdate = true;
  oakCrowns.castShadow = false;
  oakCrowns.receiveShadow = true;
  oakCrowns.name = 'plot_oak_crowns';

  const birchTrunks = new THREE.InstancedMesh(trunkGeo, pMats.birchBark, birchTrunkMats.length);
  birchTrunkMats.forEach((m, i) => birchTrunks.setMatrixAt(i, m));
  birchTrunks.instanceMatrix.needsUpdate = true;
  birchTrunks.castShadow = false;
  birchTrunks.receiveShadow = true;
  birchTrunks.name = 'plot_birch_trunks';

  const birchCrowns = new THREE.InstancedMesh(foliageGeo, pMats.foliageWhite, birchFoliageMats.length);
  birchFoliageMats.forEach((m, i) => {
    birchCrowns.setMatrixAt(i, m);
    birchCrowns.setColorAt(i, birchFoliageColors[i]);
  });
  birchCrowns.instanceMatrix.needsUpdate = true;
  if (birchCrowns.instanceColor) birchCrowns.instanceColor.needsUpdate = true;
  birchCrowns.castShadow = false;
  birchCrowns.receiveShadow = true;
  birchCrowns.name = 'plot_birch_crowns';

  const shrubs = new THREE.InstancedMesh(foliageGeo, pMats.foliageWhite, shrubMats.length);
  shrubMats.forEach((m, i) => {
    shrubs.setMatrixAt(i, m);
    shrubs.setColorAt(i, shrubColors[i]);
  });
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  shrubs.castShadow = false;
  shrubs.receiveShadow = true;
  shrubs.name = 'plot_shrubs';

  group.add(oakTrunks, oakCrowns, birchTrunks, birchCrowns, shrubs);

  // =========================================================================
  // 5. SUPER-LIGHTWEIGHT NEIGHBORHOOD CONTEXT OUTSIDE PLOT (1:1 drone_zoom.png)
  // =========================================================================
  function addSimpleHouse(cx, cz, w, d, wallH, roofH, wallMat, roofMat, rotateRoof90 = false) {
    const hg = new THREE.Group();
    hg.position.set(cx, Y0, cz);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    body.position.y = wallH * 0.5;
    body.castShadow = false;
    body.receiveShadow = true;
    hg.add(body);

    const rw = rotateRoof90 ? d : w;
    const rd = rotateRoof90 ? w : d;
    const shape = new THREE.Shape();
    shape.moveTo(-rd * 0.52, 0);
    shape.lineTo(rd * 0.52, 0);
    shape.lineTo(0, roofH);
    shape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(shape, { depth: rw * 1.03, bevelEnabled: false });
    rGeo.translate(0, 0, -rw * 0.515);
    if (!rotateRoof90) {
      rGeo.rotateY(Math.PI / 2);
    }
    const roof = new THREE.Mesh(rGeo, roofMat);
    roof.position.y = wallH;
    roof.castShadow = false;
    roof.receiveShadow = true;
    hg.add(roof);
    group.add(hg);
  }

  // 1) West neighbor house 13C (red pitched roof, cream walls)
  addSimpleHouse(-18.0, 12.2, 11.5, 10.5, 4.4, 3.2, pMats.neighborWall, pMats.neighborRoofRed, false);
  // 2) North commercial brick building Bi (warm orange-brick walls + light blue-grey standing-seam roof)
  addSimpleHouse(10.0, -31.5, 31.0, 11.5, 5.2, 3.4, pMats.neighborBrick, pMats.neighborRoofGrey, false);
  // 3) East townhouses across ul. Sąsiedzka (cream plaster + terracotta-red roofs)
  addSimpleHouse(61.5, 8.5, 11.0, 27.0, 5.6, 2.8, pMats.neighborWall, pMats.neighborRoofRed, true);
  addSimpleHouse(60.5, -18.5, 10.5, 18.0, 5.6, 2.8, pMats.neighborWall, pMats.neighborRoofRed, true);

  return {
    group,
    plotBounds: PLOT_BOUNDS,
    plotPolygon: PLOT_POLYGON,
    setVisible(visible) {
      group.visible = Boolean(visible);
    },
  };
}

import * as THREE from 'three';
import { LEVELS } from '../../data/blueprint.js';

// ---------------------------------------------------------------------------
// Geometry & Fixture Helpers
// ---------------------------------------------------------------------------

function setShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

// Module-level registry mapping tiled/terrazzo materials -> world meters per 1.0 UV unit
const tiledBoxMats = new WeakMap();

// World-space proportional Box UV remapper (prevents texture stretching on narrow edges/cheeks
// and aligns grout seams seamlessly across adjacent wall panels using true world coordinates)
function applyBoxUVs(geom, tileSize = 1.2, cx = 0, cy = 0, cz = 0) {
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

function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const geom = new THREE.BoxGeometry(w, h, d);
  const tileSize = tiledBoxMats.get(mat);
  if (tileSize) {
    applyBoxUVs(geom, tileSize, x, y, z);
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  setShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

function addBoxBounds(parent, x0, x1, y0, y1, z0, z1, mat, cast = true, receive = true) {
  const w = Math.abs(x1 - x0);
  const h = Math.abs(y1 - y0);
  const d = Math.abs(z1 - z0);
  if (w < 1e-4 || h < 1e-4 || d < 1e-4) return null;
  return addBox(parent, w, h, d, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, mat, cast, receive);
}

function addCylinder(parent, rt, rb, h, segs, x, y, z, mat, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  mesh.position.set(x, y, z);
  setShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

// Create an arched rectangular THREE.Shape (width w along X, height h along Y)
// archMode: 'none' (rectangle), 'full' (semicircle top), 'topLeft', 'topRight', 'both' (top corners with radius r)
function createArchedShape(w, h, r, archMode = 'both') {
  const s = new THREE.Shape();
  const maxR = (archMode === 'topLeft' || archMode === 'topRight') ? w : w * 0.5;
  const rr = Math.min(r, maxR, h);
  s.moveTo(0, 0);
  s.lineTo(w, 0);
  if (archMode === 'none') {
    s.lineTo(w, h);
    s.lineTo(0, h);
  } else if (archMode === 'full') {
    const rad = w * 0.5;
    s.lineTo(w, h - rad);
    s.absarc(w * 0.5, h - rad, rad, 0, Math.PI, false);
  } else if (archMode === 'topLeft') {
    s.lineTo(w, h);
    if (rr < w - 1e-4) s.lineTo(rr, h);
    s.absarc(rr, h - rr, rr, Math.PI * 0.5, Math.PI, false);
  } else if (archMode === 'topRight') {
    s.lineTo(w, h - rr);
    s.absarc(w - rr, h - rr, rr, 0, Math.PI * 0.5, false);
    if (rr < w - 1e-4) s.lineTo(0, h);
  } else {
    s.lineTo(w, h - rr);
    s.absarc(w - rr, h - rr, rr, 0, Math.PI * 0.5, false);
    s.lineTo(rr, h);
    s.absarc(rr, h - rr, rr, Math.PI * 0.5, Math.PI, false);
  }
  s.lineTo(0, 0);
  s.closePath();
  return s;
}

// Compute inner arch top Y coordinate at horizontal offset x inside a framed panel
function getPanelInnerTopY(x, w, h, archMode, archR, inset) {
  const yMax = h - inset;
  if (archMode === 'none') return yMax;
  if (archMode === 'full') {
    const cx = w * 0.5;
    const cy = h - w * 0.5;
    const innerR = Math.max(0.01, w * 0.5 - inset);
    const dx = x - cx;
    return cy + Math.sqrt(Math.max(0, innerR * innerR - dx * dx));
  }
  const maxR = (archMode === 'topLeft' || archMode === 'topRight') ? w : w * 0.5;
  const rr = Math.min(archR, maxR, h);
  const innerR = Math.max(0.01, rr - inset);
  if (archMode === 'topLeft' && x < rr) {
    const dx = rr - x;
    return (h - rr) + Math.sqrt(Math.max(0, innerR * innerR - dx * dx));
  }
  if (archMode === 'topRight' && x > w - rr) {
    const dx = x - (w - rr);
    return (h - rr) + Math.sqrt(Math.max(0, innerR * innerR - dx * dx));
  }
  if (archMode === 'both') {
    if (x < rr) {
      const dx = rr - x;
      return (h - rr) + Math.sqrt(Math.max(0, innerR * innerR - dx * dx));
    }
    if (x > w - rr) {
      const dx = x - (w - rr);
      return (h - rr) + Math.sqrt(Math.max(0, innerR * innerR - dx * dx));
    }
  }
  return yMax;
}

const SHARED_FLUTE_RIB_GEO = new THREE.CylinderGeometry(1, 1, 1, 8);

// Slim arched fluted-glass panel with optional perimeter brushed-nickel frame & crisp bump-mapped transmissive flutes
// Local origin at (0, 0, 0) bottom-left, extends +X (0..w), +Y (0..h), centered on Z=0
function buildArchedGlassPanel(w, h, archMode, archR, glassMat, frameMat, opts = {}) {
  const g = new THREE.Group();
  const frameless = opts.frameless ?? false;
  const glassThickness = 0.008;
  const frameDepth = opts.frameDepth ?? 0.014;
  const frameWidth = frameless ? 0.002 : (opts.frameWidth ?? 0.012);

  // Glass body with proportional UVs so transmissive flutedGlass bumpMap renders clear vertical reeds (no milky opaque ribs!)
  const pad = frameless ? 0.0 : 0.004;
  const shape = createArchedShape(w - pad * 2, h - pad * 2, Math.max(0.02, archR - pad), archMode);
  const glassGeo = new THREE.ExtrudeGeometry(shape, {
    depth: glassThickness,
    bevelEnabled: false,
    curveSegments: 28,
  });
  const uvAttr = glassGeo.attributes.uv;
  const posAttr = glassGeo.attributes.position;
  if (uvAttr && posAttr) {
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, posAttr.getX(i) / 0.36, posAttr.getY(i) / 0.36);
    }
    uvAttr.needsUpdate = true;
  }
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.set(pad, pad, -glassThickness * 0.5);
  glassMesh.castShadow = false;
  glassMesh.receiveShadow = false;
  g.add(glassMesh);
  g.userData.glassMesh = glassMesh;

  // Perimeter slim brushed-nickel frame built with outer shape minus inner hole (omitted for frameless folding leaves)
  if (!frameless) {
    const outerShape = createArchedShape(w, h, archR, archMode);
    const innerShape = createArchedShape(w - frameWidth * 2, h - frameWidth * 2, Math.max(0.01, archR - frameWidth), archMode);
    const holePts = innerShape.getPoints(36).map((p) => new THREE.Vector2(p.x + frameWidth, p.y + frameWidth));
    const hole = new THREE.Path(holePts);
    outerShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: frameDepth,
      bevelEnabled: false,
      curveSegments: 28,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.set(0, 0, -frameDepth * 0.5);
    setShadows(frameMesh, true, true);
    g.add(frameMesh);
  }

  return g;
}

// White Geberit AquaClean wall remote with tiny subtle light-grey round button dots
function buildGeberitRemote(parent, x, y, z, facingDir, mats, dotMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rotMap = { '+z': 0, '+x': Math.PI * 0.5, '-z': Math.PI, '-x': -Math.PI * 0.5 };
  g.rotation.y = rotMap[facingDir] ?? 0;
  // Crisp white remote housing protruding +Z by 12 mm
  addBox(g, 0.058, 0.114, 0.012, 0, 0, 0.006, mats.whiteMdf, false, true);
  // Subtle light-grey round tactile button dots (center main dot + 4 tiny surrounding dots)
  const dots = [
    [0, 0.014, 0.0075],
    [-0.014, 0.014, 0.0036],
    [0.014, 0.014, 0.0036],
    [0, 0.032, 0.0036],
    [0, -0.004, 0.0036],
    [-0.012, -0.028, 0.0034],
    [0.012, -0.028, 0.0034],
  ];
  for (const [dx, dy, dr] of dots) {
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 0.002, 12), dotMat);
    dot.rotation.x = Math.PI * 0.5;
    dot.position.set(dx, dy, 0.0125);
    g.add(dot);
  }
  parent.add(g);
  return g;
}

// Omnires YOSEMITE slim handheld shower wand with angled Ø10 cm flat round disc spray head
function buildYosemiteHandShower(parent, x, y, z, rotX, rotZ, mats, faceMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rotX, 0, rotZ);
  // Slim ergonomic handle
  addCylinder(g, 0.010, 0.0085, 0.135, 14, 0, -0.015, 0, mats.brushedNickel);
  // Subtle curved neck into flat Ø10 cm spray head disc
  addCylinder(g, 0.011, 0.010, 0.032, 12, 0, 0.062, 0.005, mats.brushedNickel);
  const head = new THREE.Group();
  head.position.set(0, 0.108, 0.014);
  head.rotation.x = Math.PI * 0.42; // angled slightly outward into shower
  addCylinder(head, 0.050, 0.048, 0.014, 24, 0, 0, 0, mats.brushedNickel);
  addCylinder(head, 0.043, 0.043, 0.002, 24, 0, 0.0075, 0, faceMat, false, false);
  g.add(head);
  parent.add(g);
  return g;
}

// Sculpted wall-hung modern Geberit AquaClean ceramic WC
// Origin at wall attachment point (x, yFloor, z); facingDir is the direction the bowl projects
function buildWallHungWC(parent, x, yFloor, z, facingDir, mats) {
  const wc = new THREE.Group();
  wc.position.set(x, yFloor, z);
  const rotMap = { '+z': 0, '+x': Math.PI * 0.5, '-z': Math.PI, '-x': -Math.PI * 0.5 };
  wc.rotation.y = rotMap[facingDir] ?? 0;

  // Build facing +Z (wall at z=0, projects to z=+0.54)
  // Rear wall shroud / mounting block
  addBox(wc, 0.35, 0.30, 0.16, 0, 0.27, 0.08, mats.ceramicWhite);

  // Tapered ceramic bowl underside
  const underGeo = new THREE.CylinderGeometry(0.175, 0.11, 0.24, 24);
  underGeo.scale(1.0, 1.0, 1.38);
  const under = new THREE.Mesh(underGeo, mats.ceramicWhite);
  under.position.set(0, 0.25, 0.29);
  setShadows(under, true, true);
  wc.add(under);

  // Upper rim collar
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.176, 0.07, 24);
  rimGeo.scale(1.0, 1.0, 1.44);
  const rim = new THREE.Mesh(rimGeo, mats.ceramicWhite);
  rim.position.set(0, 0.365, 0.285); // rim top = 40 cm
  setShadows(rim, true, true);
  wc.add(rim);

  // Rear AquaClean smooth rectangular neck connecting rim to wall
  addBox(wc, 0.355, 0.08, 0.22, 0, 0.365, 0.11, mats.ceramicWhite);

  // Subtle dark shadow groove between bowl and lid
  const grooveGeo = new THREE.CylinderGeometry(0.172, 0.172, 0.012, 24);
  grooveGeo.scale(1.0, 1.0, 1.40);
  const groove = new THREE.Mesh(grooveGeo, mats.matteBlack);
  groove.position.set(0, 0.406, 0.285);
  wc.add(groove);

  // Slim closed AquaClean soft-close lid
  const lidGeo = new THREE.CylinderGeometry(0.176, 0.179, 0.028, 24);
  lidGeo.scale(1.0, 1.0, 1.42);
  const lid = new THREE.Mesh(lidGeo, mats.ceramicWhite);
  lid.position.set(0, 0.416, 0.285); // lid top = 43 cm
  setShadows(lid, true, true);
  wc.add(lid);
  addBox(wc, 0.352, 0.028, 0.19, 0, 0.416, 0.095, mats.ceramicWhite);

  // Chrome AquaClean rear accent bar
  addBox(wc, 0.24, 0.014, 0.012, 0, 0.423, 0.02, mats.brushedNickel, false, true);

  parent.add(wc);
  return wc;
}

// Exposed brushed-nickel thermostatic rain shower column
// Origin at wall face (x, yFloor, z); facingDir is outward into shower
function buildShowerColumn(parent, x, yFloor, z, facingDir, mats, rainHeadH = 2.20) {
  const g = new THREE.Group();
  g.position.set(x, yFloor, z);
  const rotMap = { '+z': 0, '+x': Math.PI * 0.5, '-z': Math.PI, '-x': -Math.PI * 0.5 };
  g.rotation.y = rotMap[facingDir] ?? 0;

  // Thermostatic bar mixer at Y = 1.05
  const mixerY = 1.10; // 110 cm per WOD-KAN sheets 15/16
  // Two wall rosettes + unions
  for (const sx of [-0.075, 0.075]) {
    const ros = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 16), mats.brushedNickel);
    ros.rotation.x = Math.PI * 0.5;
    ros.position.set(sx, mixerY, 0.007);
    setShadows(ros, true, true);
    g.add(ros);

    const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 12), mats.brushedNickel);
    conn.rotation.x = Math.PI * 0.5;
    conn.position.set(sx, mixerY, 0.036);
    g.add(conn);
  }
  // Horizontal mixer bar
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.26, 20), mats.brushedNickel);
  bar.rotation.z = Math.PI * 0.5;
  bar.position.set(0, mixerY, 0.068);
  setShadows(bar, true, true);
  g.add(bar);

  // Vertical riser pipe up to rainHeadH + 0.10
  const topY = rainHeadH + 0.10;
  const riserH = topY - mixerY;
  addCylinder(g, 0.011, 0.011, riserH, 14, 0, mixerY + riserH * 0.5, 0.068, mats.brushedNickel);

  // Upper wall bracket
  const brk = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.07, 12), mats.brushedNickel);
  brk.rotation.x = Math.PI * 0.5;
  brk.position.set(0, topY - 0.14, 0.035);
  g.add(brk);

  // Horizontal overhead shower arm projecting +Z (0.36 m)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 14), mats.brushedNickel);
  arm.rotation.x = Math.PI * 0.5;
  arm.position.set(0, topY, 0.068 + 0.18);
  setShadows(arm, true, true);
  g.add(arm);

  // Drop stem + slim round rainhead at rainHeadH
  addCylinder(g, 0.010, 0.010, 0.10, 12, 0, rainHeadH + 0.05, 0.42, mats.brushedNickel);
  addCylinder(g, 0.125, 0.125, 0.014, 28, 0, rainHeadH, 0.42, mats.brushedNickel);

  // Hand shower slider bracket + Omnires YOSEMITE slim handle & Ø10 cm flat round disc spray head
  addBox(g, 0.036, 0.048, 0.052, 0.03, 1.48, 0.085, mats.brushedNickel);
  buildYosemiteHandShower(g, 0.052, 1.52, 0.11, 0.22, 0, mats, mats.whiteMdf);

  // Curved flexible hose loop from bottom of mixer to wand
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, mixerY - 0.02, 0.068),
    new THREE.Vector3(0.11, mixerY - 0.34, 0.09),
    new THREE.Vector3(0.13, mixerY - 0.05, 0.11),
    new THREE.Vector3(0.055, 1.44, 0.095),
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.007, 8, false), mats.brushedNickel);
  setShadows(hose, true, false);
  g.add(hose);

  parent.add(g);
  return g;
}

// Omnires Y brushed-nickel single-lever basin faucet (sleek centered horizontal top lever flush on cylindrical body)
function buildFaucet(parent, x, yBase, z, facingDir, tall, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);
  const rotMap = { '+z': 0, '+x': Math.PI * 0.5, '-z': Math.PI, '-x': -Math.PI * 0.5 };
  g.rotation.y = rotMap[facingDir] ?? 0;

  const h = tall ? 0.27 : 0.15;
  const spoutLen = tall ? 0.15 : 0.12;
  // Base escutcheon + cylindrical body
  addCylinder(g, 0.024, 0.026, 0.012, 16, 0, 0.006, 0, mats.brushedNickel);
  addCylinder(g, 0.018, 0.019, h, 18, 0, h * 0.5, 0, mats.brushedNickel);

  // Angled spout pointing +Z
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0115, spoutLen, 14), mats.brushedNickel);
  spout.rotation.x = Math.PI * 0.5 - 0.16;
  spout.position.set(0, h - 0.020, spoutLen * 0.48);
  setShadows(spout, true, true);
  g.add(spout);

  // Aerator tip
  addCylinder(g, 0.0105, 0.0105, 0.016, 12, 0, h - 0.034, spoutLen - 0.008, mats.brushedNickel);

  // Centered sleek horizontal rounded top lever (Omnires Y: x = 0, y = h + 0.010 flush on cylindrical cap)
  addCylinder(g, 0.0182, 0.0182, 0.016, 18, 0, h + 0.008, 0, mats.brushedNickel);
  const leverPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0052, 0.068, 12), mats.brushedNickel);
  leverPin.rotation.x = Math.PI * 0.5;
  leverPin.position.set(0, h + 0.010, 0.036);
  setShadows(leverPin, true, false);
  g.add(leverPin);
  const leverTip = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 10, 8), mats.brushedNickel);
  leverTip.position.set(0, h + 0.010, 0.070);
  g.add(leverTip);

  parent.add(g);
  return g;
}

// Linear brushed-nickel floor drain
function buildLinearDrain(parent, x, y, z, length, alongAxis, mats) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (alongAxis === 'z') g.rotation.y = Math.PI * 0.5;
  // Dark recessed channel
  addBox(g, length, 0.003, 0.068, 0, 0.0015, 0, mats.stainlessDark, false, true);
  // Brushed-nickel center cover plate
  addBox(g, length - 0.014, 0.004, 0.050, 0, 0.0025, 0, mats.brushedNickel, false, true);
  parent.add(g);
  return g;
}

// Rolled towel cylinder
function buildRolledTowel(parent, x, y, z, length, radius, axis, mat) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16), mat);
  mesh.position.set(x, y, z);
  if (axis === 'x') mesh.rotation.z = Math.PI * 0.5;
  else if (axis === 'z') mesh.rotation.x = Math.PI * 0.5;
  setShadows(mesh, true, true);
  parent.add(mesh);
  return mesh;
}

// Wall-mounted brushed-nickel toilet paper holder with roll
function buildTPHolder(parent, x, y, z, facingDir, mats) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rotMap = { '+z': 0, '+x': Math.PI * 0.5, '-z': Math.PI, '-x': -Math.PI * 0.5 };
  g.rotation.y = rotMap[facingDir] ?? 0;

  addBox(g, 0.036, 0.036, 0.012, -0.06, 0, 0.006, mats.brushedNickel, false, true);
  addBox(g, 0.012, 0.012, 0.085, -0.06, 0, 0.045, mats.brushedNickel, true, false);
  addBox(g, 0.145, 0.012, 0.012, 0.01, 0, 0.085, mats.brushedNickel, true, false);

  // Paper roll
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.105, 16), mats.whiteMdf);
  roll.rotation.z = Math.PI * 0.5;
  roll.position.set(0.01, -0.015, 0.085);
  setShadows(roll, true, true);
  g.add(roll);

  parent.add(g);
  return g;
}

// Small decorative amenity bottles (amber/sage/white)
function buildAmenityBottles(parent, x, y, z, mats, amberMat) {
  addCylinder(parent, 0.026, 0.028, 0.13, 14, x, y + 0.065, z, amberMat);
  addCylinder(parent, 0.007, 0.007, 0.032, 10, x, y + 0.146, z, mats.matteBlack);
  addCylinder(parent, 0.022, 0.024, 0.105, 14, x + 0.058, y + 0.0525, z + 0.012, mats.ceramicSage);
  addCylinder(parent, 0.006, 0.006, 0.025, 10, x + 0.058, y + 0.118, z + 0.012, mats.brushedNickel);
}

// ---------------------------------------------------------------------------
// 1. ŁAZIENKA PARTER (X = 2.42..3.96, Z = 5.47..8.15, Y = 0..2.80)
// ---------------------------------------------------------------------------
function buildParterBathroom(mats, interactives, extraMats) {
  const group = new THREE.Group();
  group.name = 'lazienka_parter';

  const X0 = 2.42, X1 = 3.96;
  const Z0 = 5.47, Z1 = 8.15;
  const Y0 = LEVELS.PARTER_FFL;   // 0.00
  const Y1 = LEVELS.PARTER_CEIL;  // 2.80
  const WAIN_H = 1.20;
  const TRIM_TOP = WAIN_H + 0.02; // Torello profile 2.0 cm
  const T = 0.012; // tile cladding thickness
  const B = 0.020; // bullnose trim thickness

  // --- Wall Cladding (Terrazzo wainscoting 0..1.20 + Glossy Olive bullnose 1.20..1.225 + Masia Olive 1.225..2.80) ---
  // West wall (X = 2.42, full Z = 5.47..8.15)
  addBoxBounds(group, X0, X0 + T, Y0, WAIN_H, Z0, Z1, mats.terrazzoGround, false, true);
  addBoxBounds(group, X0, X0 + B, WAIN_H, TRIM_TOP, Z0, Z1, extraMats.glossyOliveBullnose, false, true);
  addBoxBounds(group, X0, X0 + T, TRIM_TOP, Y1, Z0, Z1, mats.tileMasiaOlive, false, true);

  // North wall (Z = 5.47), respecting door X = 2.51..3.41, Y = 0..2.10
  // Left of door: X = 2.42..2.51
  addBoxBounds(group, X0, 2.51, Y0, WAIN_H, Z0, Z0 + T, mats.terrazzoGround, false, true);
  addBoxBounds(group, X0, 2.51, WAIN_H, TRIM_TOP, Z0, Z0 + B, extraMats.glossyOliveBullnose, false, true);
  addBoxBounds(group, X0, 2.51, TRIM_TOP, Y1, Z0, Z0 + T, mats.tileMasiaOlive, false, true);
  // Right of door: X = 3.41..3.96
  addBoxBounds(group, 3.41, X1, Y0, WAIN_H, Z0, Z0 + T, mats.terrazzoGround, false, true);
  addBoxBounds(group, 3.41, X1, WAIN_H, TRIM_TOP, Z0, Z0 + B, extraMats.glossyOliveBullnose, false, true);
  addBoxBounds(group, 3.41, X1, TRIM_TOP, Y1, Z0, Z0 + T, mats.tileMasiaOlive, false, true);
  // Door lintel: X = 2.51..3.41, Y = 2.10..2.80
  addBoxBounds(group, 2.51, 3.41, 2.10, Y1, Z0, Z0 + T, mats.tileMasiaOlive, false, true);

  // South wall (Z = 8.15), respecting window X = 2.42..3.02, Y = 0..2.50
  // East of window: X = 3.02..3.96
  addBoxBounds(group, 3.02, X1, Y0, WAIN_H, Z1 - T, Z1, mats.terrazzoGround, false, true);
  addBoxBounds(group, 3.02, X1, WAIN_H, TRIM_TOP, Z1 - B, Z1, extraMats.glossyOliveBullnose, false, true);
  addBoxBounds(group, 3.02, X1, TRIM_TOP, Y1, Z1 - T, Z1, mats.tileMasiaOlive, false, true);
  // Window lintel: X = 2.42..3.02, Y = 2.50..2.80
  addBoxBounds(group, X0, 3.02, 2.50, Y1, Z1 - T, Z1, mats.tileMasiaOlive, false, true);

  // East wall (X = 3.96) — Vanity zone Z = 5.47..6.33 (full wall flush at 3.96)
  addBoxBounds(group, X1 - T, X1, Y0, WAIN_H, Z0, 6.33, mats.terrazzoGround, false, true);
  addBoxBounds(group, X1 - B, X1, WAIN_H, TRIM_TOP, Z0, 6.33, extraMats.glossyOliveBullnose, false, true);
  addBoxBounds(group, X1 - T, X1, TRIM_TOP, Y1, Z0, 6.33, mats.tileMasiaOlive, false, true);

  // --- East Wet Wall: 1) Floating Medium Smoked-Oak Vanity (81 × 48 cm, Z = 5.482..6.292, Y = 0.44..0.73 + 2 cm countertop 0.73..0.75) ---
  // Arkusz 47 (P09): rectangular body (NO R9 rounded right corner): 2 cm North blenda + 58 cm front + 21 cm South flat blenda hiding recessed TP holder.
  // Top front (Y = 0.58..0.73, 15 cm) = FIXED blenda with ready-made handle (NOT openable);
  // Bottom front (Y = 0.44..0.58, 14 cm) = interactive push-to-open tip-on drawer (shallow behind siphon!).
  const smokedOak = mats.mediumSmokedOak || mats.darkOak;
  const vanX1 = X1 - T;          // 3.948 (flush to East tile face)
  const vanX0 = vanX1 - 0.48;    // 3.468 (48 cm depth)
  const vanZ0 = Z0 + T;          // 5.482 (flush to North tile face)
  const vanZ1 = vanZ0 + 0.81;    // 6.292 (81 cm width)
  const vanY0 = 0.44;
  const vanYMid = 0.58;
  const vanY1 = 0.73;
  const topY1 = 0.75;            // 2 cm countertop -> basin 15 cm tall -> rim at exact 0.90 m!
  const bayZ0 = vanZ0 + 0.02;    // 5.502 (after 2 cm North blenda)
  const bayZ1 = bayZ0 + 0.58;    // 6.082 (58 cm front bay; 6.082..6.292 = 21 cm South flat blenda)
  const frontSpanZ = bayZ1 - bayZ0; // 0.58 m

  // 2 cm North smoked-oak blenda (Z = 5.482..5.502, full rectangular depth)
  addBoxBounds(group, vanX0, vanX1, vanY0, vanY1, vanZ0, bayZ0, smokedOak);

  // Hollow rectangular carcass behind 58 cm front bay (neutral/white laminate interior)
  addBoxBounds(group, vanX1 - 0.020, vanX1, vanY0, vanY1, bayZ0, bayZ1, extraMats.lightLaminate);
  addBoxBounds(group, vanX0 + 0.022, vanX1, vanY0, vanY0 + 0.020, bayZ0, bayZ1, smokedOak);
  addBoxBounds(group, vanX0 + 0.022, vanX1, vanY1 - 0.020, vanY1, bayZ0, bayZ1, extraMats.lightLaminate);
  addBoxBounds(group, vanX0 + 0.022, vanX1, vanY0, vanY1, bayZ1, bayZ1 + 0.020, extraMats.lightLaminate);
  // Subtle chrome bottle trap / siphon pipe behind shallow lower drawer
  const basinCx = 3.70;
  const basinCz = (bayZ0 + bayZ1) * 0.5; // 5.792
  addCylinder(group, 0.022, 0.022, 0.21, 12, basinCx, 0.625, basinCz, mats.brushedNickel, false, false);
  addCylinder(group, 0.026, 0.026, 0.07, 12, basinCx, 0.515, basinCz, mats.brushedNickel, false, false);
  const siphonOut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, vanX1 - basinCx, 10), mats.brushedNickel);
  siphonOut.rotation.z = Math.PI * 0.5;
  siphonOut.position.set((basinCx + vanX1) * 0.5, 0.53, basinCz);
  group.add(siphonOut);

  // 21 cm South flat rectangular blenda housing recessed TP holder (Z = 6.082..6.292)
  // South cheek TP slot (WIDOK b-b): 11 × 9 cm positioned 16 cm from front (3.628..3.738) / 21 cm from East wall (3.738..3.948)
  const tpX0 = vanX0 + 0.16; // 3.628
  const tpX1 = tpX0 + 0.11;  // 3.738 (21 cm from East wall 3.948!)
  const tpY0 = 0.61;
  const tpY1 = 0.70;         // 9 cm tall
  const tpBackZ = vanZ1 - 0.15;
  // Flat rectangular smoked-oak front face of 21 cm South blenda
  addBoxBounds(group, vanX0, vanX0 + 0.022, vanY0, vanY1, bayZ1, vanZ1, smokedOak);
  // Top, bottom, and rear carcass panels of 21 cm South section
  addBoxBounds(group, vanX0 + 0.022, vanX1, vanY0, vanY0 + 0.020, bayZ1, vanZ1 - 0.020, smokedOak);
  addBoxBounds(group, vanX0 + 0.022, vanX1, vanY1 - 0.020, vanY1, bayZ1, vanZ1 - 0.020, smokedOak);
  addBoxBounds(group, vanX1 - 0.020, vanX1, vanY0, vanY1, bayZ1, vanZ1 - 0.020, smokedOak);
  // South outer smoked-oak cheek framed cleanly around 11 × 9 cm TP cutout
  addBoxBounds(group, vanX0, vanX1, vanY0, tpY0, vanZ1 - 0.020, vanZ1, smokedOak);
  addBoxBounds(group, vanX0, vanX1, tpY1, vanY1, vanZ1 - 0.020, vanZ1, smokedOak);
  addBoxBounds(group, vanX0, tpX0, tpY0, tpY1, vanZ1 - 0.020, vanZ1, smokedOak);
  addBoxBounds(group, tpX1, vanX1, tpY0, tpY1, vanZ1 - 0.020, vanZ1, smokedOak);
  // Recessed interior TP holder box & paper roll visible through 11 × 9 cm slot
  addBoxBounds(group, tpX0 - 0.014, tpX1 + 0.014, tpY0 - 0.014, tpY1 + 0.014, tpBackZ, tpBackZ + 0.016, mats.darkOak, false, true);
  addBoxBounds(group, tpX0 - 0.014, tpX0, tpY0, tpY1, tpBackZ, vanZ1 - 0.020, mats.darkOak, false, true);
  addBoxBounds(group, tpX1, tpX1 + 0.014, tpY0, tpY1, tpBackZ, vanZ1 - 0.020, mats.darkOak, false, true);
  addBoxBounds(group, tpX0, tpX1, tpY0 - 0.014, tpY0, tpBackZ, vanZ1 - 0.020, mats.darkOak, false, true);
  addBoxBounds(group, tpX0, tpX1, tpY1, tpY1 + 0.014, tpBackZ, vanZ1 - 0.020, mats.darkOak, false, true);
  const hiddenRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.095, 14), mats.whiteMdf);
  hiddenRoll.rotation.z = Math.PI * 0.5;
  hiddenRoll.position.set((tpX0 + tpX1) * 0.5, (tpY0 + tpY1) * 0.5, vanZ1 - 0.075);
  group.add(hiddenRoll);
  addBoxBounds(group, tpX0 + 0.010, tpX1 - 0.010, tpY0 + 0.018, tpY0 + 0.036, vanZ1 - 0.070, vanZ1 + 0.002, mats.whiteMdf, false, true);
  addBoxBounds(group, tpX0 + 0.010, tpX1 - 0.010, tpY0 - 0.045, tpY0 + 0.022, vanZ1 - 0.002, vanZ1 + 0.003, mats.whiteMdf, false, true);

  // FIXED UPPER smoked-oak blenda (Y = 0.58..0.73, 15 cm, Z = 5.502..6.082) with ready-made MARBELO 04 Nikiel handle (NOT openable!)
  addBoxBounds(group, vanX0, vanX0 + 0.022, vanYMid + 0.002, vanY1 - 0.002, bayZ0 + 0.002, bayZ1 - 0.002, smokedOak);
  const mPullLen = 0.357;
  const mPullCz = basinCz; // 5.792
  const mPullY = (vanYMid + vanY1) * 0.5; // 0.655
  const mRod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, mPullLen, 16), mats.brushedNickel);
  mRod.rotation.x = Math.PI * 0.5;
  mRod.position.set(vanX0 - 0.024, mPullY, mPullCz);
  group.add(mRod);
  for (const dz of [-mPullLen * 0.5 + 0.022, mPullLen * 0.5 - 0.022]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 12), mats.brushedNickel);
    post.rotation.z = Math.PI * 0.5;
    post.position.set(vanX0 - 0.012, mPullY, mPullCz + dz);
    group.add(post);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0115, 0.005, 16), mats.brushedNickel);
    disc.rotation.z = Math.PI * 0.5;
    disc.position.set(vanX0 - 0.0025, mPullY, mPullCz + dz);
    group.add(disc);
  }

  // Interactive LOWER push-to-open tip-on smoked-oak drawer (Y = 0.44..0.58, 14 cm, Z = 5.502..6.082; shallow box clearing siphon!)
  const parterDrawerBase = new THREE.Group();
  parterDrawerBase.position.set(vanX0, vanY0, bayZ0);
  group.add(parterDrawerBase);

  const parterDrawer = new THREE.Group();
  parterDrawerBase.add(parterDrawer);
  const lowDrwH = vanYMid - vanY0; // 0.14 m
  addBoxBounds(parterDrawer, 0.0, 0.022, 0.002, lowDrwH - 0.002, 0.002, frontSpanZ - 0.002, smokedOak);
  // Shallow laminate drawer box (24 cm behind front -> clears bottle trap / siphon!)
  const shallowD = 0.26;
  addBoxBounds(parterDrawer, 0.022, shallowD, 0.012, 0.024, 0.020, frontSpanZ - 0.020, extraMats.lightLaminate);
  addBoxBounds(parterDrawer, 0.022, shallowD, 0.024, 0.112, 0.020, 0.036, extraMats.lightLaminate);
  addBoxBounds(parterDrawer, 0.022, shallowD, 0.024, 0.112, frontSpanZ - 0.036, frontSpanZ - 0.020, extraMats.lightLaminate);
  addBoxBounds(parterDrawer, shallowD - 0.016, shallowD, 0.024, 0.112, 0.020, frontSpanZ - 0.020, extraMats.lightLaminate);
  buildRolledTowel(parterDrawer, 0.14, 0.058, 0.16, 0.18, 0.034, 'x', mats.creamBoucle);
  buildRolledTowel(parterDrawer, 0.14, 0.058, 0.26, 0.18, 0.034, 'x', mats.creamBoucle);
  addBox(parterDrawer, 0.12, 0.048, 0.15, 0.14, 0.048, 0.44, mats.sageMdf);

  interactives.registerOpenable({
    id: 'bath_parter_vanity_drawer',
    label: 'Dolna szuflada tip-on szafki umywalkowej (Parter)',
    type: 'slideX',
    object: parterDrawer,
    closedVal: 0,
    openVal: -0.24,
  });

  // Rectangular 2 cm terrazzo countertop (81 × 48 cm, Y = 0.73..0.75) flush to North & East tiles
  addBoxBounds(group, vanX0, vanX1, vanY1, topY1, vanZ0, vanZ1, mats.terrazzoGround);

  // Wavy Matte Sage Open Towel Shelf beneath vanity (Arkusz 47 PÓŁKA RZUT: Y = 0.20..0.24, 4 cm thick, max 81 × 48 cm)
  // R15 rounded NW front corner at North wall, 4 front waves, and South side curving back smoothly to 22 cm flush with Geberit wall (X = 3.740)!
  const shelfW = 0.48; // X = 3.468..3.948
  const shelfD = 0.81; // Z = 5.482..6.292
  const shelfR = 0.15; // R15 NW front corner
  const geberitLocalX = 3.740 - vanX0; // 0.272 -> X = 3.740 flush with Geberit wall!
  const wavyShelfShape = new THREE.Shape();
  wavyShelfShape.moveTo(shelfW, 0);               // NE corner (East wall, North wall)
  wavyShelfShape.lineTo(shelfR, 0);               // Straight along North wall to R15 tangent
  wavyShelfShape.absarc(shelfR, -shelfR, shelfR, Math.PI * 0.5, Math.PI, false); // R15 NW corner -> (0, -0.15)
  const waveStartY = -shelfR;                     // -0.15
  const waveEndY = -0.63;                         // 48 cm wavy front zone (4 smooth waves)
  const shelfSteps = 64;
  for (let i = 1; i <= shelfSteps; i++) {
    const t = i / shelfSteps;
    const vy = waveStartY + t * (waveEndY - waveStartY);
    // 4 smooth front waves (peak-to-peak ~4.4 cm, tangent at start t=0 where 1-cos(0)=0)
    const ux = 0.022 * (1 - Math.cos(t * Math.PI * 8)) + 0.025 * Math.pow(t, 2);
    wavyShelfShape.lineTo(ux, vy);
  }
  // Smooth S-curve on South side curving back from wavy front to X = 3.740 (22 cm from East wall, flush with Geberit!)
  wavyShelfShape.bezierCurveTo(
    0.04, -0.71,
    geberitLocalX - 0.05, -0.76,
    geberitLocalX, -shelfD
  );
  wavyShelfShape.lineTo(shelfW, -shelfD);
  wavyShelfShape.closePath();

  const wavyShelfGeo = new THREE.ExtrudeGeometry(wavyShelfShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 24,
  });
  const wavyShelf = new THREE.Mesh(wavyShelfGeo, mats.sageMdf);
  wavyShelf.rotation.x = -Math.PI * 0.5;
  wavyShelf.position.set(vanX0, 0.202, vanZ0); // exact Y = 0.200..0.240 (4 cm thick!)
  setShadows(wavyShelf, true, true);
  group.add(wavyShelf);

  // 3 stacked folded grey-beige towels resting on wavy sage shelf (Y = 0.24)
  for (let ti = 0; ti < 3; ti++) {
    const ty = 0.261 + ti * 0.044;
    const tw = 0.26 - ti * 0.008;
    const td = 0.32 - ti * 0.010;
    addBox(group, tw, 0.042, td, 3.74, ty, 5.82, extraMats.towelGreyBeige, true, true);
    const foldEdge = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, td, 12), extraMats.towelGreyBeige);
    foldEdge.rotation.x = Math.PI * 0.5;
    foldEdge.position.set(3.74 - tw * 0.5, ty, 5.82);
    setShadows(foldEdge, false, true);
    group.add(foldEdge);
  }

  // White oval vessel basin (55 × 36 × 15 cm) centered over 58 cm front (X = 3.70, Z = 5.792, Y = 0.75..0.90 -> rim at exact 0.90 m!)
  const basinPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.245, 0.048),
    new THREE.Vector2(0.275, 0.146),
    new THREE.Vector2(0.262, 0.150),
    new THREE.Vector2(0.232, 0.058),
    new THREE.Vector2(0.14, 0.019),
    new THREE.Vector2(0.0, 0.017),
  ];
  const ovalBasinGeo = new THREE.LatheGeometry(basinPts, 36);
  ovalBasinGeo.scale(0.18 / 0.275, 1.0, 1.0); // 36 cm along X, 55 cm along Z
  const ovalBasin = new THREE.Mesh(ovalBasinGeo, mats.ceramicWhite);
  ovalBasin.position.set(basinCx, topY1, basinCz);
  setShadows(ovalBasin, true, true);
  group.add(ovalBasin);
  addCylinder(group, 0.022, 0.022, 0.006, 16, basinCx, topY1 + 0.018, basinCz, mats.brushedNickel, false, true);

  // Tall brushed-nickel mixer faucet at North-East corner angled into oval basin (seated on Y = 0.75)
  const parterFaucet = buildFaucet(group, 3.84, topY1, 5.58, '+z', true, mats);
  parterFaucet.rotation.y = -0.52;

  // Countertop decor at South-East corner (Z = 6.18, X = 3.84, seated on Y = 0.75)
  addCylinder(group, 0.026, 0.032, 0.105, 16, 3.84, topY1 + 0.0525, 6.18, mats.matteBlack, false, true);
  addCylinder(group, 0.012, 0.014, 0.024, 12, 3.84, topY1 + 0.115, 6.18, mats.matteBlack, false, false);
  const reedAngles = [
    [0.08, 0.05], [-0.07, 0.08], [0.02, -0.09], [-0.09, -0.04], [0.11, -0.02],
  ];
  for (const [rx, rz] of reedAngles) {
    const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.22, 6), mats.darkOak);
    reed.position.set(3.84 + rx * 0.12, topY1 + 0.18, 6.18 + rz * 0.12);
    reed.rotation.set(rz * 1.4, 0, -rx * 1.4);
    group.add(reed);
  }
  addCylinder(group, 0.028, 0.026, 0.072, 16, 3.85, topY1 + 0.036, 6.095, mats.ceramicSage, false, true);
  addCylinder(group, 0.029, 0.029, 0.014, 16, 3.85, topY1 + 0.078, 6.095, mats.darkOak, false, false);

  // Full-Height Frameless Wavy LED Mirror (DETAL 8: 60 × 158 cm, Y = 1.22..2.80, wave amplitude 3 cm, ~10 waves)
  // Mounted on a 4 cm thick backing podbudowa (X = 3.908..3.948) recessed 7.5 cm from wavy edge + perimeter warm LED strip!
  const mirW = 0.60;
  const mirH = 1.58; // Y = 1.22..2.80
  const mirY0 = 1.22;
  const mirBackThick = 0.040; // 4 cm podbudowa
  const mirBackX0 = vanX1 - mirBackThick; // 3.908
  // Recessed 4 cm backing podbudowa (recessed 7.5 cm from 60 cm wavy edge -> 52.5 cm wide, 5 cm from top/bottom)
  addBoxBounds(group, mirBackX0, vanX1, mirY0 + 0.05, mirY0 + mirH - 0.05, vanZ0, vanZ0 + mirW - 0.075, extraMats.lightLaminate, true, true);
  // Warm LED strip tucked along recessed right/top/bottom edges of 4 cm podbudowa
  addBoxBounds(group, mirBackX0 + 0.008, mirBackX0 + 0.018, mirY0 + 0.06, mirY0 + mirH - 0.06, vanZ0 + mirW - 0.075, vanZ0 + mirW - 0.065, extraMats.warmLed, false, false);
  addBoxBounds(group, mirBackX0 + 0.008, mirBackX0 + 0.018, mirY0 + mirH - 0.05, mirY0 + mirH - 0.04, vanZ0 + 0.02, vanZ0 + mirW - 0.075, extraMats.warmLed, false, false);
  addBoxBounds(group, mirBackX0 + 0.008, mirBackX0 + 0.018, mirY0 + 0.04, mirY0 + 0.05, vanZ0 + 0.02, vanZ0 + mirW - 0.075, extraMats.warmLed, false, false);

  const wavyMirShape = new THREE.Shape();
  wavyMirShape.moveTo(0, 0);
  wavyMirShape.lineTo(mirW - 0.015, 0);
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const vy = t * mirH;
    // 10 waves along 158 cm height, peak-to-peak 3 cm (57..60 cm)
    const ux = (mirW - 0.015) + Math.sin(t * Math.PI * 20) * 0.015;
    wavyMirShape.lineTo(ux, vy);
  }
  wavyMirShape.lineTo(0, mirH);
  wavyMirShape.lineTo(0, 0);
  wavyMirShape.closePath();

  const wavyMirGeo = new THREE.ExtrudeGeometry(wavyMirShape, {
    depth: 0.005,
    bevelEnabled: false,
  });
  const wavyMir = new THREE.Mesh(wavyMirGeo, mats.mirror);
  wavyMir.rotation.y = -Math.PI * 0.5;
  // Extrude +Z maps to -X -> spans X = 3.903..3.908 right on front face of 4 cm podbudowa!
  wavyMir.position.set(mirBackX0, mirY0, vanZ0);
  setShadows(wavyMir, false, false);
  group.add(wavyMir);

  // --- East Wet Wall: 2) WC Zone (Z = 6.33..7.25) ---
  const wetX = 3.74; // 22 cm deep G-K cistern box (X = 3.740..3.960)
  // G-K cistern box clad in terrazzo (Y = 0..1.20, front face exact X = 3.740)
  addBoxBounds(group, wetX, X1, Y0, WAIN_H, 6.33, 7.25, mats.terrazzoGround);
  // DETAL 6: ONLY the 2 cm half-round Equipe Masia Olive Torello bullnose protrudes past X = 3.740 (to X = 3.720, Y = 1.20..1.22)!
  addBoxBounds(group, wetX, X1, WAIN_H, TRIM_TOP, 6.33, 7.25, extraMats.glossyOliveBullnose, false, true);
  {
    const torello = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.92, 16, 1, false, 0, Math.PI), extraMats.glossyOliveBullnose);
    torello.rotation.x = Math.PI * 0.5;
    torello.rotation.z = Math.PI; // curved nose points -X
    torello.scale.set(2.0, 1.0, 1.0); // protrudes exact 2 cm from 3.740 to 3.720!
    torello.position.set(wetX, 1.21, (6.33 + 7.25) * 0.5);
    setShadows(torello, false, true);
    group.add(torello);
  }

  // Ultra-flush hairline terrazzo-inlaid dual-circle flush plate at Z = 6.79, Y = 1.00 (lazienkaparter1/2)
  addBoxBounds(group, wetX - 0.0025, wetX, 0.928, 1.072, 6.674, 6.906, mats.brushedNickel, false, true);
  addBoxBounds(group, wetX - 0.0035, wetX - 0.001, 0.931, 1.069, 6.677, 6.903, mats.terrazzoGround, false, true);
  // Hairline flush dual circular flush rings (large + small) with terrazzo centers
  const btnL = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.002, 24), mats.brushedNickel);
  btnL.rotation.z = Math.PI * 0.5;
  btnL.position.set(wetX - 0.0042, 1.00, 6.75);
  group.add(btnL);
  const btnLIn = new THREE.Mesh(new THREE.CylinderGeometry(0.0285, 0.0285, 0.0024, 24), mats.terrazzoGround);
  btnLIn.rotation.z = Math.PI * 0.5;
  btnLIn.position.set(wetX - 0.0045, 1.00, 6.75);
  group.add(btnLIn);

  const btnS = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.002, 24), mats.brushedNickel);
  btnS.rotation.z = Math.PI * 0.5;
  btnS.position.set(wetX - 0.0042, 1.00, 6.84);
  group.add(btnS);
  const btnSIn = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.0024, 24), mats.terrazzoGround);
  btnSIn.rotation.z = Math.PI * 0.5;
  btnSIn.position.set(wetX - 0.0045, 1.00, 6.84);
  group.add(btnSIn);

  // Wall-hung white Geberit AquaClean WC
  buildWallHungWC(group, wetX, Y0, 6.79, '-x', mats);

  // White wall-mounted Geberit AquaClean remote control left of WC (lazienkaparter1.jpg) with subtle grey dot buttons
  buildGeberitRemote(group, wetX, 1.00, 6.47, '-x', mats, extraMats.remoteDotGrey);

  // Above WC (Y = 1.22..2.80, Z = 6.33..7.25): DETAL 5 & red DETAL 6
  // Front face 100% FLUSH with terrazzo tiles at X = 3.740 (doors X = 3.740..3.760, carcass recessed at X = 3.760..3.960!)
  // Width split: 2 cm visible green MDF cheek + 44 cm L door + 44 cm R door + 2 cm visible green MDF cheek = 92 cm!
  const cabZ0 = 6.33;
  const cabZ1 = 7.25;
  const cabY0 = 1.22;
  const cabY1 = Y1;
  const doorThick = 0.020;
  const cabFrontX = wetX;               // 3.740 (100% flush with terrazzo tile!)
  const cabCarcassX0 = wetX + doorThick; // 3.760 (carcass recessed behind doors!)
  const cheekW = 0.020;                 // 2 cm visible outer green MDF cheeks

  // Outer 2 cm visible sage-green MDF cheeks flush at X = 3.740
  addBoxBounds(group, cabFrontX, X1, cabY0, cabY1, cabZ0, cabZ0 + cheekW, mats.sageMdf);
  addBoxBounds(group, cabFrontX, X1, cabY0, cabY1, cabZ1 - cheekW, cabZ1, mats.sageMdf);

  // Inner carcass shell in neutral/white laminate (WIDOK A-A KORPUS: 2 + 2 | 84 | 2 + 2 = 92 cm)
  const inZ0 = cabZ0 + cheekW;          // 6.35
  const inZ1 = cabZ1 - cheekW;          // 7.23
  addBoxBounds(group, X1 - 0.018, X1, cabY0, cabY1, inZ0, inZ1, extraMats.lightLaminate);
  addBoxBounds(group, cabCarcassX0, X1, cabY0, cabY0 + 0.020, inZ0, inZ1, extraMats.lightLaminate);
  addBoxBounds(group, cabCarcassX0, X1, cabY1 - 0.020, cabY1, inZ0, inZ1, extraMats.lightLaminate);
  addBoxBounds(group, cabCarcassX0, X1, cabY0 + 0.020, cabY1 - 0.020, inZ0, inZ0 + 0.020, extraMats.lightLaminate);
  addBoxBounds(group, cabCarcassX0, X1, cabY0 + 0.020, cabY1 - 0.020, inZ1 - 0.020, inZ1, extraMats.lightLaminate);
  // 4 inner laminate shelves -> 5 equal ~29 cm bays (1.24..1.532..1.844..2.156..2.468..2.780)
  for (const sy of [1.532, 1.844, 2.156, 2.468]) {
    addBoxBounds(group, cabCarcassX0 + 0.008, X1 - 0.018, sy, sy + 0.020, inZ0 + 0.020, inZ1 - 0.020, extraMats.lightLaminate);
  }
  // Interior towels & supplies resting cleanly on new shelf heights
  buildRolledTowel(group, 3.85, 1.588, 6.58, 0.14, 0.036, 'x', mats.creamBoucle);
  buildRolledTowel(group, 3.85, 1.588, 6.67, 0.14, 0.036, 'x', mats.creamBoucle);
  addBox(group, 0.13, 0.12, 0.22, 3.86, 1.924, 6.94, mats.greigeMdf);

  // Helper: handleless tip-on sage-green arched cabinet door leaf facing -X, sitting in local X = 0.0..0.020 (flush at X = 3.740!)
  // DETAL 5: 6 cm frame margins, ~32 fine flutes (10 mm pitch), castShadow = false on flutes
  function buildArchedFlutedSageDoor(doorW, doorH, dirZ) {
    const leaf = new THREE.Group();
    const zMin = dirZ > 0 ? 0.002 : -doorW + 0.002;
    const zMax = dirZ > 0 ? doorW - 0.002 : -0.002;
    const slabW = zMax - zMin; // ~0.436 m
    const slabH = doorH - 0.006;
    const zMid = (zMin + zMax) * 0.5;

    // Rear solid sage door slab (local X = +0.008..+0.020)
    addBoxBounds(leaf, 0.008, 0.020, 0.003, doorH - 0.003, zMin, zMax, mats.sageMdf);

    // Flush outer sage face slab (local X = 0.000..+0.008) with 6 cm frame margins (DETAL 5)
    const marginZ = 0.060;
    const marginY = 0.060;
    const panelW = slabW - marginZ * 2; // ~0.316 m
    const panelH = slabH - marginY * 2; // ~1.454 m
    const archR = panelW * 0.5;

    const faceShape = new THREE.Shape();
    faceShape.moveTo(0, 0);
    faceShape.lineTo(slabW, 0);
    faceShape.lineTo(slabW, slabH);
    faceShape.lineTo(0, slabH);
    faceShape.closePath();

    const innerArch = createArchedShape(panelW, panelH, archR, 'full');
    const hPts = innerArch.getPoints(32).map((p) => new THREE.Vector2(p.x + marginZ, p.y + marginY));
    faceShape.holes.push(new THREE.Path(hPts));

    const faceGeo = new THREE.ExtrudeGeometry(faceShape, { depth: 0.008, bevelEnabled: false, curveSegments: 24 });
    const faceMesh = new THREE.Mesh(faceGeo, mats.sageMdf);
    faceMesh.rotation.y = -Math.PI * 0.5;
    // Extrude +Z maps to -X -> placed at X = +0.008 so outer face sits at exact local X = 0.000 (world X = 3.740!)
    faceMesh.position.set(0.008, 0.003, zMin);
    setShadows(faceMesh, true, true);
    leaf.add(faceMesh);

    // Darker recessed backing plane inside arch so 10 mm flutes read crisply
    const recessBack = new THREE.Mesh(new THREE.ShapeGeometry(innerArch, 28), extraMats.fluteRecessDark);
    recessBack.rotation.y = -Math.PI * 0.5;
    recessBack.position.set(0.0074, 0.003 + marginY, zMid - panelW * 0.5);
    leaf.add(recessBack);

    // 32 fine flutes (10 mm pitch, DETAL 5), castShadow = false
    const numFlutes = 32;
    const fluteStep = panelW / numFlutes; // ~0.0099 m (10 mm pitch!)
    const fluteR = fluteStep * 0.44;
    for (let i = 0; i < numFlutes; i++) {
      const fz = zMid - panelW * 0.5 + (i + 0.5) * fluteStep;
      const distFromCenter = Math.abs(fz - zMid);
      const archTopOffset = Math.sqrt(Math.max(0, archR * archR - distFromCenter * distFromCenter));
      const fBot = 0.003 + marginY + 0.002;
      const fTop = 0.003 + marginY + (panelH - archR) + archTopOffset - 0.002;
      const fluteH = Math.max(0.03, fTop - fBot);
      const cyl = new THREE.Mesh(SHARED_FLUTE_RIB_GEO, mats.sageMdf);
      cyl.scale.set(fluteR * 0.72, fluteH, fluteR);
      // Crests sit cleanly flush behind local X = 0.000 plane
      cyl.position.set(0.0052, fBot + fluteH * 0.5, fz);
      setShadows(cyl, false, true);
      leaf.add(cyl);
    }

    return leaf;
  }

  const doorH = cabY1 - cabY0;
  const doorW = 0.44; // exact 44 cm per door (2 + 44 + 44 + 2 = 92 cm)

  // Left (North) interactive door hinged at X = 3.740, Z = 6.35 (inner edge of 2 cm North cheek)
  const parterCabL = new THREE.Group();
  parterCabL.position.set(cabFrontX, cabY0, inZ0);
  parterCabL.add(buildArchedFlutedSageDoor(doorW, doorH, +1));
  group.add(parterCabL);
  interactives.registerOpenable({
    id: 'bath_parter_wc_cab_l',
    label: 'Szafka nad WC — skrzydło lewe (Parter)',
    type: 'hingeY',
    object: parterCabL,
    closedVal: 0,
    openVal: -Math.PI * 0.52,
  });

  // Right (South) interactive door hinged at X = 3.740, Z = 7.23 (inner edge of 2 cm South cheek)
  const parterCabR = new THREE.Group();
  parterCabR.position.set(cabFrontX, cabY0, inZ1);
  parterCabR.add(buildArchedFlutedSageDoor(doorW, doorH, -1));
  group.add(parterCabR);
  interactives.registerOpenable({
    id: 'bath_parter_wc_cab_r',
    label: 'Szafka nad WC — skrzydło prawe (Parter)',
    type: 'hingeY',
    object: parterCabR,
    closedVal: 0,
    openVal: Math.PI * 0.48,
  });

  // --- Walk-in Shower (Z = 7.25..8.15, X = 2.62..3.96) ---
  // East shower wet wall furred to X = 3.74 (aligned with WC cistern box)
  // Shower column swapped to Z = 7.65; recessed terrazzo niche moved South (Z = 7.85..8.12, Y = 0.86..1.18) strictly BELOW unbroken Y = 1.20..1.225 glossy olive bullnose!
  const shZ0 = 7.25;
  const shZ1 = Z1;
  const nicheZ0 = 7.93; // 20 cm wide niche, 2 cm from South wall (71 + 20 + 2 = 93 cm per sheet 07 DETAL)
  const nicheZ1 = 8.13;
  const nicheY0 = 0.80; // h = 80..120 cm (40 cm tall) per sheet 07
  const nicheY1 = 1.19;
  const nicheBackX = 3.88; // 14 cm deep recess

  // Lower terrazzo shower wet wall around recessed South niche (strictly below Y = 1.20)
  addBoxBounds(group, wetX, X1, Y0, nicheY0, shZ0, shZ1, mats.terrazzoGround);
  addBoxBounds(group, wetX, X1, nicheY0, WAIN_H, shZ0, nicheZ0, mats.terrazzoGround);
  addBoxBounds(group, wetX, X1, nicheY0, WAIN_H, nicheZ1, shZ1, mats.terrazzoGround);
  addBoxBounds(group, wetX, X1, nicheY1, WAIN_H, nicheZ0, nicheZ1, mats.terrazzoGround);
  // Continuous UNBROKEN glossy olive bullnose trim across full shower wall (Y = 1.20..1.225)
  addBoxBounds(group, wetX - 0.004, wetX + 0.018, WAIN_H, TRIM_TOP, shZ0, shZ1, extraMats.glossyOliveBullnose, false, true);
  // Continuous UNBROKEN upper Masia olive tiles above bullnose (Y = 1.225..2.80)
  addBoxBounds(group, wetX, X1, TRIM_TOP, Y1, shZ0, shZ1, mats.tileMasiaOlive);

  // Recessed terrazzo cosmetic niche lining (back, bottom, top, sides)
  addBoxBounds(group, nicheBackX, X1, nicheY0, nicheY1, nicheZ0, nicheZ1, mats.terrazzoGround, false, true);
  addBoxBounds(group, wetX, nicheBackX, nicheY0, nicheY0 + 0.014, nicheZ0, nicheZ1, mats.terrazzoGround, false, true);
  addBoxBounds(group, wetX, nicheBackX, nicheY1 - 0.014, nicheY1, nicheZ0, nicheZ1, mats.terrazzoGround, false, true);
  addBoxBounds(group, wetX, nicheBackX, nicheY0, nicheY1, nicheZ0, nicheZ0 + 0.012, mats.terrazzoGround, false, true);
  addBoxBounds(group, wetX, nicheBackX, nicheY0, nicheY1, nicheZ1 - 0.012, nicheZ1, mats.terrazzoGround, false, true);
  // Bottles in South shower niche
  buildAmenityBottles(group, 3.80, nicheY0 + 0.014, 8.03, mats, extraMats.amberGlass);

  // Curbless terrazzo floor linear drain (80 cm)
  // Linear drain 80 cm along X, centered in shower axis (X = 3.08, 47 cm from South wall -> Z = 7.68) per WOD-KAN sheet 15
  buildLinearDrain(group, 3.08, Y0, 7.68, 0.80, 'x', mats);

  // Exposed brushed-nickel thermostatic shower column swapped to Z = 7.65 (rainhead at Y = 2.20)
  buildShowerColumn(group, wetX, Y0, 7.65, '-x', mats, 2.20);

  // Stepped Two-Panel Arched Fluted-Glass Shower Screen along Z = 7.25 (NO overhead stabilizer bar; stepped 2.25 m fixed / 1.88 m hinged, dense flutes)
  const fixedScreenH = 2.25;
  const deflectorScreenH = 1.88;
  const parterScreenOpts = { ribPitch: 0.014, ribRadius: 0.0055, frameWidth: 0.012, frameDepth: 0.014 };
  // 1) Tall fixed arched panel (X = 3.04..3.74, width 0.70 m, height 2.25 m)
  const fixedPanel = buildArchedGlassPanel(0.70, fixedScreenH, 'full', 0.35, mats.flutedGlass, mats.brushedNickel, parterScreenOpts);
  fixedPanel.position.set(3.04, Y0, 7.25);
  group.add(fixedPanel);

  // 2) Interactive stepped hinged arched deflector return panel (width 0.34 m, height 1.88 m, hinged at X = 3.04, Z = 7.25, clean slim perimeter frame)
  const deflectorPivot = new THREE.Group();
  deflectorPivot.position.set(3.04, Y0, 7.25);
  const deflectorPanel = buildArchedGlassPanel(0.34, deflectorScreenH, 'full', 0.17, mats.flutedGlass, mats.brushedNickel, parterScreenOpts);
  // Shift panel so it runs from local x = 0 to x = -0.34 (extending West to X = 2.70)
  deflectorPanel.position.set(-0.34, 0, 0);
  deflectorPivot.add(deflectorPanel);
  group.add(deflectorPivot);

  interactives.registerOpenable({
    id: 'bath_parter_shower_deflector',
    label: 'Ruchoma ścianka prysznicowa (Parter)',
    type: 'hingeY',
    object: deflectorPivot,
    closedVal: 0,
    openVal: Math.PI * 0.48, // swings -X into +Z (inside shower zone)
  });

  return group;
}

// ---------------------------------------------------------------------------
// 2. ŁAZIENKA DZIECI (X = 3.50..5.30, Z = 5.47..8.15, Y = 3.15..5.75)
// ---------------------------------------------------------------------------
function buildKidsBathroom(mats, interactives, extraMats) {
  const group = new THREE.Group();
  group.name = 'lazienka_dzieci';

  const X0 = 3.50, X1 = 5.30;
  const Z0 = 5.47, Z1 = 8.15;
  const Y0 = LEVELS.PIETRO_FFL;   // 3.15
  const Y1 = LEVELS.PIETRO_CEIL;  // 5.75
  const WIN_SILL = LEVELS.PIETRO_WIN_SILL; // 4.00
  const WIN_HEAD = LEVELS.PIETRO_WIN_HEAD; // 5.50
  const T = 0.012;

  // --- Wall Cladding ---
  // 1) Tub surround: vertical elongated pill tiles with sage-green grout (mats.tilePillWhite), full height 3.15..5.75
  // South wall (Z = 8.15), skipping twin windows X = 3.65..4.25 & X = 4.60..5.20, Y = 4.00..5.50
  addBoxBounds(group, X0, X1, Y0, WIN_SILL, Z1 - T, Z1, mats.tilePillWhite, false, true);
  addBoxBounds(group, X0, X1, WIN_HEAD, Y1, Z1 - T, Z1, mats.tilePillWhite, false, true);
  addBoxBounds(group, X0, 3.65, WIN_SILL, WIN_HEAD, Z1 - T, Z1, mats.tilePillWhite, false, true);
  addBoxBounds(group, 4.25, 4.60, WIN_SILL, WIN_HEAD, Z1 - T, Z1, mats.tilePillWhite, false, true);
  addBoxBounds(group, 5.20, X1, WIN_SILL, WIN_HEAD, Z1 - T, Z1, mats.tilePillWhite, false, true);
  // West wall: painted strip Z = 7.29..7.45, tiles only Z = 7.45..8.15 (tub zone)
  addBoxBounds(group, X0, X0 + T, Y0, Y1, 7.29, 7.45, mats.wallGreyBeigeBath, false, true);
  addBoxBounds(group, X0, X0 + T, Y0, Y1, 7.45, Z1, mats.tilePillWhite, false, true);
  // East wall south end (tub head + filler splash zone Z = 7.45..8.15, continuous solid pill tiles — zero masonry cutout!)
  addBoxBounds(group, X1 - T, X1, Y0, Y1, 7.45, Z1, mats.tilePillWhite, false, true);

  // 2) Vanity backsplash (X = 3.50, Z = 5.92..6.84): multicolor terrazzo 30 cm right atop countertop (Y = 3.93..4.23)
  addBoxBounds(group, X0, X0 + T, 3.93, 4.23, 5.92, 6.84, mats.terrazzoKids, false, true);
  // Thin wall backing strictly behind flush silver mirror (Y = 4.23..5.75) — NO painted green inverted-U arch!
  addBoxBounds(group, X0, X0 + 0.004, 4.23, Y1, 5.92, 6.84, mats.wallWhite, false, true);

  // 3) Other upper walls: warm grey-beige bathroom paint (mats.wallGreyBeigeBath) + 10 cm terrazzo North skirting
  // North wall (Z = 5.47), respecting door EXACTLY at X = 4.10..5.00, Y = 3.15..5.25
  addBoxBounds(group, X0, 4.10, Y0, Y1, Z0, Z0 + T, mats.wallGreyBeigeBath, false, true);
  addBoxBounds(group, 5.00, X1, Y0, Y1, Z0, Z0 + T, mats.wallGreyBeigeBath, false, true);
  addBoxBounds(group, 4.10, 5.00, 5.25, Y1, Z0, Z0 + T, mats.wallGreyBeigeBath, false, true);
  // 10 cm multicolor terrazzo North skirting starting at X = 3.75 (25 cm deep North tower!) to door architrave 4.07 & 5.03..5.15
  addBoxBounds(group, 3.75, 4.07, Y0, Y0 + 0.10, Z0 + T, Z0 + T + 0.010, mats.terrazzoKids, false, true);
  addBoxBounds(group, 5.03, 5.15, Y0, Y0 + 0.10, Z0 + T, Z0 + T + 0.010, mats.terrazzoKids, false, true);

  // --- West Vanity Alcove (Z = 5.47..7.29, width 182 cm = 45 + 92 + 45 cm) ---
  // Arkusz 48 (P10): Side towers are 25 cm deep (X = 3.50..3.75); middle vanity is 45 cm deep (X = 3.50..3.95), projecting 20 cm forward with R20 curves!
  const towerX1 = 3.75; // 25 cm deep tall side towers
  const alcX1 = 3.95;   // 45 cm deep middle vanity
  const kidsOak = mats.mediumSmokedOak || mats.darkOak;

  // Helper: 25 cm deep tall side tower with full 240 cm interactive door (Y = 3.35..5.75, NO top fascia blenda!),
  // 2 cm outer visible cheek + 43 cm door on BOTH towers, 5 inner laminate shelves (6×38 cm bays),
  // and single open R41 flute running vertically 2 cm from inner mirror edge & curving R41 over the top toward the mirror!
  function buildGreigeTower(zStart, zEnd, hingeAtNorth, id, label) {
    const toeH = 0.20;           // continuous recessed green plinth Y = 3.15..3.35
    const doorBotY = Y0 + toeH;  // 3.35
    const h = Y1 - doorBotY;     // full 240 cm to ceiling (Y = 3.35..5.75)!
    const cheekW = 0.020;        // 2 cm outer visible cheek on BOTH towers
    const zDoor0 = hingeAtNorth ? zStart + cheekW : zStart;
    const zDoor1 = hingeAtNorth ? zEnd : zEnd - cheekW;
    const w = zDoor1 - zDoor0;   // exact 43 cm (0.43 m)

    // Outer 2 cm visible dove-greige cheek (full 25 cm depth, Y = 3.35..5.75)
    if (hingeAtNorth) {
      addBoxBounds(group, X0, towerX1, doorBotY, Y1, zStart, zStart + cheekW, extraMats.kidsDoveGreige);
    } else {
      addBoxBounds(group, X0, towerX1, doorBotY, Y1, zEnd - cheekW, zEnd, extraMats.kidsDoveGreige);
    }

    // Inner carcass (X = 3.50..3.73, recessed behind 2 cm door, light laminate interior)
    const carX1 = towerX1 - 0.020; // 3.73
    addBoxBounds(group, X0, carX1, doorBotY, doorBotY + 0.020, zDoor0, zDoor1, extraMats.lightLaminate);
    addBoxBounds(group, X0, carX1, Y1 - 0.020, Y1, zDoor0, zDoor1, extraMats.lightLaminate);
    addBoxBounds(group, X0, carX1, doorBotY + 0.020, Y1 - 0.020, zDoor0, zDoor0 + 0.020, extraMats.lightLaminate);
    addBoxBounds(group, X0, carX1, doorBotY + 0.020, Y1 - 0.020, zDoor1 - 0.020, zDoor1, extraMats.lightLaminate);
    addBoxBounds(group, X0, X0 + 0.018, doorBotY, Y1, zDoor0, zDoor1, extraMats.lightLaminate);
    // Visible inner dove-greige cheek facing mirror (25 cm deep, behind door edge)
    const innerMirrorZ0 = hingeAtNorth ? zDoor1 - 0.018 : zDoor0;
    const innerMirrorZ1 = hingeAtNorth ? zDoor1 : zDoor0 + 0.018;
    addBoxBounds(group, X0, carX1, doorBotY, Y1, innerMirrorZ0, innerMirrorZ1, extraMats.kidsDoveGreige);

    // 5 inner shelves -> 6 equal ~38 cm bays
    for (const sy of [3.747, 4.143, 4.540, 4.937, 5.333]) {
      addBoxBounds(group, X0 + 0.018, carX1 - 0.008, sy, sy + 0.020, zDoor0 + 0.020, zDoor1 - 0.020, extraMats.lightLaminate);
    }
    buildRolledTowel(group, 3.62, 4.198, (zDoor0 + zDoor1) * 0.5, 0.16, 0.036, 'x', mats.creamBoucle);

    // Handleless interactive full-height 240 cm door pivoted at OUTER front face X = towerX1 (3.75)
    const pivot = new THREE.Group();
    pivot.position.set(towerX1, doorBotY, hingeAtNorth ? zDoor0 : zDoor1);
    group.add(pivot);

    const dirZ = hingeAtNorth ? +1 : -1;
    const zMin = dirZ > 0 ? 0.002 : -w + 0.002;
    const zMax = dirZ > 0 ? w - 0.002 : -0.002;

    addBoxBounds(pivot, -0.020, 0.0, 0.003, h - 0.003, zMin, zMax, extraMats.kidsDoveGreige);

    // Single open R41 flute groove (8 mm wide) running vertically 2 cm from inner mirror edge
    // and curving R41 over the top toward the mirror (meeting top-outer corner smoothly!)
    const gHalf = 0.004;
    const rCenter = 0.41;
    const yArcCenter = h - rCenter - 0.004;
    const grooveShape = new THREE.Shape();
    if (hingeAtNorth) {
      // rotation.y = +PI/2 maps shape +x -> -Z; placed at z = +w so shape x = 0 is mirror edge (z = +0.43), x = 0.43 is outer North edge (z = 0)
      const xLine = 0.02;
      const cx = xLine + rCenter; // 0.43 (top-outer corner)
      grooveShape.moveTo(xLine - gHalf, 0.005);
      grooveShape.lineTo(xLine + gHalf, 0.005);
      grooveShape.lineTo(xLine + gHalf, yArcCenter);
      grooveShape.absarc(cx, yArcCenter, rCenter - gHalf, Math.PI, Math.PI * 0.5, true);
      grooveShape.lineTo(cx, yArcCenter + rCenter + gHalf);
      grooveShape.absarc(cx, yArcCenter, rCenter + gHalf, Math.PI * 0.5, Math.PI, false);
      grooveShape.lineTo(xLine - gHalf, 0.005);
      grooveShape.closePath();
    } else {
      // rotation.y = +PI/2 maps shape +x -> -Z; placed at z = 0 so shape x = 0 is outer South edge (z = 0), x = 0.43 is mirror edge (z = -0.43)
      const xLine = w - 0.02; // 0.41
      const cx = xLine - rCenter; // 0.0 (top-outer corner)
      grooveShape.moveTo(xLine + gHalf, 0.005);
      grooveShape.lineTo(xLine - gHalf, 0.005);
      grooveShape.lineTo(xLine - gHalf, yArcCenter);
      grooveShape.absarc(cx, yArcCenter, rCenter - gHalf, 0, Math.PI * 0.5, false);
      grooveShape.lineTo(cx, yArcCenter + rCenter + gHalf);
      grooveShape.absarc(cx, yArcCenter, rCenter + gHalf, Math.PI * 0.5, 0, true);
      grooveShape.lineTo(xLine + gHalf, 0.005);
      grooveShape.closePath();
    }
    const grooveGeo = new THREE.ExtrudeGeometry(grooveShape, { depth: 0.002, bevelEnabled: false, curveSegments: 28 });
    const grooveMesh = new THREE.Mesh(grooveGeo, extraMats.kidsGrooveShadow);
    grooveMesh.rotation.y = Math.PI * 0.5;
    grooveMesh.position.set(-0.0005, 0, hingeAtNorth ? w : 0);
    setShadows(grooveMesh, false, false);
    pivot.add(grooveMesh);

    interactives.registerOpenable({
      id,
      label,
      type: 'hingeY',
      object: pivot,
      closedVal: 0,
      openVal: hingeAtNorth ? 1.38 : -1.38,
    });
  }

  buildGreigeTower(5.47, 5.92, true, 'bath_kids_tower_n', 'Słupek szafy północny (Łazienka Dzieci)');
  buildGreigeTower(6.84, 7.29, false, 'bath_kids_tower_s', 'Słupek szafy południowy (Łazienka Dzieci)');

  // Continuous 20 cm green/sage-putty plinth (Y = 3.15..3.35):
  // Recessed 5 cm under 25 cm towers (X = 3.50..3.70, Z = 5.47..6.07 & 6.69..7.29 = 60 cm each)
  // and 10 cm under 45 cm middle vanity (X = 3.50..3.85) housing interactive 62 cm toy drawer (Z = 6.07..6.69)!
  addBoxBounds(group, X0, 3.70, Y0, Y0 + 0.20, 5.47, 6.07, extraMats.kidsSagePutty);
  addBoxBounds(group, X0, 3.70, Y0, Y0 + 0.20, 6.69, 7.29, extraMats.kidsSagePutty);

  // Center floating smoked-oak 2-drawer vanity (92 × 45 cm, Z = 5.92..6.84, Y = 3.35..3.91)
  // Projects 20 cm forward of 25 cm side towers with exact R20 (0.20 m) corner radius!
  const kvZ0 = 5.92, kvZ1 = 6.84;
  const kvD = kvZ1 - kvZ0; // 0.92 m
  const kvCornerR = 0.20;  // exact R20 corner radius
  const kvWrapDepth = 0.205;
  addBoxBounds(group, X0, alcX1 - kvWrapDepth - 0.005, 3.35, 3.91, kvZ0, kvZ0 + 0.02, kidsOak);
  addBoxBounds(group, X0, alcX1 - kvWrapDepth - 0.005, 3.35, 3.91, kvZ1 - 0.02, kvZ1, kidsOak);
  addBoxBounds(group, X0, alcX1 - kvWrapDepth - 0.005, 3.35, 3.37, kvZ0, kvZ1, kidsOak);
  addBoxBounds(group, X0, X0 + 0.02, 3.35, 3.91, kvZ0, kvZ1, extraMats.lightLaminate);
  // Subtle chrome siphon pipe behind shallow upper drawer box
  addCylinder(group, 0.020, 0.020, 0.24, 12, 3.63, 3.78, 6.38, mats.brushedNickel, false, false);
  const kSiphOut = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 10), mats.brushedNickel);
  kSiphOut.rotation.z = Math.PI * 0.5;
  kSiphOut.position.set(3.575, 3.68, 6.38);
  group.add(kSiphOut);

  function createRoundedFrontFootprint(depthX, spanZ, cornerR) {
    const r = Math.min(cornerR, depthX * 0.98, spanZ * 0.45);
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(depthX - r, 0);
    s.absarc(depthX - r, -r, r, Math.PI * 0.5, 0, true);
    s.lineTo(depthX, -(spanZ - r));
    s.absarc(depthX - r, -(spanZ - r), r, 0, -Math.PI * 0.5, true);
    s.lineTo(0, -spanZ);
    s.closePath();
    return s;
  }

  // DESIVA FRILL Wave Split Pull: exact 15.4 cm width (halfW = 0.077), straight vertical ends (h = 0.036), 5 crisp uniform semicircular scallops!
  function createWavePullHalfGeo(inverted) {
    const halfW = 0.077; // total width 15.4 cm
    const endH = 0.036;
    const scallops = 5;
    const scW = (halfW * 2) / scallops; // 0.0308 m per scallop
    const scR = scW * 0.5;              // 0.0154 m semicircular lobe radius
    const shape = new THREE.Shape();
    if (!inverted) {
      shape.moveTo(-halfW, 0);
      shape.lineTo(halfW, 0);
      shape.lineTo(halfW, endH);
      for (let i = scallops - 1; i >= 0; i--) {
        const cx = -halfW + (i + 0.5) * scW;
        shape.absarc(cx, endH, scR, 0, Math.PI, false);
      }
      shape.lineTo(-halfW, 0);
    } else {
      shape.moveTo(halfW, 0);
      shape.lineTo(-halfW, 0);
      shape.lineTo(-halfW, -endH);
      for (let i = 0; i < scallops; i++) {
        const cx = -halfW + (i + 0.5) * scW;
        shape.absarc(cx, -endH, scR, Math.PI, Math.PI * 2, false);
      }
      shape.lineTo(halfW, 0);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 14,
    });
  }

  const wavePullUpperGeo = createWavePullHalfGeo(false);
  const wavePullLowerGeo = createWavePullHalfGeo(true);

  function buildKidsOakDrawer(yBot, yTop, isTopDrawer, id, label) {
    const base = new THREE.Group();
    base.position.set(alcX1 - kvWrapDepth, yBot, kvZ0);
    group.add(base);
    const drw = new THREE.Group();
    base.add(drw);

    const dh = yTop - yBot; // exact 28 cm (0.28 m)
    const dw = kvD;         // 0.92 m
    // Capsule-curved smoked-oak drawer front wrap (exact R20 on both outer front corners)
    const frontGeo = new THREE.ExtrudeGeometry(createRoundedFrontFootprint(kvWrapDepth, dw - 0.006, kvCornerR), {
      depth: dh - 0.008,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const frontMesh = new THREE.Mesh(frontGeo, kidsOak);
    frontMesh.rotation.x = -Math.PI * 0.5;
    frontMesh.position.set(0.0, 0.004, 0.003);
    setShadows(frontMesh, true, true);
    drw.add(frontMesh);

    // Pale pistachio-cream DESIVA FRILL wave split pull half seated along shared seam (Y = 3.63)
    const pull = new THREE.Mesh(isTopDrawer ? wavePullUpperGeo : wavePullLowerGeo, extraMats.desivaFrillPull);
    pull.rotation.y = Math.PI * 0.5;
    pull.position.set(kvWrapDepth, isTopDrawer ? 0.004 : dh - 0.004, dw * 0.5);
    setShadows(pull, false, true);
    drw.add(pull);

    // Rear light-laminate drawer box: upper drawer is SHALLOW clearing siphon (PRZEKRÓJ BB), lower drawer full depth!
    const boxBackX = isTopDrawer ? -0.06 : -0.21;
    addBoxBounds(drw, boxBackX, 0.0, 0.014, 0.028, 0.025, dw - 0.025, extraMats.lightLaminate);
    addBoxBounds(drw, boxBackX, 0.0, 0.028, dh - 0.045, 0.025, 0.04, extraMats.lightLaminate);
    addBoxBounds(drw, boxBackX, 0.0, 0.028, dh - 0.045, dw - 0.04, dw - 0.025, extraMats.lightLaminate);
    addBoxBounds(drw, boxBackX, boxBackX + 0.016, 0.028, dh - 0.045, 0.025, dw - 0.025, extraMats.lightLaminate);
    if (!isTopDrawer) {
      buildRolledTowel(drw, -0.10, 0.070, 0.25, 0.18, 0.038, 'x', mats.creamBoucle);
      buildRolledTowel(drw, -0.10, 0.070, 0.65, 0.18, 0.038, 'x', mats.creamBoucle);
    }

    interactives.registerOpenable({
      id,
      label,
      type: 'slideX',
      object: drw,
      closedVal: 0,
      openVal: isTopDrawer ? 0.24 : 0.30,
    });
  }

  buildKidsOakDrawer(3.63, 3.91, true, 'bath_kids_drawer_top', 'Górna szuflada umywalkowa (Łazienka Dzieci)');
  buildKidsOakDrawer(3.35, 3.63, false, 'bath_kids_drawer_bot', 'Dolna szuflada umywalkowa (Łazienka Dzieci)');

  // Interactive 62 cm plinth toy drawer (Z = 6.07..6.69, recessed 10 cm under vanity -> X = 3.50..3.85, Y = 3.15..3.35)
  const pillZ0 = 6.07, pillZ1 = 6.69;
  const pillW = pillZ1 - pillZ0; // exact 62 cm (0.62 m)
  const pillD = 0.35;            // X = 3.50..3.85 (recessed 10 cm from 3.95)
  const toyBase = new THREE.Group();
  toyBase.position.set(X0, Y0, pillZ0);
  group.add(toyBase);
  const toyDrw = new THREE.Group();
  toyBase.add(toyDrw);
  const pillGeo = new THREE.ExtrudeGeometry(createRoundedFrontFootprint(pillD, pillW, 0.10), {
    depth: 0.194,
    bevelEnabled: false,
    curveSegments: 18,
  });
  const pillMesh = new THREE.Mesh(pillGeo, extraMats.kidsSagePutty);
  pillMesh.rotation.x = -Math.PI * 0.5;
  pillMesh.position.set(0, 0.003, 0);
  setShadows(pillMesh, true, true);
  toyDrw.add(pillMesh);
  const duck = new THREE.Mesh(new THREE.SphereGeometry(0.040, 14, 12), extraMats.toyYellow);
  duck.position.set(0.18, 0.068, 0.21);
  setShadows(duck, false, true);
  toyDrw.add(duck);
  const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), extraMats.toyYellow);
  duckHead.position.set(0.20, 0.104, 0.21);
  toyDrw.add(duckHead);
  addBox(toyDrw, 0.09, 0.052, 0.13, 0.18, 0.055, 0.42, extraMats.toyCoral, false, true);

  interactives.registerOpenable({
    id: 'bath_kids_drawer_toy',
    label: 'Cokołowa szuflada na zabawki (Łazienka Dzieci)',
    type: 'slideX',
    object: toyDrw,
    closedVal: 0,
    openVal: 0.28,
  });

  // 2 cm cream countertop with matching R20 corner radius (Y = 3.91..3.93, +78 cm AFFL, 92 × 45 cm)
  const kidsTopGeo = new THREE.ExtrudeGeometry(createRoundedFrontFootprint(alcX1 - X0, kvD, kvCornerR), {
    depth: 0.020,
    bevelEnabled: false,
    curveSegments: 24,
  });
  const kidsTop = new THREE.Mesh(kidsTopGeo, mats.countertopCream);
  kidsTop.rotation.x = -Math.PI * 0.5;
  kidsTop.position.set(X0, 3.91, kvZ0);
  setShadows(kidsTop, true, true);
  group.add(kidsTop);

  // Smooth Sinusoidally-Fluted Teide Matte Concrete Vessel Sink (Ø41 cm, 12 cm tall -> rim at exact +90 cm = Y 4.05!)
  const sinkX = 3.73, sinkZ = 6.38, sinkY = 3.93;
  const sinkH = 0.120; // rim at 3.93 + 0.12 = 4.05 (+90 cm AFFL!)
  const kidsInnerPts = [
    new THREE.Vector2(0.0, 0.015),
    new THREE.Vector2(0.140, 0.017),
    new THREE.Vector2(0.184, 0.034),
    new THREE.Vector2(0.194, sinkH - 0.002),
    new THREE.Vector2(0.203, sinkH + 0.002),
    new THREE.Vector2(0.206, sinkH - 0.004),
  ];
  const kidsSinkInner = new THREE.Mesh(new THREE.LatheGeometry(kidsInnerPts, 48), extraMats.kidsConcreteSinkInner);
  kidsSinkInner.position.set(sinkX, sinkY, sinkZ);
  setShadows(kidsSinkInner, true, true);
  group.add(kidsSinkInner);
  // Smooth sinusoidally-fluted matte concrete exterior shell (Ø41 cm -> r = 0.205)
  const flutedOuterGeo = new THREE.CylinderGeometry(0.205, 0.198, sinkH, 96, 8, false);
  const fPos = flutedOuterGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const px = fPos.getX(i);
    const py = fPos.getY(i);
    const pz = fPos.getZ(i);
    const rad = Math.hypot(px, pz);
    if (rad > 0.08) {
      const ang = Math.atan2(pz, px);
      const yNorm = (py + sinkH * 0.5) / sinkH;
      const env = Math.sin(Math.min(1, Math.max(0, yNorm)) * Math.PI);
      const fluteWave = 1.0 + 0.016 * Math.pow(env, 0.35) * Math.sin(ang * 32);
      fPos.setX(i, px * fluteWave);
      fPos.setZ(i, pz * fluteWave);
    }
  }
  flutedOuterGeo.computeVertexNormals();
  const kidsSinkOuter = new THREE.Mesh(flutedOuterGeo, extraMats.kidsConcreteSink);
  kidsSinkOuter.position.set(sinkX, sinkY + sinkH * 0.5, sinkZ);
  setShadows(kidsSinkOuter, true, true);
  group.add(kidsSinkOuter);
  addCylinder(group, 0.022, 0.022, 0.006, 16, sinkX, sinkY + 0.017, sinkZ, mats.brushedNickel, false, true);

  // Tall brushed-nickel mixer faucet positioned rear-left (SW) at ~45° pointing NE into Ø41 cm basin
  const kidsFaucet = buildFaucet(group, 3.59, sinkY, 6.59, '+z', true, mats);
  kidsFaucet.rotation.y = Math.PI * 0.75; // +135° -> spout points (+0.707 X, -0.707 Z) into basin center!
  // Brushed-nickel tumbler on North side of basin (Z = 6.06, X = 3.74)
  addCylinder(group, 0.036, 0.032, 0.105, 18, 3.74, sinkY + 0.0525, 6.06, mats.brushedNickel, false, true);
  addCylinder(group, 0.031, 0.031, 0.006, 16, 3.74, sinkY + 0.103, 6.06, mats.stainlessDark, false, false);

  // SINGLE continuous frameless silver mirror (92 × 152 cm, Y = 4.23..5.75 all the way to ceiling, FLUSH with terrazzo tile at X = 3.512!)
  addBoxBounds(group, X0 + 0.004, X0 + T, 4.23, Y1, 5.92, 6.84, mats.mirror, false, false);

  // --- North-East Plumbing/Ventilation Shaft ("pion" 19×17 cm, X = 5.11..5.30, Z = 5.47..5.64) ---
  const shaftZ1 = Z0 + 0.17; // 5.64
  const shaftX0 = X1 - 0.19; // 5.11
  addBoxBounds(group, shaftX0, X1, Y0, Y1, Z0, shaftZ1, mats.wallGreyBeigeBath);
  addBoxBounds(group, shaftX0 - T, shaftX0, Y0, Y0 + 0.08, Z0, shaftZ1, mats.terrazzoKids, false, true);
  addBoxBounds(group, shaftX0, X1, Y0, Y0 + 0.08, shaftZ1, shaftZ1 + T, mats.terrazzoKids, false, true);

  // --- East WC & Urinal Wall (181 × 260 × 15 cm, X = 5.15..5.30, Z = 5.64..7.45 — FLUSH with bathtub at Z = 7.45! Arkusz 04 & 49) ---
  const eastBoxX = 5.15;
  const gebZ0 = shaftZ1; // 5.64
  const gebZ1 = 7.45;    // 5.64 + 1.81 = 7.45 (flush with tubZ0 = 7.45!)
  const gebMidZ = (gebZ0 + gebZ1) * 0.5; // 6.545
  // Concealed Geberit MDF cladding (Y = 3.15..4.35) with subtle center vertical seam at Z = 6.545
  addBoxBounds(group, eastBoxX, X1, Y0, 4.35, gebZ0, gebZ1, extraMats.kidsDoveGreige);
  addBoxBounds(group, eastBoxX - 0.0008, eastBoxX + 0.0008, Y0, 4.35, gebMidZ - 0.001, gebMidZ + 0.001, extraMats.kidsGrooveShadow, false, false);

  // Wall-hung white WC aligned with seam between doors 3 & 4 (Z = 7.00) + flush button at Y = 4.15 (+100 cm AFFL!)
  buildWallHungWC(group, eastBoxX, Y0, 7.00, '-x', mats);
  addBoxBounds(group, eastBoxX - 0.010, eastBoxX, 4.08, 4.22, 6.89, 7.11, mats.whiteMdf, false, true);
  const kBtn1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.005, 18), mats.whiteMdf);
  kBtn1.rotation.z = Math.PI * 0.5;
  kBtn1.position.set(eastBoxX - 0.012, 4.15, 6.96);
  group.add(kBtn1);
  const kBtn2 = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.005, 18), mats.whiteMdf);
  kBtn2.rotation.z = Math.PI * 0.5;
  kBtn2.position.set(eastBoxX - 0.012, 4.15, 7.04);
  group.add(kBtn2);
  // White WC Geberit remote with subtle grey button dots
  buildGeberitRemote(group, eastBoxX, 4.00, 7.29, '-x', mats, extraMats.remoteDotGrey);

  // Wall-hung white lidded urinal centered under 2nd door (Z = 6.32), top rim at Y = 3.95 (+80 cm AFFL!)
  const uri = new THREE.Group();
  uri.position.set(eastBoxX, 3.71, 6.32); // half-height 0.24 -> top rim at exact Y = 3.95 (+80 cm)!
  const uriBodyGeo = new THREE.SphereGeometry(0.155, 22, 18);
  uriBodyGeo.scale(0.95, 1.55, 0.92);
  const uriBody = new THREE.Mesh(uriBodyGeo, mats.ceramicWhite);
  uriBody.position.set(-0.13, 0, 0);
  setShadows(uriBody, true, true);
  uri.add(uriBody);
  addBox(uri, 0.14, 0.44, 0.27, -0.07, 0.02, 0, mats.ceramicWhite);
  const uriLidGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.022, 20);
  uriLidGeo.scale(1.45, 1.0, 1.0);
  const uriLid = new THREE.Mesh(uriLidGeo, mats.ceramicWhite);
  uriLid.rotation.z = Math.PI * 0.5;
  uriLid.position.set(-0.275, 0.04, 0);
  setShadows(uriLid, true, true);
  uri.add(uriLid);
  group.add(uri);

  // Single-circle all-white urinal flush plate at Z = 6.32, Y = 4.15 (+100 cm AFFL!)
  addBoxBounds(group, eastBoxX - 0.010, eastBoxX, 4.10, 4.20, 6.26, 6.38, mats.whiteMdf, false, true);
  const uBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.005, 18), mats.whiteMdf);
  uBtn.rotation.z = Math.PI * 0.5;
  uBtn.position.set(eastBoxX - 0.012, 4.15, 6.32);
  group.add(uBtn);

  // Brushed-nickel TP holder centered between urinal (6.32) and WC (7.00)
  buildTPHolder(group, eastBoxX, 3.82, 6.64, '-x', mats);

  // Above (Y = 4.35..5.75, H = 140 cm): 4 EQUAL flush tip-on doors (~45.1 cm each, Z = 5.64..7.45, FLUSH with bathtub!)
  // Interior carcass + 3 shelves (4 equal 33 cm bays) in light laminate (Arkusz 49 WIDOK A-A KORPUS)
  const ucY0 = 4.35, ucY1 = Y1;
  const ucCarX0 = eastBoxX + 0.020; // 5.17 (behind 2 cm flush doors)
  addBoxBounds(group, X1 - 0.018, X1, ucY0, ucY1, gebZ0, gebZ1, extraMats.lightLaminate);
  addBoxBounds(group, ucCarX0, X1, ucY0, ucY0 + 0.020, gebZ0, gebZ1, extraMats.lightLaminate);
  addBoxBounds(group, ucCarX0, X1, ucY1 - 0.020, ucY1, gebZ0, gebZ1, extraMats.lightLaminate);
  addBoxBounds(group, ucCarX0, X1, ucY0 + 0.020, ucY1 - 0.020, gebZ0, gebZ0 + 0.020, extraMats.lightLaminate);
  addBoxBounds(group, ucCarX0, X1, ucY0 + 0.020, ucY1 - 0.020, gebMidZ - 0.020, gebMidZ + 0.020, extraMats.lightLaminate); // center 2+2 cm carcass divider
  addBoxBounds(group, ucCarX0, X1, ucY0 + 0.020, ucY1 - 0.020, gebZ1 - 0.020, gebZ1, extraMats.lightLaminate);
  // 3 inner laminate shelves -> 4 equal ~33 cm bays
  for (const sy of [4.695, 5.040, 5.385]) {
    addBoxBounds(group, ucCarX0 + 0.004, X1 - 0.018, sy, sy + 0.020, gebZ0 + 0.020, gebMidZ - 0.020, extraMats.lightLaminate);
    addBoxBounds(group, ucCarX0 + 0.004, X1 - 0.018, sy, sy + 0.020, gebMidZ + 0.020, gebZ1 - 0.020, extraMats.lightLaminate);
  }

  const ucDoorDefs = [
    { id: 'bath_kids_wc_cab_1l', label: 'Szafka nad pisuar/WC 1L (Dzieci)', zHinge: 5.642, dirZ: +1, w: 0.451 },
    { id: 'bath_kids_wc_cab_1r', label: 'Szafka nad pisuar/WC 1P (Dzieci)', zHinge: 6.544, dirZ: -1, w: 0.451 },
    { id: 'bath_kids_wc_cab_2l', label: 'Szafka nad pisuar/WC 2L (Dzieci)', zHinge: 6.546, dirZ: +1, w: 0.451 },
    { id: 'bath_kids_wc_cab_2r', label: 'Szafka nad pisuar/WC 2P (Dzieci)', zHinge: 7.448, dirZ: -1, w: 0.451 },
  ];
  for (const d of ucDoorDefs) {
    const pv = new THREE.Group();
    pv.position.set(eastBoxX, ucY0, d.zHinge);
    const zMin = d.dirZ > 0 ? 0.002 : -d.w + 0.002;
    const zMax = d.dirZ > 0 ? d.w - 0.002 : -0.002;
    addBoxBounds(pv, 0.0, 0.020, 0.003, ucY1 - ucY0 - 0.003, zMin, zMax, extraMats.kidsDoveGreige);
    group.add(pv);
    interactives.registerOpenable({
      id: d.id,
      label: d.label,
      type: 'hingeY',
      object: pv,
      closedVal: 0,
      openVal: d.dirZ > 0 ? -1.38 : 1.38,
    });
  }

  // --- South Built-in Bathtub (X = 3.50..5.20, Z = 7.45..8.15, 170×70 cm) ---
  const tubZ0 = 7.45;
  const tubYTop = 3.72;
  // Multicolor terrazzo front apron, tiled from the floor (no recessed plinth)
  addBoxBounds(group, X0, X1, Y0, tubYTop, tubZ0, tubZ0 + 0.045, mats.terrazzoKids);
  // Terrazzo East end ledge (X = 5.20..5.30)
  addBoxBounds(group, 5.20, X1, Y0, tubYTop + 0.01, tubZ0, Z1, mats.terrazzoKids);

  // White ceramic tub deck rim + hollowed white interior basin (X = 3.50..5.20, Z = 7.45..8.15)
  addBoxBounds(group, X0, 5.20, tubYTop - 0.02, tubYTop + 0.01, tubZ0, tubZ0 + 0.065, mats.ceramicWhite);
  addBoxBounds(group, X0, 5.20, tubYTop - 0.02, tubYTop + 0.01, Z1 - 0.065, Z1, mats.ceramicWhite);
  addBoxBounds(group, X0, X0 + 0.07, tubYTop - 0.02, tubYTop + 0.01, tubZ0 + 0.065, Z1 - 0.065, mats.ceramicWhite);
  addBoxBounds(group, 5.13, 5.20, tubYTop - 0.02, tubYTop + 0.01, tubZ0 + 0.065, Z1 - 0.065, mats.ceramicWhite);
  // Inner basin walls & floor
  addBoxBounds(group, X0 + 0.05, 5.15, 3.27, 3.30, tubZ0 + 0.05, Z1 - 0.05, mats.ceramicWhite);
  addBoxBounds(group, X0 + 0.05, 5.15, 3.30, tubYTop - 0.01, tubZ0 + 0.045, tubZ0 + 0.07, mats.ceramicWhite);
  addBoxBounds(group, X0 + 0.05, 5.15, 3.30, tubYTop - 0.01, Z1 - 0.07, Z1 - 0.045, mats.ceramicWhite);
  addBoxBounds(group, X0 + 0.05, X0 + 0.08, 3.30, tubYTop - 0.01, tubZ0 + 0.06, Z1 - 0.06, mats.ceramicWhite);
  addBoxBounds(group, 5.12, 5.15, 3.30, tubYTop - 0.01, tubZ0 + 0.06, Z1 - 0.06, mats.ceramicWhite);
  // Chrome pop-up waste drain & overflow
  addCylinder(group, 0.028, 0.028, 0.008, 16, 4.92, 3.302, 7.80, mats.brushedNickel, false, true);
  const ovf = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 16), mats.brushedNickel);
  ovf.rotation.z = Math.PI * 0.5;
  ovf.position.set(5.118, 3.60, 7.80);
  group.add(ovf);

  // 4-hole rim-mounted brushed-nickel tub faucet on East ledge + vertical brushed-nickel wall shower slide rail (X = 5.28, Z = 7.85)
  const fillerX = 5.245;
  const fillerY = tubYTop + 0.01;
  // 1) Curved swan-neck bath spout (Z = 7.74)
  addCylinder(group, 0.024, 0.026, 0.018, 14, fillerX, fillerY + 0.009, 7.74, mats.brushedNickel);
  const swanCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fillerX, fillerY + 0.015, 7.74),
    new THREE.Vector3(fillerX, fillerY + 0.135, 7.74),
    new THREE.Vector3(fillerX - 0.055, fillerY + 0.195, 7.74),
    new THREE.Vector3(fillerX - 0.135, fillerY + 0.175, 7.74),
    new THREE.Vector3(fillerX - 0.155, fillerY + 0.135, 7.74),
  ]);
  const swanSpout = new THREE.Mesh(new THREE.TubeGeometry(swanCurve, 22, 0.011, 12, false), mats.brushedNickel);
  setShadows(swanSpout, true, true);
  group.add(swanSpout);
  // 2) Single-lever mixer (Z = 7.62)
  addCylinder(group, 0.020, 0.022, 0.09, 14, fillerX, fillerY + 0.045, 7.62, mats.brushedNickel);
  addBox(group, 0.07, 0.010, 0.014, fillerX - 0.025, fillerY + 0.095, 7.62, mats.brushedNickel);
  // 3) Diverter knob (Z = 7.87)
  addCylinder(group, 0.018, 0.020, 0.065, 14, fillerX, fillerY + 0.0325, 7.87, mats.brushedNickel);
  // 4) 4th deck sleeve collar + standing pull-out hand-shower socket (Z = 7.98)
  addCylinder(group, 0.023, 0.025, 0.016, 16, fillerX, fillerY + 0.008, 7.98, mats.brushedNickel);
  addCylinder(group, 0.016, 0.020, 0.044, 16, fillerX, fillerY + 0.036, 7.98, mats.brushedNickel);
  // Vertical brushed-nickel wall shower slide rail on East tub wall (shifted slightly North to Z = 7.61 inside bath screen, clearing cosmetics niche Z=7.72..8.08!)
  const railX = 5.28;
  const railZ = 7.61;
  addCylinder(group, 0.010, 0.010, 0.92, 12, railX - 0.045, 4.62, railZ, mats.brushedNickel);
  for (const ry of [4.20, 5.04]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.048, 12), mats.brushedNickel);
    st.rotation.z = Math.PI * 0.5;
    st.position.set(railX - 0.022, ry, railZ);
    group.add(st);
  }
  addBox(group, 0.042, 0.048, 0.036, railX - 0.062, 4.78, railZ, mats.brushedNickel);
  const tubWand = buildYosemiteHandShower(group, railX - 0.088, 4.82, railZ, 0.22, 0, mats, mats.whiteMdf);
  tubWand.rotation.y = -Math.PI * 0.5;
  const tubHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fillerX, fillerY + 0.056, 7.98),
    new THREE.Vector3(railX - 0.09, 3.98, 7.86),
    new THREE.Vector3(railX - 0.11, 4.34, 7.72),
    new THREE.Vector3(railX - 0.075, 4.73, railZ + 0.01),
  ]);
  const tubHose = new THREE.Mesh(new THREE.TubeGeometry(tubHoseCurve, 20, 0.0065, 8, false), mats.brushedNickel);
  setShadows(tubHose, true, false);
  group.add(tubHose);

  // --- Wall-Mounted Slim Brushed-Nickel Shower Shelves (2× 38×10 cm, Schlüter-SHELF / Omnires style) + Terrazzo Window-Sill Cosmetics ---
  // Keeps full 170 cm bathtub & 100% solid 25 cm load-bearing wall to Gabinet (zero masonry cutting!)
  {
    const sGrp = new THREE.Group();
    sGrp.name = 'kids_tub_wall_shelves_and_sill_props';
    group.add(sGrp);

    const wallFaceX = X1 - T; // 5.288 (flush with East pill tiles)
    const shelfD = 0.100;     // 10 cm slim projection
    const shX0 = wallFaceX - shelfD; // 5.188
    const shZ0 = 7.72, shZ1 = 8.10;  // 38 cm wide beside shower slide rail (Z=7.61)
    const shYs = [4.35, 4.68];       // +120 cm & +153 cm AFFL (clear of tub mixer/spout & ideal shower reach!)

    for (const sy of shYs) {
      // Wall mounting flange + slim 5 mm brushed-nickel tray with subtle drainage slots + 2.4 cm perimeter retainer rail
      addBoxBounds(sGrp, wallFaceX - 0.006, wallFaceX, sy - 0.006, sy + 0.024, shZ0, shZ1, mats.brushedNickel, false, true);
      addBoxBounds(sGrp, shX0, wallFaceX, sy, sy + 0.006, shZ0, shZ1, mats.brushedNickel, false, true);
      // Slim front & side guardrail bars preventing bottles from slipping into the tub
      addBoxBounds(sGrp, shX0, shX0 + 0.005, sy + 0.006, sy + 0.028, shZ0, shZ1, mats.brushedNickel, false, false);
      addBoxBounds(sGrp, shX0, wallFaceX, sy + 0.006, sy + 0.028, shZ0, shZ0 + 0.005, mats.brushedNickel, false, false);
      addBoxBounds(sGrp, shX0, wallFaceX, sy + 0.006, sy + 0.028, shZ1 - 0.005, shZ1, mats.brushedNickel, false, false);
    }

    // Lower wall shelf (Y = 4.356): kids' gentle wash pump, coral bubble-bath bottle & washcloth
    const sh1Y = shYs[0] + 0.006;
    const shMidX = shX0 + shelfD * 0.52; // 5.240
    addCylinder(sGrp, 0.025, 0.027, 0.145, 14, shMidX, sh1Y + 0.0725, 7.80, extraMats.kidsSagePutty, false, true);
    addCylinder(sGrp, 0.007, 0.009, 0.030, 10, shMidX, sh1Y + 0.160, 7.80, mats.whiteMdf, false, false);
    addBox(sGrp, 0.028, 0.007, 0.007, shMidX - 0.012, sh1Y + 0.171, 7.80, mats.whiteMdf, false, false);
    addCylinder(sGrp, 0.023, 0.025, 0.165, 14, shMidX, sh1Y + 0.0825, 7.90, extraMats.toyCoral, false, true);
    addCylinder(sGrp, 0.010, 0.010, 0.020, 10, shMidX, sh1Y + 0.175, 7.90, mats.whiteMdf, false, false);
    addBox(sGrp, 0.056, 0.026, 0.078, shMidX, sh1Y + 0.013, 8.01, mats.creamBoucle, false, true);

    // Upper wall shelf (Y = 4.686): amber shampoo, white conditioner & natural bar soap
    const sh2Y = shYs[1] + 0.006;
    const amberBottleMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.25, metalness: 0.08 });
    const mintBottleMat = new THREE.MeshStandardMaterial({ color: 0x8fb5a3, roughness: 0.42, metalness: 0.04 });
    const boatBlueMat = new THREE.MeshStandardMaterial({ color: 0x4b7496, roughness: 0.46, metalness: 0.04 });
    addCylinder(sGrp, 0.025, 0.027, 0.180, 14, shMidX, sh2Y + 0.090, 7.80, amberBottleMat, false, true);
    addCylinder(sGrp, 0.007, 0.009, 0.026, 10, shMidX, sh2Y + 0.193, 7.80, mats.matteBlack, false, false);
    addCylinder(sGrp, 0.024, 0.026, 0.160, 14, shMidX, sh2Y + 0.080, 7.90, mats.ceramicWhite, false, true);
    addCylinder(sGrp, 0.007, 0.009, 0.024, 10, shMidX, sh2Y + 0.172, 7.90, mats.matteBlack, false, false);
    addBox(sGrp, 0.052, 0.020, 0.072, shMidX, sh2Y + 0.010, 8.01, extraMats.kidsSagePutty, false, true);

    // --- South Terrazzo Window Sills (ext_f_s2 X=3.65..4.25 & ext_f_s3 X=4.60..5.20, Y_top=4.004, reveal Z=8.15..8.32) ---
    const sillY = WIN_SILL + 0.004; // 4.004 (exact top of terrazzo window sill!)
    const sillZ = 8.235;            // centered cleanly inside reveal (clear of oak frame at Z=8.327!)

    // East Window Sill (above shower/faucet end): daily bath cosmetics + sponge
    addCylinder(sGrp, 0.027, 0.029, 0.165, 14, 4.74, sillY + 0.0825, sillZ, extraMats.kidsSagePutty, false, true);
    addCylinder(sGrp, 0.007, 0.009, 0.028, 10, 4.74, sillY + 0.179, sillZ, mats.whiteMdf, false, false);
    addBox(sGrp, 0.008, 0.007, 0.030, 4.74, sillY + 0.190, sillZ - 0.012, mats.whiteMdf, false, false);
    addCylinder(sGrp, 0.024, 0.026, 0.145, 14, 4.85, sillY + 0.0725, sillZ + 0.01, mats.ceramicWhite, false, true);
    addCylinder(sGrp, 0.010, 0.010, 0.022, 10, 4.85, sillY + 0.156, sillZ + 0.01, extraMats.toyYellow, false, false);
    addCylinder(sGrp, 0.025, 0.028, 0.130, 14, 4.96, sillY + 0.065, sillZ - 0.008, amberBottleMat, false, true);
    addCylinder(sGrp, 0.009, 0.009, 0.020, 10, 4.96, sillY + 0.140, sillZ - 0.008, mats.matteBlack, false, false);
    // Natural sea sponge resting on East sill
    const sponge = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), extraMats.toyYellow);
    sponge.position.set(5.09, sillY + 0.028, sillZ);
    sponge.scale.set(1.15, 0.72, 0.95);
    sGrp.add(sponge);

    // West Window Sill (above tub foot): kids' rubber ducky, stacking cups, mini bath boat & baby lotion
    const wDuck = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), extraMats.toyYellow);
    wDuck.position.set(3.77, sillY + 0.027, sillZ);
    wDuck.scale.set(1.2, 0.85, 1.0);
    sGrp.add(wDuck);
    const wDuckH = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), extraMats.toyYellow);
    wDuckH.position.set(3.79, sillY + 0.058, sillZ - 0.005);
    sGrp.add(wDuckH);
    // Stacking bath cups (mint + coral)
    addCylinder(sGrp, 0.032, 0.024, 0.055, 14, 3.91, sillY + 0.0275, sillZ + 0.005, mintBottleMat, false, true);
    addCylinder(sGrp, 0.026, 0.020, 0.048, 14, 3.91, sillY + 0.072, sillZ + 0.005, extraMats.toyCoral, false, true);
    // Mini toy bath boat
    addBox(sGrp, 0.095, 0.028, 0.050, 4.04, sillY + 0.014, sillZ, boatBlueMat, false, true);
    addBox(sGrp, 0.038, 0.024, 0.034, 4.03, sillY + 0.040, sillZ, mats.ceramicWhite, false, true);
    // Baby lotion bottle
    addCylinder(sGrp, 0.023, 0.025, 0.145, 14, 4.16, sillY + 0.0725, sillZ, mintBottleMat, false, true);
    addCylinder(sGrp, 0.009, 0.009, 0.020, 10, 4.16, sillY + 0.155, sillZ, mats.whiteMdf, false, false);
  }

  // 3-Part Folding Fluted-Glass Bath Screen (82 cm total: 22 + 23 + 36 cm + wall channel)
  // Slim 1.2 cm brushed-nickel OUTER perimeter arched frame (top, bottom, West vertical + West top quarter-arch R = 0.36 m), keeping interior folding leaf seams frameless!
  const bsY0 = tubYTop + 0.01;
  const bsZ = tubZ0 + 0.025; // 7.475 (tub front rim)
  const bsH = 1.50; // reaches Y = 5.23
  const bsW1 = 0.13; // Fixed East wall leaf
  const bsW2 = 0.27; // Middle hinged leaf
  const bsW3 = 0.40; // Outer hinged leaf with West top quarter-arch R = 0.36 m
  const bsRim = 0.012;
  const bsRimD = 0.014;
  const bsOpts = { frameless: true };

  // Slim East wall brushed-nickel U-channel profile (X = 5.282..5.288)
  addBoxBounds(group, X1 - T - 0.006, X1 - T, bsY0, bsY0 + bsH, bsZ - 0.009, bsZ + 0.009, mats.brushedNickel);

  // Panel 1 (22 cm fixed fluted-glass leaf, slim outer top & bottom rails, frameless West seam)
  const bsPanel1 = buildArchedGlassPanel(bsW1, bsH, 'none', 0, mats.flutedGlass, mats.brushedNickel, bsOpts);
  bsPanel1.position.set(X1 - T - 0.006 - bsW1, bsY0, bsZ);
  addBox(bsPanel1, bsW1, bsRim, bsRimD, bsW1 * 0.5, bsH - bsRim * 0.5, 0, mats.brushedNickel);
  addBox(bsPanel1, bsW1, bsRim, bsRimD, bsW1 * 0.5, bsRim * 0.5, 0, mats.brushedNickel);
  group.add(bsPanel1);

  // Main folding pivot at X = 5.060, Z = 7.475 (tiny discrete pinch-hinge clips only, frameless interior seam!)
  const screenPivot = new THREE.Group();
  screenPivot.position.set(X1 - T - 0.008 - bsW1, bsY0, bsZ);
  group.add(screenPivot);
  for (const cy of [0.22, bsH - 0.22]) {
    addBox(screenPivot, 0.016, 0.034, 0.014, 0, cy, 0, mats.brushedNickel, false, false);
  }

  // Panel 2 (23 cm hinged fluted-glass leaf, slim outer top & bottom rails, frameless vertical seams)
  const bsPanel2 = buildArchedGlassPanel(bsW2, bsH, 'none', 0, mats.flutedGlass, mats.brushedNickel, bsOpts);
  bsPanel2.position.set(-bsW2, 0, 0);
  addBox(bsPanel2, bsW2, bsRim, bsRimD, bsW2 * 0.5, bsH - bsRim * 0.5, 0, mats.brushedNickel);
  addBox(bsPanel2, bsW2, bsRim, bsRimD, bsW2 * 0.5, bsRim * 0.5, 0, mats.brushedNickel);
  screenPivot.add(bsPanel2);

  // Secondary accordion hinge pivot at outer edge of Panel 2
  const bsPanel3Pivot = new THREE.Group();
  bsPanel3Pivot.position.set(-(bsW2 + 0.002), 0, 0);
  screenPivot.add(bsPanel3Pivot);
  for (const cy of [0.22, bsH - 0.22]) {
    addBox(bsPanel3Pivot, 0.016, 0.034, 0.014, 0, cy, 0, mats.brushedNickel, false, false);
  }

  // Panel 3 (36 cm outer fluted-glass leaf with West top quarter-arch R = 0.36 m + slim 1.2 cm outer perimeter arched frame, frameless East seam!)
  const bsPanel3 = buildArchedGlassPanel(bsW3, bsH, 'topLeft', 0.36, mats.flutedGlass, mats.brushedNickel, bsOpts);
  bsPanel3.position.set(-bsW3, 0, 0);
  // Bottom outer rail + West vertical stile + curved West top quarter-arch rim (R_out = 0.36, R_in = 0.348)
  addBox(bsPanel3, bsW3, bsRim, bsRimD, bsW3 * 0.5, bsRim * 0.5, 0, mats.brushedNickel);
  addBox(bsPanel3, bsRim, bsH - 0.36, bsRimD, bsRim * 0.5, (bsH - 0.36) * 0.5, 0, mats.brushedNickel);
  {
    const qRim = new THREE.Shape();
    qRim.absarc(bsW3, bsH - 0.36, 0.36, Math.PI * 0.5, Math.PI, false);
    qRim.lineTo(bsRim, bsH - 0.36);
    qRim.absarc(bsW3, bsH - 0.36, 0.36 - bsRim, Math.PI, Math.PI * 0.5, true);
    qRim.closePath();
    const qRimGeo = new THREE.ExtrudeGeometry(qRim, { depth: bsRimD, bevelEnabled: false, curveSegments: 28 });
    const qRimMesh = new THREE.Mesh(qRimGeo, mats.brushedNickel);
    qRimMesh.position.set(0, 0, -bsRimD * 0.5);
    setShadows(qRimMesh, true, true);
    bsPanel3.add(qRimMesh);
  }
  bsPanel3Pivot.add(bsPanel3);

  // Sync secondary accordion fold smoothly whenever screenPivot opens (~1.25 rad main swing + counter-fold)
  const syncBathScreenAccordion = () => {
    const targetSubRot = -0.22 * screenPivot.rotation.y;
    if (Math.abs(bsPanel3Pivot.rotation.y - targetSubRot) > 1e-4) {
      bsPanel3Pivot.rotation.y = targetSubRot;
      bsPanel3Pivot.updateMatrixWorld(true);
    }
  };
  if (bsPanel2.userData.glassMesh) bsPanel2.userData.glassMesh.onBeforeRender = syncBathScreenAccordion;
  if (bsPanel3.userData.glassMesh) bsPanel3.userData.glassMesh.onBeforeRender = syncBathScreenAccordion;

  interactives.registerOpenable({
    id: 'bath_kids_bath_screen',
    label: '3-częściowy parawan nawannowy (Łazienka Dzieci)',
    type: 'hingeY',
    object: screenPivot,
    closedVal: 0,
    openVal: 1.25, // wide ~1.25 rad accordion fold inward over tub, clear of East tub filler & South wall
  });

  // Single-collector 5-loop asymmetric white C-bar electric towel warmer on West wall near tub foot
  const radG = new THREE.Group();
  radG.position.set(X0 + T + 0.035, 3.15 + 0.80 + 0.70, 7.55); // 50 cm wide: Z = 7.55..8.05 (centre 7.80), Y = 3.95..5.35
  const colZ = 0.485; // single vertical collector on South side
  addCylinder(radG, 0.017, 0.017, 1.40, 14, 0, 0, colZ, mats.ceramicWhite);
  // Electric power point on West wall at H = 118 cm
  addBoxBounds(group, X0 + T, X0 + T + 0.012, Y0 + 1.18 - 0.04, Y0 + 1.18 + 0.04, 7.47, 7.55, mats.whiteMdf, false, true);
  // Two wall standoffs on single collector
  for (const ry of [-0.55, 0.55]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.04, 10), mats.ceramicWhite);
    st.rotation.z = Math.PI * 0.5;
    st.position.set(-0.02, ry, colZ);
    radG.add(st);
  }
  // 5 asymmetric cantilevered horizontal white C-bar loops extending North (-Z) from single collector
  for (let i = 0; i < 8; i++) {
    const yMid = -0.56 + i * 0.16;
    const loopHalfH = 0.028;
    const tipZ = 0.015;
    const cPts = [
      new THREE.Vector3(0, yMid + loopHalfH, colZ),
      new THREE.Vector3(0.018, yMid + loopHalfH, colZ - 0.30),
      new THREE.Vector3(0.022, yMid + loopHalfH, tipZ + 0.035),
      new THREE.Vector3(0.022, yMid, tipZ),
      new THREE.Vector3(0.022, yMid - loopHalfH, tipZ + 0.035),
      new THREE.Vector3(0.018, yMid - loopHalfH, colZ - 0.30),
      new THREE.Vector3(0, yMid - loopHalfH, colZ),
    ];
    const loopMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPts), 24, 0.010, 10, false),
      mats.ceramicWhite
    );
    setShadows(loopMesh, true, true);
    radG.add(loopMesh);
  }
  // Electric thermostat head at bottom of single collector
  addCylinder(radG, 0.016, 0.016, 0.075, 12, 0, -0.64, colZ, mats.whiteMdf);
  group.add(radG);

  return group;
}

// ---------------------------------------------------------------------------
// 3. ŁAZIENKA MASTER (X = 8.12..10.98, Z = 6.10..8.15, Y = 3.15..5.75)
// ---------------------------------------------------------------------------
function buildMasterBathroom(mats, interactives, extraMats) {
  const group = new THREE.Group();
  group.name = 'lazienka_master';

  const X0 = 8.12, X1 = 10.98;
  const Z0 = 6.10, Z1 = 8.15;
  const Y0 = LEVELS.PIETRO_FFL;   // 3.15
  const Y1 = LEVELS.PIETRO_CEIL;  // 5.75
  const TILE_TOP = 5.55;          // 240 cm AFFL
  const WIN_SILL = LEVELS.PIETRO_WIN_SILL; // 4.00
  const WIN_HEAD = LEVELS.PIETRO_WIN_HEAD; // 5.50
  const T = 0.012;

  // Helper: Scalloped arched top termination band along Equipe Wave tile top (Y = 5.55, 12 cm semicircular crests)
  function addWaveScallopTop(runLen, thickness, xPos, yPos, zPos, rotY) {
    const pitch = 0.12;
    const r = pitch * 0.5;
    const count = Math.max(1, Math.round(runLen / pitch));
    const step = runLen / count;
    const scR = step * 0.5;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(runLen, 0);
    for (let i = count - 1; i >= 0; i--) {
      const cx = (i + 0.5) * step;
      s.absarc(cx, 0, scR, 0, Math.PI, false);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false, curveSegments: 10 });
    if (rotY !== 0) geo.rotateY(rotY);
    applyBoxUVs(geo, 2.40, xPos, yPos, zPos);
    const mesh = new THREE.Mesh(geo, mats.tileWaveMoodyBlue);
    mesh.position.set(xPos, yPos, zPos);
    setShadows(mesh, false, true);
    group.add(mesh);
    return mesh;
  }

  // --- Wall Cladding: Scalloped Equipe Wave Tiles (3.15..5.55) + Scalloped Arched Top + White Band (5.55..5.75) ---
  // West wall (X = 8.12)
  addBoxBounds(group, X0, X0 + T, Y0, TILE_TOP, Z0, Z1, mats.tileWaveMoodyBlue, false, true);
  addBoxBounds(group, X0, X0 + T, TILE_TOP, Y1, Z0, Z1, mats.wallWhite, false, true);
  addWaveScallopTop(Z1 - 6.32, T + 0.002, X0, TILE_TOP, Z1, Math.PI * 0.5);

  // South wall (Z = 8.15), skipping window X = 9.08..10.28, Y = 4.00..5.50
  addBoxBounds(group, X0, 9.08, Y0, TILE_TOP, Z1 - T, Z1, mats.tileWaveMoodyBlue, false, true);
  addBoxBounds(group, 10.28, X1, Y0, TILE_TOP, Z1 - T, Z1, mats.tileWaveMoodyBlue, false, true);
  addBoxBounds(group, 9.08, 10.28, Y0, WIN_SILL, Z1 - T, Z1, mats.tileWaveMoodyBlue, false, true);
  addBoxBounds(group, 9.08, 10.28, WIN_HEAD, TILE_TOP, Z1 - T, Z1, mats.tileWaveMoodyBlue, false, true);
  addBoxBounds(group, X0, X1, TILE_TOP, Y1, Z1 - T, Z1, mats.wallWhite, false, true);
  addWaveScallopTop(X1 - X0, T + 0.002, X0, TILE_TOP, Z1 - T - 0.002, 0);

  // East wall (X = 10.98): RAL 9010 white paint (WIDOKI_SCIAN sheet 28 WIDOK D-D & laz_master_2.jpg)
  // Doorway cutout aligned EXACTLY to Z = 7.05..7.95, Y = 3.15..5.25
  addBoxBounds(group, X1 - T, X1, Y0, Y1, Z0, 7.05, mats.wallWhite, false, true);
  addBoxBounds(group, X1 - T, X1, Y0, Y1, 7.95, Z1, mats.wallWhite, false, true);
  addBoxBounds(group, X1 - T, X1, 5.25, Y1, 7.05, 7.95, mats.wallWhite, false, true);

  // North wall behind vanity & wall-hung tall cabinet (Z = 6.10, X = 9.08..10.98): RAL 9010 WHITE PAINT + 10 cm sage-grey baseboard!
  addBoxBounds(group, 9.38, X1, 4.35, Y1, Z0, Z0 + T, mats.wallWhite, false, true);
  // Lower white wall behind vanity & open 38 cm under wall-hung left tall cabinet (leaving laundry pass-through X = 10.62..10.96, Y = 3.55..3.93 open!)
  addBoxBounds(group, 9.08, 9.38, Y0, 3.55, Z0, Z0 + T, mats.wallWhite, false, true);
  addBoxBounds(group, 9.38, 10.62, Y0, 4.05, Z0, Z0 + T, mats.wallWhite, false, true);
  addBoxBounds(group, 10.62, X1, Y0, 3.55, Z0, Z0 + T, mats.wallWhite, false, true);
  addBoxBounds(group, 10.62, X1, 3.93, 4.05, Z0, Z0 + T, mats.wallWhite, false, true);
  addBoxBounds(group, 10.96, X1, 3.55, 3.93, Z0, Z0 + T, mats.wallWhite, false, true);
  // 10 cm sage-grey baseboard (#8b9485, Y = 3.15..3.25) along full North wall beneath floating tall cabinet & vanity
  // 10 cm sage-green baseboard North wall X = 9.38..10.98 (160 cm, not under the 30 cm tall cabinet)
  addBoxBounds(group, 9.38, X1, Y0, Y0 + 0.10, Z0 + T, Z0 + T + 0.010, extraMats.masterBaseboardSage, false, true);
  // 10 cm sage-green baseboard East wall X = 10.98, Z = 6.10..7.08
  addBoxBounds(group, X1 - T - 0.010, X1 - T, Y0, Y0 + 0.10, Z0, 7.08, extraMats.masterBaseboardSage, false, true);

  // --- West Walk-in Shower (X = 8.12..9.08, Z = 6.32..8.15, 185×94 cm) ---
  // North tiled G-K hydro niche wall (Z = 6.10..6.32, X = 8.12..9.08, depth 22 cm)
  // Full-height shower niche flush to East edge (X = 8.74..9.06), starting at Y = 3.65 and running OPEN all the way to ceiling Y = 5.75!
  const nhZ1 = 6.32;
  const bayX0 = 8.74, bayX1 = 8.98; // 62 | 24 niche | 10 cm East G-K jamb (sheet 08)
  const bayY0 = 3.82; // lower closed part 67 cm, open niche above (193 cm)
  // Base ledge below niche (Y = 3.15..3.65)
  addBoxBounds(group, X0, 9.08, Y0, bayY0, Z0, nhZ1, mats.tileWaveMoodyBlue);
  // Solid tiled pier West of niche (X = 8.12..8.74, Y = 3.65..5.55) + white band (5.55..5.75) + scalloped top
  addBoxBounds(group, X0, bayX0, bayY0, TILE_TOP, Z0, nhZ1, mats.tileWaveMoodyBlue);
  addBoxBounds(group, X0, bayX0, TILE_TOP, Y1, Z0, nhZ1, mats.wallWhite);
  addWaveScallopTop(bayX0 - X0, T + 0.002, X0, TILE_TOP, nhZ1 - T, 0);
  // Slim East jamb beside bullnose/glass (X = 9.06..9.08, Y = 3.65..5.75)
  addBoxBounds(group, bayX1, 9.08, bayY0, TILE_TOP, Z0, nhZ1, mats.tileWaveMoodyBlue);
  addBoxBounds(group, bayX1, 9.08, TILE_TOP, Y1, Z0, nhZ1, mats.wallWhite);
  // Open full-height niche back wall (X = 8.74..9.06, Y = 3.65..5.75)
  addBoxBounds(group, bayX0, bayX1, bayY0, TILE_TOP, Z0, Z0 + 0.02, mats.tileWaveMoodyBlue, false, true);
  addBoxBounds(group, bayX0, bayX1, TILE_TOP, Y1, Z0, Z0 + 0.02, mats.wallWhite, false, true);
  addWaveScallopTop(bayX1 - bayX0, 0.012, bayX0, TILE_TOP, Z0 + 0.010, 0);
  // Warm recessed LED strip tucked at ceiling top of open full-height niche
  addBoxBounds(group, bayX0 + 0.02, bayX1 - 0.02, Y1 - 0.012, Y1 - 0.002, Z0 + 0.04, Z0 + 0.07, extraMats.warmLed, false, false);
  // 3 clear glass shelves at Y = 3.15 + 0.98, +1.29, +1.61
  for (const sy of [Y0 + 0.98, Y0 + 1.29, Y0 + 1.61]) {
    addBoxBounds(group, bayX0 + 0.004, bayX1 - 0.004, sy, sy + 0.010, Z0 + 0.024, nhZ1 - 0.015, mats.clearGlass, false, false);
    addBox(group, 0.010, 0.010, 0.022, bayX0 + 0.007, sy - 0.005, 6.21, mats.brushedNickel, false, false);
    addBox(group, 0.010, 0.010, 0.022, bayX1 - 0.007, sy - 0.005, 6.21, mats.brushedNickel, false, false);
  }
  buildAmenityBottles(group, 8.85, Y0 + 0.99, 6.21, mats, extraMats.amberGlass);
  buildAmenityBottles(group, 8.87, Y0 + 1.30, 6.21, mats, extraMats.amberGlass);

  // Full-height G-K return arm (X = 8.98..9.08, Z = 6.32..6.60) closing the shower from the 30 cm hanging cabinet (sheet 04/08)
  addBoxBounds(group, bayX1, 9.08, Y0, TILE_TOP, nhZ1, 6.60, mats.tileWaveMoodyBlue);
  addBoxBounds(group, bayX1, 9.08, TILE_TOP, Y1, nhZ1, 6.60, mats.wallWhite);
  // Linear floor drain (100 cm, lifted +2 mm above floor_f_laz_master Y=3.152 to avoid z-shimmer)
  buildLinearDrain(group, 8.60, Y0 + 0.002, 7.22, 1.00, 'z', mats); // shower axis X = 8.60 (48 cm from West wall) per WOD-KAN sheet 16

  // Exposed brushed-nickel thermostatic rain shower column on West wall (X = 8.14, Z = 7.23)
  buildShowerColumn(group, X0 + T, Y0, 7.23, '+x', mats, 2.20);

  // Clear opti-white 3-pane frameless glass enclosure along X = 9.08, H = 2.00 m (Y = 3.15..5.15)
  // Split into 3 frameless panes along Z: North fixed 6.60..6.74 + hinged door 6.74..7.44 + South fixed 7.44..8.14, slim top bar
  const encX = 9.08;
  const encH = 2.00;
  const northPaneZ1 = 6.74;
  const southPaneZ0 = 7.44;
  // 1) Narrow North fixed frameless clear glass pane (Z = 6.60..6.74)
  addBoxBounds(group, encX - 0.004, encX + 0.004, Y0 + 0.01, Y0 + encH - 0.01, 6.60, northPaneZ1, mats.clearGlass, false, false);
  addBoxBounds(group, encX - 0.008, encX + 0.008, Y0, Y0 + 0.012, 6.60, northPaneZ1, mats.brushedNickel);
  // 2) Narrow South fixed frameless clear glass pane (Z = 7.44..8.14)
  addBoxBounds(group, encX - 0.004, encX + 0.004, Y0 + 0.01, Y0 + encH - 0.01, southPaneZ0, Z1 - T, mats.clearGlass, false, false);
  addBoxBounds(group, encX - 0.008, encX + 0.008, Y0, Y0 + encH, Z1 - T - 0.012, Z1 - T, mats.brushedNickel);
  addBoxBounds(group, encX - 0.008, encX + 0.008, Y0, Y0 + 0.012, southPaneZ0, Z1 - T, mats.brushedNickel);
  // Slim continuous top bar across all 3 panes + slim horizontal return bar to West shower wall
  addBoxBounds(group, encX - 0.008, encX + 0.008, Y0 + encH - 0.012, Y0 + encH, 6.60, Z1 - T, mats.brushedNickel);
  addBoxBounds(group, X0 + T, encX, Y0 + encH - 0.012, Y0 + encH, southPaneZ0, southPaneZ0 + 0.014, mats.brushedNickel);

  // 3) Center interactive hinged frameless clear glass shower door (Z = 6.74..7.44, width 0.70 m, hinged at Z = 6.74)
  const shDoorPivot = new THREE.Group();
  shDoorPivot.position.set(encX, Y0, northPaneZ1);
  group.add(shDoorPivot);
  // Frameless glass leaf (local Z = 0.004..0.696)
  addBoxBounds(shDoorPivot, -0.004, 0.004, 0.014, encH - 0.014, 0.004, 0.696, mats.clearGlass, false, false);
  // Two slim glass-to-glass brushed-nickel hinges
  addBox(shDoorPivot, 0.018, 0.055, 0.042, 0, 0.30, 0.020, mats.brushedNickel);
  addBox(shDoorPivot, 0.018, 0.055, 0.042, 0, 1.70, 0.020, mats.brushedNickel);
  // Minimal flush finger-pull knob only (bulky tubular pull handle removed!)
  const shKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.036, 14), mats.brushedNickel);
  shKnob.rotation.z = Math.PI * 0.5;
  shKnob.position.set(0, 1.10, 0.64);
  shDoorPivot.add(shKnob);

  interactives.registerOpenable({
    id: 'bath_master_shower_door',
    label: 'Szklane drzwi prysznicowe (Łazienka Master)',
    type: 'hingeY',
    object: shDoorPivot,
    closedVal: 0,
    openVal: -Math.PI * 0.45, // +Z swings inward into -X walk-in shower (clears WC, F1_15A & open vanity drawer!)
  });

  // --- North Double Vanity & Left 30 cm Wall-Hung Tall Cabinet (Arkusz 50 — P12) ---
  const masterOak = mats.mediumSmokedOak || mats.darkOak;
  const mvX0 = 9.38, mvX1 = X1; // 160 cm main vanity (X = 9.38..10.98)
  const mvY0 = 3.53, mvY1 = 4.03; // 50 cm carcass & drawers (Y = 3.53..4.03, 38 cm open floor below!)
  const ctY0 = 4.03, ctY1 = 4.05; // 2 cm terrazzo countertop -> top at exact +90 cm (4.05)!
  const mvZ1 = 6.60;              // 50 cm depth (Z = 6.10..6.60, zero front overhang!)

  // 1) Left 30 cm Module (X = 9.08..9.38, Z = 6.10..6.60, Y = 3.53..5.75):
  // Wall-hung rectangular tall cabinet 30 × 50 × 222 cm (38 cm open floor underneath!)
  // 2 interactive tip-on left-hinged doors: lower 52 cm (3.53..4.05, w/ internal drawer) + upper 170 cm (4.05..5.75, w/ 4 inner shelves = 5×32 cm bays)!
  const tcX0 = 9.08, tcX1 = 9.38;
  const tcZ1 = mvZ1 - 0.020; // 6.58 (behind 2 cm flush doors)
  // Outer oak sides & visible underside
  addBoxBounds(group, tcX0, tcX0 + 0.020, mvY0, Y1, Z0, tcZ1, masterOak);
  addBoxBounds(group, tcX1 - 0.020, tcX1, mvY0, Y1, Z0, tcZ1, masterOak);
  addBoxBounds(group, tcX0, tcX1, mvY0, mvY0 + 0.020, Z0, tcZ1, masterOak);
  // Light-laminate back, top, mid-divider (at Y = 4.03..4.05) & 4 upper shelves (5×32 cm bays!)
  addBoxBounds(group, tcX0 + 0.020, tcX1 - 0.020, mvY0 + 0.020, Y1 - 0.020, Z0, Z0 + 0.018, extraMats.lightLaminate);
  addBoxBounds(group, tcX0 + 0.020, tcX1 - 0.020, Y1 - 0.020, Y1, Z0, tcZ1, extraMats.lightLaminate);
  addBoxBounds(group, tcX0 + 0.020, tcX1 - 0.020, 4.03, 4.05, Z0 + 0.018, tcZ1, extraMats.lightLaminate);
  for (const sy of [4.37, 4.71, 5.05, 5.39]) {
    addBoxBounds(group, tcX0 + 0.020, tcX1 - 0.020, sy, sy + 0.020, Z0 + 0.018, tcZ1 - 0.008, extraMats.lightLaminate);
  }
  buildRolledTowel(group, 9.23, 4.43, 6.34, 0.22, 0.038, 'z', mats.creamBoucle);
  buildRolledTowel(group, 9.23, 4.77, 6.34, 0.22, 0.038, 'z', extraMats.sageLinen);
  // Internal drawer inside lower 52 cm bay (Y = 3.56..3.76)
  addBoxBounds(group, tcX0 + 0.026, tcX1 - 0.026, 3.56, 3.575, Z0 + 0.03, tcZ1 - 0.015, extraMats.lightLaminate);
  addBoxBounds(group, tcX0 + 0.026, tcX0 + 0.040, 3.575, 3.74, Z0 + 0.03, tcZ1 - 0.015, extraMats.lightLaminate);
  addBoxBounds(group, tcX1 - 0.040, tcX1 - 0.026, 3.575, 3.74, Z0 + 0.03, tcZ1 - 0.015, extraMats.lightLaminate);
  addBoxBounds(group, tcX0 + 0.026, tcX1 - 0.026, 3.575, 3.74, Z0 + 0.03, Z0 + 0.044, extraMats.lightLaminate);
  addBoxBounds(group, tcX0 + 0.026, tcX1 - 0.026, 3.575, 3.76, tcZ1 - 0.031, tcZ1 - 0.015, extraMats.lightLaminate);

  // Lower interactive tip-on left-hinged door (52 cm: Y = 3.53..4.05, X = 9.08..9.38)
  const tallBotPivot = new THREE.Group();
  tallBotPivot.position.set(tcX0 + 0.002, mvY0, mvZ1);
  addBoxBounds(tallBotPivot, 0.0, 0.296, 0.002, 0.518, -0.020, 0.0, masterOak);
  group.add(tallBotPivot);
  interactives.registerOpenable({
    id: 'bath_master_tall_cab_bot',
    label: 'Lewy słupek 30 cm — dolne drzwi tip-on (Master)',
    type: 'hingeY',
    object: tallBotPivot,
    closedVal: 0,
    openVal: -Math.PI * 0.48,
  });

  // Upper interactive tip-on left-hinged door (170 cm: Y = 4.05..5.75, X = 9.08..9.38)
  const tallTopPivot = new THREE.Group();
  tallTopPivot.position.set(tcX0 + 0.002, ctY1, mvZ1);
  addBoxBounds(tallTopPivot, 0.0, 0.296, 0.002, Y1 - ctY1 - 0.003, -0.020, 0.0, masterOak);
  group.add(tallTopPivot);
  interactives.registerOpenable({
    id: 'bath_master_tall_cab_top',
    label: 'Lewy słupek 30 cm — górne drzwi tip-on (Master)',
    type: 'hingeY',
    object: tallTopPivot,
    closedVal: 0,
    openVal: -Math.PI * 0.48,
  });

  // 2) Floating smoked-oak double vanity carcass (160 × 50 × 50 cm, X = 9.38..10.98, Z = 6.10..6.60, Y = 3.53..4.03)
  addBoxBounds(group, mvX0, mvX0 + 0.020, mvY0, mvY1, Z0, mvZ1 - 0.025, extraMats.lightLaminate);
  addBoxBounds(group, 10.17, 10.19, mvY0, mvY1, Z0, mvZ1 - 0.025, extraMats.lightLaminate);
  addBoxBounds(group, 10.60, 10.62, mvY0 + 0.020, mvY1, Z0 + T, mvZ1 - 0.035, extraMats.lightLaminate); // siphon/laundry divider
  addBoxBounds(group, mvX1 - 0.020, mvX1, mvY0, mvY1, Z0, mvZ1 - 0.025, masterOak);
  addBoxBounds(group, mvX0, mvX1, mvY0, mvY0 + 0.022, Z0, mvZ1 - 0.025, masterOak);
  addBoxBounds(group, mvX0, 10.62, mvY0, mvY1, Z0 + T, Z0 + T + 0.018, extraMats.lightLaminate);

  // Smoked-oak pass-through wall cutout sleeve aligned EXACTLY with structural opening X = 10.62..10.96, Y = 3.55..3.93, Z = 5.98..6.10
  addBoxBounds(group, 10.62, 10.96, 3.55, 3.566, 5.98, 6.14, masterOak);
  addBoxBounds(group, 10.62, 10.96, 3.53, 3.55, Z0, 6.14, masterOak);
  addBoxBounds(group, 10.62, 10.96, 3.914, 3.93, 5.98, Z0, masterOak);
  addBoxBounds(group, 10.62, 10.636, 3.55, 3.93, 5.98, Z0, masterOak);
  addBoxBounds(group, 10.944, 10.96, 3.55, 3.93, 5.98, Z0, masterOak);

  // Helper: RISS BIG 480 mm slender rounded D-pull (r = 0.0065) in deeper muted eucalyptus-green
  const drwW = 0.796;
  const drwH = mvY1 - mvY0; // exact 50 cm (0.50 m)
  const pullYMid = drwH * 0.5;
  const addRissBigPull = (parentDrw) => {
    const halfLen = 0.24; // 480 mm total width
    const cx = drwW * 0.5;
    const pts = [
      new THREE.Vector3(cx - halfLen, pullYMid, 0.023),
      new THREE.Vector3(cx - halfLen, pullYMid, 0.042),
      new THREE.Vector3(cx - halfLen + 0.016, pullYMid, 0.052),
      new THREE.Vector3(cx, pullYMid, 0.052),
      new THREE.Vector3(cx + halfLen - 0.016, pullYMid, 0.052),
      new THREE.Vector3(cx + halfLen, pullYMid, 0.042),
      new THREE.Vector3(cx + halfLen, pullYMid, 0.023),
    ];
    const pullMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.0065, 12, false),
      extraMats.masterPullGreen
    );
    setShadows(pullMesh, false, false);
    parentDrw.add(pullMesh);
  };

  // Left interactive drawer (X = 9.38..10.18, slideZ pulling South +Z)
  const mvLeftBase = new THREE.Group();
  mvLeftBase.position.set(mvX0, mvY0, mvZ1 - 0.025);
  group.add(mvLeftBase);
  const mvLeft = new THREE.Group();
  mvLeftBase.add(mvLeft);
  addBoxBounds(mvLeft, 0.002, drwW, 0.002, drwH - 0.004, 0.0, 0.025, masterOak);
  addRissBigPull(mvLeft);
  // Light-laminate drawer interior box + organized toiletries
  addBoxBounds(mvLeft, 0.025, drwW - 0.025, 0.025, 0.04, -0.42, 0.0, extraMats.lightLaminate);
  addBoxBounds(mvLeft, 0.025, 0.04, 0.04, 0.24, -0.42, 0.0, extraMats.lightLaminate);
  addBoxBounds(mvLeft, drwW - 0.04, drwW - 0.025, 0.04, 0.24, -0.42, 0.0, extraMats.lightLaminate);
  addBoxBounds(mvLeft, 0.025, drwW - 0.025, 0.04, 0.24, -0.42, -0.405, extraMats.lightLaminate);
  buildRolledTowel(mvLeft, 0.22, 0.085, -0.20, 0.26, 0.042, 'z', mats.creamBoucle);
  buildRolledTowel(mvLeft, 0.34, 0.085, -0.20, 0.26, 0.042, 'z', mats.creamBoucle);
  addBox(mvLeft, 0.20, 0.08, 0.24, 0.58, 0.08, -0.20, extraMats.masterSageGrey);

  interactives.registerOpenable({
    id: 'bath_master_vanity_left',
    label: 'Lewa szuflada umywalkowa (Łazienka Master)',
    type: 'slideZ',
    object: mvLeft,
    closedVal: 0,
    openVal: 0.34,
  });

  // Right interactive drawer (X = 10.18..10.98) with siphon dividers + separate independent pass-through laundry drawer!
  const mvRightBase = new THREE.Group();
  mvRightBase.position.set(10.18, mvY0, mvZ1 - 0.025);
  group.add(mvRightBase);
  const mvRight = new THREE.Group();
  mvRightBase.add(mvRight);
  addBoxBounds(mvRight, 0.002, drwW, 0.002, drwH - 0.004, 0.0, 0.025, masterOak);
  addRissBigPull(mvRight);
  // Left & siphon sub-compartment box (33 cm + divider + siphon U-clearance, light laminate)
  addBoxBounds(mvRight, 0.022, 0.415, 0.025, 0.04, -0.42, 0.0, extraMats.lightLaminate);
  addBoxBounds(mvRight, 0.022, 0.038, 0.04, 0.24, -0.42, 0.0, extraMats.lightLaminate);
  addBoxBounds(mvRight, 0.399, 0.415, 0.04, 0.24, -0.42, 0.0, extraMats.lightLaminate);
  addBoxBounds(mvRight, 0.022, 0.415, 0.04, 0.24, -0.42, -0.405, extraMats.lightLaminate);
  // Siphon organizer dividers inside right drawer bay
  addBoxBounds(mvRight, 0.22, 0.236, 0.04, 0.20, -0.405, -0.18, extraMats.lightLaminate);
  addBoxBounds(mvRight, 0.22, 0.40, 0.04, 0.20, -0.196, -0.18, extraMats.lightLaminate);

  interactives.registerOpenable({
    id: 'bath_master_vanity_laundry',
    label: 'Prawa szuflada umywalkowa (Łazienka Master)',
    type: 'slideZ',
    object: mvRight,
    closedVal: 0,
    openVal: 0.36,
  });

  // Independent Pass-Through Laundry Drawer cleanly FLUSH with Pralnia wall (Z = 5.98..6.55, X = 10.64..10.94, Y = 3.57..3.91)
  // Slides independently -Z into Pralnia (and accessible from Master Bath when mvRight is open)!
  const passBase = new THREE.Group();
  passBase.position.set(10.64, 3.57, 5.98);
  group.add(passBase);
  const passDrw = new THREE.Group();
  passBase.add(passDrw);
  const pbW = 0.30; // X = 10.64..10.94 (clears 10.636..10.944 sleeve!)
  const pbH = 0.34; // Y = 3.57..3.91 (clears 3.566..3.914 sleeve!)
  const pbD = 0.56; // Z = 5.98..6.54 (100% flush at Z = 5.98 Pralnia wall, behind Z = 6.575 bath front!)
  // Bottom, sides, front (bath side) & flush Pralnia face (Z = 0.0..0.018 at world Z = 5.98!)
  addBoxBounds(passDrw, 0.0, pbW, 0.0, 0.016, 0.0, pbD, extraMats.lightLaminate);
  addBoxBounds(passDrw, 0.0, 0.016, 0.016, pbH - 0.03, 0.0, pbD, extraMats.lightLaminate);
  addBoxBounds(passDrw, pbW - 0.016, pbW, 0.016, pbH - 0.03, 0.0, pbD, extraMats.lightLaminate);
  addBoxBounds(passDrw, 0.0, pbW, 0.016, pbH - 0.03, pbD - 0.016, pbD, extraMats.lightLaminate);
  // Flush Pralnia-side front face with neat recessed finger-pull cutout at top
  addBoxBounds(passDrw, 0.0, pbW, 0.0, pbH - 0.032, 0.0, 0.018, mats.greigeMdf);
  addBoxBounds(passDrw, 0.0, 0.09, pbH - 0.032, pbH, 0.0, 0.018, mats.greigeMdf);
  addBoxBounds(passDrw, pbW - 0.09, pbW, pbH - 0.032, pbH, 0.0, 0.018, mats.greigeMdf);
  buildRolledTowel(passDrw, pbW * 0.5, 0.070, 0.28, 0.22, 0.050, 'x', mats.creamBoucle);
  buildRolledTowel(passDrw, pbW * 0.5, 0.165, 0.20, 0.22, 0.048, 'x', extraMats.sageLinen);
  buildRolledTowel(passDrw, pbW * 0.5, 0.165, 0.38, 0.22, 0.048, 'x', mats.curtainBeige);

  interactives.registerOpenable({
    id: 'bath_master_laundry_passthrough',
    label: 'Szuflada przelotowa na pranie (Pralnia ↔ Master)',
    type: 'slideZ',
    object: passDrw,
    closedVal: 0,
    openVal: -0.34,
  });

  // 3) 160 cm terrazzo countertop (X = 9.38..10.98, Z = 6.10..6.60, Y = 4.03..4.05, zero front overhang!)
  // Cutouts for two 48 × 31 cm undermount sinks: X = 9.54..10.02 & 10.34..10.82, Z = 6.22..6.53
  addBoxBounds(group, mvX0, mvX1, ctY0, ctY1, Z0, 6.22, mats.terrazzoMaster);         // back strip
  addBoxBounds(group, mvX0, mvX1, ctY0, ctY1, 6.53, mvZ1, mats.terrazzoMaster);       // front strip (zero overhang!)
  addBoxBounds(group, mvX0, 9.54, ctY0, ctY1, 6.22, 6.53, mats.terrazzoMaster);       // left bridge (16 cm)
  addBoxBounds(group, 10.02, 10.34, ctY0, ctY1, 6.22, 6.53, mats.terrazzoMaster);     // center bridge (32 cm)
  addBoxBounds(group, 10.82, mvX1, ctY0, ctY1, 6.22, 6.53, mats.terrazzoMaster);      // right bridge (16 cm)

  // 30 cm high terrazzo backsplash (Y = 4.05..4.35, meets mirror Y = 4.35 with ZERO white gap!)
  addBoxBounds(group, mvX0, mvX1, ctY1, 4.35, Z0, Z0 + 0.022, mats.terrazzoMaster);

  // 30 × 50 × 2 cm East wall terrazzo side splash with R20 top-front curve (Arkusz 50 PRZEKRÓJ BB!)
  {
    const ssShape = new THREE.Shape();
    ssShape.moveTo(0, 0);
    ssShape.lineTo(0.50, 0);
    ssShape.lineTo(0.50, 0.10); // 0.30 - 0.20 R20
    ssShape.absarc(0.30, 0.10, 0.20, 0, Math.PI * 0.5, false);
    ssShape.lineTo(0, 0.30);
    ssShape.closePath();
    const ssGeo = new THREE.ExtrudeGeometry(ssShape, { depth: 0.020, bevelEnabled: false, curveSegments: 24 });
    ssGeo.rotateY(-Math.PI * 0.5); // Shape +X -> +Z, Shape +Y -> +Y, Extrude +Z -> -X
    applyBoxUVs(ssGeo, 1.20, X1 - T, ctY1, Z0);
    const ssMesh = new THREE.Mesh(ssGeo, mats.terrazzoMaster);
    ssMesh.position.set(X1 - T, ctY1, Z0); // X = 10.948..10.968, Y = 4.05..4.35, Z = 6.10..6.60
    setShadows(ssMesh, false, true);
    group.add(ssMesh);
  }

  // Two white undermount sinks (48 × 31 cm) + single-lever brushed-nickel mixers
  for (const sx of [9.78, 10.58]) {
    const sW = 0.48, sD = 0.31, sH = 0.14;
    const xA = sx - sW * 0.5, xB = sx + sW * 0.5;
    const zA = 6.22, zB = 6.22 + sD;
    addBoxBounds(group, xA, xB, ctY0 - sH, ctY0 - sH + 0.018, zA, zB, mats.ceramicWhite);
    addBoxBounds(group, xA, xB, ctY0 - sH, ctY0 + 0.002, zA, zA + 0.016, mats.ceramicWhite);
    addBoxBounds(group, xA, xB, ctY0 - sH, ctY0 + 0.002, zB - 0.016, zB, mats.ceramicWhite);
    addBoxBounds(group, xA, xA + 0.016, ctY0 - sH, ctY0 + 0.002, zA, zB, mats.ceramicWhite);
    addBoxBounds(group, xB - 0.016, xB, ctY0 - sH, ctY0 + 0.002, zA, zB, mats.ceramicWhite);
    addCylinder(group, 0.022, 0.022, 0.006, 16, sx, ctY0 - sH + 0.020, (zA + zB) * 0.5, mats.brushedNickel, false, true);
    buildFaucet(group, sx, ctY1, 6.165, '+z', false, mats);
  }
  // Clear glass diffuser bottle + black diffuser reeds at vanity right (X = 10.88, Z = 6.26, clear of East side splash 10.948)
  addCylinder(group, 0.028, 0.030, 0.105, 18, 10.88, ctY1 + 0.0525, 6.26, mats.clearGlass, false, false);
  addCylinder(group, 0.023, 0.025, 0.052, 16, 10.88, ctY1 + 0.028, 6.26, extraMats.diffuserOil, false, false);
  addCylinder(group, 0.012, 0.014, 0.022, 12, 10.88, ctY1 + 0.112, 6.26, mats.matteBlack, false, false);
  for (const [rx, rz] of [[0.09, 0.06], [-0.08, 0.07], [0.03, -0.09], [-0.07, -0.05], [0.10, -0.03]]) {
    const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.22, 6), mats.matteBlack);
    rd.position.set(10.88 + rx * 0.11, ctY1 + 0.18, 6.26 + rz * 0.11);
    rd.rotation.set(rz * 1.4, 0, -rx * 1.4);
    group.add(rd);
  }

  // 4) Wide Arched Frameless Mirror (X = 9.38..10.98, Y = 4.35..5.55, R70 top corners, FLUSH with terrazzo backsplash at Z = 6.122!)
  const archMirShape = createArchedShape(1.60, 1.20, 0.70, 'both');
  const mirGlassGeo = new THREE.ExtrudeGeometry(archMirShape, { depth: 0.006, bevelEnabled: false, curveSegments: 32 });
  const mirFace = new THREE.Mesh(mirGlassGeo, mats.mirror);
  mirFace.position.set(mvX0, 4.35, Z0 + 0.016); // Z = 6.116..6.122 -> flush with 2.2 cm backsplash!
  setShadows(mirFace, false, false);
  group.add(mirFace);

  // 5) Wall-mounted brushed-nickel swivel makeup mirror on East wall (X = 10.95, Z = 6.45, Y = 4.65)
  const mkG = new THREE.Group();
  mkG.position.set(X1 - T, 4.65, 6.45);
  const mkBase = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 16), mats.brushedNickel);
  mkBase.rotation.z = Math.PI * 0.5;
  mkBase.position.set(-0.006, 0, 0);
  mkG.add(mkBase);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 10), mats.brushedNickel);
  arm1.rotation.z = Math.PI * 0.5;
  arm1.rotation.y = 0.35;
  arm1.position.set(-0.07, 0, 0.025);
  mkG.add(arm1);
  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 10), mats.brushedNickel);
  arm2.rotation.z = Math.PI * 0.5;
  arm2.rotation.y = -0.25;
  arm2.position.set(-0.18, 0, 0.035);
  mkG.add(arm2);
  const mkHead = new THREE.Group();
  mkHead.position.set(-0.24, 0, 0.02);
  mkHead.rotation.y = -0.35;
  const mkRim = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.014, 24), mats.brushedNickel);
  mkRim.rotation.z = Math.PI * 0.5;
  setShadows(mkRim, true, true);
  mkHead.add(mkRim);
  const mkGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.016, 24), mats.mirror);
  mkGlass.rotation.z = Math.PI * 0.5;
  mkHead.add(mkGlass);
  mkG.add(mkHead);
  group.add(mkG);

  // --- South Window & Low Geberit Wall (Arkusz 51 — P13: 190 × 20 × 87 cm, Z = 7.95..8.15, X = 9.08..10.98) ---
  // Flush mitered front (zero 4 mm lip!), green MDF top extends into window reveal ext_f_s5 (X = 9.08..10.28, Z = 8.15..8.37)!
  const gebZ0 = 7.95;
  const gebY1 = 4.02; // exact H = 87 cm (Y = 3.15..4.02, flush under ext_f_s5 window frame!)
  // Low muted grey-sage MDF Geberit box under South window (X = 9.08..10.28, Y = 3.15..4.00)
  addBoxBounds(group, 9.08, 10.28, Y0, gebY1 - 0.02, gebZ0, Z1, extraMats.masterSageGrey);
  // Flush mitered 2 cm top slab (Y = 4.00..4.02, Z = 7.95..8.15 — ZERO front lip!)
  addBoxBounds(group, 9.08, X1, gebY1 - 0.02, gebY1, gebZ0, Z1, extraMats.masterSageGrey);
  // Green MDF top extension into South window reveal ext_f_s5 under window frame (X = 9.08..10.28, Z = 8.15..8.37)
  addBoxBounds(group, 9.08, 10.28, gebY1 - 0.02, gebY1, Z1, 8.37, extraMats.masterSageGrey);

  // Top-mounted Geberit Omega 20 chrome/brushed-nickel flush plate with 2 circular round chrome/mirror buttons (r = 0.028 & r = 0.020)
  addBoxBounds(group, 9.57, 9.79, gebY1, gebY1 + 0.005, 8.00, 8.11, mats.brushedNickel, false, true);
  addCylinder(group, 0.028, 0.028, 0.004, 24, 9.642, gebY1 + 0.006, 8.055, mats.mirror, false, false);
  addCylinder(group, 0.020, 0.020, 0.004, 24, 9.726, gebY1 + 0.006, 8.055, mats.mirror, false, false);

  // Wall-hung white Geberit AquaClean WC facing North (-Z)
  buildWallHungWC(group, 9.68, Y0, gebZ0, '-z', mats);

  // White Geberit AquaClean wall remote on West side of WC (X = 9.25, Y = 3.85) with subtle light-grey button dots
  buildGeberitRemote(group, 9.25, 3.85, gebZ0, '-z', mats, extraMats.remoteDotGrey);

  // Trailing potted plant on ledge at X = 9.98 (clears F_SKT_10 and bath_master_geberit_cab door swing!)
  const plantG = new THREE.Group();
  plantG.position.set(9.98, gebY1, 8.04);
  addCylinder(plantG, 0.064, 0.052, 0.125, 18, 0, 0.0625, 0, mats.ceramicWhite);
  addCylinder(plantG, 0.056, 0.056, 0.012, 14, 0, 0.122, 0, mats.darkOak, false, false);
  // Lush foliage crown + cascading trailing vines over front edge of ledge (-Z)
  for (const [fx, fy, fz, fr] of [
    [0, 0.155, 0, 0.055], [-0.04, 0.145, -0.02, 0.042], [0.045, 0.148, 0.01, 0.044], [0.01, 0.175, -0.02, 0.040],
  ]) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(fr, 10, 8), mats.oliveMdf);
    mound.position.set(fx, fy, fz);
    setShadows(mound, true, true);
    plantG.add(mound);
  }
  const vineDefs = [
    [[-0.03, 0.13, -0.04], [-0.045, 0.06, -0.095], [-0.055, -0.08, -0.108], [-0.045, -0.22, -0.112]],
    [[0.01, 0.13, -0.05], [0.015, 0.03, -0.102], [0.022, -0.14, -0.114], [0.010, -0.27, -0.110]],
    [[0.045, 0.12, -0.03], [0.065, 0.04, -0.090], [0.072, -0.09, -0.104], [0.060, -0.19, -0.106]],
  ];
  for (const vPts of vineDefs) {
    const vc = new THREE.CatmullRomCurve3(vPts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const stem = new THREE.Mesh(new THREE.TubeGeometry(vc, 12, 0.003, 6, false), mats.oliveMdf);
    plantG.add(stem);
    for (let k = 1; k <= 5; k++) {
      const pt = vc.getPoint(k / 5.2);
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), k % 2 === 0 ? mats.sageMdf : mats.oliveMdf);
      lf.scale.set(0.8, 1.3, 0.35);
      lf.position.copy(pt);
      lf.rotation.set(0.25, k * 0.7, 0.2);
      plantG.add(lf);
    }
  }
  group.add(plantG);

  // Side muted grey-sage storage cabinet (X = 10.28..10.98, Y = 3.15..4.02, Z = 7.95..8.15):
  // 68 cm tip-on door (X = 10.28..10.96) + 2 cm visible East blenda (X = 10.96..10.98), inner shelf centered (40 + 2 + 42 cm)!
  addBoxBounds(group, 10.28, 10.30, Y0, gebY1 - 0.02, gebZ0 + 0.02, Z1, extraMats.masterSageGrey);
  // 2 cm visible East blenda flush with front at Z = 7.95
  addBoxBounds(group, 10.96, X1, Y0, gebY1 - 0.02, gebZ0, Z1, extraMats.masterSageGrey);
  addBoxBounds(group, 10.28, 10.96, Y0, Y0 + 0.02, gebZ0 + 0.02, Z1, extraMats.masterSageGrey);
  addBoxBounds(group, 10.28, 10.96, Y0, gebY1 - 0.02, Z1 - 0.02, Z1, extraMats.masterSageGrey);
  // Centered inner shelf (40 cm lower bay: 3.17..3.57, 2 cm shelf: 3.57..3.59, 41..42 cm upper bay: 3.59..4.00)
  addBoxBounds(group, 10.30, 10.96, 3.57, 3.59, gebZ0 + 0.022, Z1 - 0.02, extraMats.masterSageGrey);
  addCylinder(group, 0.052, 0.052, 0.105, 14, 10.52, 3.6425, 8.05, mats.whiteMdf, false, true);
  addCylinder(group, 0.052, 0.052, 0.105, 14, 10.66, 3.6425, 8.05, mats.whiteMdf, false, true);

  // Handleless 68 cm interactive tip-on door hinged at East blenda inner edge (X = 10.96, Z = 7.95)
  const gebCabPivot = new THREE.Group();
  gebCabPivot.position.set(10.96, Y0, gebZ0);
  const gDoorW = 0.676; // 68 cm minus 2 mm reveals
  addBoxBounds(gebCabPivot, -gDoorW - 0.002, -0.002, 0.004, gebY1 - Y0 - 0.022, 0.0, 0.020, extraMats.masterSageGrey);
  group.add(gebCabPivot);

  interactives.registerOpenable({
    id: 'bath_master_geberit_cab',
    label: 'Szafka obok WC (Łazienka Master)',
    type: 'hingeY',
    object: gebCabPivot,
    closedVal: 0,
    openVal: -Math.PI * 0.47,
  });

  // Brushed-nickel TP holder & wall-hung Omnires Modern Project toilet brush (Y0 + 0.22, slim cup r=0.038, h=0.17 + wall bracket to Z=7.95)
  buildTPHolder(group, 10.16, 3.74, gebZ0, '-z', mats);
  {
    const tbX = 9.22, tbY = Y0 + 0.22, tbZ = 7.875;
    // Slim cylindrical brush cup
    addCylinder(group, 0.038, 0.038, 0.17, 20, tbX, tbY, tbZ, mats.brushedNickel);
    // Slender brush handle rising from cup
    addCylinder(group, 0.006, 0.006, 0.21, 10, tbX, tbY + 0.165, tbZ, mats.brushedNickel);
    // Brushed-nickel wall mounting bracket & rosette attached to Geberit face Z = 7.95
    addBox(group, 0.018, 0.014, gebZ0 - tbZ, tbX, tbY + 0.055, (tbZ + gebZ0) * 0.5, mats.brushedNickel);
    const tbRos = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16), mats.brushedNickel);
    tbRos.rotation.x = Math.PI * 0.5;
    tbRos.position.set(tbX, tbY + 0.055, gebZ0 - 0.004);
    group.add(tbRos);
  }

  // Vertical white tubular electric towel radiator (Rolo, 120×20 cm) East of South window (X = 10.60, Y = 4.72, Z = 8.10)
  // Projecting brushed-nickel towel bars replaced with 2 small round white hook pegs
  const rolo = new THREE.Group();
  rolo.position.set(10.60, 4.72, 8.10);
  for (const tx of [-0.075, -0.025, 0.025, 0.075]) {
    addCylinder(rolo, 0.016, 0.016, 1.20, 14, tx, 0, 0, mats.ceramicWhite);
  }
  const manTop = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.20, 12), mats.ceramicWhite);
  manTop.rotation.z = Math.PI * 0.5;
  manTop.position.set(0, 0.54, 0);
  rolo.add(manTop);
  const manBot = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.20, 12), mats.ceramicWhite);
  manBot.rotation.z = Math.PI * 0.5;
  manBot.position.set(0, -0.54, 0);
  rolo.add(manBot);
  for (const sy of [-0.54, 0.54]) {
    for (const sx of [-0.075, 0.075]) {
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.038, 10), mats.ceramicWhite);
      mount.rotation.x = Math.PI * 0.5;
      mount.position.set(sx, sy, 0.019);
      rolo.add(mount);
    }
  }
  // 2 small round white hook pegs protruding slightly North (-Z)
  for (const [px, py] of [[-0.025, 0.26], [0.025, -0.06]]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.026, 14), mats.ceramicWhite);
    stem.rotation.x = Math.PI * 0.5;
    stem.position.set(px, py, -0.025);
    rolo.add(stem);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.010, 16), mats.ceramicWhite);
    cap.rotation.x = Math.PI * 0.5;
    cap.position.set(px, py, -0.041);
    setShadows(cap, true, true);
    rolo.add(cap);
  }
  group.add(rolo);

  // Soft sage-linen Roman blind at top of South window (X = 9.08..10.28, Y = 5.12..5.50, Z = 8.11) + sage-grey flat valance pelmet
  const blindG = new THREE.Group();
  // Headrail
  addBoxBounds(blindG, 9.09, 10.27, 5.47, 5.50, 8.08, 8.13, mats.whiteMdf, false, true);
  // Sage-grey flat valance pelmet spanning across top of Roman blind
  addBoxBounds(blindG, 9.08, 10.28, 5.36, 5.50, 8.055, 8.075, extraMats.masterSageGrey, true, true);
  // 4 cascading soft pleated Roman blind folds (top fold tucked cleanly into headrail Y = 5.47..5.50)
  for (let i = 0; i < 4; i++) {
    const fy = 5.472 - i * 0.088;
    const fz = 8.105 - i * 0.004;
    addBoxBounds(blindG, 9.09, 10.27, fy - 0.095, fy, fz - 0.008, fz + 0.008, extraMats.sageLinen, true, true);
    const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.18, 10), extraMats.sageLinen);
    pleat.rotation.z = Math.PI * 0.5;
    pleat.position.set(9.68, fy - 0.095, fz - 0.006);
    blindG.add(pleat);
  }
  group.add(blindG);

  return group;
}

// ---------------------------------------------------------------------------
// Public Entry Point
// ---------------------------------------------------------------------------
export function buildBathrooms({ mats, interactives }) {
  // Register terrazzo & wall-tile materials for automatic world-space Box UV scaling
  // Values are world meters per 1.0 UV unit calibrated to each texture's grid & repeat:
  //   terrazzo* (2x2 repeat, 1 tile/canvas)      -> 1.20 m = 60x60 cm tiles
  //   tileMasiaOlive (2x2 repeat, 12x4 tiles)    -> 1.80 m = 7.5x22.5 cm vertical zellige
  //   tilePillWhite (2x2 repeat, 10x4 pills)     -> 1.60 m = 8x20 cm vertical elongated pills
  //   tileWaveMoodyBlue (2.5x2.5 repeat, 8x8)    -> 2.40 m = exact 12x12 cm Equipe Wave tiles
  //   tileCocoWhite / tileCocoVerd (2x2, 14x5)   -> 1.40 m = 5x14 cm Equipe Coco tiles
  const tileScales = [
    [mats.terrazzoGround, 1.20],
    [mats.terrazzoKids, 1.20],
    [mats.terrazzoMaster, 1.20],
    [mats.tileMasiaOlive, 1.80],
    [mats.tilePillWhite, 1.60],
    [mats.tileWaveMoodyBlue, 2.40],
    [mats.tileCocoWhite, 1.40],
    [mats.tileCocoVerd, 1.40],
  ];
  for (const [m, scale] of tileScales) {
    if (m) tiledBoxMats.set(m, scale);
  }

  const extraMats = {
    warmLed: new THREE.MeshStandardMaterial({
      color: 0xfff4df,
      emissive: 0xffe4b5,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    }),
    sageLinen: new THREE.MeshStandardMaterial({
      color: 0xadb4a6,
      roughness: 0.94,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
    amberGlass: new THREE.MeshStandardMaterial({
      color: 0x8b4d1d,
      roughness: 0.18,
      metalness: 0.05,
    }),
    diffuserOil: new THREE.MeshStandardMaterial({
      color: 0xd8cdb6,
      roughness: 0.12,
      metalness: 0.02,
      transparent: true,
      opacity: 0.65,
    }),
    remoteDotGrey: new THREE.MeshStandardMaterial({
      color: 0xc2c5c0,
      roughness: 0.55,
      metalness: 0.05,
    }),
    toyYellow: new THREE.MeshStandardMaterial({
      color: 0xe6be4a,
      roughness: 0.45,
      metalness: 0,
    }),
    toyCoral: new THREE.MeshStandardMaterial({
      color: 0xd4765a,
      roughness: 0.5,
      metalness: 0,
    }),
    glossyOliveBullnose: new THREE.MeshStandardMaterial({
      color: 0x788467,
      roughness: 0.16,
      metalness: 0.05,
    }),
    fluteRecessDark: new THREE.MeshStandardMaterial({
      color: 0x6b7660,
      roughness: 0.74,
      metalness: 0.02,
    }),
    towelGreyBeige: new THREE.MeshStandardMaterial({
      color: 0xb0aaa0,
      roughness: 0.94,
      metalness: 0,
    }),
    kidsDoveGreige: new THREE.MeshStandardMaterial({
      color: 0xd5d1c9,
      roughness: 0.68,
      metalness: 0.02,
    }),
    kidsGrooveShadow: new THREE.MeshStandardMaterial({
      color: 0xb5b1a8,
      roughness: 0.78,
      metalness: 0.02,
    }),
    kidsCeilingSage: new THREE.MeshStandardMaterial({
      color: 0x949b8b,
      roughness: 0.85,
      metalness: 0,
    }),
    kidsSagePutty: new THREE.MeshStandardMaterial({
      color: 0xaeb3a2,
      roughness: 0.66,
      metalness: 0.02,
    }),
    kidsConcreteSink: new THREE.MeshStandardMaterial({
      color: 0xb7bcb0,
      roughness: 0.72,
      metalness: 0.01,
    }),
    kidsConcreteSinkInner: new THREE.MeshStandardMaterial({
      color: 0xc3c7bd,
      roughness: 0.34,
      metalness: 0.02,
    }),
    desivaFrillPull: new THREE.MeshStandardMaterial({
      color: 0xc6cbbd,
      roughness: 0.55,
      metalness: 0.02,
    }),
    masterSageGrey: new THREE.MeshStandardMaterial({
      color: 0x868d7e,
      roughness: 0.64,
      metalness: 0.02,
    }),
    masterBaseboardSage: new THREE.MeshStandardMaterial({
      color: 0x858d7f,
      roughness: 0.66,
      metalness: 0.02,
    }),
    masterPullGreen: new THREE.MeshStandardMaterial({
      color: 0x59665c,
      roughness: 0.42,
      metalness: 0.35,
    }),
    lightLaminate: new THREE.MeshStandardMaterial({
      color: 0xeae6de,
      roughness: 0.56,
      metalness: 0.01,
    }),
  };

  const parterBathGroup = buildParterBathroom(mats, interactives, extraMats);

  const pietroBathsGroup = new THREE.Group();
  pietroBathsGroup.name = 'lazienki_pietro';
  pietroBathsGroup.add(buildKidsBathroom(mats, interactives, extraMats));
  pietroBathsGroup.add(buildMasterBathroom(mats, interactives, extraMats));

  return { parterBathGroup, pietroBathsGroup };
}

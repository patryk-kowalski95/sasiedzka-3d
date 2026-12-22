import * as THREE from 'three';

/**
 * Builds a proportionally accurate 2015 Mercedes-Benz B 180 (W246 Facelift)
 * parked under the South-West carport ("wiata").
 *
 * Real W246 Facelift dimensions:
 * - Length:    4.39 m  (local Z: -2.195 .. +2.195, +Z = front nose)
 * - Width:     1.79 m  (body X: -0.895 .. +0.895; with mirrors ~2.00 m)
 * - Height:    1.56 m  (local Y: 0.000 .. 1.560, tires grounded at Y = 0.000)
 * - Wheelbase: 2.70 m  (front axle z = +1.36, rear axle z = -1.34, wheel R = 0.315 m)
 *
 * Performance: ZERO transmission materials, castShadow = false on all sub-meshes,
 * grounded via soft baked contact-shadow quad beneath the chassis.
 */

function createPolishPlateMaterial(text = 'WA 7896E') {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.45, metalness: 0.08 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');

  // Crisp white reflective plate base + slim black perimeter border
  ctx.fillStyle = '#f5f6f8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#1d2024';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  // Left EU blue band with PL & stars ring
  ctx.fillStyle = '#1545a8';
  ctx.fillRect(4, 4, 34, 56);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(21, 22, 7.5, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([2, 2.5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PL', 21, 47);

  // Bold embossed Polish registration number
  ctx.fillStyle = '#141619';
  ctx.font = 'bold 34px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 145, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.36,
    metalness: 0.10,
  });
  mat.userData.hasPbrMaps = true;
  return mat;
}

function createContactShadowMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshBasicMaterial({ color: 0x101214, transparent: true, opacity: 0.32, depthWrite: false });
  }
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 128, 22, 64, 128, 122);
  g.addColorStop(0.0, 'rgba(12, 14, 18, 0.56)');
  g.addColorStop(0.55, 'rgba(12, 14, 18, 0.36)');
  g.addColorStop(0.82, 'rgba(12, 14, 18, 0.12)');
  g.addColorStop(1.0, 'rgba(12, 14, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  mat.userData.hasPbrMaps = true;
  return mat;
}

function addBox(parent, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildMercedesStar(radius, chromeMat, blackMat) {
  const star = new THREE.Group();
  // Dark circular medallion backing
  const backing = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, 0.008, 20), blackMat);
  backing.rotation.x = Math.PI / 2;
  backing.position.z = -0.002;
  star.add(backing);

  // Outer chrome ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.105, 8, 24), chromeMat);
  ring.position.z = 0.004;
  star.add(ring);

  // 3 tapered star blades (120 deg apart: top 90 deg, lower-left 210 deg, lower-right 330 deg)
  for (let i = 0; i < 3; i++) {
    const ang = Math.PI / 2 + i * ((Math.PI * 2) / 3);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.145, radius * 0.94, 4), chromeMat);
    blade.position.set(Math.cos(ang) * radius * 0.45, Math.sin(ang) * radius * 0.45, 0.005);
    blade.rotation.z = ang - Math.PI / 2;
    blade.scale.set(1, 1, 0.42);
    star.add(blade);
  }
  // Tiny chrome center hub
  const hub = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.14, 10, 8), chromeMat);
  hub.scale.set(1, 1, 0.55);
  hub.position.z = 0.006;
  star.add(hub);
  return star;
}

function buildAlloyWheel(tireMat, alloyMat, darkInnerMat, discMat, chromeMat) {
  const w = new THREE.Group();
  const tireR = 0.315;
  const tireW = 0.21;

  // Rounded tire tread + sidewall profile
  const tireCyl = new THREE.Mesh(new THREE.CylinderGeometry(tireR, tireR, tireW, 24), tireMat);
  tireCyl.rotation.z = Math.PI / 2;
  w.add(tireCyl);

  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.TorusGeometry(tireR - 0.048, 0.046, 8, 24), tireMat);
    sw.rotation.y = Math.PI / 2;
    sw.position.x = sx * (tireW * 0.5 - 0.042);
    w.add(sw);
  }

  // Dark inner wheel well barrel & metallic brake rotor behind spokes
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, tireW - 0.02, 20), darkInnerMat);
  barrel.rotation.z = Math.PI / 2;
  w.add(barrel);

  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.022, 18), discMat);
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = 0.02;
  w.add(rotor);

  // Outer machined alloy rim lip (faces +X outward; left-side wheels mirror via scale/rotation)
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.014, 8, 24), alloyMat);
  rimLip.rotation.y = Math.PI / 2;
  rimLip.position.x = tireW * 0.5 - 0.012;
  w.add(rimLip);

  // 5-twin-spoke Mercedes-Benz W246 alloy spoke star
  for (let i = 0; i < 5; i++) {
    const baseAng = (i / 5) * Math.PI * 2;
    for (const off of [-0.14, 0.14]) {
      const a = baseAng + off;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.195, 0.017), alloyMat);
      spoke.position.set(tireW * 0.5 - 0.018, Math.sin(a) * 0.105, Math.cos(a) * 0.105);
      spoke.rotation.x = -a + Math.PI / 2;
      w.add(spoke);
    }
  }

  // Center hub & chrome cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.022, 16), chromeMat);
  cap.rotation.z = Math.PI / 2;
  cap.position.x = tireW * 0.5 - 0.010;
  w.add(cap);

  return w;
}

/**
 * Builds the complete 2015 Mercedes-Benz B 180 (W246 Facelift) group positioned
 * neatly in the East bay of the carport (X=3.45, Y=-0.025, Z=12.25, nose facing South +Z).
 */
export function buildMercedesB180({
  x = 3.45,
  y = -0.025,
  z = 12.25,
  rotY = 0,
  plateText = 'WA 7896E',
} = {}) {
  const root = new THREE.Group();
  root.name = 'Car_Mercedes_B180_2015';
  root.position.set(x, y, z);
  root.rotation.y = rotY;

  // Metallic Iridium Silver W246 palette (ZERO transmission, ACES calibrated!)
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xbac2ca, roughness: 0.26, metalness: 0.62 });
  const paintDarkMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ac, roughness: 0.32, metalness: 0.54 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x161c22, roughness: 0.09, metalness: 0.45 });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.68, metalness: 0.10 });
  const glossBlackMat = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.18, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.14, metalness: 0.94 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xcbd1d8, roughness: 0.24, metalness: 0.82 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x868c94, roughness: 0.42, metalness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.90, metalness: 0.02 });
  const drlLedMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, emissive: 0xdbeeff, emissiveIntensity: 0.95, roughness: 0.15 });
  const headLensMat = new THREE.MeshStandardMaterial({ color: 0xdce6ee, roughness: 0.12, metalness: 0.35 });
  const tailRedMat = new THREE.MeshStandardMaterial({ color: 0xb81d24, emissive: 0x6b0b10, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.15 });
  const tailWhiteMat = new THREE.MeshStandardMaterial({ color: 0xeaeff3, roughness: 0.20, metalness: 0.12 });
  const amberLedMat = new THREE.MeshStandardMaterial({ color: 0xf09224, emissive: 0xc96b08, emissiveIntensity: 0.4, roughness: 0.25 });
  const plateMat = createPolishPlateMaterial(plateText);

  // --- 0. Soft Grounded Contact Shadow right on Carport Paving (Y = +0.004) ---
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 4.78), createContactShadowMaterial());
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  shadowPlane.userData.noBatch = true;
  root.add(shadowPlane);

  // --- 1. Lower Body Sculpted Silhouette (ExtrudeGeometry in YZ plane -> rotated so shape X = +Z front!) ---
  // Exact 2015 W246 lower beltline & hood/bumper profile (Z = -2.18..+2.18, Y = 0.22..1.00)
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.12, 0.27);          // Rear diffuser bottom
  lowerShape.lineTo(-2.17, 0.42);          // Rear bumper tip
  lowerShape.quadraticCurveTo(-2.18, 0.78, -2.06, 0.99); // Tailgate lower beltline
  lowerShape.lineTo(0.84, 0.94);           // Beltline along doors to A-pillar base
  lowerShape.lineTo(1.78, 0.80);           // Sloped B-Class hood
  lowerShape.quadraticCurveTo(2.14, 0.74, 2.18, 0.56); // Nose upper brow
  lowerShape.quadraticCurveTo(2.20, 0.32, 2.08, 0.23); // Front bumper chin
  lowerShape.lineTo(1.74, 0.22);           // Front overhang under-lip
  // Front wheel arch cutout (center z = +1.36, R = 0.39 -> ~0.345 clear opening after 0.045 bevel!)
  lowerShape.absarc(1.36, 0.32, 0.39, -0.26, Math.PI + 0.22, false);
  lowerShape.lineTo(-0.94, 0.22);          // Side rocker sill
  // Rear wheel arch cutout (center z = -1.34, R = 0.39)
  lowerShape.absarc(-1.34, 0.32, 0.39, -0.22, Math.PI + 0.25, false);
  lowerShape.lineTo(-2.12, 0.27);
  lowerShape.closePath();

  const bodyW = 1.66; // + 2 * 0.055 bevel = 1.77 m total width!
  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: bodyW,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // Rotate so shape +X -> +Z (front), shape +Y -> +Y (up), extrude +Z -> centered along X!
  lowerGeo.translate(0, 0, -bodyW * 0.5);
  lowerGeo.rotateY(-Math.PI / 2);
  const lowerBody = new THREE.Mesh(lowerGeo, paintMat);
  lowerBody.castShadow = false;
  lowerBody.receiveShadow = true;
  root.add(lowerBody);

  // Dark matte underbody floor pan & wheel-well liners (prevents seeing daylight under fenders)
  addBox(root, 1.44, 0.28, 3.88, trimBlackMat, 0, 0.36, 0.0);

  // --- 2. Tapered Upper Cabin / Greenhouse Silhouette (W246 signature tall MPV roofline Y = 0.92..1.55) ---
  // Straight raked rear glass (-2.04, 0.95) -> (-1.72, 1.50) and straight raked windshield (0.22, 1.50) -> (0.96, 0.92)
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-2.04, 0.95);          // Rear tailgate beltline
  cabinShape.lineTo(-1.72, 1.50);          // Steep hatchback rear glass + spoiler edge
  cabinShape.quadraticCurveTo(-0.75, 1.56, 0.22, 1.50); // Gently arched W246 roofline
  cabinShape.lineTo(0.96, 0.92);           // Sleek raked windshield into hood
  cabinShape.lineTo(-2.04, 0.95);
  cabinShape.closePath();

  const cabinW = 1.38; // + 2 * 0.065 bevel = 1.51 m (±0.755)
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: cabinW,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 16,
  });
  cabinGeo.translate(0, 0, -cabinW * 0.5);
  cabinGeo.rotateY(-Math.PI / 2);
  const cabinBody = new THREE.Mesh(cabinGeo, paintMat);
  cabinBody.castShadow = false;
  cabinBody.receiveShadow = true;
  root.add(cabinBody);

  // Glossy dark-tinted side window greenhouse band (winW + 2*0.015 = 1.53 m -> ±0.765, proud by 10 mm so ZERO z-fighting!)
  const winShape = new THREE.Shape();
  winShape.moveTo(-1.70, 1.00);
  winShape.lineTo(-1.56, 1.42);
  winShape.quadraticCurveTo(-0.68, 1.48, 0.16, 1.44);
  winShape.lineTo(0.76, 0.99);
  winShape.closePath();
  const winW = 1.50;
  const winGeo = new THREE.ExtrudeGeometry(winShape, {
    depth: winW,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 14,
  });
  winGeo.translate(0, 0, -winW * 0.5);
  winGeo.rotateY(-Math.PI / 2);
  const sideGlass = new THREE.Mesh(winGeo, glassMat);
  root.add(sideGlass);

  // Gloss-black vertical B-pillar & C-pillar window dividers + chrome lower beltline trim strip on both sides
  for (const sx of [-1, 1]) {
    addBox(root, 0.016, 0.45, 0.075, glossBlackMat, sx * 0.768, 1.22, -0.18);
    addBox(root, 0.016, 0.42, 0.068, glossBlackMat, sx * 0.768, 1.21, -1.06);
    // Chrome lower window trim line (sits cleanly outside sideGlass ±0.765)
    addBox(root, 0.018, 0.018, 2.48, chromeMat, sx * 0.774, 0.99, -0.46);
    // Signature W246 rising character crease along doors + flush chrome-accent door handles
    const crease = addBox(root, 0.018, 0.022, 1.92, paintDarkMat, sx * 0.892, 0.56, -0.05);
    crease.rotation.x = -0.07;
    addBox(root, 0.024, 0.026, 0.145, chromeMat, sx * 0.896, 0.84, 0.10);  // Front handle
    addBox(root, 0.024, 0.026, 0.145, chromeMat, sx * 0.896, 0.86, -0.76); // Rear handle
    // Aerodynamic body-colored wing mirrors + amber LED indicator strip
    const mirX = sx * 0.945;
    addBox(root, 0.11, 0.030, 0.055, glossBlackMat, sx * 0.84, 0.97, 0.56);
    addBox(root, 0.16, 0.095, 0.115, paintMat, mirX, 1.00, 0.53);
    addBox(root, 0.11, 0.014, 0.018, amberLedMat, mirX, 1.00, 0.592);
    // Subtle dark sill trim along rocker panel
    addBox(root, 0.024, 0.052, 1.92, trimBlackMat, sx * 0.884, 0.25, 0.01);
  }

  // Raked Front Windshield Glass — aligned precisely flush +10 mm proud of cabinBody bevel along normal!
  // Edge (0.22, 1.50) -> (0.96, 0.92): dz=+0.74, dy=-0.58, len=0.940, angle=atan2(0.58, 0.74)=0.6648 rad, normal=(+0.617, +0.787)
  const ws = addBox(root, 1.32, 0.018, 0.84, glassMat, 0, 1.21 + 0.052 * 0.787, 0.59 + 0.052 * 0.617);
  ws.rotation.x = 0.6648;
  // Twin matte-black windshield wipers at base
  addBox(root, 0.56, 0.012, 0.016, trimBlackMat, -0.24, 0.965, 0.975);
  addBox(root, 0.52, 0.012, 0.016, trimBlackMat, 0.30, 0.965, 0.975);

  // Rear Hatchback Window Glass — aligned precisely flush +10 mm proud of cabinBody rear bevel along normal!
  // Edge (-2.04, 0.95) -> (-1.72, 1.50): dz=+0.32, dy=+0.55, len=0.636, tilt from vertical = atan2(0.32, 0.55)=+0.527 rad, normal=(-0.864, +0.503)
  const rw = addBox(root, 1.26, 0.52, 0.018, glassMat, 0, 1.225 + 0.052 * 0.503, -1.88 - 0.052 * 0.864);
  rw.rotation.x = 0.527;
  addBox(root, 0.28, 0.014, 0.018, trimBlackMat, 0.05, 1.04, -2.045); // Rear wiper
  addBox(root, 1.34, 0.065, 0.18, paintMat, 0, 1.50, -1.78);          // Integrated roof spoiler
  addBox(root, 0.32, 0.018, 0.016, tailRedMat, 0, 1.49, -1.875);      // High-mount LED 3rd brake light
  // Shark-fin roof antenna
  const fin = addBox(root, 0.032, 0.062, 0.15, paintMat, 0, 1.585, -1.25);
  fin.rotation.x = 0.22;

  // --- 3. Iconic 2015 Mercedes-Benz W246 Facelift Front Fascia (Z = +2.18..+2.24) ---
  // Wide matte-black radiator grille recess
  addBox(root, 0.94, 0.22, 0.04, glossBlackMat, 0, 0.61, 2.21);
  // Signature twin perforated silver-chrome horizontal Mercedes louvres
  addBox(root, 0.92, 0.024, 0.048, chromeMat, 0, 0.655, 2.222);
  addBox(root, 0.92, 0.024, 0.048, chromeMat, 0, 0.565, 2.222);
  // Chrome perimeter grille frame
  addBox(root, 0.96, 0.014, 0.045, chromeMat, 0, 0.722, 2.215);
  addBox(root, 0.96, 0.014, 0.045, chromeMat, 0, 0.498, 2.215);
  // Iconic Central 3-Pointed Mercedes Star Emblem (Ø16.5 cm)
  const frontStar = buildMercedesStar(0.082, chromeMat, glossBlackMat);
  frontStar.position.set(0, 0.61, 2.245);
  root.add(frontStar);
  // Tiny hood wreath badge above grille
  const hoodBadge = addCyl(root, 0.024, 0.024, 0.006, 14, chromeMat, 0, 0.778, 2.08);
  hoodBadge.rotation.x = 0.28;

  // 2015 Facelift Swept-Back LED/Bi-Xenon Headlights + Crisp White LED DRL Eyebrows
  for (const sx of [-1, 1]) {
    const hl = new THREE.Group();
    hl.position.set(sx * 0.66, 0.67, 2.13);
    hl.rotation.y = sx * 0.28;
    root.add(hl);
    addBox(hl, 0.36, 0.145, 0.12, headLensMat, 0, 0, 0);
    // Dark projector lens interior
    addBox(hl, 0.28, 0.095, 0.02, glossBlackMat, 0, -0.005, 0.055);
    addCyl(hl, 0.032, 0.032, 0.022, 12, chromeMat, sx * 0.04, -0.005, 0.058).rotation.x = Math.PI / 2;
    // Signature crisp 2015 facelift white LED DRL eyebrow strip
    addBox(hl, 0.33, 0.018, 0.018, drlLedMat, 0, 0.056, 0.062);

    // Lower bumper sporty air intake pods + chrome horizontal accent bar
    addBox(root, 0.42, 0.15, 0.05, trimBlackMat, sx * 0.61, 0.34, 2.17);
    addBox(root, 0.38, 0.016, 0.055, chromeMat, sx * 0.61, 0.36, 2.18);
  }
  // Center lower radiator intake + front Polish license plate + chrome front splitter lip
  addBox(root, 0.74, 0.12, 0.04, trimBlackMat, 0, 0.31, 2.19);
  addBox(root, 0.96, 0.020, 0.05, chromeMat, 0, 0.235, 2.19);
  addBox(root, 0.52, 0.115, 0.016, plateMat, 0, 0.41, 2.238);

  // --- 4. 2015 Facelift Rear Hatchback Tailgate (Z = -2.18..-2.24) ---
  for (const sx of [-1, 1]) {
    const tl = new THREE.Group();
    tl.position.set(sx * 0.64, 0.84, -2.16);
    tl.rotation.y = -sx * 0.18;
    root.add(tl);
    // Two-piece wraparound red LED taillight + white reverse-light strip
    addBox(tl, 0.42, 0.15, 0.09, tailRedMat, 0, 0, 0);
    addBox(tl, 0.26, 0.036, 0.096, tailWhiteMat, -sx * 0.05, -0.015, -0.003);
    // Lower bumper slim red reflectors
    addBox(root, 0.22, 0.026, 0.02, tailRedMat, sx * 0.64, 0.44, -2.215);
    // Integrated 2015 facelift trapezoidal chrome exhaust tips in matte-black rear diffuser
    addBox(root, 0.15, 0.062, 0.045, chromeMat, sx * 0.52, 0.295, -2.195);
    addBox(root, 0.12, 0.040, 0.048, glossBlackMat, sx * 0.52, 0.295, -2.202);
  }
  // Rear chrome tailgate trim bar + central 3-pointed Mercedes Star + rear Polish license plate + diffuser
  addBox(root, 0.72, 0.018, 0.022, chromeMat, 0, 0.80, -2.20);
  const rearStar = buildMercedesStar(0.052, chromeMat, paintMat);
  rearStar.position.set(0, 0.91, -2.205);
  rearStar.rotation.y = Math.PI;
  root.add(rearStar);
  addBox(root, 0.52, 0.115, 0.016, plateMat, 0, 0.66, -2.218);
  addBox(root, 1.38, 0.13, 0.05, trimBlackMat, 0, 0.30, -2.175);

  // --- 5. Four 17" 5-Twin-Spoke Alloy Wheels (Wheelbase 2.70 m, Track 1.58 m, Grounded at Y = 0.000!) ---
  const wheelY = 0.315;
  const wheelCoords = [
    { x: 0.79, z: 1.36, side: 1 },   // Front-Left (when facing +Z)
    { x: -0.79, z: 1.36, side: -1 }, // Front-Right
    { x: 0.79, z: -1.34, side: 1 },  // Rear-Left
    { x: -0.79, z: -1.34, side: -1 },// Rear-Right
  ];
  for (const wc of wheelCoords) {
    const wheel = buildAlloyWheel(tireMat, alloyMat, trimBlackMat, discMat, chromeMat);
    wheel.position.set(wc.x, wheelY, wc.z);
    if (wc.side < 0) wheel.rotation.y = Math.PI; // Alloy spokes always face outward!
    root.add(wheel);
  }

  return root;
}

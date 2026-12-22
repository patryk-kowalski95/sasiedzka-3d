import * as THREE from 'three';

/**
 * Builds a proportionally accurate Volvo XC90 (2nd Gen SPA) SUV
 * parked East-West under the South-West carport ("wiata") alongside the Mercedes B 180.
 *
 * Real Volvo XC90 dimensions:
 * - Length:    4.95 m  (local Z: -2.475 .. +2.475, +Z = front nose)
 * - Width:     1.92 m  (body X: -0.96 .. +0.96; with mirrors ~2.14 m)
 * - Height:    1.77 m  (local Y: 0.000 .. 1.770, tires grounded at Y = 0.000)
 * - Wheelbase: 2.98 m  (front axle z = +1.50, rear axle z = -1.48, 20" wheel R = 0.375 m)
 *
 * Signature Volvo cues:
 * - "Thor's Hammer" T-shaped crisp white LED DRL headlights
 * - Bold upright vertical-slat grille + iconic diagonal chrome slash & Iron Mark emblem
 * - Tall vertical D-pillar wraparound red LED taillights
 * - Brushed-aluminum roof rails, Scandinavian Denim Blue metallic paint, 20" 10-spoke alloys
 *
 * Performance: ZERO transmission materials, castShadow = false on all sub-meshes,
 * grounded via soft baked contact-shadow quad beneath the chassis.
 */

function createPolishPlateMaterial(text = 'WA 902XC') {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.45, metalness: 0.08 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5f6f8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#1d2024';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#1545a8';
  ctx.fillRect(4, 4, 34, 56);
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

  ctx.fillStyle = '#141619';
  ctx.font = 'bold 34px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 145, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.10 });
  mat.userData.hasPbrMaps = true;
  return mat;
}

function createContactShadowMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshBasicMaterial({ color: 0x101214, transparent: true, opacity: 0.34, depthWrite: false });
  }
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 128, 22, 64, 128, 122);
  g.addColorStop(0.0, 'rgba(12, 14, 18, 0.58)');
  g.addColorStop(0.55, 'rgba(12, 14, 18, 0.38)');
  g.addColorStop(0.82, 'rgba(12, 14, 18, 0.12)');
  g.addColorStop(1.0, 'rgba(12, 14, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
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

function buildVolvoWheel(tireMat, alloyMat, darkInnerMat, discMat, chromeMat) {
  const w = new THREE.Group();
  const tireR = 0.375; // 20" XC90 SUV wheel (~75 cm outer diameter)
  const tireW = 0.255;

  const tireCyl = new THREE.Mesh(new THREE.CylinderGeometry(tireR, tireR, tireW, 24), tireMat);
  tireCyl.rotation.z = Math.PI / 2;
  w.add(tireCyl);

  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.TorusGeometry(tireR - 0.056, 0.054, 8, 24), tireMat);
    sw.rotation.y = Math.PI / 2;
    sw.position.x = sx * (tireW * 0.5 - 0.050);
    w.add(sw);
  }

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, tireW - 0.02, 20), darkInnerMat);
  barrel.rotation.z = Math.PI / 2;
  w.add(barrel);

  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.024, 18), discMat);
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = 0.025;
  w.add(rotor);

  // Machined 20" Diamond-Cut outer rim lip
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.015, 8, 24), alloyMat);
  rimLip.rotation.y = Math.PI / 2;
  rimLip.position.x = tireW * 0.5 - 0.012;
  w.add(rimLip);

  // 10-spoke Volvo Diamond-Cut turbine pattern
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.235, 0.020), i % 2 === 0 ? alloyMat : darkInnerMat);
    spoke.position.set(tireW * 0.5 - 0.018, Math.sin(a) * 0.125, Math.cos(a) * 0.125);
    spoke.rotation.x = -a + Math.PI / 2;
    w.add(spoke);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.024, 16), chromeMat);
  cap.rotation.z = Math.PI / 2;
  cap.position.x = tireW * 0.5 - 0.010;
  w.add(cap);

  return w;
}

export function buildVolvoXC90({
  x = 2.28,
  y = -0.025,
  z = 13.68,
  rotY = Math.PI / 2,
  plateText = 'WA 902XC',
} = {}) {
  const root = new THREE.Group();
  root.name = 'Car_Volvo_XC90';
  root.position.set(x, y, z);
  root.rotation.y = rotY;

  // Scandinavian Denim Blue Metallic palette (ZERO transmission, ACES calibrated!)
  const paintMat = new THREE.MeshStandardMaterial({ color: 0x2f4257, roughness: 0.24, metalness: 0.60 });
  const paintDarkMat = new THREE.MeshStandardMaterial({ color: 0x223142, roughness: 0.30, metalness: 0.52 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x151b21, roughness: 0.09, metalness: 0.45 });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.72, metalness: 0.08 });
  const glossBlackMat = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.18, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.14, metalness: 0.94 });
  const satinAluMat = new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.28, metalness: 0.84 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x868c94, roughness: 0.42, metalness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.90, metalness: 0.02 });
  const drlLedMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xdff1ff, emissiveIntensity: 1.05, roughness: 0.14 });
  const headLensMat = new THREE.MeshStandardMaterial({ color: 0xd8e2ec, roughness: 0.12, metalness: 0.35 });
  const tailRedMat = new THREE.MeshStandardMaterial({ color: 0xb81a22, emissive: 0x700a10, emissiveIntensity: 0.50, roughness: 0.18, metalness: 0.15 });
  const tailWhiteMat = new THREE.MeshStandardMaterial({ color: 0xeaeff3, roughness: 0.20, metalness: 0.12 });
  const amberLedMat = new THREE.MeshStandardMaterial({ color: 0xf09224, emissive: 0xc96b08, emissiveIntensity: 0.4, roughness: 0.25 });
  const plateMat = createPolishPlateMaterial(plateText);

  // --- 0. Soft Grounded Contact Shadow right on Carport Paving (Y = +0.004) ---
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 5.26), createContactShadowMaterial());
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  shadowPlane.userData.noBatch = true;
  root.add(shadowPlane);

  // --- 1. Bold Sculpted Volvo XC90 Lower SUV Body (Length 4.95 m: Z = -2.47..+2.47, Y = 0.26..1.16) ---
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.38, 0.33);          // Rear diffuser bottom
  lowerShape.lineTo(-2.43, 0.50);          // Rear bumper tip
  lowerShape.quadraticCurveTo(-2.42, 0.88, -2.32, 1.15); // Tall upright SUV tailgate beltline
  lowerShape.lineTo(0.92, 1.14);           // Long flat Scandinavian shoulder beltline
  lowerShape.lineTo(2.14, 1.06);           // Long, proud, near-horizontal XC90 hood!
  lowerShape.quadraticCurveTo(2.41, 1.02, 2.43, 0.82); // Upright bold Volvo nose brow
  lowerShape.lineTo(2.42, 0.40);           // Vertical front grille & bumper fascia
  lowerShape.quadraticCurveTo(2.40, 0.31, 2.28, 0.29); // Front skid plate lip
  lowerShape.lineTo(1.96, 0.29);           // Front overhang
  // Front wheel arch cutout (center z = +1.50, R = 0.46 -> ~0.415 clear opening after 0.045 bevel!)
  lowerShape.absarc(1.50, 0.375, 0.46, -0.22, Math.PI + 0.20, false);
  lowerShape.lineTo(-1.02, 0.29);          // High SUV rocker sill
  // Rear wheel arch cutout (center z = -1.48, R = 0.46)
  lowerShape.absarc(-1.48, 0.375, 0.46, -0.20, Math.PI + 0.22, false);
  lowerShape.lineTo(-2.38, 0.33);
  lowerShape.closePath();

  const bodyW = 1.80; // + 2 * 0.055 bevel = 1.91 m total body width!
  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: bodyW,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 16,
  });
  lowerGeo.translate(0, 0, -bodyW * 0.5);
  lowerGeo.rotateY(-Math.PI / 2);
  const lowerBody = new THREE.Mesh(lowerGeo, paintMat);
  lowerBody.castShadow = false;
  lowerBody.receiveShadow = true;
  root.add(lowerBody);

  // Matte-black underbody floor pan & wheel-well liners
  addBox(root, 1.56, 0.32, 4.38, trimBlackMat, 0, 0.44, 0.0);

  // --- 2. Upright Scandinavian 3-Row SUV Greenhouse (Y = 1.12..1.74) ---
  // Straight raked rear glass (-2.30, 1.13) -> (-2.04, 1.69) and straight raked windshield (0.34, 1.69) -> (1.02, 1.12)
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-2.30, 1.13);          // Rear tailgate beltline
  cabinShape.lineTo(-2.04, 1.69);          // Crisp upright XC90 D-pillar & roof spoiler edge
  cabinShape.quadraticCurveTo(-0.85, 1.74, 0.34, 1.69); // Long commanding SUV roofline
  cabinShape.lineTo(1.02, 1.12);           // Raked windshield into long hood
  cabinShape.lineTo(-2.30, 1.13);
  cabinShape.closePath();

  const cabinW = 1.48; // + 2 * 0.065 bevel = 1.61 m (±0.805)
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

  // Dark-tinted 3-row side glass greenhouse band (winW + 2*0.015 = 1.63 m -> ±0.815, proud by 10 mm -> ZERO z-fighting!)
  const winShape = new THREE.Shape();
  winShape.moveTo(-1.98, 1.18);
  winShape.lineTo(-1.86, 1.61);
  winShape.quadraticCurveTo(-0.82, 1.66, 0.28, 1.63);
  winShape.lineTo(0.84, 1.17);
  winShape.closePath();
  const winW = 1.60;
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

  // Side pillars, chrome window surround, brushed roof rails, door handles, wing mirrors & lower rocker chrome trim
  for (const sx of [-1, 1]) {
    // Gloss-black vertical B-pillar & C-pillar dividers (3-row glasshouse!)
    addBox(root, 0.016, 0.46, 0.082, glossBlackMat, sx * 0.818, 1.41, -0.10);
    addBox(root, 0.016, 0.45, 0.075, glossBlackMat, sx * 0.818, 1.40, -1.06);
    // Satin-chrome lower & upper daylight opening trim
    addBox(root, 0.018, 0.020, 2.86, chromeMat, sx * 0.824, 1.17, -0.57);
    // Flush satin-aluminum integrated Volvo roof rails (Y = 1.73..1.77)
    addBox(root, 0.036, 0.032, 2.38, satinAluMat, sx * 0.65, 1.752, -0.86);
    // Signature Volvo lower chrome door-sill accent bar + matte-black SUV rocker cladding
    addBox(root, 0.022, 0.028, 2.02, chromeMat, sx * 0.962, 0.38, 0.01);
    addBox(root, 0.024, 0.068, 2.04, trimBlackMat, sx * 0.954, 0.30, 0.01);
    // Body-colored door handles with slim chrome top strip
    addBox(root, 0.026, 0.032, 0.165, paintDarkMat, sx * 0.964, 1.02, 0.16);
    addBox(root, 0.028, 0.010, 0.155, chromeMat, sx * 0.966, 1.036, 0.16);
    addBox(root, 0.026, 0.032, 0.165, paintDarkMat, sx * 0.964, 1.02, -0.82);
    addBox(root, 0.028, 0.010, 0.155, chromeMat, sx * 0.966, 1.036, -0.82);
    // Door-mounted sculptural Volvo wing mirrors + amber LED indicator strip (total width ~2.14 m)
    const mirX = sx * 1.005;
    addBox(root, 0.11, 0.034, 0.060, glossBlackMat, sx * 0.90, 1.15, 0.64);
    addBox(root, 0.17, 0.105, 0.125, paintMat, mirX, 1.185, 0.60);
    addBox(root, 0.12, 0.015, 0.018, amberLedMat, mirX, 1.185, 0.665);
  }

  // Raked Front Windshield Glass — aligned +10 mm proud of cabinBody bevel along exact normal!
  // Edge (0.34, 1.69) -> (1.02, 1.12): dz=+0.68, dy=-0.57, len=0.887, angle=atan2(0.57,0.68)=0.6976 rad, normal=(+0.642, +0.766)
  const ws = addBox(root, 1.42, 0.018, 0.80, glassMat, 0, 1.405 + 0.052 * 0.766, 0.68 + 0.052 * 0.642);
  ws.rotation.x = 0.6976;
  addBox(root, 0.62, 0.012, 0.018, trimBlackMat, -0.26, 1.155, 1.04);
  addBox(root, 0.58, 0.012, 0.018, trimBlackMat, 0.32, 1.155, 1.04);

  // Rear Tailgate Glass — aligned +10 mm proud of cabinBody rear bevel along exact normal!
  // Edge (-2.30, 1.13) -> (-2.04, 1.69): dz=+0.26, dy=+0.56, len=0.617, tilt=atan2(0.26,0.56)=+0.4346 rad, normal=(-0.907, +0.421)
  const rw = addBox(root, 1.38, 0.52, 0.018, glassMat, 0, 1.41 + 0.052 * 0.421, -2.17 - 0.052 * 0.907);
  rw.rotation.x = 0.4346;
  addBox(root, 0.30, 0.014, 0.018, trimBlackMat, 0.04, 1.21, -2.305); // Rear wiper
  addBox(root, 1.46, 0.072, 0.20, paintMat, 0, 1.69, -2.11);          // Roof spoiler
  addBox(root, 0.38, 0.018, 0.016, tailRedMat, 0, 1.68, -2.215);      // High-mount LED brake light
  const fin = addBox(root, 0.036, 0.068, 0.17, paintMat, 0, 1.765, -1.52);
  fin.rotation.x = 0.20;

  // --- 3. Iconic Bold Volvo XC90 Front Fascia (Z = +2.45..+2.49) ---
  // Tall upright concave gloss-black grille recess framed in bright chrome
  addBox(root, 0.92, 0.34, 0.04, glossBlackMat, 0, 0.77, 2.465);
  addBox(root, 0.96, 0.022, 0.05, chromeMat, 0, 0.945, 2.470);
  addBox(root, 0.96, 0.022, 0.05, chromeMat, 0, 0.595, 2.470);
  addBox(root, 0.022, 0.36, 0.05, chromeMat, -0.47, 0.77, 2.470);
  addBox(root, 0.022, 0.36, 0.05, chromeMat, 0.47, 0.77, 2.470);
  // 13 vertical chrome waterfall grille slats (classic Volvo Inscription signature!)
  for (let i = -6; i <= 6; i++) {
    addBox(root, 0.014, 0.32, 0.026, chromeMat, i * 0.068, 0.77, 2.476);
  }
  // Iconic Volvo diagonal chrome slash across the grille + central circular Iron Mark medallion!
  const slash = addBox(root, 0.78, 0.022, 0.020, chromeMat, 0, 0.77, 2.488);
  slash.rotation.z = 0.40;
  const ironRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.011, 8, 22), chromeMat);
  ironRing.position.set(0, 0.77, 2.494);
  root.add(ironRing);
  const ironBack = addCyl(root, 0.058, 0.058, 0.012, 18, glossBlackMat, 0, 0.77, 2.488);
  ironBack.rotation.x = Math.PI / 2;
  addBox(root, 0.115, 0.026, 0.016, chromeMat, 0, 0.77, 2.496); // Horizontal VOLVO nameplate bar

  // Signature "Thor's Hammer" T-Shaped White LED Headlights!
  for (const sx of [-1, 1]) {
    const hl = new THREE.Group();
    hl.position.set(sx * 0.70, 0.85, 2.42);
    hl.rotation.y = sx * 0.16;
    root.add(hl);
    addBox(hl, 0.40, 0.16, 0.11, headLensMat, 0, 0, 0);
    addBox(hl, 0.35, 0.12, 0.02, glossBlackMat, 0, 0, 0.048);
    // Horizontal shaft of Thor's Hammer LED DRL (stretches outward from grille)
    addBox(hl, 0.28, 0.022, 0.018, drlLedMat, sx * 0.03, 0.0, 0.060);
    // Vertical inner hammerhead bar right next to the grille!
    addBox(hl, 0.024, 0.11, 0.018, drlLedMat, -sx * 0.11, 0.0, 0.060);

    // Lower sporty bumper air intakes + satin-chrome L-trim
    addBox(root, 0.44, 0.17, 0.04, trimBlackMat, sx * 0.65, 0.44, 2.455);
    addBox(root, 0.40, 0.018, 0.048, chromeMat, sx * 0.65, 0.46, 2.462);
  }
  // Center lower radiator intake + satin-aluminum SUV skid plate + front Polish license plate
  addBox(root, 0.84, 0.14, 0.04, trimBlackMat, 0, 0.41, 2.460);
  addBox(root, 1.12, 0.038, 0.05, satinAluMat, 0, 0.31, 2.455);
  addBox(root, 0.52, 0.115, 0.016, plateMat, 0, 0.50, 2.482);

  // --- 4. Unmistakable Volvo XC90 Rear Tailgate with Tall Vertical D-Pillar LED Taillights (Z = -2.42..-2.48) ---
  for (const sx of [-1, 1]) {
    // Tall vertical red LED light blade climbing up the D-pillar (Y = 0.90..1.62) — instant XC90 ID!
    const upperBlade = addBox(root, 0.105, 0.68, 0.065, tailRedMat, sx * 0.77, 1.28, -2.29);
    upperBlade.rotation.x = 0.40;
    upperBlade.rotation.z = -sx * 0.12;
    // Wide lower horizontal boomerang L-hook wrapping into tailgate (Y = 0.92..1.08)
    addBox(root, 0.40, 0.15, 0.085, tailRedMat, sx * 0.66, 0.98, -2.435);
    addBox(root, 0.22, 0.034, 0.090, tailWhiteMat, sx * 0.62, 0.96, -2.438);
    // Lower bumper slim reflectors + integrated rectangular chrome dual exhaust tips
    addBox(root, 0.24, 0.026, 0.02, tailRedMat, sx * 0.68, 0.54, -2.475);
    addBox(root, 0.18, 0.068, 0.045, chromeMat, sx * 0.56, 0.365, -2.450);
    addBox(root, 0.14, 0.044, 0.048, glossBlackMat, sx * 0.56, 0.365, -2.456);
  }
  // Spaced V O L V O chrome tailgate lettering accent + rear Polish plate + satin rear skid plate
  for (let l = -2; l <= 2; l++) {
    addBox(root, 0.034, 0.026, 0.014, chromeMat, l * 0.095, 1.02, -2.465);
  }
  addBox(root, 0.52, 0.115, 0.016, plateMat, 0, 0.78, -2.478);
  addBox(root, 1.48, 0.15, 0.05, trimBlackMat, 0, 0.37, -2.435);
  addBox(root, 1.00, 0.042, 0.055, satinAluMat, 0, 0.33, -2.442);

  // --- 5. Four 20" 10-Spoke Diamond-Cut Alloy Wheels (Wheelbase 2.98 m, Track 1.66 m, Grounded at Y = 0.000!) ---
  const wheelY = 0.375;
  const wheelCoords = [
    { x: 0.83, z: 1.50, side: 1 },
    { x: -0.83, z: 1.50, side: -1 },
    { x: 0.83, z: -1.48, side: 1 },
    { x: -0.83, z: -1.48, side: -1 },
  ];
  for (const wc of wheelCoords) {
    const wheel = buildVolvoWheel(tireMat, satinAluMat, trimBlackMat, discMat, chromeMat);
    wheel.position.set(wc.x, wheelY, wc.z);
    if (wc.side < 0) wheel.rotation.y = Math.PI;
    root.add(wheel);
  }

  return root;
}

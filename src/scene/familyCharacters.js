import * as THREE from 'three';
import { LEVELS } from '../data/blueprint.js';

/**
 * Randomized Living-Home Family Characters (Franio, Martyna & Patryk)
 * Rolls a fresh, collision-free everyday scenario on every page load (or via URL params
 * ?franio=...&patryk=...&martyna=... for deterministic previews).
 *
 * All meshes use castShadow = false and ZERO transmission materials for max WebGL FPS.
 */

function createCharacterPalette() {
  return {
    skin: new THREE.MeshStandardMaterial({ color: 0xf0c9ad, roughness: 0.72, metalness: 0.0 }),
    cheek: new THREE.MeshStandardMaterial({ color: 0xe39d8d, roughness: 0.80, metalness: 0.0 }),
    eyeDark: new THREE.MeshStandardMaterial({ color: 0x242120, roughness: 0.35, metalness: 0.05 }),
    // Martyna
    gingerHair: new THREE.MeshStandardMaterial({ color: 0xb95c30, roughness: 0.68, metalness: 0.02 }),
    gingerHighlight: new THREE.MeshStandardMaterial({ color: 0xcf7242, roughness: 0.66, metalness: 0.02 }),
    brownTop: new THREE.MeshStandardMaterial({ color: 0x4b3a2f, roughness: 0.86, metalness: 0.0 }),
    creamVest: new THREE.MeshStandardMaterial({ color: 0xe7e0d0, roughness: 0.90, metalness: 0.0 }),
    jeansDark: new THREE.MeshStandardMaterial({ color: 0x3f4645, roughness: 0.86, metalness: 0.0 }),
    sneakerWhite: new THREE.MeshStandardMaterial({ color: 0xedeae3, roughness: 0.74, metalness: 0.0 }),
    watchSilver: new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.32, metalness: 0.78 }),
    // Franio
    blondeHair: new THREE.MeshStandardMaterial({ color: 0xd9ba89, roughness: 0.76, metalness: 0.0 }),
    plumSweater: new THREE.MeshStandardMaterial({ color: 0x6f5868, roughness: 0.88, metalness: 0.0 }),
    olivePants: new THREE.MeshStandardMaterial({ color: 0x4c564c, roughness: 0.88, metalness: 0.0 }),
    darkShoe: new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.78, metalness: 0.0 }),
    // Patryk
    capBrown: new THREE.MeshStandardMaterial({ color: 0x473f3a, roughness: 0.88, metalness: 0.02 }),
    capBrim: new THREE.MeshStandardMaterial({ color: 0x352f2b, roughness: 0.86, metalness: 0.02 }),
    glassesBlk: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.30, metalness: 0.35 }),
    mustache: new THREE.MeshStandardMaterial({ color: 0xb88656, roughness: 0.76, metalness: 0.0 }),
    sweaterTeal: new THREE.MeshStandardMaterial({ color: 0x1f4950, roughness: 0.88, metalness: 0.0 }),
    mountainCream: new THREE.MeshStandardMaterial({ color: 0xe3cba2, roughness: 0.90, metalness: 0.0 }),
    sunOrange: new THREE.MeshStandardMaterial({ color: 0xe06c2c, roughness: 0.82, metalness: 0.0 }),
    neckBuff: new THREE.MeshStandardMaterial({ color: 0x7b7f86, roughness: 0.90, metalness: 0.0 }),
    joggers: new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.88, metalness: 0.0 }),
    sneakerWarm: new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.76, metalness: 0.0 }),
    // Props
    woodLight: new THREE.MeshStandardMaterial({ color: 0xd2b384, roughness: 0.65, metalness: 0.02 }),
    woodSnath: new THREE.MeshStandardMaterial({ color: 0xa67e52, roughness: 0.72, metalness: 0.02 }),
    yarnOlive: new THREE.MeshStandardMaterial({ color: 0x6f7f5c, roughness: 0.92, metalness: 0.0 }),
    fabricSage: new THREE.MeshStandardMaterial({ color: 0x8ea085, roughness: 0.90, metalness: 0.0 }),
    toyRed: new THREE.MeshStandardMaterial({ color: 0xc2493d, roughness: 0.48, metalness: 0.05 }),
    toyYellow: new THREE.MeshStandardMaterial({ color: 0xdca536, roughness: 0.48, metalness: 0.05 }),
    toyBlue: new THREE.MeshStandardMaterial({ color: 0x4b7496, roughness: 0.48, metalness: 0.05 }),
    wateringCan: new THREE.MeshStandardMaterial({ color: 0x6f8466, roughness: 0.46, metalness: 0.12 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xb86d4c, roughness: 0.78, metalness: 0.02 }),
    gripTape: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.95, metalness: 0.02 }),
    steelBar: new THREE.MeshStandardMaterial({ color: 0xbec4ca, roughness: 0.28, metalness: 0.82 }),
    scytheBlade: new THREE.MeshStandardMaterial({ color: 0xcfd4d9, roughness: 0.24, metalness: 0.88 }),
    bookCover: new THREE.MeshStandardMaterial({ color: 0x8e4a38, roughness: 0.78, metalness: 0.02 }),
    bookPage: new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.92, metalness: 0.0 }),
    phoneBody: new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.30, metalness: 0.55 }),
    phoneScreen: new THREE.MeshStandardMaterial({ color: 0xd9ecff, emissive: 0x7cb6f0, emissiveIntensity: 0.55, roughness: 0.20, metalness: 0.05 }),
    stepStoolMint: new THREE.MeshStandardMaterial({ color: 0x8cc7bc, roughness: 0.52, metalness: 0.02 }),
    potSteel: new THREE.MeshStandardMaterial({ color: 0xc8ced4, roughness: 0.25, metalness: 0.85 }),
    veggieGreen: new THREE.MeshStandardMaterial({ color: 0x4f8a42, roughness: 0.65, metalness: 0.02 }),
    laundryCream: new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.92, metalness: 0.0 }),
    basketWicker: new THREE.MeshStandardMaterial({ color: 0xb58d5d, roughness: 0.88, metalness: 0.0 }),
    wheelbarrowTray: new THREE.MeshStandardMaterial({ color: 0xadb1b5, roughness: 0.56, metalness: 0.25 }),
    wheelbarrowOrange: new THREE.MeshStandardMaterial({ color: 0xe26925, roughness: 0.46, metalness: 0.06 }),
    grassTall: new THREE.MeshStandardMaterial({ color: 0x6f8740, roughness: 0.92, metalness: 0.0 }),
    grassCut: new THREE.MeshStandardMaterial({ color: 0x9aa454, roughness: 0.94, metalness: 0.0 }),
    // Dziadek (navy fleece zip jacket over heather grey tee, charcoal jeans, slate-blue sneakers w/ cyan accent)
    dziadekHair: new THREE.MeshStandardMaterial({ color: 0xa4a8ae, roughness: 0.78, metalness: 0.02 }),
    dziadekFleece: new THREE.MeshStandardMaterial({ color: 0x36415b, roughness: 0.90, metalness: 0.0 }),
    dziadekTee: new THREE.MeshStandardMaterial({ color: 0xa8aeb8, roughness: 0.88, metalness: 0.0 }),
    dziadekPants: new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.88, metalness: 0.0 }),
    dziadekShoe: new THREE.MeshStandardMaterial({ color: 0x415b76, roughness: 0.76, metalness: 0.0 }),
    dziadekShoeAccent: new THREE.MeshStandardMaterial({ color: 0x3596c8, roughness: 0.70, metalness: 0.0 }),
    // Babcia (short blonde bob, glasses, airy cream-white blouse, heather-grey jeans, mint-turquoise clogs!)
    babciaHair: new THREE.MeshStandardMaterial({ color: 0xe3d6ae, roughness: 0.72, metalness: 0.02 }),
    babciaBlouse: new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.88, metalness: 0.0 }),
    babciaJeans: new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.88, metalness: 0.0 }),
    babciaClogMint: new THREE.MeshStandardMaterial({ color: 0x76cbc1, roughness: 0.58, metalness: 0.02 }),
    // Bath / Shower / Football extras (ZERO transmission!)
    bubbleFoam: new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.86, metalness: 0.0 }),
    showerWater: new THREE.MeshStandardMaterial({ color: 0x9cd8f5, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.48, depthWrite: false }),
    rubberDuck: new THREE.MeshStandardMaterial({ color: 0xf5c82e, roughness: 0.42, metalness: 0.04 }),
    ballWhite: new THREE.MeshStandardMaterial({ color: 0xf5f5f2, roughness: 0.58, metalness: 0.02 }),
    goalNet: new THREE.MeshStandardMaterial({ color: 0xebeff2, roughness: 0.85, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }),
    // Bike repair, RACK switch & Wardrobe changing props (ZERO transmission!)
    cat6Cyan: new THREE.MeshStandardMaterial({ color: 0x26b5c8, roughness: 0.48, metalness: 0.06 }),
    boxerNavy: new THREE.MeshStandardMaterial({ color: 0x2a3b59, roughness: 0.88, metalness: 0.0 }),
    undershirtWhite: new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.90, metalness: 0.0 }),
  };
}

function addBox(p, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  p.add(m);
  return m;
}

function addCyl(p, rt, rb, h, segs, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  p.add(m);
  return m;
}

function addSph(p, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = false;
  m.receiveShadow = true;
  p.add(m);
  return m;
}

const _upY = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();

function addSegment(parent, p0, p1, r0, r1, mat, segs = 8) {
  _pA.set(p0[0], p0[1], p0[2]);
  _pB.set(p1[0], p1[1], p1[2]);
  _dir.subVectors(_pB, _pA);
  const len = _dir.length();
  if (len < 1e-4) return null;
  _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, segs), mat);
  m.position.copy(_mid);
  m.quaternion.setFromUnitVectors(_upY, _dir.normalize());
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Articulated arm connecting exact Shoulder -> (optional Elbow) -> Wrist -> Hand
 * so every hand is mathematically welded to the end of its sleeve cuff (ZERO floating hands!).
 */
function addArm(
  parent,
  cm,
  sleeveMat,
  { shoulder, elbow = null, wrist, rShoulder = 0.038, rElbow = 0.031, rWrist = 0.025, rHand = 0.031, watchMat = null }
) {
  addSph(parent, rShoulder * 1.04, sleeveMat, shoulder[0], shoulder[1], shoulder[2]);
  let cuffStart = shoulder;
  if (elbow) {
    addSegment(parent, shoulder, elbow, rShoulder, rElbow, sleeveMat);
    addSph(parent, rElbow * 1.02, sleeveMat, elbow[0], elbow[1], elbow[2]);
    addSegment(parent, elbow, wrist, rElbow, rWrist, sleeveMat);
    cuffStart = elbow;
  } else {
    addSegment(parent, shoulder, wrist, rShoulder, rWrist, sleeveMat);
  }
  const dx = wrist[0] - cuffStart[0];
  const dy = wrist[1] - cuffStart[1];
  const dz = wrist[2] - cuffStart[2];
  const dLen = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / dLen;
  const uy = dy / dLen;
  const uz = dz / dLen;
  if (watchMat) {
    const w0 = [wrist[0] - ux * 0.030, wrist[1] - uy * 0.030, wrist[2] - uz * 0.030];
    const w1 = [wrist[0] - ux * 0.008, wrist[1] - uy * 0.008, wrist[2] - uz * 0.008];
    addSegment(parent, w0, w1, rWrist * 1.12, rWrist * 1.12, watchMat, 10);
  }
  addSph(parent, rHand, cm.skin, wrist[0] + ux * (rHand * 0.62), wrist[1] + uy * (rHand * 0.62), wrist[2] + uz * (rHand * 0.62));
}

// ---------- Reusable Signature Heads & Chest Emblems ----------

function addPatrykHead(parent, cm, { wearCap = true, wearGlasses = true } = {}) {
  const head = new THREE.Group();
  parent.add(head);
  addCyl(head, 0.048, 0.052, 0.08, 10, cm.skin, 0, -0.095, 0);
  addSph(head, 0.108, cm.skin, 0, 0, 0, 0.94, 1.08, 0.96);
  for (const sx of [-1, 1]) {
    addSph(head, 0.017, cm.skin, sx * 0.098, -0.005, -0.006, 0.55, 1.1, 0.75);
    addSph(head, 0.010, cm.eyeDark, sx * 0.036, 0.018, 0.098);
    if (wearGlasses) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 7, 16), cm.glassesBlk);
      rim.position.set(sx * 0.038, 0.018, 0.102);
      rim.scale.set(1.12, 0.94, 1.0);
      rim.castShadow = false;
      head.add(rim);
      const arm = addBox(head, 0.006, 0.007, 0.105, cm.glassesBlk, sx * 0.082, 0.020, 0.050);
      arm.rotation.y = -sx * 0.12;
    }
  }
  if (wearGlasses) addBox(head, 0.024, 0.006, 0.006, cm.glassesBlk, 0, 0.022, 0.104);
  // Signature ginger-blonde mustache
  addSph(head, 0.018, cm.mustache, -0.018, -0.032, 0.098, 1.55, 0.55, 0.65);
  addSph(head, 0.018, cm.mustache, 0.018, -0.032, 0.098, 1.55, 0.55, 0.65);
  if (wearCap) {
    addSph(head, 0.114, cm.capBrown, 0, 0.078, -0.005, 1.06, 0.58, 1.14);
    const brim = addCyl(head, 0.088, 0.092, 0.014, 12, cm.capBrim, 0, 0.056, 0.068);
    brim.scale.set(1.02, 1.0, 0.78);
    brim.rotation.x = 0.14;
  } else {
    // Short light-ginger hair when cap is off in bed
    addSph(head, 0.106, cm.mustache, 0, 0.036, -0.015, 0.98, 0.90, 0.98);
  }
  return head;
}

function addPatrykSweaterChest(parent, cm, yMid, zMid) {
  addCyl(parent, 0.146, 0.130, 0.50, 14, cm.sweaterTeal, 0, yMid, zMid);
  addSph(parent, 0.148, cm.sweaterTeal, 0, yMid + 0.23, zMid, 1.18, 0.56, 0.78);
  const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.108, 4), cm.mountainCream);
  p1.position.set(-0.046, yMid + 0.055, zMid + 0.125);
  p1.rotation.y = Math.PI / 4;
  p1.scale.set(1.1, 1.0, 0.35);
  const p2 = new THREE.Mesh(new THREE.ConeGeometry(0.074, 0.128, 4), cm.mountainCream);
  p2.position.set(0.042, yMid + 0.065, zMid + 0.127);
  p2.rotation.y = Math.PI / 4;
  p2.scale.set(1.15, 1.0, 0.35);
  const sun = addCyl(parent, 0.021, 0.021, 0.012, 10, cm.sunOrange, 0.008, yMid + 0.142, zMid + 0.142);
  sun.rotation.x = Math.PI / 2;
  parent.add(p1, p2);
  addCyl(parent, 0.060, 0.066, 0.052, 10, cm.neckBuff, 0, yMid + 0.28, zMid + 0.005);
}

function addMartynaHead(parent, cm, { hairBun = false } = {}) {
  const head = new THREE.Group();
  parent.add(head);
  addCyl(head, 0.044, 0.048, 0.085, 10, cm.skin, 0, 0.03, 0);
  addSph(head, 0.102, cm.skin, 0, 0.155, 0.012, 0.92, 1.08, 0.96);
  for (const sx of [-1, 1]) {
    addSph(head, 0.011, cm.eyeDark, sx * 0.034, 0.168, 0.102);
    addSph(head, 0.016, cm.cheek, sx * 0.052, 0.140, 0.092, 1.1, 0.65, 0.45);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 12, Math.PI), cm.cheek);
  smile.position.set(0, 0.126, 0.104);
  smile.rotation.z = Math.PI;
  head.add(smile);
  // Copper-ginger hair + side-swept bangs + either messy top bun (bath/shower) or low side ponytail
  addSph(head, 0.108, cm.gingerHair, 0, 0.175, -0.006, 0.99, 1.06, 1.04);
  addSph(head, 0.064, cm.gingerHighlight, -0.042, 0.215, 0.062, 1.25, 0.65, 0.72);
  addSph(head, 0.056, cm.gingerHair, 0.048, 0.205, 0.056, 1.10, 0.72, 0.75);
  if (hairBun) {
    addSph(head, 0.056, cm.gingerHighlight, 0, 0.295, -0.035, 1.12, 0.88, 1.08);
  } else {
    addSph(head, 0.044, cm.gingerHair, -0.088, 0.115, -0.045, 0.95, 1.15, 0.95);
    const pony1 = addCyl(head, 0.036, 0.046, 0.18, 10, cm.gingerHighlight, -0.118, 0.025, -0.005);
    pony1.rotation.set(0.32, 0, 0.22);
    const ponyTip = addCyl(head, 0.042, 0.016, 0.14, 8, cm.gingerHair, -0.132, -0.105, 0.042);
    ponyTip.rotation.set(0.24, 0, 0.10);
  }
  return head;
}

function addMartynaTorsoVest(parent, cm) {
  addSph(parent, 0.132, cm.jeansDark, 0, 0.02, 0, 1.15, 0.78, 0.82);
  addCyl(parent, 0.124, 0.116, 0.45, 14, cm.brownTop, 0, 0.265, 0);
  addBox(parent, 0.23, 0.42, 0.12, cm.creamVest, 0, 0.255, -0.055);
  addBox(parent, 0.098, 0.42, 0.11, cm.creamVest, -0.072, 0.255, 0.052);
  addBox(parent, 0.098, 0.42, 0.11, cm.creamVest, 0.072, 0.255, 0.052);
  addSph(parent, 0.126, cm.creamVest, 0, 0.465, -0.01, 1.18, 0.56, 0.76);
  addBox(parent, 0.065, 0.15, 0.035, cm.brownTop, 0, 0.385, 0.102);
}

function addFranioHead(parent, cm, yBase = 0.275, zOff = -0.015) {
  addCyl(parent, 0.032, 0.036, 0.045, 8, cm.skin, 0, yBase, zOff);
  addSph(parent, 0.084, cm.skin, 0, yBase + 0.08, zOff + 0.007, 0.96, 1.04, 0.98);
  for (const sx of [-1, 1]) {
    addSph(parent, 0.014, cm.skin, sx * 0.078, yBase + 0.077, zOff + 0.003, 0.6, 1.0, 0.8);
    addSph(parent, 0.010, cm.eyeDark, sx * 0.028, yBase + 0.090, zOff + 0.085);
    addSph(parent, 0.014, cm.cheek, sx * 0.046, yBase + 0.067, zOff + 0.077, 1.1, 0.7, 0.5);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0038, 6, 10, Math.PI), cm.cheek);
  smile.position.set(0, yBase + 0.055, zOff + 0.088);
  smile.rotation.z = Math.PI;
  parent.add(smile);
  addSph(parent, 0.081, cm.blondeHair, 0, yBase + 0.107, zOff - 0.007, 0.98, 0.86, 0.96);
  addSph(parent, 0.030, cm.blondeHair, 0.012, yBase + 0.165, zOff + 0.025, 1.2, 0.55, 0.9);
}

function addMiniToyCar(parent, cm, x, y, z, mat, rotY = 0) {
  const car = new THREE.Group();
  car.position.set(x, y, z);
  car.rotation.y = rotY;
  addBox(car, 0.15, 0.045, 0.085, mat, 0, 0.035, 0);
  addBox(car, 0.085, 0.038, 0.075, mat, -0.01, 0.072, 0);
  for (const [wx, wz] of [[-0.048, -0.045], [0.048, -0.045], [-0.048, 0.045], [0.048, 0.045]]) {
    const w = addCyl(car, 0.018, 0.018, 0.014, 8, cm.gripTape, wx, 0.018, wz);
    w.rotation.x = Math.PI / 2;
  }
  parent.add(car);
}

function addWateringCan(parent, cm, x, y, z, rotY = 0) {
  const wc = new THREE.Group();
  wc.position.set(x, y, z);
  wc.rotation.y = rotY;
  addCyl(wc, 0.068, 0.076, 0.14, 12, cm.wateringCan, 0, 0.07, 0);
  const spout = addCyl(wc, 0.010, 0.018, 0.18, 8, cm.wateringCan, 0.11, 0.10, 0);
  spout.rotation.z = -0.85;
  addSph(wc, 0.024, cm.wateringCan, 0.18, 0.16, 0, 0.8, 1.1, 1.1);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.010, 6, 12, Math.PI * 1.15), cm.wateringCan);
  handle.position.set(-0.045, 0.095, 0);
  handle.rotation.z = 1.25;
  wc.add(handle);
  parent.add(wc);
}

function addHandScythe(parent, cm) {
  // Traditional wooden hand scythe ("kosa ręczna"): snath (kosisko) + 2 wooden grips + curved steel blade
  const sc = new THREE.Group();
  const snath = addCyl(sc, 0.017, 0.019, 1.56, 8, cm.woodSnath, 0.0, 0.76, 0.0);
  snath.rotation.z = 0.04;
  // Two traditional handle pegs (rączki)
  const g1 = addCyl(sc, 0.014, 0.014, 0.16, 8, cm.woodLight, 0.04, 1.16, -0.07);
  g1.rotation.x = Math.PI / 2;
  const g2 = addCyl(sc, 0.014, 0.014, 0.16, 8, cm.woodLight, -0.05, 0.72, -0.06);
  g2.rotation.set(Math.PI / 2, 0.3, 0);
  // Steel mounting ring + curved low sweeping blade (ostrze kosy)
  addCyl(sc, 0.025, 0.025, 0.05, 8, cm.steelBar, -0.03, 0.06, 0);
  const b1 = addBox(sc, 0.44, 0.010, 0.068, cm.scytheBlade, -0.22, 0.05, 0.06);
  b1.rotation.y = -0.22;
  const b2 = addBox(sc, 0.32, 0.008, 0.046, cm.scytheBlade, -0.52, 0.048, 0.18);
  b2.rotation.y = -0.56;
  parent.add(sc);
  return sc;
}

function addMeadowSwath(parent, cm, x, z) {
  // Tall meadow grass tufts + freshly scythed grass swath right beside Patryk & Dziadek
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const tufts = [
    [-0.75, 0.55, 0.42], [-0.45, 0.72, 0.48], [-0.10, 0.65, 0.44], [0.28, 0.76, 0.50],
    [0.65, 0.62, 0.45], [0.95, 0.70, 0.46], [1.25, 0.52, 0.40], [1.55, 0.68, 0.48],
    [1.82, 0.58, 0.44], [-0.30, 0.96, 0.50], [0.50, 0.98, 0.52], [1.35, 0.94, 0.48],
  ];
  for (const [tx, tz, th] of tufts) {
    for (let b = 0; b < 3; b++) {
      const ang = b * 2.1 + tx * 2.0;
      const blade = addBox(g, 0.035, th, 0.012, cm.grassTall, tx + Math.cos(ang) * 0.04, th * 0.46, tz + Math.sin(ang) * 0.04);
      blade.rotation.set(0.18 * Math.sin(ang), ang, 0.22 * Math.cos(ang));
    }
  }
  // Cut grass windrow lying behind the scythe sweep
  for (const [cx, cz, ry] of [[-0.65, -0.30, 0.2], [0.05, -0.36, -0.15], [0.85, -0.28, 0.3], [1.55, -0.34, -0.22]]) {
    const cut = addBox(g, 0.52, 0.055, 0.18, cm.grassCut, cx, 0.028, cz);
    cut.rotation.y = ry;
  }
  parent.add(g);
}

function addMiniWheelbarrow(parent, cm, x, y, z, rotY = 0) {
  // Franio's iconic mini grey garden wheelbarrow with bright orange handles & wheels (from real site photo!)
  const wb = new THREE.Group();
  wb.position.set(x, y, z);
  wb.rotation.y = rotY;
  // Tray (metal/grey tub)
  addBox(wb, 0.36, 0.14, 0.44, cm.wheelbarrowTray, 0, 0.24, 0.18);
  // Two bright orange pushing handles extending back toward Franio (-Z)
  for (const sx of [-0.16, 0.16]) {
    const h = addCyl(wb, 0.013, 0.013, 0.52, 8, cm.wheelbarrowOrange, sx, 0.27, -0.10);
    h.rotation.x = Math.PI / 2 - 0.18;
    // Black rear support legs
    const leg = addCyl(wb, 0.010, 0.010, 0.22, 6, cm.gripTape, sx * 0.85, 0.11, 0.02);
    leg.rotation.x = 0.15;
  }
  // Front bright-orange-rim wheel with black tire
  const tire = addCyl(wb, 0.095, 0.095, 0.046, 12, cm.gripTape, 0, 0.095, 0.42);
  tire.rotation.z = Math.PI / 2;
  const rim = addCyl(wb, 0.058, 0.058, 0.050, 10, cm.wheelbarrowOrange, 0, 0.095, 0.42);
  rim.rotation.z = Math.PI / 2;
  parent.add(wb);
  return wb;
}

function addDziadekHead(parent, cm) {
  const head = new THREE.Group();
  parent.add(head);
  addCyl(head, 0.050, 0.054, 0.08, 10, cm.skin, 0, -0.095, 0);
  addSph(head, 0.110, cm.skin, 0, 0, 0, 0.96, 1.08, 0.96);
  for (const sx of [-1, 1]) {
    addSph(head, 0.018, cm.skin, sx * 0.100, -0.005, -0.006, 0.55, 1.1, 0.75);
    addSph(head, 0.010, cm.eyeDark, sx * 0.036, 0.018, 0.100);
    addSph(head, 0.016, cm.cheek, sx * 0.052, -0.012, 0.092, 1.1, 0.65, 0.45);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0042, 6, 12, Math.PI), cm.cheek);
  smile.position.set(0, -0.034, 0.102);
  smile.rotation.z = Math.PI;
  head.add(smile);
  // Short silver-grey hair (Photo 1)
  addSph(head, 0.111, cm.dziadekHair, 0, 0.045, -0.012, 1.00, 0.86, 1.02);
  addSph(head, 0.072, cm.dziadekHair, -0.02, 0.092, 0.035, 1.25, 0.45, 0.85);
  return head;
}

function addDziadekTorso(parent, cm, yMid) {
  // Navy-blue full-zip fleece jacket worn slightly open over heather-grey tee
  addCyl(parent, 0.156, 0.146, 0.52, 14, cm.dziadekFleece, 0, yMid, 0);
  addSph(parent, 0.158, cm.dziadekFleece, 0, yMid + 0.24, 0, 1.18, 0.56, 0.80);
  // Grey t-shirt V-neck chest panel visible under open navy zip fleece
  addBox(parent, 0.11, 0.24, 0.038, cm.dziadekTee, 0, yMid + 0.15, 0.135);
  addCyl(parent, 0.068, 0.072, 0.048, 10, cm.dziadekFleece, 0, yMid + 0.28, -0.01);
}

function addBabciaHead(parent, cm) {
  const head = new THREE.Group();
  parent.add(head);
  addCyl(head, 0.042, 0.046, 0.08, 10, cm.skin, 0, 0.028, 0);
  addSph(head, 0.100, cm.skin, 0, 0.152, 0.012, 0.92, 1.06, 0.96);
  for (const sx of [-1, 1]) {
    addSph(head, 0.010, cm.eyeDark, sx * 0.033, 0.165, 0.100);
    addSph(head, 0.015, cm.cheek, sx * 0.050, 0.138, 0.090, 1.1, 0.65, 0.45);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0036, 6, 14), cm.glassesBlk);
    rim.position.set(sx * 0.035, 0.165, 0.103);
    rim.castShadow = false;
    head.add(rim);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0038, 6, 12, Math.PI), cm.cheek);
  smile.position.set(0, 0.124, 0.102);
  smile.rotation.z = Math.PI;
  head.add(smile);
  // Signature short blonde bob hair (Photo 2!)
  addSph(head, 0.110, cm.babciaHair, 0, 0.172, -0.008, 1.04, 1.04, 1.05);
  for (const sx of [-1, 1]) {
    addSph(head, 0.052, cm.babciaHair, sx * 0.082, 0.130, 0.024, 0.72, 1.25, 0.95);
  }
  addSph(head, 0.068, cm.babciaHair, 0.02, 0.220, 0.056, 1.25, 0.52, 0.75);
  return head;
}

function addBabciaTorso(parent, cm) {
  addSph(parent, 0.132, cm.babciaJeans, 0, 0.02, 0, 1.14, 0.78, 0.82);
  // Loose airy cream-white blouse
  addCyl(parent, 0.136, 0.148, 0.47, 14, cm.babciaBlouse, 0, 0.26, 0);
  addSph(parent, 0.138, cm.babciaBlouse, 0, 0.47, -0.005, 1.16, 0.56, 0.78);
}

// ---------- Character Pose Builders ----------

/**
 * Exact real-life standing height calibration:
 * Babcia = 160 cm, Martyna = 166 cm, Dziadek = 176 cm, Patryk = 178 cm, Franek = 100 cm.
 */
const CHARACTER_HEIGHT_SCALE = {
  franio: 1.00 / 0.8115,
  babcia: 1.60 / 1.6813,
  martyna: 1.66 / 1.7063,
  dziadek: 1.76 / 1.7523,
  patryk: 1.78 / 1.7488,
};

function buildFranio(cm, pose) {
  const g = new THREE.Group();
  g.name = `Family_Franio_${pose}`;
  g.scale.setScalar(CHARACTER_HEIGHT_SCALE.franio);

  if (pose === 'swing') {
    // Seated inside bucket swing (origin at seat top!)
    addCyl(g, 0.072, 0.082, 0.23, 12, cm.plumSweater, 0, 0.13, -0.02);
    addSph(g, 0.078, cm.plumSweater, 0, 0.235, -0.02, 1.02, 0.68, 0.90);
    addSph(g, 0.082, cm.olivePants, 0, 0.045, -0.01, 1.08, 0.68, 1.05);
    for (const sx of [-0.052, 0.052]) {
      const th = addCyl(g, 0.034, 0.030, 0.14, 8, cm.olivePants, sx, 0.045, 0.075);
      th.rotation.x = Math.PI / 2 - 0.12;
      const sh = addCyl(g, 0.028, 0.024, 0.15, 8, cm.olivePants, sx, -0.025, 0.165);
      sh.rotation.x = 0.26;
      addSph(g, 0.028, cm.darkShoe, sx, -0.095, 0.195, 0.95, 0.72, 1.35);
    }
    for (const sx of [-1, 1]) {
      addArm(g, cm, cm.plumSweater, {
        shoulder: [sx * 0.082, 0.225, -0.015],
        elbow: [sx * 0.098, 0.190, 0.055],
        wrist: [sx * 0.075, 0.178, 0.125],
        rShoulder: 0.025,
        rElbow: 0.022,
        rWrist: 0.019,
        rHand: 0.022,
      });
    }
    addFranioHead(g, cm, 0.275, -0.015);
    return g;
  }

  if (pose === 'standing_garden' || pose === 'wheelbarrow' || pose === 'football_kick') {
    // Toddler standing happily (greenhouse, mini orange wheelbarrow, OR kicking a soccer ball on the lawn!)
    if (pose === 'football_kick') {
      // Planted left foot + right foot swung forward kicking soccer ball!
      addSph(g, 0.030, cm.darkShoe, -0.058, 0.024, 0.015, 0.95, 0.72, 1.45);
      addCyl(g, 0.032, 0.026, 0.30, 8, cm.olivePants, -0.058, 0.18, 0.0);
      const kickLeg = addCyl(g, 0.032, 0.026, 0.30, 8, cm.olivePants, 0.058, 0.22, 0.095);
      kickLeg.rotation.x = -0.62;
      addSph(g, 0.030, cm.darkShoe, 0.058, 0.092, 0.195, 0.95, 0.72, 1.45);
    } else {
      for (const sx of [-0.055, 0.055]) {
        addSph(g, 0.030, cm.darkShoe, sx, 0.024, 0.025, 0.95, 0.72, 1.45);
        addCyl(g, 0.032, 0.026, 0.30, 8, cm.olivePants, sx, 0.18, 0);
      }
    }
    addSph(g, 0.084, cm.olivePants, 0, 0.34, 0, 1.06, 0.72, 0.96);
    addCyl(g, 0.074, 0.082, 0.25, 12, cm.plumSweater, 0, 0.48, 0);
    addSph(g, 0.080, cm.plumSweater, 0, 0.59, 0, 1.04, 0.68, 0.90);
    for (const sx of [-1, 1]) {
      addArm(g, cm, cm.plumSweater, {
        shoulder: [sx * 0.082, 0.575, 0.0],
        elbow: [sx * (pose === 'football_kick' ? 0.155 : 0.115), pose === 'football_kick' ? 0.54 : 0.475, pose === 'wheelbarrow' ? 0.09 : 0.04],
        wrist: [sx * (pose === 'football_kick' ? 0.215 : (pose === 'wheelbarrow' ? 0.148 : 0.105)), pose === 'football_kick' ? 0.50 : (pose === 'wheelbarrow' ? 0.365 : 0.415), pose === 'wheelbarrow' ? 0.185 : 0.115],
        rShoulder: 0.025,
        rElbow: 0.022,
        rWrist: 0.019,
        rHand: 0.022,
      });
    }
    addFranioHead(g, cm, 0.63, 0);
    if (pose === 'wheelbarrow') {
      addMiniWheelbarrow(g, cm, 0.0, 0.0, 0.44, 0);
    } else if (pose === 'standing_garden') {
      addWateringCan(g, cm, 0.18, 0.0, 0.16, 0.4);
    }
    return g;
  }

  if (pose === 'toilet') {
    // Toddler perched cutely on the toilet with olive pants pooled down around his ankles above the mint step-stool!
    addBox(g, 0.24, 0.12, 0.16, cm.stepStoolMint, 0, 0.06, 0.18);
    addSph(g, 0.080, cm.skin, 0, 0.39, -0.01, 1.06, 0.66, 1.02);
    for (const sx of [-0.052, 0.052]) {
      const th = addCyl(g, 0.032, 0.026, 0.14, 8, cm.skin, sx, 0.39, 0.08);
      th.rotation.x = Math.PI / 2 - 0.10;
      const sh = addCyl(g, 0.026, 0.022, 0.19, 8, cm.skin, sx, 0.25, 0.16);
      sh.rotation.x = 0.08;
      // Olive pants bunched down around his ankles right above his shoes!
      addCyl(g, 0.042, 0.046, 0.055, 10, cm.olivePants, sx, 0.175, 0.17);
      addSph(g, 0.028, cm.darkShoe, sx, 0.14, 0.18, 0.95, 0.72, 1.35);
    }
    // Folded fabric bridge of pulled-down pants connecting both ankles
    addBox(g, 0.12, 0.042, 0.052, cm.olivePants, 0, 0.170, 0.168);
    addCyl(g, 0.072, 0.084, 0.25, 12, cm.plumSweater, 0, 0.505, -0.015);
    addSph(g, 0.078, cm.plumSweater, 0, 0.615, -0.015, 1.02, 0.68, 0.90);
    for (const sx of [-1, 1]) {
      addArm(g, cm, cm.plumSweater, {
        shoulder: [sx * 0.082, 0.60, -0.015],
        elbow: [sx * 0.098, 0.51, 0.055],
        wrist: [sx * 0.064, 0.475, 0.145],
        rShoulder: 0.025,
        rElbow: 0.022,
        rWrist: 0.019,
        rHand: 0.022,
      });
    }
    // Holding a tiny picture book!
    addBox(g, 0.13, 0.10, 0.012, cm.toyYellow, 0, 0.48, 0.17);
    addBox(g, 0.12, 0.09, 0.014, cm.bookPage, 0, 0.48, 0.165);
    addFranioHead(g, cm, 0.655, -0.01);
    return g;
  }

  // Default: seated on floor/rug/terrace playing with colorful toys (origin at floor Y=0)
  // (also supports 'kitchen_play' with a little saucepan & wooden spoon!)
  addSph(g, 0.088, cm.olivePants, 0, 0.06, 0, 1.12, 0.68, 1.06);
  for (const sx of [-1, 1]) {
    const leg = addCyl(g, 0.034, 0.026, 0.22, 8, cm.olivePants, sx * 0.09, 0.042, 0.11);
    leg.rotation.set(Math.PI / 2 - 0.05, 0, -sx * 0.42);
    addSph(g, 0.028, cm.darkShoe, sx * 0.15, 0.028, 0.20, 0.95, 0.72, 1.35);
  }
  addCyl(g, 0.072, 0.082, 0.24, 12, cm.plumSweater, 0, 0.20, -0.01);
  addSph(g, 0.078, cm.plumSweater, 0, 0.31, -0.01, 1.02, 0.68, 0.90);
  for (const sx of [-1, 1]) {
    addArm(g, cm, cm.plumSweater, {
      shoulder: [sx * 0.082, 0.295, -0.01],
      elbow: [sx * 0.102, 0.225, 0.065],
      wrist: [sx * 0.075, 0.165, 0.150],
      rShoulder: 0.025,
      rElbow: 0.022,
      rWrist: 0.019,
      rHand: 0.022,
    });
  }
  addFranioHead(g, cm, 0.35, -0.01);
  if (pose === 'kitchen_play') {
    // Playing drummer/chef with a shiny saucepan & wooden spoon on the kitchen floor!
    addCyl(g, 0.095, 0.090, 0.085, 14, cm.potSteel, 0.0, 0.043, 0.23);
    const sp = addCyl(g, 0.009, 0.009, 0.22, 6, cm.woodLight, 0.08, 0.14, 0.19);
    sp.rotation.set(0.55, 0, -0.35);
  } else {
    // Scattered wooden toys right in front of Franio
    addMiniToyCar(g, cm, 0.04, 0.0, 0.24, cm.toyRed, 0.45);
    addMiniToyCar(g, cm, -0.16, 0.0, 0.29, cm.toyYellow, -0.65);
    addBox(g, 0.055, 0.055, 0.055, cm.toyBlue, 0.22, 0.0275, 0.19);
    addBox(g, 0.050, 0.050, 0.050, cm.woodLight, 0.22, 0.080, 0.19);
  }
  return g;
}

function addSoccerBall(parent, cm, x, y, z) {
  const b = new THREE.Group();
  b.position.set(x, y + 0.11, z);
  addSph(b, 0.11, cm.ballWhite, 0, 0, 0);
  // Classic black pentagon patches around ball surface
  for (const [px, py, pz] of [
    [0, 0.098, 0], [0, -0.098, 0], [0.095, 0.028, 0.02], [-0.095, 0.028, -0.02],
    [0.02, 0.028, 0.095], [-0.02, 0.028, -0.095], [0.065, -0.052, 0.060], [-0.065, -0.052, -0.060],
  ]) {
    addSph(b, 0.026, cm.gripTape, px, py, pz, 1, 1, 1);
  }
  parent.add(b);
  return b;
}

function addMiniFootballGoal(parent, cm, x, y, z, rotY = 0) {
  // Cute pop-up kids' garden football goal (130×84×58 cm)
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const w = 1.30, h = 0.84, d = 0.58;
  for (const sx of [-w * 0.5, w * 0.5]) {
    addCyl(g, 0.018, 0.018, h, 8, cm.ballWhite, sx, h * 0.5, 0);
    addSegment(g, [sx, h, 0], [sx, 0.02, -d], 0.014, 0.014, cm.ballWhite);
    addSegment(g, [sx, 0.018, 0], [sx, 0.018, -d], 0.014, 0.014, cm.ballWhite);
  }
  const bar = addCyl(g, 0.018, 0.018, w + 0.03, 8, cm.ballWhite, 0, h, 0);
  bar.rotation.z = Math.PI / 2;
  const backBar = addCyl(g, 0.014, 0.014, w, 8, cm.ballWhite, 0, 0.018, -d);
  backBar.rotation.z = Math.PI / 2;
  // Soft translucent white net planes (ZERO transmission!)
  const backNet = addBox(g, w, h * 1.15, 0.008, cm.goalNet, 0, h * 0.5, -d * 0.5);
  backNet.rotation.x = 0.60;
  for (const sx of [-w * 0.5, w * 0.5]) {
    addBox(g, 0.008, h * 0.82, d * 0.85, cm.goalNet, sx, h * 0.36, -d * 0.44);
  }
  parent.add(g);
  return g;
}

function addBubbleBathCloud(parent, cm, scaleInv = 1.0) {
  // Lush frothy bubble-bath water surface inside 170×70 cm Kids' Bathtub (origin at floor Y=0, tub rim at Y=0.57!)
  const s = scaleInv;
  const yFoam = 0.47 * s;
  addBox(parent, 0.52 * s, 0.08 * s, 1.44 * s, cm.bubbleFoam, 0, yFoam - 0.03 * s, 0.02 * s);
  const puffs = [
    [-0.14, 0.55, 0.13], [0.14, 0.48, 0.12], [0.0, 0.25, 0.14], [-0.15, 0.12, 0.12],
    [0.15, 0.05, 0.13], [-0.12, -0.22, 0.12], [0.14, -0.26, 0.11], [0.0, -0.45, 0.11],
    [-0.14, -0.52, 0.10], [0.14, -0.54, 0.10], [0.0, 0.62, 0.11],
  ];
  for (const [px, pz, pr] of puffs) {
    addSph(parent, pr * s, cm.bubbleFoam, px * s, yFoam + 0.01 * s, pz * s, 1.1, 0.55, 1.15);
  }
  // Cute yellow rubber ducky floating near front of tub!
  const dk = new THREE.Group();
  dk.position.set(0.14 * s, yFoam + 0.045 * s, 0.46 * s);
  dk.rotation.y = -0.6;
  addSph(dk, 0.042 * s, cm.rubberDuck, 0, 0, 0, 1.15, 0.82, 1.35);
  addSph(dk, 0.028 * s, cm.rubberDuck, 0, 0.042 * s, 0.028 * s);
  addSph(dk, 0.014 * s, cm.sunOrange, 0, 0.038 * s, 0.056 * s, 1.2, 0.55, 1.1);
  parent.add(dk);
}

function addShowerStreamsAndSuds(parent, cm, headY, torsoY, scaleInv = 1.0) {
  const s = scaleInv;
  // Glistening vertical shower water streams falling from overhead rainhead
  for (const [wx, wz, h] of [
    [-0.08, 0.06, 0.95], [0.0, 0.10, 1.05], [0.08, 0.06, 0.92],
    [-0.05, -0.04, 0.88], [0.06, -0.05, 0.90], [0.12, 0.0, 1.15], [-0.12, 0.02, 1.15],
  ]) {
    addCyl(parent, 0.004 * s, 0.005 * s, h * s, 6, cm.showerWater, wx * s, (2.10 - h * 0.5) * s, wz * s);
  }
  // White shampoo foam puffs on top of hair & shoulders
  addSph(parent, 0.065 * s, cm.bubbleFoam, 0.02 * s, (headY + 0.11) * s, 0.0, 1.15, 0.72, 1.1);
  addSph(parent, 0.048 * s, cm.bubbleFoam, -0.05 * s, (headY + 0.09) * s, 0.03 * s, 1.0, 0.75, 1.0);
  // Modest frothy white soap-suds cloud wrapping around waist/hips
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    addSph(
      parent,
      0.095 * s,
      cm.bubbleFoam,
      Math.cos(ang) * 0.125 * s,
      (torsoY - 0.14 + (i % 2) * 0.06) * s,
      Math.sin(ang) * 0.105 * s,
      1.1,
      0.85,
      1.1
    );
  }
}

function addCounterChoreProps(parent, cm, mode, scaleInv = 1.0) {
  // Props aligned to exact countertop top (world Y ≈ 0.90 m, Z_local ≈ +0.52 m in front of person!)
  const cy = 0.905 * scaleInv;
  const cz = 0.52 * scaleInv;
  if (mode === 'kitchen_cook') {
    // Shiny cooking pot on induction hob + wooden spoon held in right hand
    addCyl(parent, 0.115 * scaleInv, 0.105 * scaleInv, 0.125 * scaleInv, 14, cm.potSteel, 0, cy + 0.062 * scaleInv, cz);
    const spoon = addCyl(parent, 0.008 * scaleInv, 0.008 * scaleInv, 0.28 * scaleInv, 6, cm.woodLight, 0.05 * scaleInv, cy + 0.15 * scaleInv, cz - 0.05 * scaleInv);
    spoon.rotation.set(0.55, 0, -0.25);
  } else if (mode === 'kitchen_prep') {
    // Oak cutting board + fresh red tomato & green zucchini on kitchen counter
    addBox(parent, 0.34 * scaleInv, 0.018 * scaleInv, 0.24 * scaleInv, cm.woodLight, 0, cy + 0.009 * scaleInv, cz);
    addSph(parent, 0.036 * scaleInv, cm.toyRed, -0.06 * scaleInv, cy + 0.045 * scaleInv, cz + 0.02 * scaleInv);
    const veg = addCyl(parent, 0.022 * scaleInv, 0.022 * scaleInv, 0.14 * scaleInv, 8, cm.veggieGreen, 0.05 * scaleInv, cy + 0.035 * scaleInv, cz - 0.01 * scaleInv);
    veg.rotation.z = Math.PI / 2;
  } else if (mode === 'laundry_fold') {
    // Freshly folded laundry stack on SÄLJAN oak counter + woven wicker laundry basket on floor beside feet
    addBox(parent, 0.28 * scaleInv, 0.045 * scaleInv, 0.22 * scaleInv, cm.laundryCream, 0, cy + 0.024 * scaleInv, cz);
    addBox(parent, 0.25 * scaleInv, 0.040 * scaleInv, 0.20 * scaleInv, cm.fabricSage, 0, cy + 0.066 * scaleInv, cz);
    addCyl(parent, 0.17 * scaleInv, 0.13 * scaleInv, 0.26 * scaleInv, 12, cm.basketWicker, -0.36 * scaleInv, 0.13 * scaleInv, 0.08 * scaleInv);
    addSph(parent, 0.12 * scaleInv, cm.laundryCream, -0.36 * scaleInv, 0.26 * scaleInv, 0.08 * scaleInv, 1.1, 0.55, 1.0);
  }
}

function buildPatryk(cm, pose) {
  const g = new THREE.Group();
  g.name = `Family_Patryk_${pose}`;
  g.scale.setScalar(CHARACTER_HEIGHT_SCALE.patryk);

  if (pose === 'street_workout') {
    // Pull-up pose: origin at grip height on bar (Y=0 at bar!)
    for (const sx of [-1, 1]) {
      addArm(g, cm, cm.sweaterTeal, {
        shoulder: [sx * 0.165, -0.275, -0.065],
        elbow: [sx * 0.285, -0.245, -0.040],
        wrist: [sx * 0.252, -0.022, -0.005],
        rShoulder: 0.044,
        rElbow: 0.036,
        rWrist: 0.030,
        rHand: 0.036,
      });
    }
    addPatrykSweaterChest(g, cm, -0.50, -0.065);
    const head = addPatrykHead(g, cm, { wearCap: true, wearGlasses: true });
    head.position.set(0, -0.055, -0.052);
    addSph(g, 0.138, cm.joggers, 0, -0.78, -0.065, 1.06, 0.78, 0.84);
    for (const sx of [-1, 1]) {
      const th = addCyl(g, 0.068, 0.054, 0.42, 10, cm.joggers, sx * 0.085, -1.00, -0.055);
      th.rotation.x = -0.14;
      const sh = addCyl(g, 0.052, 0.038, 0.40, 10, cm.joggers, sx * 0.062, -1.32, -0.175);
      sh.rotation.set(0.56, 0, -sx * 0.12);
      addSph(g, 0.048, cm.sneakerWarm, sx * 0.035, -1.49, -0.255, 0.90, 0.72, 1.85);
    }
    return g;
  }

  if (pose === 'skateboard') {
    // Dynamic riding stance on rolling skateboard (origin at deck surface Y=0!)
    addBox(g, 0.80, 0.013, 0.21, cm.gripTape, 0, 0.092, 0);
    addBox(g, 0.80, 0.008, 0.21, cm.woodLight, 0, 0.082, 0);
    for (const tx of [-0.23, 0.23]) {
      addBox(g, 0.035, 0.044, 0.13, cm.steelBar, tx, 0.054, 0);
      for (const wz of [-0.088, 0.088]) {
        const wh = addCyl(g, 0.029, 0.029, 0.032, 10, cm.yarnOlive, tx, 0.029, wz);
        wh.rotation.x = Math.PI / 2;
      }
    }
    for (const sx of [-1, 1]) {
      addSph(g, 0.048, cm.sneakerWarm, sx * 0.22, 0.132, 0.01, 0.95, 0.72, 1.85);
      const shin = addCyl(g, 0.050, 0.038, 0.40, 10, cm.joggers, sx * 0.20, 0.32, 0.05);
      shin.rotation.set(-0.24, 0, -sx * 0.12);
      const thigh = addCyl(g, 0.068, 0.052, 0.42, 10, cm.joggers, sx * 0.14, 0.68, 0.02);
      thigh.rotation.set(0.28, 0, sx * 0.16);
    }
    addSph(g, 0.138, cm.joggers, 0, 0.86, -0.02, 1.12, 0.76, 0.84);
    const torso = new THREE.Group();
    torso.position.set(0, 0.88, -0.02);
    torso.rotation.set(0.14, 0.25, -0.06);
    g.add(torso);
    addPatrykSweaterChest(torso, cm, 0.25, 0);
    // Arms out wide for balance
    for (const sx of [-1, 1]) {
      addArm(torso, cm, cm.sweaterTeal, {
        shoulder: [sx * 0.165, 0.465, 0.0],
        elbow: [sx * 0.36, 0.41, 0.03],
        wrist: [sx * 0.55, 0.35, 0.08],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.034,
      });
    }
    const head = addPatrykHead(torso, cm, { wearCap: true, wearGlasses: true });
    head.position.set(0, 0.68, 0.01);
    head.rotation.y = 0.55;
    return g;
  }

  if (pose === 'seated_desk') {
    // Sitting at Gabinet desk typing on keyboard (origin at floor Y=0, seat Y=0.49!)
    addSph(g, 0.140, cm.joggers, 0, 0.52, -0.02, 1.08, 0.74, 0.92);
    for (const sx of [-0.095, 0.095]) {
      const th = addCyl(g, 0.064, 0.052, 0.42, 10, cm.joggers, sx, 0.51, 0.18);
      th.rotation.x = Math.PI / 2;
      addCyl(g, 0.048, 0.038, 0.42, 10, cm.joggers, sx, 0.26, 0.37);
      addSph(g, 0.046, cm.sneakerWarm, sx, 0.040, 0.41, 0.92, 0.72, 1.85);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.55, -0.05);
    upper.rotation.x = 0.09;
    g.add(upper);
    addPatrykSweaterChest(upper, cm, 0.24, 0);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [sx * 0.165, 0.455, 0.0],
        elbow: [sx * 0.195, 0.225, 0.11],
        wrist: [sx * 0.105, 0.220, 0.365],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.026,
        rHand: 0.032,
      });
    }
    const head = addPatrykHead(upper, cm, { wearCap: true, wearGlasses: true });
    head.position.set(0, 0.67, 0.02);
    head.rotation.x = 0.10;
    return g;
  }

  if (pose === 'toilet') {
    // Seated on WC scrolling a glowing smartphone with joggers pulled down around his ankles!
    addSph(g, 0.132, cm.skin, 0, 0.47, -0.02, 1.04, 0.70, 0.90);
    for (const sx of [-0.115, 0.115]) {
      const th = addCyl(g, 0.058, 0.048, 0.40, 10, cm.skin, sx, 0.46, 0.17);
      th.rotation.set(Math.PI / 2, -sx * 0.8, 0);
      addCyl(g, 0.044, 0.034, 0.40, 10, cm.skin, sx * 1.12, 0.23, 0.35);
      // Pulled-down joggers bunched around ankles above sneakers
      addCyl(g, 0.074, 0.082, 0.115, 12, cm.joggers, sx * 1.12, 0.115, 0.35);
      addSph(g, 0.068, cm.joggers, sx * 1.12, 0.155, 0.35, 1.15, 0.48, 1.15);
      addSph(g, 0.046, cm.sneakerWarm, sx * 1.15, 0.038, 0.39, 0.92, 0.72, 1.85);
    }
    // Folded joggers waist/seat pooled across the shins between both ankles
    addBox(g, 0.27, 0.085, 0.10, cm.joggers, 0, 0.110, 0.345);
    const upper = new THREE.Group();
    upper.position.set(0, 0.48, -0.04);
    upper.rotation.x = 0.26;
    g.add(upper);
    addPatrykSweaterChest(upper, cm, 0.24, 0);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [sx * 0.165, 0.455, 0.0],
        elbow: [sx * 0.185, 0.195, 0.14],
        wrist: [sx * 0.048, 0.235, 0.335],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.026,
        rHand: 0.031,
      });
    }
    const ph = addBox(upper, 0.076, 0.145, 0.010, cm.phoneBody, 0, 0.245, 0.36);
    ph.rotation.x = -0.55;
    const scr = addBox(upper, 0.066, 0.132, 0.012, cm.phoneScreen, 0, 0.247, 0.358);
    scr.rotation.x = -0.55;
    const head = addPatrykHead(upper, cm, { wearCap: true, wearGlasses: true });
    head.position.set(0, 0.67, 0.02);
    head.rotation.x = 0.36;
    return g;
  }

  if (pose === 'master_bed') {
    // Cozy half-reclining reading pose ON TOP of Master Bed duvet & olive throw (origin at duvet surface Y=0!)
    // Legs stretch forward (+Z -> North foot of bed), torso reclines gently against South pillows (-Z), NO cap & NO shoes!
    addSph(g, 0.136, cm.joggers, 0, 0.095, 0.0, 1.12, 0.70, 0.96);
    for (const sx of [-1, 1]) {
      const hip = [sx * 0.095, 0.085, 0.04];
      const knee = [sx * 0.115, 0.155, 0.43];
      const ankle = [sx * 0.090, 0.068, 0.83];
      addSegment(g, hip, knee, 0.068, 0.052, cm.joggers, 10);
      addSph(g, 0.052, cm.joggers, knee[0], knee[1], knee[2]);
      addSegment(g, knee, ankle, 0.050, 0.036, cm.joggers, 10);
      // Relaxed socks pointing up on the duvet (no shoes in bed!)
      addSph(g, 0.042, cm.neckBuff, ankle[0], ankle[1] + 0.032, ankle[2] + 0.045, 0.88, 1.55, 0.82);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.10, -0.02);
    upper.rotation.x = -0.62; // leans back 35 deg against front of plump taupe cushion!
    g.add(upper);
    addPatrykSweaterChest(upper, cm, 0.25, 0);
    const head = addPatrykHead(upper, cm, { wearCap: false, wearGlasses: true });
    head.position.set(0, 0.68, 0.02);
    head.rotation.x = 0.56; // looking down comfortably at open book
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [sx * 0.165, 0.465, 0.0],
        elbow: [sx * 0.205, 0.22, 0.10],
        wrist: [sx * 0.115, 0.23, 0.34],
        rShoulder: 0.040,
        rElbow: 0.033,
        rWrist: 0.026,
        rHand: 0.031,
      });
    }
    // Open hardcover book held cleanly between both hands
    const bk = addBox(upper, 0.24, 0.17, 0.016, cm.bookCover, 0, 0.24, 0.38);
    bk.rotation.x = -0.38;
    const pg = addBox(upper, 0.22, 0.155, 0.018, cm.bookPage, 0, 0.242, 0.374);
    pg.rotation.x = -0.38;
    return g;
  }

  if (pose === 'bathtub') {
    // Relaxing bubble bath inside 170×70 cm Kids' Bathtub (origin at floor Y=0, reclining back at -Z facing +Z!)
    const sInv = 1 / CHARACTER_HEIGHT_SCALE.patryk;
    addBubbleBathCloud(g, cm, sInv);
    // Bare reclined shoulders & upper chest emerging cleanly out of foam at back of tub (-Z)
    const upper = new THREE.Group();
    upper.position.set(0, 0.42 * sInv, -0.34 * sInv);
    upper.rotation.x = -0.52;
    g.add(upper);
    addCyl(upper, 0.132, 0.122, 0.28, 12, cm.skin, 0, 0.04, 0);
    addSph(upper, 0.138, cm.skin, 0, 0.16, 0, 1.18, 0.56, 0.76);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.skin, {
        shoulder: [sx * 0.155, 0.16, 0.0],
        elbow: [sx * 0.23, 0.14, 0.10],
        wrist: [sx * 0.22, 0.11, 0.24],
        rShoulder: 0.040,
        rElbow: 0.032,
        rWrist: 0.025,
        rHand: 0.030,
      });
    }
    const head = addPatrykHead(upper, cm, { wearCap: false, wearGlasses: false });
    head.position.set(0, 0.36, 0.01);
    head.rotation.x = 0.42;
    // Bare knees & toes peeking playfully out of the white bubble bath foam!
    for (const sx of [-0.09, 0.09]) {
      addSph(g, 0.056, cm.skin, sx, 0.54 * sInv, 0.16 * sInv, 0.95, 0.85, 1.15);
      addSph(g, 0.044, cm.skin, sx, 0.53 * sInv, 0.56 * sInv, 0.88, 1.25, 0.75);
    }
    return g;
  }

  if (pose === 'shower') {
    // Standing under glistening walk-in rain shower lathering hair with bubbly shampoo foam!
    const sInv = 1 / CHARACTER_HEIGHT_SCALE.patryk;
    for (const sx of [-0.095, 0.095]) {
      addSph(g, 0.042, cm.skin, sx, 0.026, 0.04, 0.92, 0.55, 1.85);
      addCyl(g, 0.046, 0.034, 0.44, 10, cm.skin, sx, 0.25, 0);
      addCyl(g, 0.062, 0.046, 0.45, 10, cm.skin, sx, 0.67, 0);
    }
    addSph(g, 0.132, cm.skin, 0, 0.91, 0, 1.08, 0.78, 0.82);
    addCyl(g, 0.140, 0.124, 0.50, 14, cm.skin, 0, 1.17, 0);
    addSph(g, 0.144, cm.skin, 0, 1.40, 0, 1.18, 0.54, 0.76);
    for (const sx of [-1, 1]) {
      addArm(g, cm, cm.skin, {
        shoulder: [sx * 0.162, 1.39, 0.0],
        elbow: [sx * 0.25, 1.54, 0.06],
        wrist: [sx * 0.11, 1.66, 0.03],
        rShoulder: 0.040,
        rElbow: 0.032,
        rWrist: 0.026,
        rHand: 0.031,
      });
    }
    const head = addPatrykHead(g, cm, { wearCap: false, wearGlasses: false });
    head.position.set(0, 1.59, 0.01);
    head.rotation.x = -0.14;
    addShowerStreamsAndSuds(g, cm, 1.62, 1.05, sInv);
    return g;
  }

  if (pose === 'wardrobe_changing') {
    // Barefoot in navy boxer shorts & white undershirt in front of Garderoba Master mirror, holding up his teal mountain sweater on a wooden hanger!
    for (const sx of [-0.095, 0.095]) {
      const zOff = sx < 0 ? -0.02 : 0.03;
      addSph(g, 0.042, cm.skin, sx, 0.032, zOff + 0.04, 0.88, 0.62, 1.85);
      addCyl(g, 0.046, 0.036, 0.44, 10, cm.skin, sx, 0.25, zOff * 0.6);
      addCyl(g, 0.060, 0.048, 0.24, 10, cm.skin, sx * 0.9, 0.57, zOff * 0.3);
      addCyl(g, 0.068, 0.062, 0.24, 10, cm.boxerNavy, sx * 0.85, 0.78, zOff * 0.2);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.90, 0.01);
    upper.rotation.x = 0.03;
    g.add(upper);
    addSph(upper, 0.140, cm.boxerNavy, 0, 0.02, 0, 1.12, 0.78, 0.84);
    addCyl(upper, 0.146, 0.138, 0.46, 14, cm.undershirtWhite, 0, 0.27, 0);
    addSph(upper, 0.148, cm.undershirtWhite, 0, 0.49, 0, 1.14, 0.52, 0.76);
    addArm(upper, cm, cm.skin, {
      shoulder: [0.165, 0.485, 0.0],
      elbow: [0.22, 0.36, 0.14],
      wrist: [0.14, 0.46, 0.36],
      rShoulder: 0.040,
      rElbow: 0.033,
      rWrist: 0.026,
      rHand: 0.032,
    });
    addArm(upper, cm, cm.skin, {
      shoulder: [-0.165, 0.485, 0.0],
      elbow: [-0.26, 0.30, 0.04],
      wrist: [-0.17, 0.16, 0.10],
      rShoulder: 0.040,
      rElbow: 0.033,
      rWrist: 0.026,
      rHand: 0.032,
    });
    const hanger = new THREE.Group();
    hanger.position.set(0.14, 0.44, 0.39);
    upper.add(hanger);
    addCyl(hanger, 0.004, 0.004, 0.06, 6, cm.steelBar, 0, 0.04, 0);
    const hL = addBox(hanger, 0.18, 0.014, 0.012, cm.woodLight, -0.08, -0.02, 0);
    hL.rotation.z = 0.28;
    const hR = addBox(hanger, 0.18, 0.014, 0.012, cm.woodLight, 0.08, -0.02, 0);
    hR.rotation.z = -0.28;
    addBox(hanger, 0.30, 0.36, 0.042, cm.sweaterTeal, 0, -0.22, 0);
    addBox(hanger, 0.24, 0.06, 0.046, cm.mountainCream, 0, -0.18, 0);
    const head = addPatrykHead(upper, cm, { wearCap: false, wearGlasses: true });
    head.position.set(0, 0.69, 0.02);
    head.rotation.y = 0.08;
    return g;
  }

  if (
    pose === 'push_swing' ||
    pose === 'standing_garden' ||
    pose === 'cheer_playground' ||
    pose === 'scythe_mowing' ||
    pose === 'football_play' ||
    pose === 'bike_repair' ||
    pose === 'rack_switch' ||
    pose === 'kitchen_cook' ||
    pose === 'kitchen_prep' ||
    pose === 'laundry_fold'
  ) {
    const isChore = pose === 'kitchen_cook' || pose === 'kitchen_prep' || pose === 'laundry_fold';
    const wide = pose === 'scythe_mowing' ? 0.165 : (pose === 'football_play' || pose === 'bike_repair' ? 0.13 : 0.095);
    for (const sx of [-1, 1]) {
      const zOff = sx < 0 ? -0.04 : (pose === 'football_play' ? 0.14 : 0.06);
      if (pose === 'football_play' && sx === 1) {
        // Dynamic kicking/passing leg swung forward toward soccer ball!
        addCyl(g, 0.066, 0.050, 0.44, 10, cm.joggers, sx * wide, 0.68, 0.08);
        const kickSh = addCyl(g, 0.050, 0.038, 0.44, 10, cm.joggers, sx * wide, 0.34, 0.22);
        kickSh.rotation.x = -0.45;
        addSph(g, 0.048, cm.sneakerWarm, sx * wide, 0.15, 0.34, 0.92, 0.72, 1.85);
      } else {
        addSph(g, 0.048, cm.sneakerWarm, sx * wide, 0.040, zOff + 0.04, 0.92, 0.72, 1.85);
        addCyl(g, 0.050, 0.038, 0.44, 10, cm.joggers, sx * wide, 0.26, zOff * 0.8);
        addCyl(g, 0.066, 0.050, 0.45, 10, cm.joggers, sx * (wide * 0.85), 0.68, zOff * 0.4);
      }
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.90, 0.01);
    upper.rotation.set(pose === 'scythe_mowing' || pose === 'bike_repair' ? 0.24 : (isChore ? 0.16 : (pose === 'push_swing' || pose === 'football_play' ? 0.14 : (pose === 'rack_switch' ? 0.04 : 0.08))), pose === 'scythe_mowing' ? -0.25 : 0, 0);
    g.add(upper);
    addSph(upper, 0.140, cm.joggers, 0, 0.02, 0, 1.12, 0.78, 0.84);
    addPatrykSweaterChest(upper, cm, 0.27, 0);
    if (pose === 'bike_repair') {
      // Leaning in over gravel bicycle on Park Tool repair stand holding a chrome wrench!
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [-0.165, 0.485, 0.0],
        elbow: [-0.19, 0.24, 0.16],
        wrist: [-0.08, 0.08, 0.40],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [0.165, 0.485, 0.0],
        elbow: [0.21, 0.24, 0.15],
        wrist: [0.11, 0.09, 0.41],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      const wr = addBox(upper, 0.016, 0.008, 0.20, cm.steelBar, 0.11, 0.09, 0.49);
      wr.rotation.y = -0.22;
      addCyl(upper, 0.016, 0.016, 0.009, 10, cm.steelBar, 0.088, 0.09, 0.58);
    } else if (pose === 'rack_switch') {
      // Right hand raised to 12U RACK switch height plugging a bright turquoise Cat6A patch cord; left hand holding cable tester!
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [0.165, 0.485, 0.0],
        elbow: [0.20, 0.46, 0.22],
        wrist: [0.07, 0.62, 0.43],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [-0.165, 0.485, 0.0],
        elbow: [-0.20, 0.28, 0.16],
        wrist: [-0.10, 0.30, 0.36],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.07, 0.63, 0.47),
        new THREE.Vector3(0.03, 0.44, 0.46),
        new THREE.Vector3(-0.04, 0.33, 0.41),
        new THREE.Vector3(-0.10, 0.30, 0.39),
      ]);
      const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 14, 0.0055, 6, false), cm.cat6Cyan);
      cordMesh.castShadow = false;
      upper.add(cordMesh);
      addBox(upper, 0.055, 0.095, 0.022, cm.phoneBody, -0.10, 0.32, 0.38);
      addBox(upper, 0.038, 0.034, 0.004, cm.phoneScreen, -0.10, 0.34, 0.392);
    } else if (pose === 'football_play') {
      for (const sx of [-1, 1]) {
        addArm(upper, cm, cm.sweaterTeal, {
          shoulder: [sx * 0.165, 0.485, 0.0],
          elbow: [sx * 0.30, 0.38, sx * 0.06],
          wrist: [sx * 0.42, 0.30, sx * 0.12],
          rShoulder: 0.042,
          rElbow: 0.034,
          rWrist: 0.027,
          rHand: 0.033,
        });
      }
    } else if (pose === 'scythe_mowing') {
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [-0.165, 0.485, 0.0],
        elbow: [-0.21, 0.26, 0.14],
        wrist: [-0.11, 0.12, 0.39],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [0.165, 0.485, 0.0],
        elbow: [0.23, 0.31, 0.14],
        wrist: [0.20, 0.26, 0.36],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      const sc = addHandScythe(g, cm);
      sc.position.set(0.24, 0.20, 0.46);
      sc.rotation.set(-0.16, 0.20, 0.22);
    } else if (isChore) {
      for (const sx of [-1, 1]) {
        addArm(upper, cm, cm.sweaterTeal, {
          shoulder: [sx * 0.165, 0.485, 0.0],
          elbow: [sx * 0.195, 0.23, 0.11],
          wrist: [sx * 0.095, 0.155, 0.39],
          rShoulder: 0.042,
          rElbow: 0.034,
          rWrist: 0.026,
          rHand: 0.032,
        });
      }
      addCounterChoreProps(g, cm, pose, 1 / CHARACTER_HEIGHT_SCALE.patryk);
    } else if (pose === 'cheer_playground') {
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [-0.165, 0.485, 0.0],
        elbow: [-0.21, 0.25, 0.01],
        wrist: [-0.22, 0.04, 0.03],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
      addArm(upper, cm, cm.sweaterTeal, {
        shoulder: [0.165, 0.485, 0.0],
        elbow: [0.29, 0.59, 0.04],
        wrist: [0.34, 0.78, 0.08],
        rShoulder: 0.042,
        rElbow: 0.034,
        rWrist: 0.027,
        rHand: 0.033,
      });
    } else if (pose === 'standing_garden') {
      for (const sx of [-1, 1]) {
        addArm(upper, cm, cm.sweaterTeal, {
          shoulder: [sx * 0.165, 0.485, 0.0],
          elbow: [sx * 0.20, 0.25, 0.03],
          wrist: [sx * 0.20, 0.04, 0.09],
          rShoulder: 0.042,
          rElbow: 0.034,
          rWrist: 0.027,
          rHand: 0.033,
        });
      }
    } else {
      for (const sx of [-1, 1]) {
        addArm(upper, cm, cm.sweaterTeal, {
          shoulder: [sx * 0.165, 0.485, 0.0],
          elbow: [sx * 0.185, 0.34, 0.19],
          wrist: [sx * 0.145, 0.29, 0.43],
          rShoulder: 0.042,
          rElbow: 0.034,
          rWrist: 0.027,
          rHand: 0.033,
        });
      }
    }
    const head = addPatrykHead(upper, cm, { wearCap: pose !== 'rack_switch', wearGlasses: true });
    head.position.set(0, 0.69, 0.02);
    head.rotation.x = pose === 'scythe_mowing' || pose === 'bike_repair' || isChore ? 0.26 : (pose === 'rack_switch' ? -0.05 : 0.12);
    return g;
  }

  // Default: seated on floor playing with Franio (origin at floor Y=0)
  addSph(g, 0.142, cm.joggers, 0, 0.09, 0, 1.15, 0.68, 1.05);
  for (const sx of [-1, 1]) {
    const leg = addCyl(g, 0.062, 0.044, 0.42, 10, cm.joggers, sx * 0.16, 0.065, 0.18);
    leg.rotation.set(Math.PI / 2 - 0.05, 0, -sx * 0.55);
    addSph(g, 0.044, cm.sneakerWarm, sx * 0.24, 0.042, 0.32, 0.92, 0.72, 1.65);
  }
  const upper = new THREE.Group();
  upper.position.set(0, 0.12, -0.02);
  upper.rotation.x = 0.14;
  g.add(upper);
  addPatrykSweaterChest(upper, cm, 0.24, 0);
  for (const sx of [-1, 1]) {
    addArm(upper, cm, cm.sweaterTeal, {
      shoulder: [sx * 0.165, 0.455, 0.0],
      elbow: [sx * 0.195, 0.25, 0.13],
      wrist: [sx * 0.115, 0.145, 0.32],
      rShoulder: 0.042,
      rElbow: 0.034,
      rWrist: 0.026,
      rHand: 0.032,
    });
  }
  const head = addPatrykHead(upper, cm, { wearCap: true, wearGlasses: true });
  head.position.set(0, 0.67, 0.02);
  head.rotation.x = 0.20;
  return g;
}

function buildMartyna(cm, pose) {
  const g = new THREE.Group();
  g.name = `Family_Martyna_${pose}`;
  g.scale.setScalar(CHARACTER_HEIGHT_SCALE.martyna);

  if (pose === 'bathtub') {
    // Martyna relaxing in a frothy bubble bath inside the 170×70 cm Kids' Bathtub (hair up in top bun + rubber ducky!)
    const sInv = 1 / CHARACTER_HEIGHT_SCALE.martyna;
    addBubbleBathCloud(g, cm, sInv);
    const upper = new THREE.Group();
    upper.position.set(0, 0.42 * sInv, -0.34 * sInv);
    upper.rotation.x = -0.50;
    g.add(upper);
    addCyl(upper, 0.118, 0.110, 0.26, 12, cm.skin, 0, 0.04, 0);
    addSph(upper, 0.122, cm.skin, 0, 0.15, 0, 1.15, 0.54, 0.76);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.skin, {
        shoulder: [sx * 0.145, 0.15, 0.0],
        elbow: [sx * 0.22, 0.13, 0.10],
        wrist: [sx * 0.21, 0.10, 0.23],
        rShoulder: 0.036,
        rElbow: 0.029,
        rWrist: 0.023,
        rHand: 0.027,
      });
    }
    const head = addMartynaHead(upper, cm, { hairBun: true });
    head.position.set(0, 0.20, 0.01);
    head.rotation.x = 0.40;
    for (const sx of [-0.085, 0.085]) {
      addSph(g, 0.052, cm.skin, sx, 0.54 * sInv, 0.16 * sInv, 0.95, 0.85, 1.15);
      addSph(g, 0.040, cm.skin, sx, 0.53 * sInv, 0.55 * sInv, 0.88, 1.25, 0.75);
    }
    return g;
  }

  if (pose === 'shower') {
    // Martyna under walk-in rain shower washing her ginger hair with white shampoo foam & glistening water streams!
    const sInv = 1 / CHARACTER_HEIGHT_SCALE.martyna;
    for (const sx of [-0.09, 0.09]) {
      addSph(g, 0.040, cm.skin, sx, 0.024, 0.04, 0.92, 0.55, 1.85);
      addCyl(g, 0.043, 0.032, 0.42, 10, cm.skin, sx, 0.24, 0);
      addCyl(g, 0.058, 0.044, 0.44, 10, cm.skin, sx, 0.65, 0);
    }
    addSph(g, 0.124, cm.skin, 0, 0.89, 0, 1.10, 0.76, 0.80);
    addCyl(g, 0.120, 0.112, 0.45, 14, cm.skin, 0, 1.13, 0);
    addSph(g, 0.122, cm.skin, 0, 1.34, 0, 1.14, 0.54, 0.74);
    for (const sx of [-1, 1]) {
      addArm(g, cm, cm.skin, {
        shoulder: [sx * 0.148, 1.33, 0.0],
        elbow: [sx * 0.23, 1.48, 0.05],
        wrist: [sx * 0.10, 1.60, 0.02],
        rShoulder: 0.036,
        rElbow: 0.029,
        rWrist: 0.023,
        rHand: 0.027,
      });
    }
    const head = addMartynaHead(g, cm, { hairBun: true });
    head.position.set(0, 1.39, 0.01);
    head.rotation.x = -0.14;
    addShowerStreamsAndSuds(g, cm, 1.56, 1.00, sInv);
    return g;
  }

  if (pose === 'wardrobe_changing') {
    // Barefoot in soft sage camisole & dark lounge shorts in front of Garderoba Master mirror, holding up her knitted cream vest on a wooden hanger!
    for (const sx of [-0.09, 0.09]) {
      const zOff = sx < 0 ? -0.02 : 0.03;
      addSph(g, 0.040, cm.skin, sx, 0.030, zOff + 0.04, 0.88, 0.62, 1.85);
      addCyl(g, 0.044, 0.034, 0.43, 10, cm.skin, sx, 0.24, zOff * 0.6);
      addCyl(g, 0.058, 0.046, 0.24, 10, cm.skin, sx * 0.9, 0.56, zOff * 0.3);
      addCyl(g, 0.066, 0.060, 0.22, 10, cm.jeansDark, sx * 0.85, 0.77, zOff * 0.2);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.88, 0.01);
    upper.rotation.x = 0.03;
    g.add(upper);
    addSph(upper, 0.132, cm.jeansDark, 0, 0.02, 0, 1.12, 0.76, 0.84);
    addCyl(upper, 0.130, 0.140, 0.38, 14, cm.fabricSage, 0, 0.24, 0);
    addSph(upper, 0.132, cm.skin, 0, 0.44, -0.005, 1.12, 0.52, 0.74);
    for (const sx of [-0.095, 0.095]) {
      addBox(upper, 0.016, 0.11, 0.08, cm.fabricSage, sx, 0.44, 0);
    }
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.skin, {
        shoulder: [sx * 0.155, 0.44, 0.0],
        elbow: [sx * 0.20, 0.31, 0.14],
        wrist: [sx * 0.11, 0.38, 0.35],
        rShoulder: 0.036,
        rElbow: 0.029,
        rWrist: 0.023,
        rHand: 0.027,
        watchMat: sx === 1 ? cm.watchSilver : null,
      });
    }
    const hanger = new THREE.Group();
    hanger.position.set(0, 0.40, 0.38);
    upper.add(hanger);
    addCyl(hanger, 0.0035, 0.0035, 0.055, 6, cm.steelBar, 0, 0.04, 0);
    const hL = addBox(hanger, 0.17, 0.013, 0.011, cm.woodLight, -0.075, -0.02, 0);
    hL.rotation.z = 0.28;
    const hR = addBox(hanger, 0.17, 0.013, 0.011, cm.woodLight, 0.075, -0.02, 0);
    hR.rotation.z = -0.28;
    addBox(hanger, 0.27, 0.34, 0.038, cm.creamVest, 0, -0.21, 0);
    const head = addMartynaHead(upper, cm);
    head.position.set(0, 0.53, 0.015);
    head.rotation.y = -0.06;
    return g;
  }

  if (
    pose === 'push_swing' ||
    pose === 'standing_garden' ||
    pose === 'workshop_seedlings' ||
    pose === 'football_play' ||
    pose === 'cheer_playground' ||
    pose === 'kitchen_cook' ||
    pose === 'kitchen_prep' ||
    pose === 'laundry_fold'
  ) {
    const isChore = pose === 'kitchen_cook' || pose === 'kitchen_prep' || pose === 'laundry_fold';
    const isSeedlings = pose === 'workshop_seedlings';
    for (const sx of [-0.095, 0.095]) {
      const zOff = sx < 0 ? -0.04 : 0.05;
      if (pose === 'football_play' && sx > 0) {
        addCyl(g, 0.064, 0.049, 0.43, 10, cm.jeansDark, sx, 0.66, 0.08);
        const kickSh = addCyl(g, 0.048, 0.036, 0.42, 10, cm.jeansDark, sx, 0.33, 0.21);
        kickSh.rotation.x = -0.45;
        addSph(g, 0.046, cm.sneakerWhite, sx, 0.14, 0.33, 0.92, 0.72, 1.85);
      } else {
        addSph(g, 0.046, cm.sneakerWhite, sx, 0.038, zOff + 0.04, 0.92, 0.72, 1.85);
        addCyl(g, 0.048, 0.036, 0.42, 10, cm.jeansDark, sx, 0.25, zOff * 0.8);
        addCyl(g, 0.064, 0.049, 0.44, 10, cm.jeansDark, sx, 0.66, zOff * 0.4);
      }
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.88, 0.01);
    upper.rotation.x = pose === 'push_swing' || pose === 'football_play' ? 0.14 : (pose === 'standing_garden' || isSeedlings ? 0.20 : (isChore ? 0.15 : 0.04));
    g.add(upper);
    addMartynaTorsoVest(upper, cm);

    if (pose === 'football_play') {
      for (const sx of [-1, 1]) {
        addArm(upper, cm, cm.brownTop, {
          shoulder: [sx * 0.155, 0.44, 0.0],
          elbow: [sx * 0.28, 0.35, sx * 0.05],
          wrist: [sx * 0.39, 0.27, sx * 0.11],
          rShoulder: 0.038,
          rElbow: 0.031,
          rWrist: 0.024,
          rHand: 0.028,
          watchMat: sx === 1 ? cm.watchSilver : null,
        });
      }
    } else if (isChore) {
      for (const sx of [-1, 1]) {
        addArm(upper, cm, cm.brownTop, {
          shoulder: [sx * 0.155, 0.44, 0.0],
          elbow: [sx * 0.185, 0.22, 0.10],
          wrist: [sx * 0.088, 0.155, 0.375],
          rShoulder: 0.038,
          rElbow: 0.031,
          rWrist: 0.024,
          rHand: 0.028,
          watchMat: sx === 1 ? cm.watchSilver : null,
        });
      }
      addCounterChoreProps(g, cm, pose, 1 / CHARACTER_HEIGHT_SCALE.martyna);
    } else {
      for (const sx of [-1, 1]) {
        if (pose === 'cheer_playground' && sx === 1) {
          addArm(upper, cm, cm.brownTop, {
            shoulder: [0.155, 0.44, 0.0],
            elbow: [0.27, 0.56, 0.04],
            wrist: [0.32, 0.74, 0.08],
            rShoulder: 0.038,
            rElbow: 0.031,
            rWrist: 0.024,
            rHand: 0.028,
            watchMat: cm.watchSilver,
          });
        } else {
          addArm(upper, cm, cm.brownTop, {
            shoulder: [sx * 0.155, 0.44, 0.0],
            elbow: [sx * 0.185, 0.29, 0.18],
            wrist: [sx * 0.145, 0.25, 0.41],
            rShoulder: 0.038,
            rElbow: 0.031,
            rWrist: 0.024,
            rHand: 0.028,
            watchMat: sx === 1 ? cm.watchSilver : null,
          });
        }
      }
    }
    const head = addMartynaHead(upper, cm);
    head.position.set(0, 0.53, 0.015);
    head.rotation.x = pose === 'standing_garden' || isSeedlings || isChore ? 0.22 : 0.08;
    if (pose === 'standing_garden') {
      addWateringCan(g, cm, 0.26, 0.0, 0.22, -0.6);
      addCyl(g, 0.055, 0.042, 0.11, 10, cm.terracotta, -0.22, 0.055, 0.26);
    } else if (isSeedlings) {
      // Holding/tending a fresh potted seedling with green sprout right beside the Workshop grow-light racks!
      addCyl(g, 0.052, 0.038, 0.105, 10, cm.terracotta, 0.0, 1.10, 0.42);
      addSph(g, 0.045, cm.veggieGreen, 0.0, 1.18, 0.42, 1.15, 0.85, 1.15);
      addWateringCan(g, cm, 0.28, 0.0, 0.18, -0.5);
    }
    return g;
  }

  if (pose === 'sofa_knitting' || pose === 'craft_sewing') {
    const seatY = pose === 'sofa_knitting' ? 0.42 : 0.49;
    addSph(g, 0.132, cm.jeansDark, 0, seatY + 0.03, -0.02, 1.12, 0.74, 0.92);
    for (const sx of [-0.09, 0.09]) {
      const th = addCyl(g, 0.060, 0.048, 0.40, 10, cm.jeansDark, sx, seatY + 0.02, 0.17);
      th.rotation.x = Math.PI / 2;
      addCyl(g, 0.044, 0.034, seatY - 0.04, 10, cm.jeansDark, sx, (seatY - 0.04) * 0.5 + 0.04, 0.35);
      addSph(g, 0.044, cm.sneakerWhite, sx, 0.038, 0.39, 0.92, 0.72, 1.85);
    }
    const upper = new THREE.Group();
    upper.position.set(0, seatY + 0.05, -0.04);
    upper.rotation.x = pose === 'craft_sewing' ? 0.16 : 0.04;
    g.add(upper);
    addMartynaTorsoVest(upper, cm);

    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.brownTop, {
        shoulder: [sx * 0.155, 0.44, 0.0],
        elbow: [sx * 0.185, 0.22, 0.10],
        wrist: [sx * 0.080, 0.215, 0.335],
        rShoulder: 0.038,
        rElbow: 0.031,
        rWrist: 0.024,
        rHand: 0.028,
        watchMat: sx === 1 ? cm.watchSilver : null,
      });
    }
    const head = addMartynaHead(upper, cm);
    head.position.set(0, 0.52, 0.015);
    head.rotation.x = 0.22;

    if (pose === 'sofa_knitting') {
      const n1 = addCyl(upper, 0.0035, 0.0035, 0.30, 6, cm.woodLight, 0, 0.22, 0.36);
      n1.rotation.set(0.2, 0.1, 1.15);
      const n2 = addCyl(upper, 0.0035, 0.0035, 0.30, 6, cm.woodLight, 0, 0.22, 0.36);
      n2.rotation.set(-0.2, -0.1, -1.15);
      addBox(upper, 0.15, 0.14, 0.022, cm.yarnOlive, 0, 0.15, 0.36);
      addSph(g, 0.072, cm.yarnOlive, 0.26, seatY + 0.065, 0.04, 1.0, 0.88, 1.0);
    } else {
      addBox(upper, 0.22, 0.010, 0.18, cm.fabricSage, -0.02, 0.21, 0.42);
    }
    return g;
  }

  if (pose === 'toilet') {
    // Seated on WC scrolling smartphone with dark jeans pulled down around ankles!
    addSph(g, 0.124, cm.skin, 0, 0.47, -0.02, 1.05, 0.70, 0.88);
    for (const sx of [-0.095, 0.095]) {
      const th = addCyl(g, 0.054, 0.043, 0.38, 10, cm.skin, sx, 0.46, 0.16);
      th.rotation.x = Math.PI / 2;
      addCyl(g, 0.040, 0.031, 0.40, 10, cm.skin, sx, 0.23, 0.33);
      // Dark jeans bunched around ankles above white sneakers
      addCyl(g, 0.068, 0.076, 0.110, 12, cm.jeansDark, sx, 0.110, 0.33);
      addSph(g, 0.064, cm.jeansDark, sx, 0.150, 0.33, 1.15, 0.46, 1.15);
      addSph(g, 0.044, cm.sneakerWhite, sx, 0.038, 0.37, 0.92, 0.72, 1.85);
    }
    addBox(g, 0.21, 0.080, 0.095, cm.jeansDark, 0, 0.108, 0.325);
    const upper = new THREE.Group();
    upper.position.set(0, 0.49, -0.04);
    upper.rotation.x = 0.22;
    g.add(upper);
    addMartynaTorsoVest(upper, cm);
    // Cover hips cleanly with brown top hem instead of jeans sphere
    addSph(upper, 0.130, cm.brownTop, 0, 0.025, 0, 1.14, 0.76, 0.84);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.brownTop, {
        shoulder: [sx * 0.155, 0.44, 0.0],
        elbow: [sx * 0.175, 0.20, 0.13],
        wrist: [sx * 0.045, 0.23, 0.325],
        rShoulder: 0.038,
        rElbow: 0.031,
        rWrist: 0.024,
        rHand: 0.028,
        watchMat: sx === 1 ? cm.watchSilver : null,
      });
    }
    const ph = addBox(upper, 0.072, 0.140, 0.010, cm.phoneBody, 0, 0.24, 0.35);
    ph.rotation.x = -0.52;
    const scr = addBox(upper, 0.062, 0.126, 0.012, cm.phoneScreen, 0, 0.242, 0.348);
    scr.rotation.x = -0.52;
    const head = addMartynaHead(upper, cm);
    head.position.set(0, 0.52, 0.015);
    head.rotation.x = 0.34;
    return g;
  }

  // Default: seated on floor playing with Franio (origin at floor Y=0)
  addSph(g, 0.134, cm.jeansDark, 0, 0.085, 0, 1.14, 0.68, 1.04);
  for (const sx of [-1, 1]) {
    const leg = addCyl(g, 0.056, 0.040, 0.40, 10, cm.jeansDark, sx * 0.15, 0.06, 0.17);
    leg.rotation.set(Math.PI / 2 - 0.05, 0, -sx * 0.55);
    addSph(g, 0.042, cm.sneakerWhite, sx * 0.22, 0.038, 0.30, 0.92, 0.72, 1.65);
  }
  const upper = new THREE.Group();
  upper.position.set(0, 0.11, -0.02);
  upper.rotation.x = 0.14;
  g.add(upper);
  addMartynaTorsoVest(upper, cm);
  for (const sx of [-1, 1]) {
    addArm(upper, cm, cm.brownTop, {
      shoulder: [sx * 0.155, 0.44, 0.0],
      elbow: [sx * 0.185, 0.24, 0.12],
      wrist: [sx * 0.105, 0.135, 0.295],
      rShoulder: 0.038,
      rElbow: 0.031,
      rWrist: 0.024,
      rHand: 0.028,
      watchMat: sx === 1 ? cm.watchSilver : null,
    });
  }
  const head = addMartynaHead(upper, cm);
  head.position.set(0, 0.52, 0.015);
  head.rotation.x = 0.22;
  return g;
}

function buildDziadek(cm, pose) {
  const g = new THREE.Group();
  g.name = `Family_Dziadek_${pose}`;
  g.scale.setScalar(CHARACTER_HEIGHT_SCALE.dziadek);

  if (pose === 'floor_play') {
    addSph(g, 0.148, cm.dziadekPants, 0, 0.09, 0, 1.15, 0.68, 1.05);
    for (const sx of [-1, 1]) {
      const leg = addCyl(g, 0.064, 0.046, 0.42, 10, cm.dziadekPants, sx * 0.16, 0.065, 0.18);
      leg.rotation.set(Math.PI / 2 - 0.05, 0, -sx * 0.55);
      addSph(g, 0.046, cm.dziadekShoe, sx * 0.24, 0.042, 0.32, 0.92, 0.72, 1.65);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.12, -0.02);
    upper.rotation.x = 0.14;
    g.add(upper);
    addDziadekTorso(upper, cm, 0.25);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.dziadekFleece, {
        shoulder: [sx * 0.175, 0.475, 0.0],
        elbow: [sx * 0.205, 0.26, 0.13],
        wrist: [sx * 0.12, 0.145, 0.315],
        rShoulder: 0.044,
        rElbow: 0.036,
        rWrist: 0.028,
        rHand: 0.033,
      });
    }
    const head = addDziadekHead(upper, cm);
    head.position.set(0, 0.69, 0.02);
    head.rotation.x = 0.22;
    return g;
  }

  if (pose === 'toilet') {
    // Dziadek reading morning newspaper on WC with dark trousers pulled down around ankles!
    addSph(g, 0.140, cm.skin, 0, 0.47, -0.02, 1.05, 0.70, 0.90);
    for (const sx of [-0.11, 0.11]) {
      const th = addCyl(g, 0.058, 0.048, 0.40, 10, cm.skin, sx, 0.46, 0.17);
      th.rotation.x = Math.PI / 2;
      addCyl(g, 0.044, 0.035, 0.40, 10, cm.skin, sx, 0.23, 0.35);
      // Dark trousers bunched around ankles above slate-blue shoes
      addCyl(g, 0.075, 0.084, 0.115, 12, cm.dziadekPants, sx, 0.115, 0.35);
      addSph(g, 0.070, cm.dziadekPants, sx, 0.155, 0.35, 1.15, 0.48, 1.15);
      addSph(g, 0.046, cm.dziadekShoe, sx, 0.038, 0.39, 0.92, 0.72, 1.85);
    }
    addBox(g, 0.24, 0.085, 0.10, cm.dziadekPants, 0, 0.110, 0.345);
    const upper = new THREE.Group();
    upper.position.set(0, 0.48, -0.04);
    upper.rotation.x = 0.18;
    g.add(upper);
    addDziadekTorso(upper, cm, 0.25);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.dziadekFleece, {
        shoulder: [sx * 0.175, 0.475, 0.0],
        elbow: [sx * 0.20, 0.24, 0.14],
        wrist: [sx * 0.15, 0.31, 0.36],
        rShoulder: 0.044,
        rElbow: 0.036,
        rWrist: 0.028,
        rHand: 0.033,
      });
    }
    const pL = addBox(upper, 0.17, 0.24, 0.008, cm.bookPage, -0.08, 0.34, 0.39);
    pL.rotation.set(-0.25, 0.24, 0);
    const pR = addBox(upper, 0.17, 0.24, 0.008, cm.bookPage, 0.08, 0.34, 0.39);
    pR.rotation.set(-0.25, -0.24, 0);
    const head = addDziadekHead(upper, cm);
    head.position.set(0, 0.69, 0.02);
    head.rotation.x = 0.26;
    return g;
  }

  // Standing poses: 'scythe_mowing', 'bike_repair', 'kitchen_cook', 'kitchen_prep', 'laundry_fold', or 'watch_standing'
  const isChore = pose === 'kitchen_cook' || pose === 'kitchen_prep' || pose === 'laundry_fold';
  const wide = pose === 'scythe_mowing' ? 0.165 : (pose === 'bike_repair' ? 0.125 : 0.10);
  for (const sx of [-1, 1]) {
    const zOff = sx < 0 ? -0.03 : 0.04;
    addSph(g, 0.048, cm.dziadekShoe, sx * wide, 0.040, zOff + 0.04, 0.92, 0.72, 1.85);
    addBox(g, 0.058, 0.016, 0.12, cm.dziadekShoeAccent, sx * wide, 0.014, zOff + 0.05);
    addCyl(g, 0.052, 0.040, 0.44, 10, cm.dziadekPants, sx * wide, 0.26, zOff * 0.8);
    addCyl(g, 0.068, 0.052, 0.45, 10, cm.dziadekPants, sx * (wide * 0.85), 0.68, zOff * 0.4);
  }
  const upper = new THREE.Group();
  upper.position.set(0, 0.90, 0.01);
  upper.rotation.set(pose === 'scythe_mowing' || pose === 'bike_repair' ? 0.22 : (isChore ? 0.16 : 0.05), pose === 'scythe_mowing' ? -0.22 : 0, 0);
  g.add(upper);
  addSph(upper, 0.148, cm.dziadekPants, 0, 0.02, 0, 1.12, 0.78, 0.84);
  addDziadekTorso(upper, cm, 0.28);

  if (pose === 'bike_repair') {
    addArm(upper, cm, cm.dziadekFleece, {
      shoulder: [-0.175, 0.505, 0.0],
      elbow: [-0.20, 0.27, 0.15],
      wrist: [-0.10, 0.16, 0.39],
      rShoulder: 0.044,
      rElbow: 0.036,
      rWrist: 0.028,
      rHand: 0.034,
    });
    addArm(upper, cm, cm.dziadekFleece, {
      shoulder: [0.175, 0.505, 0.0],
      elbow: [0.21, 0.28, 0.15],
      wrist: [0.12, 0.17, 0.40],
      rShoulder: 0.044,
      rElbow: 0.036,
      rWrist: 0.028,
      rHand: 0.034,
    });
    const handle = addCyl(upper, 0.013, 0.011, 0.095, 8, cm.toyRed, 0.12, 0.17, 0.44);
    handle.rotation.x = Math.PI / 2;
    const shaft = addCyl(upper, 0.004, 0.004, 0.13, 6, cm.steelBar, 0.12, 0.17, 0.54);
    shaft.rotation.x = Math.PI / 2;
  } else if (pose === 'scythe_mowing') {
    addArm(upper, cm, cm.dziadekFleece, {
      shoulder: [-0.175, 0.505, 0.0],
      elbow: [-0.22, 0.27, 0.14],
      wrist: [-0.12, 0.12, 0.39],
      rShoulder: 0.044,
      rElbow: 0.036,
      rWrist: 0.028,
      rHand: 0.034,
    });
    addArm(upper, cm, cm.dziadekFleece, {
      shoulder: [0.175, 0.505, 0.0],
      elbow: [0.24, 0.32, 0.14],
      wrist: [0.21, 0.26, 0.36],
      rShoulder: 0.044,
      rElbow: 0.036,
      rWrist: 0.028,
      rHand: 0.034,
    });
    const sc = addHandScythe(g, cm);
    sc.position.set(0.25, 0.20, 0.46);
    sc.rotation.set(-0.16, 0.20, 0.22);
  } else if (isChore) {
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.dziadekFleece, {
        shoulder: [sx * 0.175, 0.505, 0.0],
        elbow: [sx * 0.205, 0.25, 0.11],
        wrist: [sx * 0.095, 0.165, 0.39],
        rShoulder: 0.044,
        rElbow: 0.036,
        rWrist: 0.028,
        rHand: 0.033,
      });
    }
    addCounterChoreProps(g, cm, pose, 1 / CHARACTER_HEIGHT_SCALE.dziadek);
  } else {
    // Classic relaxed hands clasped behind back watching Franio smile (Photo 1!)
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.dziadekFleece, {
        shoulder: [sx * 0.175, 0.505, 0.0],
        elbow: [sx * 0.205, 0.24, -0.10],
        wrist: [sx * 0.035, 0.10, -0.165],
        rShoulder: 0.044,
        rElbow: 0.036,
        rWrist: 0.028,
        rHand: 0.032,
      });
    }
  }
  const head = addDziadekHead(upper, cm);
  head.position.set(0, 0.70, 0.02);
  head.rotation.x = pose === 'scythe_mowing' || pose === 'bike_repair' || isChore ? 0.26 : 0.12;
  return g;
}

function buildBabcia(cm, pose) {
  const g = new THREE.Group();
  g.name = `Family_Babcia_${pose}`;
  g.scale.setScalar(CHARACTER_HEIGHT_SCALE.babcia);

  if (pose === 'floor_play') {
    addSph(g, 0.132, cm.babciaJeans, 0, 0.085, 0, 1.14, 0.68, 1.04);
    for (const sx of [-1, 1]) {
      const leg = addCyl(g, 0.056, 0.040, 0.40, 10, cm.babciaJeans, sx * 0.15, 0.06, 0.17);
      leg.rotation.set(Math.PI / 2 - 0.05, 0, -sx * 0.55);
      addSph(g, 0.044, cm.babciaClogMint, sx * 0.22, 0.038, 0.30, 0.98, 0.74, 1.65);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.11, -0.02);
    upper.rotation.x = 0.14;
    g.add(upper);
    addBabciaTorso(upper, cm);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.babciaBlouse, {
        shoulder: [sx * 0.16, 0.45, 0.0],
        elbow: [sx * 0.19, 0.25, 0.12],
        wrist: [sx * 0.105, 0.135, 0.295],
        rShoulder: 0.038,
        rElbow: 0.031,
        rWrist: 0.025,
        rHand: 0.028,
      });
    }
    const head = addBabciaHead(upper, cm);
    head.position.set(0, 0.52, 0.015);
    head.rotation.x = 0.24;
    return g;
  }

  if (pose === 'toilet') {
    // Babcia reading a book on WC with grey jeans pulled down around ankles above mint clogs!
    addSph(g, 0.124, cm.skin, 0, 0.47, -0.02, 1.05, 0.70, 0.88);
    for (const sx of [-0.095, 0.095]) {
      const th = addCyl(g, 0.054, 0.043, 0.38, 10, cm.skin, sx, 0.46, 0.16);
      th.rotation.x = Math.PI / 2;
      addCyl(g, 0.040, 0.031, 0.40, 10, cm.skin, sx, 0.23, 0.33);
      // Grey jeans bunched around ankles above mint clogs
      addCyl(g, 0.068, 0.076, 0.110, 12, cm.babciaJeans, sx, 0.110, 0.33);
      addSph(g, 0.064, cm.babciaJeans, sx, 0.150, 0.33, 1.15, 0.46, 1.15);
      addSph(g, 0.044, cm.babciaClogMint, sx, 0.038, 0.37, 0.98, 0.74, 1.80);
    }
    addBox(g, 0.21, 0.080, 0.095, cm.babciaJeans, 0, 0.108, 0.325);
    const upper = new THREE.Group();
    upper.position.set(0, 0.49, -0.04);
    upper.rotation.x = 0.18;
    g.add(upper);
    addBabciaTorso(upper, cm);
    // Cover hips cleanly with airy white blouse hem instead of jeans sphere
    addSph(upper, 0.132, cm.babciaBlouse, 0, 0.025, 0, 1.14, 0.76, 0.84);
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.babciaBlouse, {
        shoulder: [sx * 0.16, 0.45, 0.0],
        elbow: [sx * 0.185, 0.22, 0.12],
        wrist: [sx * 0.085, 0.25, 0.335],
        rShoulder: 0.038,
        rElbow: 0.031,
        rWrist: 0.025,
        rHand: 0.028,
      });
    }
    const bk = addBox(upper, 0.19, 0.14, 0.014, cm.bookCover, 0, 0.26, 0.36);
    bk.rotation.x = -0.48;
    const pg = addBox(upper, 0.175, 0.125, 0.016, cm.bookPage, 0, 0.262, 0.356);
    pg.rotation.x = -0.48;
    const head = addBabciaHead(upper, cm);
    head.position.set(0, 0.52, 0.015);
    head.rotation.x = 0.32;
    return g;
  }

  // Standing / gently leaning forward watching Franio, OR cooking/folding laundry!
  const isChore = pose === 'kitchen_cook' || pose === 'kitchen_prep' || pose === 'laundry_fold';
  const lean = pose === 'bend_wheelbarrow' ? 0.34 : (isChore ? 0.15 : 0.10);
  for (const sx of [-0.095, 0.095]) {
    const zOff = sx < 0 ? -0.04 : 0.05;
    addSph(g, 0.046, cm.babciaClogMint, sx, 0.038, zOff + 0.04, 0.98, 0.74, 1.80);
    addCyl(g, 0.048, 0.036, 0.41, 10, cm.babciaJeans, sx, 0.245, zOff * 0.8);
    addCyl(g, 0.064, 0.048, 0.43, 10, cm.babciaJeans, sx, 0.645, zOff * 0.4);
  }
  const upper = new THREE.Group();
  upper.position.set(0, 0.86, 0.01);
  upper.rotation.x = lean;
  g.add(upper);
  addBabciaTorso(upper, cm);
  if (isChore) {
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.babciaBlouse, {
        shoulder: [sx * 0.16, 0.45, 0.0],
        elbow: [sx * 0.19, 0.23, 0.10],
        wrist: [sx * 0.088, 0.165, 0.375],
        rShoulder: 0.038,
        rElbow: 0.031,
        rWrist: 0.025,
        rHand: 0.028,
      });
    }
    addCounterChoreProps(g, cm, pose, 1 / CHARACTER_HEIGHT_SCALE.babcia);
  } else {
    for (const sx of [-1, 1]) {
      addArm(upper, cm, cm.babciaBlouse, {
        shoulder: [sx * 0.16, 0.45, 0.0],
        elbow: [sx * 0.195, 0.23, pose === 'bend_wheelbarrow' ? 0.12 : 0.04],
        wrist: [sx * 0.175, pose === 'bend_wheelbarrow' ? 0.06 : 0.05, pose === 'bend_wheelbarrow' ? 0.25 : 0.12],
        rShoulder: 0.038,
        rElbow: 0.031,
        rWrist: 0.025,
        rHand: 0.028,
      });
    }
  }
  const head = addBabciaHead(upper, cm);
  head.position.set(0, 0.52, 0.015);
  head.rotation.x = pose === 'bend_wheelbarrow' ? 0.34 : (isChore ? 0.24 : 0.18);
  return g;
}

// ---------- Scenario Randomizer & Placement ----------

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Rolls one coherent everyday scenario for Franio, Patryk, Martyna, Babcia & Dziadek.
 * Supports optional URL overrides: ?franio=...&patryk=...&martyna=...&babcia=...&dziadek=...
 */
export function rollFamilyScenario({ allowPlot = true, allowGardenExtras = true } = {}) {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

  // Weighted pools (higher multiplicity = appears more often; craftroom_sewing intentionally rare!)
  const franioPool = [
    'playground', 'boy1_cars', 'boy2_toys', 'terrace', 'living_room', 'kitchen', 'toilet',
  ];
  if (allowPlot) {
    franioPool.push('football', 'football', 'greenhouse', 'wheelbarrow');
  }

  const patrykPool = [
    'hobby_bikes', 'hobby_bikes',
    'rack_switch', 'rack_switch',
    'wardrobe_changing',
    'gabinet_pc', 'master_bed', 'play_with_franio', 'play_with_franio',
    'kitchen', 'laundry', 'toilet', 'bathtub', 'shower',
  ];
  if (allowPlot) patrykPool.push('scythe_mowing', 'football', 'football');
  if (allowPlot && allowGardenExtras) patrykPool.push('skateboard', 'street_workout');

  // Martyna: workshop_seedlings, football, wardrobe_changing, bath/shower, knitting, greenhouse, play_with_franio weighted strongly;
  // craftroom_sewing included once in a larger weighted pool (~5%) so she isn't stuck in craftroom too often!
  const martynaPool = [
    'workshop_seedlings', 'workshop_seedlings', 'workshop_seedlings',
    'wardrobe_changing', 'wardrobe_changing',
    'living_knitting', 'living_knitting',
    'play_with_franio', 'play_with_franio',
    'kitchen', 'kitchen',
    'laundry',
    'bathtub', 'bathtub',
    'shower', 'shower',
    'toilet',
    'craftroom_sewing',
  ];
  if (allowPlot) martynaPool.push('greenhouse', 'greenhouse', 'football', 'football');

  const pickOrParam = (key, pool) => {
    const req = params.get(key);
    return req && pool.includes(req) ? req : pickRandom(pool);
  };

  let franioAct = pickOrParam('franio', franioPool);
  let patrykAct = pickOrParam('patryk', patrykPool);
  let martynaAct = pickOrParam('martyna', martynaPool);

  // Prevent simultaneous collision in Garderoba Master (only one person changing at a time!)
  if (patrykAct === 'wardrobe_changing' && martynaAct === 'wardrobe_changing') {
    if (!params.get('martyna')) martynaAct = 'play_with_franio';
    else if (!params.get('patryk')) patrykAct = 'rack_switch';
  }

  // Coordinate outdoor football match: if Patryk or Martyna rolls 'football', bring Franio onto the lawn pitch too
  // (unless ?franio=... was explicitly pinned via URL query param!)
  if (allowPlot && !params.get('franio') && (patrykAct === 'football' || martynaAct === 'football')) {
    franioAct = 'football';
  }
  if (franioAct === 'football') {
    if (patrykAct === 'football') patrykAct = 'play_with_franio';
    if (martynaAct === 'football') martynaAct = 'play_with_franio';
  }

  // Babcia & Dziadek: ALWAYS present on EVERY refresh (ZERO 'none' in default rolls!)
  const babciaPool = ['with_franio', 'kitchen', 'laundry', 'toilet'];
  const dziadekPool = allowPlot
    ? ['with_franio', 'hobby_bikes', 'scythe_mowing', 'kitchen', 'laundry', 'toilet']
    : ['with_franio', 'hobby_bikes', 'kitchen', 'laundry', 'toilet'];
  const reqBabcia = params.get('babcia');
  const reqDziadek = params.get('dziadek');

  let babciaAct;
  let dziadekAct;
  if (patrykAct === 'scythe_mowing') {
    dziadekAct = reqDziadek && dziadekPool.includes(reqDziadek) ? reqDziadek : 'scythe_mowing';
    babciaAct = reqBabcia && babciaPool.includes(reqBabcia) ? reqBabcia : pickRandom(['with_franio', 'with_franio', 'kitchen', 'laundry']);
  } else if (patrykAct === 'hobby_bikes') {
    dziadekAct = reqDziadek && dziadekPool.includes(reqDziadek) ? reqDziadek : 'hobby_bikes';
    babciaAct = reqBabcia && babciaPool.includes(reqBabcia) ? reqBabcia : pickRandom(['with_franio', 'with_franio', 'kitchen', 'laundry']);
  } else {
    const combos = [
      ['with_franio', 'with_franio'],
      ['with_franio', 'with_franio'],
      ['kitchen', 'with_franio'],
      ['laundry', 'with_franio'],
      ['with_franio', 'toilet'],
      ['with_franio', 'kitchen'],
      ['toilet', 'with_franio'],
      ['kitchen', 'laundry'],
      ['laundry', 'kitchen'],
    ];
    const [autoB, autoD] = pickRandom(combos);
    babciaAct = reqBabcia && babciaPool.includes(reqBabcia) ? reqBabcia : autoB;
    dziadekAct = reqDziadek && dziadekPool.includes(reqDziadek) ? reqDziadek : autoD;
  }

  return {
    franio: franioAct,
    patryk: patrykAct,
    martyna: martynaAct,
    babcia: babciaAct,
    dziadek: dziadekAct,
  };
}

/**
 * Builds the 3D meshes for the rolled scenario and returns them organized by parent container
 * so floor filters (Parter/Piętro), plot toggle (?plot=0) and backend gardenExtras flag stay 100% synced!
 */
export function buildFamilyCharacters(scenario) {
  const cm = createCharacterPalette();
  const buckets = {
    parter: [],
    pietro: [],
    terrace: [],
    plot: [],
    gardenExtras: [],
  };

  const Y_TERRAIN = LEVELS.TERRAIN; // -0.25
  const Y_MULCH = Y_TERRAIN + 0.06; // -0.19
  const Y_DRIVE = Y_TERRAIN + 0.016; // -0.234 (cobbled West driveway top)

  // Exact Geberit AquaClean WC seat coordinates across all 3 bathrooms (guaranteed max 1 person per WC!)
  const TOILETS = {
    master: { id: 'master', scope: 'pietro', pos: [9.68, 3.15, 7.65], rotY: Math.PI },
    parter: { id: 'parter', scope: 'parter', pos: [3.44, 0.0, 6.79], rotY: -Math.PI / 2 },
    kids:   { id: 'kids',   scope: 'pietro', pos: [4.85, 3.15, 7.00], rotY: -Math.PI / 2 },
  };
  const usedToilets = new Set();
  const claimToilet = (preferredOrder) => {
    for (const id of preferredOrder) {
      if (!usedToilets.has(id)) {
        usedToilets.add(id);
        return TOILETS[id];
      }
    }
    return null;
  };

  // Exact Bathtub & Walk-In Shower slots (guaranteed max 1 person per tub/shower!)
  const BATH_FIXTURES = {
    kids_tub:      { id: 'kids_tub',      scope: 'pietro', pose: 'bathtub', pos: [4.32, 3.15, 7.80], rotY: Math.PI / 2 },
    master_shower: { id: 'master_shower', scope: 'pietro', pose: 'shower',  pos: [8.62, 3.15, 7.20], rotY: -Math.PI / 2 },
    parter_shower: { id: 'parter_shower', scope: 'parter', pose: 'shower',  pos: [3.25, 0.0, 7.65],  rotY: Math.PI / 2 },
  };
  const usedBathFixtures = new Set();
  const claimBathFixture = (preferredOrder) => {
    for (const id of preferredOrder) {
      if (!usedBathFixtures.has(id)) {
        usedBathFixtures.add(id);
        return BATH_FIXTURES[id];
      }
    }
    return null;
  };

  // Kitchen cooking/prep slots (South counter Z=7.55, cooktop X=14.27, prep counter X=13.55 / 12.75 — clear of West island play zone!)
  const KITCHEN_SLOTS = [
    { pos: [14.27, 0.0, 7.18], rotY: 0, pose: 'kitchen_cook' },
    { pos: [13.48, 0.0, 7.18], rotY: 0, pose: 'kitchen_prep' },
    { pos: [12.68, 0.0, 7.18], rotY: 0, pose: 'kitchen_prep' },
  ];
  let kitchenSlotIdx = 0;
  const claimKitchenSlot = () => KITCHEN_SLOTS[Math.min(kitchenSlotIdx++, KITCHEN_SLOTS.length - 1)];

  // Laundry folding slots (Pralnia SÄLJAN oak counter Z=5.34, clear of Pegasus rack X>=9.92!)
  const LAUNDRY_SLOTS = [
    { pos: [9.44, 3.15, 4.96], rotY: 0, pose: 'laundry_fold' },
    { pos: [8.58, 3.15, 4.96], rotY: 0, pose: 'laundry_fold' },
  ];
  let laundrySlotIdx = 0;
  const claimLaundrySlot = () => LAUNDRY_SLOTS[Math.min(laundrySlotIdx++, LAUNDRY_SLOTS.length - 1)];

  // 1. Place Franio + record up to 4 collision-free companion slots (Martyna, Patryk, Babcia, Dziadek!)
  let franioAnchor;
  switch (scenario.franio) {
    case 'kitchen':
      // Open kitchen floor strictly OUTSIDE Kitchen Island (X=11.26..14.08, Z=5.35..6.45) & South cabinets (Z>=7.55)!
      // West open kitchen floor X=10.30..11.15 + South-West aisle Z=6.78..7.00 + East aisle X=14.62
      franioAnchor = {
        scope: 'parter',
        pos: [10.76, 0.0, 6.66],
        rotY: -0.20,
        pose: 'kitchen_play',
        slots: [
          { pos: [10.72, 0.0, 5.96], rotY: 0.08, pose: 'floor_play' },
          { pos: [10.65, 0.0, 7.26], rotY: 2.95, pose: 'watch_standing' },
          { pos: [11.68, 0.0, 6.86], rotY: -1.35, pose: 'watch_standing' },
          { pos: [14.62, 0.0, 6.62], rotY: -1.65, pose: 'watch_standing' },
        ],
      };
      break;
    case 'toilet': {
      const wc = claimToilet(['kids', 'parter', 'master']);
      franioAnchor = {
        scope: wc.scope,
        pos: wc.pos,
        rotY: wc.rotY,
        pose: 'toilet',
        // Companions wait politely outside / by the vanity or kids' corridor!
        slots: [
          { pos: [4.25, 3.15, 6.50], rotY: 1.35, pose: 'watch_standing' },
          { pos: [4.18, 3.15, 5.88], rotY: 0.65, pose: 'watch_standing' },
          { pos: [4.62, 3.15, 4.90], rotY: 0.15, pose: 'watch_standing' },
          { pos: [3.70, 3.15, 4.80], rotY: 0.55, pose: 'watch_standing' },
        ],
      };
      break;
    }
    case 'boy1_cars':
      franioAnchor = {
        scope: 'pietro',
        pos: [1.42, 3.15, 2.35],
        rotY: 0.15,
        pose: 'floor_toys',
        slots: [
          { pos: [1.96, 3.15, 2.15], rotY: -1.25, pose: 'floor_play' },
          { pos: [0.92, 3.15, 2.65], rotY: 2.25, pose: 'floor_play' },
          { pos: [1.55, 3.15, 3.00], rotY: 3.05, pose: 'floor_play' },
          { pos: [1.02, 3.15, 1.85], rotY: 0.65, pose: 'floor_play' },
        ],
      };
      break;
    case 'boy2_toys':
      franioAnchor = {
        scope: 'pietro',
        pos: [1.62, 3.15, 6.08],
        rotY: 0.35,
        pose: 'floor_toys',
        slots: [
          { pos: [2.22, 3.15, 5.88], rotY: -1.30, pose: 'floor_play' },
          { pos: [1.10, 3.15, 6.38], rotY: 2.15, pose: 'floor_play' },
          { pos: [1.75, 3.15, 6.72], rotY: 3.10, pose: 'floor_play' },
          { pos: [2.30, 3.15, 6.55], rotY: -2.35, pose: 'floor_play' },
        ],
      };
      break;
    case 'terrace':
      franioAnchor = {
        scope: 'terrace',
        pos: [16.52, -0.0225, 4.55],
        rotY: 1.20,
        pose: 'floor_toys',
        slots: [
          { pos: [16.95, -0.0225, 4.05], rotY: -0.75, pose: 'floor_play' },
          { pos: [16.25, -0.0225, 5.10], rotY: 2.65, pose: 'floor_play' },
          { pos: [17.15, -0.0225, 5.05], rotY: -2.25, pose: 'watch_standing' },
          { pos: [16.08, -0.0225, 4.05], rotY: 0.85, pose: 'watch_standing' },
        ],
      };
      break;
    case 'football': {
      // Sunny open East garden lawn right outside the Salon HST terrace (X=20.6..24.4, Z=3.8..7.2)!
      // Includes soccer ball & mini kids' pop-up football goal; Martyna/Patryk/Babcia/Dziadek join the match!
      const pitchProps = new THREE.Group();
      pitchProps.name = 'Family_LawnFootball_Props';
      addSoccerBall(pitchProps, cm, 21.88, Y_TERRAIN, 5.55);
      addMiniFootballGoal(pitchProps, cm, 24.35, Y_TERRAIN, 5.55, -Math.PI / 2);
      buckets.plot.push(pitchProps);

      franioAnchor = {
        scope: 'plot',
        pos: [21.35, Y_TERRAIN, 5.55],
        rotY: Math.PI / 2,
        pose: 'football_kick',
        slots: [
          { pos: [22.85, Y_TERRAIN, 4.75], rotY: -1.15, pose: 'football_play' },
          { pos: [22.95, Y_TERRAIN, 6.40], rotY: -2.05, pose: 'football_play' },
          { pos: [20.55, Y_TERRAIN, 4.45], rotY: 0.95, pose: 'watch_standing' },
          { pos: [20.60, Y_TERRAIN, 6.70], rotY: 2.15, pose: 'watch_standing' },
        ],
      };
      break;
    }
    case 'greenhouse':
      franioAnchor = {
        scope: 'plot',
        pos: [30.15, Y_TERRAIN + 0.03, 16.50],
        rotY: -1.40,
        pose: 'standing_garden',
        slots: [
          { pos: [29.45, Y_TERRAIN + 0.03, 16.50], rotY: 1.45, pose: 'standing_garden' },
          { pos: [30.72, Y_TERRAIN + 0.03, 16.50], rotY: -1.55, pose: 'standing_garden' },
          { pos: [27.55, Y_TERRAIN + 0.01, 16.25], rotY: 1.35, pose: 'watch_standing' },
          { pos: [27.55, Y_TERRAIN + 0.01, 16.95], rotY: 1.85, pose: 'watch_standing' },
        ],
      };
      break;
    case 'wheelbarrow':
      // Straight from the user's real site photo: Franio pushing his mini orange-wheeled wheelbarrow
      // on the cobbled West driveway ("kocie łby") right beside the clinker-brick & black wrought-iron fence!
      franioAnchor = {
        scope: 'plot',
        pos: [-5.15, Y_DRIVE, 14.30],
        rotY: 0.20,
        pose: 'wheelbarrow',
        slots: [
          { pos: [-5.62, Y_DRIVE, 13.78], rotY: 0.55, pose: 'bend_wheelbarrow' },
          { pos: [-4.45, Y_DRIVE, 13.92], rotY: -0.65, pose: 'watch_standing' },
          { pos: [-4.38, Y_DRIVE, 14.85], rotY: -1.85, pose: 'watch_standing' },
          { pos: [-5.70, Y_DRIVE, 15.05], rotY: 2.35, pose: 'watch_standing' },
        ],
      };
      break;
    case 'living_room':
      // Wide open Salon oak floor between TV console (Z=0.48) and Bruno coffee table (Z=1.68..2.28), clear of NE Kącik Zabaw!
      franioAnchor = {
        scope: 'parter',
        pos: [12.50, 0.0, 1.02],
        rotY: 0.15,
        pose: 'floor_toys',
        slots: [
          { pos: [11.80, 0.0, 1.02], rotY: 1.45, pose: 'floor_play' },
          { pos: [13.20, 0.0, 1.02], rotY: -1.45, pose: 'floor_play' },
          { pos: [12.35, 0.0, 2.52], rotY: 3.10, pose: 'floor_play' },
          { pos: [13.62, 0.0, 1.15], rotY: -1.65, pose: 'floor_play' },
        ],
      };
      break;
    case 'playground':
    default:
      // Synced with relocated Scandinavian Playground in NE garden lawn (offset DX=-5.20, DZ=-11.80 -> X=13.80..18.00, Z=-7.80..-2.60!)
      franioAnchor = {
        scope: 'terrace',
        pos: [15.33, Y_MULCH + 0.582, -3.52],
        rotY: 0,
        pose: 'swing',
        slots: [
          { pos: [15.33, Y_MULCH, -4.16], rotY: 0, pose: 'push_swing' },
          { pos: [14.66, Y_MULCH, -4.08], rotY: 0.55, pose: 'cheer_playground' },
          { pos: [16.05, Y_MULCH, -4.02], rotY: -0.62, pose: 'watch_standing' },
          { pos: [14.25, Y_MULCH, -3.42], rotY: 1.40, pose: 'watch_standing' },
        ],
      };
      break;
  }

  const franioMesh = buildFranio(cm, franioAnchor.pose);
  franioMesh.position.set(...franioAnchor.pos);
  franioMesh.rotation.y = franioAnchor.rotY;
  buckets[franioAnchor.scope].push(franioMesh);

  let nextSlotIdx = 0;
  const takeFranioSlot = () => {
    const slot = franioAnchor.slots[Math.min(nextSlotIdx, franioAnchor.slots.length - 1)];
    nextSlotIdx++;
    return slot;
  };

  // 2. Place Martyna
  if (scenario.martyna === 'play_with_franio') {
    const slot = takeFranioSlot();
    const mPose = (slot.pose === 'watch_standing' || slot.pose === 'bend_wheelbarrow') ? 'cheer_playground' : slot.pose;
    const m = buildMartyna(cm, mPose);
    m.position.set(...slot.pos);
    m.rotation.y = slot.rotY;
    buckets[franioAnchor.scope].push(m);
  } else if (scenario.martyna === 'living_knitting') {
    // Cozy on shifted Burgundy Velvet Sofa in Salon facing North (-Z)
    const m = buildMartyna(cm, 'sofa_knitting');
    m.position.set(12.68, 0.0, 3.19);
    m.rotation.y = Math.PI;
    buckets.parter.push(m);
  } else if (scenario.martyna === 'craftroom_sewing') {
    // Seated on cream-bouclé craft chair at sewing machine in Gościnny / Craftroom
    const m = buildMartyna(cm, 'craft_sewing');
    m.position.set(0.48, 0.0, 5.24);
    m.rotation.y = 0;
    buckets.parter.push(m);
  } else if (scenario.martyna === 'kitchen') {
    const ks = claimKitchenSlot();
    const m = buildMartyna(cm, ks.pose);
    m.position.set(...ks.pos);
    m.rotation.y = ks.rotY;
    buckets.parter.push(m);
  } else if (scenario.martyna === 'laundry') {
    const ls = claimLaundrySlot();
    const m = buildMartyna(cm, ls.pose);
    m.position.set(...ls.pos);
    m.rotation.y = ls.rotY;
    buckets.pietro.push(m);
  } else if (scenario.martyna === 'workshop_seedlings') {
    // Tending seedlings right beside the U-shaped West grow-light racks & 104 cm potting bench in Warsztat!
    const m = buildMartyna(cm, 'workshop_seedlings');
    m.position.set(1.12, 0.0, 1.24);
    m.rotation.y = -0.30;
    buckets.parter.push(m);
  } else if (scenario.martyna === 'wardrobe_changing') {
    // Changing clothes in Garderoba Master right in front of the full-height South wall mirror (X=13.12..13.86, Z=4.46, clears bench Z>=3.99!)
    const m = buildMartyna(cm, 'wardrobe_changing');
    m.position.set(13.68, 3.15, 3.58);
    m.rotation.y = 0.05;
    buckets.pietro.push(m);
  } else if (scenario.martyna === 'bathtub' || scenario.martyna === 'shower') {
    const order = scenario.martyna === 'bathtub'
      ? ['kids_tub', 'master_shower', 'parter_shower']
      : ['master_shower', 'parter_shower', 'kids_tub'];
    const fx = claimBathFixture(order);
    if (fx) {
      const m = buildMartyna(cm, fx.pose);
      m.position.set(...fx.pos);
      m.rotation.y = fx.rotY;
      buckets[fx.scope].push(m);
    }
  } else if (scenario.martyna === 'toilet') {
    const wc = claimToilet(['master', 'parter', 'kids']);
    if (wc) {
      const m = buildMartyna(cm, 'toilet');
      m.position.set(...wc.pos);
      m.rotation.y = wc.rotY;
      buckets[wc.scope].push(m);
    }
  } else if (scenario.martyna === 'greenhouse') {
    const slot = scenario.franio === 'greenhouse' ? takeFranioSlot() : null;
    const m = buildMartyna(cm, 'standing_garden');
    if (slot) {
      m.position.set(...slot.pos);
      m.rotation.y = slot.rotY;
    } else {
      m.position.set(29.80, Y_TERRAIN + 0.03, 16.50);
      m.rotation.y = 0.25;
    }
    buckets.plot.push(m);
  }

  // 3. Place Patryk
  if (scenario.patryk === 'play_with_franio') {
    const slot = takeFranioSlot();
    const pPose = (slot.pose === 'watch_standing' || slot.pose === 'bend_wheelbarrow') ? 'standing_garden' : slot.pose;
    const p = buildPatryk(cm, pPose);
    p.position.set(...slot.pos);
    p.rotation.y = slot.rotY;
    buckets[franioAnchor.scope].push(p);
  } else if (scenario.patryk === 'hobby_bikes') {
    // Patryk tuning the gravel bicycle on the Park Tool PCS-9.3 repair stand in Warsztat / Hobby Room (paired with Dziadek!)
    const p = buildPatryk(cm, 'bike_repair');
    p.position.set(4.62, 0.0, 2.38);
    p.rotation.y = -0.15;
    buckets.parter.push(p);
  } else if (scenario.patryk === 'rack_switch') {
    // Patryk standing in the open under-stair nook patching Cat6A into the UniFi USW-Pro-24-PoE switch in RACK 12U (X=6.08, Z=1.87..2.47)!
    const p = buildPatryk(cm, 'rack_switch');
    p.position.set(5.64, 0.0, 2.17);
    p.rotation.y = Math.PI / 2;
    buckets.parter.push(p);
  } else if (scenario.patryk === 'wardrobe_changing') {
    // Patryk changing clothes in Garderoba Master facing the South mirror (clears bench Z>=3.99 & North/West wardrobes!)
    const p = buildPatryk(cm, 'wardrobe_changing');
    p.position.set(13.68, 3.15, 3.58);
    p.rotation.y = 0.05;
    buckets.pietro.push(p);
  } else if (scenario.patryk === 'scythe_mowing') {
    // Patryk mowing the sunny South front meadow with a traditional wooden hand scythe!
    const mowGroup = new THREE.Group();
    mowGroup.name = 'Family_ScytheMowing_Scene';
    const p = buildPatryk(cm, 'scythe_mowing');
    p.position.set(11.95, Y_TERRAIN, 18.25);
    p.rotation.y = 0.22;
    mowGroup.add(p);
    addMeadowSwath(mowGroup, cm, 12.15, 18.30);
    buckets.plot.push(mowGroup);
  } else if (scenario.patryk === 'skateboard') {
    const p = buildPatryk(cm, 'skateboard');
    p.position.set(0.65, Y_TERRAIN + 0.116, -7.70);
    p.rotation.y = 0;
    buckets.gardenExtras.push(p);
  } else if (scenario.patryk === 'street_workout') {
    const p = buildPatryk(cm, 'street_workout');
    p.position.set(9.25, Y_TERRAIN + 2.082, -7.60);
    p.rotation.y = 0;
    buckets.gardenExtras.push(p);
  } else if (scenario.patryk === 'gabinet_pc') {
    const p = buildPatryk(cm, 'seated_desk');
    p.position.set(6.72, 3.15, 6.05);
    p.rotation.y = -Math.PI / 2 - 0.14;
    buckets.pietro.push(p);
  } else if (scenario.patryk === 'kitchen') {
    const ks = claimKitchenSlot();
    const p = buildPatryk(cm, ks.pose);
    p.position.set(...ks.pos);
    p.rotation.y = ks.rotY;
    buckets.parter.push(p);
  } else if (scenario.patryk === 'laundry') {
    const ls = claimLaundrySlot();
    const p = buildPatryk(cm, ls.pose);
    p.position.set(...ls.pos);
    p.rotation.y = ls.rotY;
    buckets.pietro.push(p);
  } else if (scenario.patryk === 'bathtub' || scenario.patryk === 'shower') {
    const order = scenario.patryk === 'bathtub'
      ? ['kids_tub', 'master_shower', 'parter_shower']
      : ['master_shower', 'parter_shower', 'kids_tub'];
    const fx = claimBathFixture(order);
    if (fx) {
      const p = buildPatryk(cm, fx.pose);
      p.position.set(...fx.pos);
      p.rotation.y = fx.rotY;
      buckets[fx.scope].push(p);
    }
  } else if (scenario.patryk === 'toilet') {
    const wc = claimToilet(['parter', 'master', 'kids']);
    if (wc) {
      const p = buildPatryk(cm, 'toilet');
      p.position.set(...wc.pos);
      p.rotation.y = wc.rotY;
      buckets[wc.scope].push(p);
    }
  } else if (scenario.patryk === 'master_bed') {
    // Reclining cleanly ON TOP of Master Bed duvet/olive throw (Y_top = 3.15 + 0.742 = 3.892) against front of South cushion (Z = 7.53)!
    const p = buildPatryk(cm, 'master_bed');
    p.position.set(13.08, 3.15 + 0.745, 7.06);
    p.rotation.y = Math.PI;
    buckets.pietro.push(p);
  }

  // 4. Place Babcia (with Franio, cooking in kitchen, folding laundry, or cozy with a book on the WC!)
  if (scenario.babcia === 'kitchen') {
    const ks = claimKitchenSlot();
    const b = buildBabcia(cm, ks.pose);
    b.position.set(...ks.pos);
    b.rotation.y = ks.rotY;
    buckets.parter.push(b);
  } else if (scenario.babcia === 'laundry') {
    const ls = claimLaundrySlot();
    const b = buildBabcia(cm, ls.pose);
    b.position.set(...ls.pos);
    b.rotation.y = ls.rotY;
    buckets.pietro.push(b);
  } else if (scenario.babcia === 'toilet') {
    const wc = claimToilet(['parter', 'kids', 'master']);
    if (wc) {
      const b = buildBabcia(cm, 'toilet');
      b.position.set(...wc.pos);
      b.rotation.y = wc.rotY;
      buckets[wc.scope].push(b);
    }
  } else if (scenario.babcia === 'with_franio') {
    const slot = takeFranioSlot();
    const bPose = slot.pose === 'floor_play'
      ? 'floor_play'
      : (scenario.franio === 'wheelbarrow' ? 'bend_wheelbarrow' : 'watch_standing');
    const b = buildBabcia(cm, bPose);
    b.position.set(...slot.pos);
    b.rotation.y = slot.rotY;
    buckets[franioAnchor.scope].push(b);
  }

  // 5. Place Dziadek (mowing meadow with Patryk, fixing bikes in Hobby Room with Patryk, cooking, laundry, WC, or with Franio!)
  if (scenario.dziadek === 'hobby_bikes') {
    const d = buildDziadek(cm, 'bike_repair');
    d.position.set(3.92, 0.0, 2.34);
    d.rotation.y = 0.22;
    buckets.parter.push(d);
  } else if (scenario.dziadek === 'scythe_mowing') {
    const d = buildDziadek(cm, 'scythe_mowing');
    d.position.set(13.75, Y_TERRAIN, 18.55);
    d.rotation.y = -0.18;
    buckets.plot.push(d);
    if (scenario.patryk !== 'scythe_mowing') {
      const swath = new THREE.Group();
      addMeadowSwath(swath, cm, 13.40, 18.55);
      buckets.plot.push(swath);
    }
  } else if (scenario.dziadek === 'kitchen') {
    const ks = claimKitchenSlot();
    const d = buildDziadek(cm, ks.pose);
    d.position.set(...ks.pos);
    d.rotation.y = ks.rotY;
    buckets.parter.push(d);
  } else if (scenario.dziadek === 'laundry') {
    const ls = claimLaundrySlot();
    const d = buildDziadek(cm, ls.pose);
    d.position.set(...ls.pos);
    d.rotation.y = ls.rotY;
    buckets.pietro.push(d);
  } else if (scenario.dziadek === 'toilet') {
    const wc = claimToilet(['parter', 'kids', 'master']);
    if (wc) {
      const d = buildDziadek(cm, 'toilet');
      d.position.set(...wc.pos);
      d.rotation.y = wc.rotY;
      buckets[wc.scope].push(d);
    }
  } else if (scenario.dziadek === 'with_franio') {
    const slot = takeFranioSlot();
    const dPose = slot.pose === 'floor_play' ? 'floor_play' : 'watch_standing';
    const d = buildDziadek(cm, dPose);
    d.position.set(...slot.pos);
    d.rotation.y = slot.rotY;
    buckets[franioAnchor.scope].push(d);
  }

  return buckets;
}

export const FAMILY_SCENARIO_LABELS = {
  franio: {
    playground: 'na placu zabaw (huśtawka)',
    football: 'gra w piłkę na trawniku przed tarasem',
    boy1_cars: 'w pokoju 5-latka z autkami',
    boy2_toys: 'w pokoju 2-latka z zabawkami',
    terrace: 'na tarasie',
    greenhouse: 'w szklarni',
    wheelbarrow: 'z mini taczką na podjeździe przy płocie',
    living_room: 'w salonie z zabawkami',
    kitchen: 'w kuchni bawi się garnkiem i łyżką',
    toilet: 'na kibelku z książeczką (i podestem!)',
  },
  martyna: {
    workshop_seedlings: 'w warsztacie przy rozsadach',
    wardrobe_changing: 'przebiera się w garderobie Master',
    living_knitting: 'na kanapie w salonie robi na drutach',
    craftroom_sewing: 'w craftroomie przy maszynie do szycia',
    greenhouse: 'w szklarni',
    football: 'gra w piłkę z Franiem na dworze',
    play_with_franio: 'bawi się z Franiem',
    kitchen: 'gotuje w kuchni',
    laundry: 'składa pranie w pralni',
    bathtub: 'relaksuje się w wannie z pianą',
    shower: 'bierze prysznic',
    toilet: 'na kibelku z telefonem',
  },
  patryk: {
    hobby_bikes: 'z Dziadkiem w hobby roomie przy rowerach',
    rack_switch: 'przy switchu UniFi w szafie RACK pod schodami',
    wardrobe_changing: 'przebiera się w garderobie Master',
    skateboard: 'na deskorolce na mini rampie',
    street_workout: 'na drążku street workout',
    scythe_mowing: 'kosi działkę kosą ręczną (z Dziadkiem!)',
    football: 'gra w piłkę z Franiem na dworze',
    gabinet_pc: 'w gabinecie przy komputerze',
    master_bed: 'w łóżku w sypialni Master',
    play_with_franio: 'bawi się z Franiem',
    kitchen: 'gotuje w kuchni',
    laundry: 'składa pranie w pralni',
    bathtub: 'relaksuje się w wannie z pianą',
    shower: 'bierze prysznic',
    toilet: 'na kibelku ze smartfonem',
  },
  babcia: {
    with_franio: 'przy Franiu',
    kitchen: 'gotuje w kuchni',
    laundry: 'składa pranie w pralni',
    toilet: 'na kibelku z książką',
    none: '—',
  },
  dziadek: {
    with_franio: 'przy Franiu',
    hobby_bikes: 'z Patrykiem w hobby roomie przy rowerach',
    scythe_mowing: 'kosi działkę kosą ręczną z Patrykiem',
    kitchen: 'pichci w kuchni',
    laundry: 'pomaga w pralni',
    toilet: 'na kibelku z gazetą',
    none: '—',
  },
};

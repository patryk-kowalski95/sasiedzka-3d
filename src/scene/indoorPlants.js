import * as THREE from 'three';
import { LEVELS } from '../data/blueprint.js';

/**
 * Editorial Indoor Potted Plants & Multi-Tier Dining Window Plant Stand ("Kwietnik")
 * Styled in the warm `pe es studio` palette (terracotta, cream stoneware, sage ceramic,
 * woven seagrass, matte black steel & natural oak).
 *
 * Performance: ZERO castShadow, ZERO transmission, batched automatically by staticBatcher!
 */

function createPlantPalette() {
  return {
    // Pots & stands
    terracotta: new THREE.MeshStandardMaterial({ color: 0xb9714f, roughness: 0.78, metalness: 0.02 }),
    creamCeramic: new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.62, metalness: 0.03 }),
    sageCeramic: new THREE.MeshStandardMaterial({ color: 0x7d8f78, roughness: 0.64, metalness: 0.03 }),
    warmStone: new THREE.MeshStandardMaterial({ color: 0xc8bfb1, roughness: 0.80, metalness: 0.02 }),
    seagrass: new THREE.MeshStandardMaterial({ color: 0xb99d72, roughness: 0.90, metalness: 0.0 }),
    standBlack: new THREE.MeshStandardMaterial({ color: 0x222427, roughness: 0.42, metalness: 0.58 }),
    standOak: new THREE.MeshStandardMaterial({ color: 0xc29f74, roughness: 0.64, metalness: 0.02 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x3b2e23, roughness: 0.96, metalness: 0.0 }),
    stemWood: new THREE.MeshStandardMaterial({ color: 0x67513c, roughness: 0.88, metalness: 0.0 }),
    // Foliage tones
    leafDeep: new THREE.MeshStandardMaterial({ color: 0x355c37, roughness: 0.62, metalness: 0.02 }),
    leafMid: new THREE.MeshStandardMaterial({ color: 0x4b7746, roughness: 0.66, metalness: 0.02 }),
    leafBright: new THREE.MeshStandardMaterial({ color: 0x679156, roughness: 0.68, metalness: 0.02 }),
    leafOlive: new THREE.MeshStandardMaterial({ color: 0x6a7c58, roughness: 0.72, metalness: 0.02 }),
    succulentMint: new THREE.MeshStandardMaterial({ color: 0x76997a, roughness: 0.58, metalness: 0.02 }),
    flowerWhite: new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.64, metalness: 0.0 }),
  };
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addSph(parent, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addPotBase(parent, pm, potMat, rTop, rBot, h) {
  addCyl(parent, rTop, rBot, h, 14, potMat, 0, h * 0.5, 0);
  // Subtle pot rim collar + dark soil disk
  addCyl(parent, rTop * 1.05, rTop * 1.03, Math.min(0.022, h * 0.16), 14, potMat, 0, h - Math.min(0.011, h * 0.08), 0);
  addCyl(parent, rTop * 0.90, rTop * 0.90, 0.012, 12, pm.soil, 0, h - 0.014, 0);
}

// ---------- Individual Plant Builders (origin at pot bottom Y=0!) ----------

function buildMonsteraPot(pm, { potMat, scale = 1.0 } = {}) {
  const g = new THREE.Group();
  const rT = 0.125 * scale, rB = 0.095 * scale, pH = 0.23 * scale;
  addPotBase(g, pm, potMat || pm.terracotta, rT, rB, pH);

  // Sculptural broad Monstera / Philodendron leaves on graceful arched petioles
  const leafCount = 9;
  for (let i = 0; i < leafCount; i++) {
    const ang = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.25;
    const tier = i % 3;
    const stemH = (0.20 + tier * 0.12) * scale;
    const reach = (0.12 + tier * 0.07) * scale;
    const lx = Math.cos(ang) * reach;
    const lz = Math.sin(ang) * reach;
    const ly = pH + stemH;

    const stem = addCyl(g, 0.005 * scale, 0.007 * scale, stemH * 1.15, 6, pm.leafDeep, lx * 0.5, pH + stemH * 0.48, lz * 0.5);
    stem.rotation.set(Math.sin(ang) * 0.45, 0, -Math.cos(ang) * 0.45);

    const leafMat = tier === 2 ? pm.leafBright : (tier === 1 ? pm.leafMid : pm.leafDeep);
    const leaf = addSph(g, 0.095 * scale, leafMat, lx, ly, lz, 1.05, 0.12, 1.32);
    leaf.rotation.set(0.32, -ang + Math.PI * 0.5, 0.08);
  }
  return g;
}

function buildSansevieriaPot(pm, { potMat, scale = 1.0 } = {}) {
  const g = new THREE.Group();
  const rT = 0.115 * scale, rB = 0.090 * scale, pH = 0.22 * scale;
  addPotBase(g, pm, potMat || pm.sageCeramic, rT, rB, pH);

  // Upright sword-shaped Sansevieria blades
  const blades = 11;
  for (let i = 0; i < blades; i++) {
    const ang = (i / blades) * Math.PI * 2 + 0.3;
    const dist = (i % 3) * 0.026 * scale;
    const bh = (0.26 + (i % 4) * 0.07) * scale;
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.022 * scale, bh, 4),
      i % 2 === 0 ? pm.leafDeep : pm.leafMid
    );
    blade.position.set(Math.cos(ang) * dist, pH + bh * 0.46, Math.sin(ang) * dist);
    blade.scale.set(1.2, 1.0, 0.22);
    blade.rotation.set(Math.sin(ang) * 0.14, -ang, -Math.cos(ang) * 0.14);
    blade.castShadow = false;
    blade.receiveShadow = true;
    g.add(blade);
  }
  return g;
}

function buildTrailingPothosPot(pm, { potMat, scale = 1.0, trailDirZ = 1 } = {}) {
  const g = new THREE.Group();
  const rT = 0.085 * scale, rB = 0.068 * scale, pH = 0.145 * scale;
  addPotBase(g, pm, potMat || pm.creamCeramic, rT, rB, pH);

  // Lush crown leaves atop pot
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = addSph(g, 0.042 * scale, i % 2 === 0 ? pm.leafMid : pm.leafBright, Math.cos(a) * 0.055 * scale, pH + 0.032 * scale, Math.sin(a) * 0.055 * scale, 1.1, 0.22, 0.85);
    leaf.rotation.set(0.35, -a, 0);
  }
  // 3 graceful cascading trailing vines spilling over the pot rim (great for stands & windowsills!)
  for (const [vx, len] of [[-0.045, 0.28], [0.015, 0.36], [0.055, 0.24]]) {
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const t = s / (steps - 1);
      const px = vx * scale + Math.sin(t * 4.0 + vx * 20) * 0.015 * scale;
      const py = pH + 0.01 * scale - t * len * scale;
      const pz = trailDirZ * (rT + 0.016 * scale + Math.sin(t * 2.5) * 0.018 * scale);
      const lf = addSph(g, (0.030 - t * 0.006) * scale, s % 2 === 0 ? pm.leafBright : pm.leafMid, px, py, pz, 0.9, 0.35, 1.1);
      lf.rotation.set(trailDirZ * 0.4, s * 0.6, 0);
    }
  }
  return g;
}

function buildTallFicusTree(pm, { potMat, height = 1.42 } = {}) {
  const g = new THREE.Group();
  const pH = 0.32;
  addPotBase(g, pm, potMat || pm.seagrass, 0.18, 0.145, pH);

  const trunkH = height * 0.56;
  addCyl(g, 0.016, 0.026, trunkH, 8, pm.stemWood, 0, pH + trunkH * 0.48, 0);
  // 3 natural spreading upper branches with layered ficus/olive foliage clusters
  const clusters = [
    [0.0, pH + trunkH + 0.16, 0.0, 0.22, pm.leafOlive],
    [-0.14, pH + trunkH + 0.02, 0.09, 0.18, pm.leafMid],
    [0.15, pH + trunkH + 0.06, -0.08, 0.19, pm.leafDeep],
    [-0.08, pH + trunkH - 0.10, -0.13, 0.16, pm.leafBright],
    [0.11, pH + trunkH - 0.06, 0.14, 0.16, pm.leafOlive],
    [0.03, pH + trunkH + 0.28, -0.02, 0.14, pm.leafBright],
  ];
  for (const [cx, cy, cz, r, mat] of clusters) {
    addSph(g, r, mat, cx, cy, cz, 1.12, 0.78, 1.05);
  }
  return g;
}

function buildSmallSillPlant(pm, kind, potMat) {
  // Compact 18..28 cm tall windowsill flower/plant (fits cleanly on 22 cm deep upstairs sills!)
  const g = new THREE.Group();
  const rT = 0.062, rB = 0.048, pH = 0.105;
  addPotBase(g, pm, potMat, rT, rB, pH);

  if (kind === 'pilea') {
    // Trendy Pilea peperomioides ("pieniążek") with round coin leaves!
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const r = 0.03 + (i % 3) * 0.026;
      const ly = pH + 0.055 + (i % 3) * 0.032;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      addCyl(g, 0.0028, 0.0032, ly - pH, 5, pm.leafMid, lx * 0.5, (pH + ly) * 0.5, lz * 0.5);
      const coin = addCyl(g, 0.025, 0.025, 0.004, 10, i % 2 === 0 ? pm.leafBright : pm.leafMid, lx, ly, lz);
      coin.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    }
  } else if (kind === 'succulent') {
    // Sculptural Echeveria rosette / mini aloe
    for (let ring = 0; ring < 2; ring++) {
      const n = ring === 0 ? 7 : 5;
      const dist = ring === 0 ? 0.032 : 0.015;
      const py = pH + 0.018 + ring * 0.018;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.5;
        const pet = addSph(g, 0.024 - ring * 0.005, ring === 0 ? pm.succulentMint : pm.leafBright, Math.cos(a) * dist, py, Math.sin(a) * dist, 1.35, 0.45, 0.85);
        pet.rotation.set(0.25, -a, 0);
      }
    }
  } else if (kind === 'fern') {
    // Fluffy miniature Boston fern / herb tuft
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const tilt = 0.55 + (i % 3) * 0.20;
      const frond = addSph(g, 0.048, i % 2 === 0 ? pm.leafMid : pm.leafBright, Math.cos(a) * 0.045, pH + 0.055 + (i % 2) * 0.02, Math.sin(a) * 0.045, 1.45, 0.30, 0.55);
      frond.rotation.set(Math.sin(a) * tilt, -a, -Math.cos(a) * tilt);
    }
  } else if (kind === 'peace_lily') {
    // Skrzydłokwiat: glossy deep green leaves + 2 crisp white spathe blooms!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lf = addSph(g, 0.048, i % 2 === 0 ? pm.leafDeep : pm.leafMid, Math.cos(a) * 0.048, pH + 0.068 + (i % 2) * 0.024, Math.sin(a) * 0.048, 1.3, 0.22, 0.65);
      lf.rotation.set(Math.sin(a) * 0.55, -a, -Math.cos(a) * 0.55);
    }
    for (const [fx, fz, fy] of [[-0.022, 0.012, 0.145], [0.026, -0.015, 0.165]]) {
      addCyl(g, 0.0025, 0.003, fy, 5, pm.leafMid, fx, pH + fy * 0.5, fz);
      const bloom = addSph(g, 0.026, pm.flowerWhite, fx, pH + fy + 0.015, fz, 0.75, 1.35, 0.45);
      bloom.rotation.x = -0.25;
    }
  } else {
    // Mini upright Sansevieria
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const bh = 0.13 + (i % 3) * 0.035;
      const bl = new THREE.Mesh(new THREE.ConeGeometry(0.014, bh, 4), i % 2 === 0 ? pm.leafDeep : pm.leafBright);
      bl.position.set(Math.cos(a) * 0.018, pH + bh * 0.48, Math.sin(a) * 0.018);
      bl.scale.set(1.2, 1.0, 0.24);
      bl.rotation.set(Math.sin(a) * 0.12, -a, -Math.cos(a) * 0.12);
      bl.castShadow = false;
      g.add(bl);
    }
  }
  return g;
}

/**
 * Designer 3-Tier Staggered Black-Steel & Natural-Oak Plant Stand ("Kwietnik")
 * Placed right inside the sunny North Dining Window (`ext_p_n2`) beside the oak dining table!
 */
function buildDiningWindowPlantStand(pm) {
  const stand = new THREE.Group();
  stand.name = 'DiningWindow_Kwietnik_3Tier';

  // Weighted circular oak base plinth (r=0.22 m) + 3 sleek staggered matte-black steel vertical rods
  addCyl(stand, 0.22, 0.23, 0.024, 20, pm.standOak, 0, 0.012, 0);

  const tiers = [
    { x: -0.12, z: 0.05, y: 0.34, r: 0.115, plant: buildSansevieriaPot(pm, { potMat: pm.sageCeramic, scale: 0.80 }) },
    { x: 0.13, z: 0.03, y: 0.64, r: 0.125, plant: buildMonsteraPot(pm, { potMat: pm.terracotta, scale: 0.80 }) },
    { x: -0.02, z: -0.07, y: 0.94, r: 0.115, plant: buildTrailingPothosPot(pm, { potMat: pm.creamCeramic, scale: 1.05, trailDirZ: 1 }) },
  ];

  for (const t of tiers) {
    // Vertical matte-black steel post from base up to oak tray
    addCyl(stand, 0.0085, 0.0085, t.y - 0.02, 8, pm.standBlack, t.x, (t.y + 0.02) * 0.5, t.z);
    // Horizontal cross-brace tying post to central spine
    const dist = Math.hypot(t.x, t.z);
    if (dist > 0.01) {
      const brace = addCyl(stand, 0.006, 0.006, dist, 6, pm.standBlack, t.x * 0.5, t.y * 0.55, t.z * 0.5);
      brace.rotation.z = Math.PI / 2;
      brace.rotation.y = -Math.atan2(t.z, t.x);
    }
    // Warm natural-oak circular tray + black metal rim ring
    addCyl(stand, t.r, t.r, 0.018, 18, pm.standOak, t.x, t.y, t.z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(t.r, 0.0055, 6, 18), pm.standBlack);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(t.x, t.y + 0.009, t.z);
    rim.castShadow = false;
    stand.add(rim);

    // Mount potted plant cleanly atop tray
    t.plant.position.set(t.x, t.y + 0.009, t.z);
    stand.add(t.plant);
  }
  // Central vertical matte-black steel spine tying all 3 tiers together
  addCyl(stand, 0.010, 0.010, 0.92, 8, pm.standBlack, 0, 0.47, 0);

  return stand;
}

export function buildIndoorPlants() {
  const pm = createPlantPalette();
  const parterGroup = new THREE.Group();
  parterGroup.name = 'IndoorPlants_Parter';
  const pietroGroup = new THREE.Group();
  pietroGroup.name = 'IndoorPlants_Pietro';

  const place = (parent, obj, x, y, z, rotY = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    parent.add(obj);
    return obj;
  };

  // =========================================================================
  // 1. PARTER — JADALNIA (KWIETNIK W OKNIE PRZY STOLE!), SALON, KUCHNIA, CRAFTROOM, HOL
  // =========================================================================
  // Designer 3-tier kwietnik right inside the West flank of the 240x250 Dining Window (ext_p_n2: X=8.55..10.95, Z=0.0)
  place(parterGroup, buildDiningWindowPlantStand(pm), 8.82, 0.0, 0.36, 0.25);

  // Tall sculptural Ficus / Olive tree in woven seagrass basket framing the East flank of Dining Window
  place(parterGroup, buildTallFicusTree(pm, { potMat: pm.seagrass, height: 1.46 }), 10.78, 0.0, 0.36, -0.4);

  // Medium Sansevieria beside Salon TV console West end (X=11.42, Z=0.32)
  place(parterGroup, buildSansevieriaPot(pm, { potMat: pm.terracotta, scale: 1.05 }), 11.42, 0.0, 0.34, 0.5);

  // Fresh culinary herbs (basil/rosemary) in cream ceramic pot on Kitchen countertop beside sink (X=11.42, Y=0.90, Z=7.92)
  place(parterGroup, buildSmallSillPlant(pm, 'fern', pm.creamCeramic), 11.42, 0.90, 7.92, 0.8);

  // Cozy fern on low oak stand by Craftroom West window (ext_p_w2: X=0, Z=3.82..5.02)
  {
    const craftPlant = new THREE.Group();
    addCyl(craftPlant, 0.12, 0.12, 0.018, 14, pm.standOak, 0, 0.26, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addCyl(craftPlant, 0.010, 0.008, 0.26, 6, pm.standOak, Math.cos(a) * 0.085, 0.13, Math.sin(a) * 0.085);
    }
    const f = buildMonsteraPot(pm, { potMat: pm.sageCeramic, scale: 0.78 });
    f.position.y = 0.269;
    craftPlant.add(f);
    place(parterGroup, craftPlant, 0.28, 0.0, 4.78, 1.2);
  }

  // Sculptural Sansevieria welcoming at Hol / Stair corridor edge (X=7.52, Z=5.32)
  place(parterGroup, buildSansevieriaPot(pm, { potMat: pm.warmStone, scale: 0.95 }), 7.52, 0.0, 5.32, -0.7);

  // =========================================================================
  // 2. PIĘTRO — MAŁE KWIATKI NA WSZYSTKICH PARAPETACH POŁUDNIOWYCH (Y = 4.005, Z = 8.21) + SYPIALNIA
  // =========================================================================
  const SILL_Y = 4.005;
  const SILL_Z = 8.21;

  // Pokój Chłopca 2 (2 l.) — południowy dębowy parapet (ext_f_s1: X=0.65..2.15)
  place(pietroGroup, buildSmallSillPlant(pm, 'pilea', pm.creamCeramic), 0.94, SILL_Y, SILL_Z, 0.3);
  place(pietroGroup, buildSmallSillPlant(pm, 'succulent', pm.terracotta), 1.44, SILL_Y, SILL_Z, 1.1);
  place(pietroGroup, buildSmallSillPlant(pm, 'fern', pm.sageCeramic), 1.88, SILL_Y, SILL_Z, -0.6);

  // Łazienka Dzieci — 2 białe parapety (ext_f_s2: 3.65..4.25, ext_f_s3: 4.60..5.20)
  place(pietroGroup, buildSmallSillPlant(pm, 'fern', pm.creamCeramic), 3.95, SILL_Y, SILL_Z, 0.5);
  place(pietroGroup, buildSmallSillPlant(pm, 'mini_snake', pm.sageCeramic), 4.90, SILL_Y, SILL_Z, -0.4);

  // Gabinet — szeroki południowy dębowy parapet (ext_f_s4: X=5.60..7.35)
  place(pietroGroup, buildSmallSillPlant(pm, 'pilea', pm.terracotta), 5.90, SILL_Y, SILL_Z, 0.7);
  place(pietroGroup, buildTrailingPothosPot(pm, { potMat: pm.creamCeramic, scale: 0.74, trailDirZ: -1 }), 6.48, SILL_Y, SILL_Z, 0.0);
  place(pietroGroup, buildSmallSillPlant(pm, 'succulent', pm.warmStone), 7.06, SILL_Y, SILL_Z, -1.2);

  // Łazienka Master — szeroki biały parapet (ext_f_s5: X=9.08..10.28)
  place(pietroGroup, buildSmallSillPlant(pm, 'peace_lily', pm.creamCeramic), 9.38, SILL_Y, SILL_Z, 0.2);
  place(pietroGroup, buildSmallSillPlant(pm, 'fern', pm.sageCeramic), 9.96, SILL_Y, SILL_Z, -0.9);

  // Sypialnia Master — południowy dębowy parapet (ext_f_s6: X=11.10..12.00)
  place(pietroGroup, buildSmallSillPlant(pm, 'succulent', pm.creamCeramic), 11.38, SILL_Y, SILL_Z, 0.4);
  place(pietroGroup, buildTrailingPothosPot(pm, { potMat: pm.terracotta, scale: 0.68, trailDirZ: -1 }), 11.76, SILL_Y, SILL_Z, 0.1);

  // Sypialnia Master — wysoki Fikus w koszu przy wschodnim oknie (ext_f_e3: X=15.15, Z=4.87..6.37)
  place(pietroGroup, buildTallFicusTree(pm, { potMat: pm.seagrass, height: 1.38 }), 14.80, LEVELS.PIETRO_FFL, 4.86, 1.9);

  // Pokój Chłopca 1 (5 l.) — Sansewieria przy północnym oknie (ext_f_n1: X=1.28..2.48, Z=0)
  place(pietroGroup, buildSansevieriaPot(pm, { potMat: pm.sageCeramic, scale: 0.85 }), 2.34, LEVELS.PIETRO_FFL, 0.28, 0.3);

  return { parterGroup, pietroGroup };
}

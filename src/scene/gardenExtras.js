import * as THREE from 'three';
import { LEVELS } from '../data/blueprint.js';

/**
 * Backend-flagged backyard recreation zone (enabled via /garden-config.json -> { "gardenExtras": true }):
 *   1. Backyard Skate Mini Ramp (half-pipe: X=-2.40..4.40, Z=-9.40..-6.00, 6.80×3.40×1.15 m)
 *   2. Street Workout / Calisthenics Park (X=5.40..10.80, Z=-9.20..-5.80, 5.40×3.40 m on EPDM pad)
 *
 * Positioned cleanly on the open North lawn behind Warsztat & Jadalnia, clearing:
 *   - West internal driveway (X <= -3.55) by 1.15 m
 *   - North birch/oak belt (Z <= -10.2) by >= 1.0 m
 *   - House North wall & NE pergola (Z >= -4.55 / X >= 12.60) by >= 1.4 m
 *
 * Zero transmission materials, castShadow = false everywhere, batched via batchStaticScope!
 */
export function buildGardenExtras({ mats = {} } = {}) {
  const group = new THREE.Group();
  group.name = 'GardenExtras_RampAndWorkout';

  const Y0 = LEVELS.TERRAIN; // -0.25 m

  const gMats = {
    plywood: new THREE.MeshStandardMaterial({ color: 0xd4be98, roughness: 0.72, metalness: 0.02 }),
    plywoodDeck: new THREE.MeshStandardMaterial({ color: 0xc5ad84, roughness: 0.78, metalness: 0.02 }),
    sideCladding: new THREE.MeshStandardMaterial({ color: 0x35393e, roughness: 0.76, metalness: 0.08 }),
    steelPost: new THREE.MeshStandardMaterial({ color: 0x262a2f, roughness: 0.42, metalness: 0.62 }),
    steelBar: new THREE.MeshStandardMaterial({ color: 0xbec4ca, roughness: 0.28, metalness: 0.82 }),
    sageClamp: new THREE.MeshStandardMaterial({ color: 0x6b7d63, roughness: 0.48, metalness: 0.38 }),
    epdmPad: new THREE.MeshStandardMaterial({ color: 0x3c4045, roughness: 0.92, metalness: 0.02 }),
    epdmCurb: new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.88, metalness: 0.04 }),
    ringWood: new THREE.MeshStandardMaterial({ color: 0xd2b384, roughness: 0.65, metalness: 0.02 }),
    gripTape: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.95, metalness: 0.02 }),
    timberTrim: new THREE.MeshStandardMaterial({ color: 0x8f6f4c, roughness: 0.80, metalness: 0.02 }),
  };

  function addBox(parent, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addCyl(parent, rTop, rBot, len, segs, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, segs), mat);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // =========================================================================
  // 1. BACKYARD SKATE MINI RAMP (X = -2.40..4.40, Z = -9.40..-6.00)
  //    Total length 6.80 m (0.85 m W deck + 1.35 m W trans + 2.40 m flat + 1.35 m E trans + 0.85 m E deck)
  //    Width 3.40 m, deck height 1.15 m, smooth circular-arc quarter-pipe transitions!
  // =========================================================================
  const ramp = new THREE.Group();
  ramp.name = 'garden_mini_ramp';
  const rCx = 1.00;
  const rCz = -7.70;
  ramp.position.set(rCx, Y0, rCz);
  group.add(ramp);

  const halfL = 3.40;       // total X length 6.80 m
  const deckL = 0.85;       // each top platform length
  const flatHalf = 1.20;    // flat bottom 2.40 m (-1.20..+1.20)
  const rampW = 3.36;       // Z width 3.36 m
  const deckH = 1.15;       // lip height 1.15 m
  const flatY = 0.10;       // riding floor thickness above ground
  const transSpan = halfL - deckL - flatHalf; // 1.35 m horizontal transition
  const transRise = deckH - flatY;            // 1.05 m vertical rise
  // Circular arc passing through (0, 0) tangent to horizontal and (transSpan, transRise):
  // R = (dx^2 + dy^2) / (2 * dy)
  const arcR = (transSpan * transSpan + transRise * transRise) / (2 * transRise); // ~1.393 m
  const arcEndTheta = Math.asin(Math.min(0.999, transSpan / arcR));
  const curveSteps = 16;

  // Build solid structural ramp profile in XY and extrude across Z = -rampW/2 .. +rampW/2
  const rampShape = new THREE.Shape();
  rampShape.moveTo(-halfL, 0);
  rampShape.lineTo(halfL, 0);
  rampShape.lineTo(halfL, deckH);
  rampShape.lineTo(halfL - deckL, deckH);
  // East transition curving down from (+flatHalf+transSpan, deckH) to (+flatHalf, flatY)
  for (let i = 1; i <= curveSteps; i++) {
    const t = 1 - i / curveSteps;
    const th = t * arcEndTheta;
    const px = flatHalf + arcR * Math.sin(th);
    const py = flatY + arcR * (1 - Math.cos(th));
    rampShape.lineTo(px, py);
  }
  // Flat bottom to West transition start
  rampShape.lineTo(-flatHalf, flatY);
  // West transition curving up from (-flatHalf, flatY) to (-flatHalf-transSpan, deckH)
  for (let i = 1; i <= curveSteps; i++) {
    const t = i / curveSteps;
    const th = t * arcEndTheta;
    const px = -flatHalf - arcR * Math.sin(th);
    const py = flatY + arcR * (1 - Math.cos(th));
    rampShape.lineTo(px, py);
  }
  rampShape.lineTo(-halfL, deckH);
  rampShape.closePath();

  // Inner structural body (matte anthracite timber side walls)
  const bodyGeo = new THREE.ExtrudeGeometry(rampShape, { depth: rampW, bevelEnabled: false });
  bodyGeo.translate(0, 0, -rampW * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, gMats.sideCladding);
  bodyMesh.castShadow = false;
  bodyMesh.receiveShadow = true;
  ramp.add(bodyMesh);

  // Smooth birch-plywood riding surface sheet (1.4 cm thick ribbon hugging flat + both curved transitions)
  const surfT = 0.016;
  const surfPts = [];
  for (let i = curveSteps; i >= 0; i--) {
    const th = (i / curveSteps) * arcEndTheta;
    surfPts.push([-flatHalf - arcR * Math.sin(th), flatY + arcR * (1 - Math.cos(th))]);
  }
  for (let i = 0; i <= curveSteps; i++) {
    const th = (i / curveSteps) * arcEndTheta;
    surfPts.push([flatHalf + arcR * Math.sin(th), flatY + arcR * (1 - Math.cos(th))]);
  }
  const surfShape = new THREE.Shape();
  surfShape.moveTo(surfPts[0][0], surfPts[0][1] + surfT);
  for (let i = 1; i < surfPts.length; i++) {
    surfShape.lineTo(surfPts[i][0], surfPts[i][1] + surfT);
  }
  for (let i = surfPts.length - 1; i >= 0; i--) {
    surfShape.lineTo(surfPts[i][0], surfPts[i][1] - 0.004);
  }
  surfShape.closePath();
  const surfGeo = new THREE.ExtrudeGeometry(surfShape, { depth: rampW - 0.04, bevelEnabled: false });
  surfGeo.translate(0, 0, -(rampW - 0.04) * 0.5);
  const surfMesh = new THREE.Mesh(surfGeo, gMats.plywood);
  surfMesh.castShadow = false;
  surfMesh.receiveShadow = true;
  ramp.add(surfMesh);

  // Warm timber top decks on both West & East platforms
  addBox(ramp, deckL - 0.04, 0.022, rampW - 0.04, gMats.plywoodDeck, -halfL + deckL * 0.5, deckH + 0.011, 0);
  addBox(ramp, deckL - 0.04, 0.022, rampW - 0.04, gMats.plywoodDeck, halfL - deckL * 0.5, deckH + 0.011, 0);

  // Brushed steel coping pipes (Ø52 mm) along both transition lips
  for (const sx of [-(halfL - deckL), halfL - deckL]) {
    const coping = addCyl(ramp, 0.026, 0.026, rampW, 14, gMats.steelBar, sx, deckH + 0.014, 0);
    coping.rotation.x = Math.PI / 2;
  }

  // Subtle decorative horizontal anthracite side battens + vertical structural framing ribs
  for (const sz of [-rampW * 0.5 - 0.008, rampW * 0.5 + 0.008]) {
    for (const bx of [-3.35, -2.55, -1.20, 0, 1.20, 2.55, 3.35]) {
      const rh = Math.abs(bx) >= 2.50 ? deckH : 0.12;
      addBox(ramp, 0.045, rh, 0.016, gMats.steelPost, bx, rh * 0.5, sz);
    }
  }

  // Rear safety deck railings (H = 0.85 m above both West & East outer deck edges)
  for (const sx of [-halfL + 0.03, halfL - 0.03]) {
    const rH = 0.86;
    for (const pz of [-rampW * 0.46, 0, rampW * 0.46]) {
      addBox(ramp, 0.036, rH, 0.036, gMats.steelPost, sx, deckH + rH * 0.5, pz);
    }
    addBox(ramp, 0.040, 0.036, rampW - 0.14, gMats.steelPost, sx, deckH + rH, 0);
    addBox(ramp, 0.026, 0.026, rampW - 0.14, gMats.sageClamp, sx, deckH + rH * 0.52, 0);
  }

  // Compact timber access steps on West back side (outside ramp at X_local = -halfL - 0.34, Z_local = +1.05)
  for (let s = 0; s < 4; s++) {
    const sy = (s + 1) * 0.24;
    addBox(ramp, 0.32, 0.04, 0.62, gMats.timberTrim, -halfL - 0.22 - (3 - s) * 0.18, sy, 1.05);
  }

  // Skateboard resting cleanly on East deck (X_local = +2.98, Z_local = +0.55)
  const sk = new THREE.Group();
  sk.position.set(halfL - 0.42, deckH + 0.024, 0.55);
  sk.rotation.y = 0.38;
  ramp.add(sk);
  addBox(sk, 0.78, 0.012, 0.20, gMats.gripTape, 0, 0.088, 0);
  addBox(sk, 0.78, 0.008, 0.20, gMats.plywood, 0, 0.078, 0);
  for (const tx of [-0.22, 0.22]) {
    addBox(sk, 0.035, 0.042, 0.13, gMats.steelBar, tx, 0.052, 0);
    for (const wz of [-0.085, 0.085]) {
      const wh = addCyl(sk, 0.028, 0.028, 0.032, 10, gMats.sageClamp, tx, 0.028, wz);
      wh.rotation.x = Math.PI / 2;
    }
  }

  // =========================================================================
  // 2. STREET WORKOUT / CALISTHENICS PARK (X = 5.40..10.80, Z = -9.20..-5.80)
  //    5.40×3.40 m anthracite EPDM safety pad + matte-anthracite 80×80 steel rig
  //    with high/medium pull-up bars, monkey bars, Swedish ladder, parallel dip bars,
  //    low parallettes & wooden gymnastic rings!
  // =========================================================================
  const sw = new THREE.Group();
  sw.name = 'garden_street_workout';
  const swCx = 8.10;
  const swCz = -7.50;
  sw.position.set(swCx, Y0, swCz);
  group.add(sw);

  const padW = 5.40;
  const padD = 3.40;
  const padH = 0.032;
  // EPDM safety rubber pad + perimeter curb
  addBox(sw, padW, padH, padD, gMats.epdmPad, 0, padH * 0.5, 0);
  addBox(sw, padW + 0.12, padH + 0.012, 0.06, gMats.epdmCurb, 0, (padH + 0.012) * 0.5, -padD * 0.5 - 0.03);
  addBox(sw, padW + 0.12, padH + 0.012, 0.06, gMats.epdmCurb, 0, (padH + 0.012) * 0.5, padD * 0.5 + 0.03);
  addBox(sw, 0.06, padH + 0.012, padD, gMats.epdmCurb, -padW * 0.5 - 0.03, (padH + 0.012) * 0.5, 0);
  addBox(sw, 0.06, padH + 0.012, padD, gMats.epdmCurb, padW * 0.5 + 0.03, (padH + 0.012) * 0.5, 0);

  // Helper: 80×80 mm vertical steel post + sage flange collar at base
  const addPost = (px, pz, h) => {
    addBox(sw, 0.082, h, 0.082, gMats.steelPost, px, padH + h * 0.5, pz);
    addBox(sw, 0.14, 0.025, 0.14, gMats.sageClamp, px, padH + 0.0125, pz);
    addBox(sw, 0.092, 0.022, 0.092, gMats.sageClamp, px, padH + h + 0.011, pz);
  };

  // Helper: horizontal brushed-steel bar between two points + sage clamp collars
  const addBarX = (x0, x1, y, z, r = 0.017) => {
    const bar = addCyl(sw, r, r, x1 - x0, 10, gMats.steelBar, (x0 + x1) * 0.5, padH + y, z);
    bar.rotation.z = Math.PI / 2;
    addBox(sw, 0.04, 0.06, 0.095, gMats.sageClamp, x0 + 0.02, padH + y, z);
    addBox(sw, 0.04, 0.06, 0.095, gMats.sageClamp, x1 - 0.02, padH + y, z);
  };
  const addBarZ = (x, z0, z1, y, r = 0.017) => {
    const bar = addCyl(sw, r, r, z1 - z0, 10, gMats.steelBar, x, padH + y, (z0 + z1) * 0.5);
    bar.rotation.x = Math.PI / 2;
    addBox(sw, 0.095, 0.06, 0.04, gMats.sageClamp, x, padH + y, z0 + 0.02);
    addBox(sw, 0.095, 0.06, 0.04, gMats.sageClamp, x, padH + y, z1 - 0.02);
  };

  // A. Main Overhead Monkey-Bar Rig + Swedish Wall Ladder (West/Center: X_local = -2.15..+0.55, Z_local = -1.15..-0.05)
  const rigX0 = -2.15;
  const rigX1 = 0.35;
  const rigZ0 = -1.10;
  const rigZ1 = -0.10;
  const rigH = 2.40;
  addPost(rigX0, rigZ0, rigH);
  addPost(rigX0, rigZ1, rigH);
  addPost(rigX1, rigZ0, rigH);
  addPost(rigX1, rigZ1, rigH);
  // Overhead side rails (X = -2.15..+0.35 at Y = 2.30) + 9 monkey bar rungs
  addBarX(rigX0, rigX1, 2.30, rigZ0, 0.020);
  addBarX(rigX0, rigX1, 2.30, rigZ1, 0.020);
  for (let i = 0; i < 9; i++) {
    const rx = rigX0 + 0.25 + i * 0.25;
    const rung = addCyl(sw, 0.016, 0.016, rigZ1 - rigZ0, 8, gMats.steelBar, rx, padH + 2.30, (rigZ0 + rigZ1) * 0.5);
    rung.rotation.x = Math.PI / 2;
  }
  // Vertical Swedish Wall Ladder on West bay (X = -2.15, Z = -1.10..-0.10, 7 rungs)
  for (let r = 0; r < 7; r++) {
    addBarZ(rigX0, rigZ0, rigZ1, 0.32 + r * 0.28, 0.016);
  }

  // B. Freestyle High Pull-Up Bar (H = 2.35 m) + Medium Bar (H = 2.05 m) + Wooden Gymnastic Rings!
  const pullX2 = 1.95;
  addPost(pullX2, rigZ0, 2.45);
  addPost(pullX2, rigZ1, 2.18);
  addBarX(rigX1, pullX2, 2.35, rigZ0, 0.017); // Freestyle high bar + rings
  addBarX(rigX1, pullX2, 2.05, rigZ1, 0.017); // Medium pull-up bar
  addBarZ(pullX2, rigZ0, rigZ1, 2.08, 0.017); // Side cross bar

  // Pair of Wooden Gymnastic Rings hanging from high bar (X_local = 0.85 & 1.45, Z_local = rigZ0)
  for (const gx of [0.88, 1.42]) {
    // Matte-black heavy nylon strap (Y = 1.48..2.35)
    addBox(sw, 0.028, 0.86, 0.008, gMats.gripTape, gx, padH + 1.92, rigZ0);
    // Wooden gymnastic ring (torus Ø23 cm)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 10, 20), gMats.ringWood);
    ring.position.set(gx, padH + 1.39, rigZ0);
    ring.castShadow = false;
    ring.receiveShadow = true;
    sw.add(ring);
  }

  // C. Parallel Dip Bars (Poręcze równoległe, South-West: X_local = -2.05..-0.25, Z_local = +0.55 & +1.15, H = 1.26 m)
  const dipX0 = -2.05;
  const dipX1 = -0.25;
  const dipH = 1.26;
  for (const dz of [0.55, 1.15]) {
    for (const dx of [dipX0, dipX1]) {
      addCyl(sw, 0.024, 0.024, dipH, 10, gMats.steelPost, dx, padH + dipH * 0.5, dz);
      addBox(sw, 0.09, 0.02, 0.09, gMats.sageClamp, dx, padH + 0.01, dz);
    }
    const dBar = addCyl(sw, 0.021, 0.021, dipX1 - dipX0 + 0.04, 10, gMats.steelBar, (dipX0 + dipX1) * 0.5, padH + dipH, dz);
    dBar.rotation.z = Math.PI / 2;
  }

  // D. Low Push-Up / Handstand Parallettes (Poręcze niskie, South-East: X_local = +0.55..+1.85, Z_local = +0.62 & +1.12, H = 0.36 m)
  for (const pz of [0.62, 1.12]) {
    for (const px of [0.65, 1.75]) {
      addCyl(sw, 0.020, 0.020, 0.36, 8, gMats.steelPost, px, padH + 0.18, pz);
    }
    const pBar = addCyl(sw, 0.018, 0.018, 1.14, 10, gMats.steelBar, 1.20, padH + 0.36, pz);
    pBar.rotation.z = Math.PI / 2;
  }

  return { group };
}

import * as THREE from 'three';

/**
 * Builds Pokój zach.-płn. (Warsztat rowerowo-majsterkowy, strefa ogrodnicza + węzeł sieciowy RACK 12U)
 * on Parter (Y = 0.00..2.80 m).
 *
 * Off-the-shelf catalog alignment (#74) + exact 1:1 sync with lightingCircuits.js (P_4A/4B/4C)
 * and electricalSockets.js (P_SKT_25..P_SKT_33):
 * - DIY Workbench (N-W Z=0.02..0.57, X=0.10..2.30): 2x IKEA BROR 110x55x88 cm + 3x IKEA SKÅDIS 76x56 cm
 *   pegboards (Y=1.20..1.76, cleanly above Y=1.10 sockets P_SKT_25/26/32!) + 2x IKEA ENHET 60x32x75 cm
 *   wall cabinets & center open frame (Y=1.82..2.57, housing P_4B task LED at Y=1.81!)
 * - Potting & Utility Sink (S Z=1.565..2.20, X=0.10..2.30): IKEA ENHET modules (60 cm soil drawer +
 *   30 cm open pot cubby + 60 cm sink cabinet centered X=1.30 + 60 cm pot drawer + 10 cm tray slot)
 *   + IKEA SÄLJAN oak-look countertop (220x63.5x3.8 cm) + IKEA LÅNGUDDEN 56x53x18 cm sink (X=1.02..1.58)
 *   + OMNIRES Y Y1251NI brushed-nickel faucet + IKEA KUNGSFORS rails/shelves + Barrina T5 LED grow-light
 *   housing (X=0.14..0.94, Y=1.496, Z=2.02 under KUNGSFORS shelf, aligned 1:1 with P_4C!)
 * - Bike Zone + Pull-Up Bar: NE oak-slat wall (Y=0.44..2.24, clearing e-bike outlet P_SKT_33 at Y=0.30, Z=1.25!)
 *   + 2x Steadyrack Classic swivel wall racks + SE Park Tool PCS-9.3 repair stand holding a 3D gravel bike
 *   + Marbo Sport MH-D202 wall-mounted pull-up bar on 25 cm load-bearing wall X=5.30 above open portal (Y=2.22, Z=1.67..2.77)
 * - Network RACK 12U (inside Schowek pod schodami on East spine wall X=6.53, facing WEST -X into open portal):
 *   Bounds: X=6.08..6.53, Z=1.87..2.47, Y=1.25..1.895 (0 collisions with stairs, spine X=6.53, or South wall Z=2.68!)
 *   Equipment (unified NVR kit #87/#164/#192): Lanberg WF01-6412-10B (60x45x64.5 cm) + 2x Lanberg 24p Cat6A patch panels
 *   + Ubiquiti UniFi USW-Pro-24-PoE (400W PoE+/PoE++, 2x SFP+) + Fiber ONT + UniFi Cloud Gateway Max
 *   (UCG-Max 1-2 TB NVMe NVR) + CyberPower VP700ELCD UPS + seated rear PDU (P_SKT_30 H=112 & P_SKT_31 (6.509, 1.59, 2.02)).
 *   (Note: p_oos_wm at Z>2.32 is Pokój gościnny; fiber AROT Ø50 & sink water/drain run via subfloor/chase from Kotłownia/Łazienka.)
 *
 * Mandatory clear zones preserved 100%:
 * - ext_p_w1 (West window X=0, Z=0.70..1.50, Y=0..2.50): clear aisle Z=0.57..1.565 (~100 cm!)
 * - ext_p_n1 (North garden glazed balcony double door Z=0, X=2.70..4.50, Y=0..2.50): clear runway X=2.55..4.60
 * - open under-stair portal (East wall X=5.30, Z=1.72..2.62, doorless walk-through): 100% clear!
 * - door_oos_p_nw (South wall Z=3.83, X=2.52..3.42, swings NORTH): clear swing X=2.42..3.50, Z=2.88..3.83
 */
export function buildWorkshopRoom({ mats, interactives }) {
  const root = new THREE.Group();
  root.name = 'WorkshopRoom';

  // -------------------------------------------------------------------------
  // Procedural IKEA SKÅDIS Slotted Pegboard Texture (guarded for Node tests)
  // -------------------------------------------------------------------------
  function createSkadisTexture() {
    if (typeof document === 'undefined') return null;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#383f35';
    ctx.fillRect(0, 0, size, size);

    let seed = 9187;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }

    const cols = 12;
    const rows = 9;
    const dx = size / cols;
    const dy = size / rows;
    for (let r = 0; r < rows; r++) {
      const xOff = (r % 2) * (dx * 0.5);
      for (let col = -1; col <= cols; col++) {
        const cx = col * dx + xOff + dx * 0.5;
        const cy = r * dy + dy * 0.5;
        ctx.fillStyle = '#161a15';
        ctx.beginPath();
        ctx.roundRect(cx - 2.1, cy - 6.2, 4.2, 12.4, 2.1);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1.2);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const skadisTex = createSkadisTexture();

  // Lightweight local materials calibrated to pe es studio ACES Filmic palette (ZERO transmission!)
  const localMats = {
    skadisBoard: new THREE.MeshStandardMaterial({
      color: skadisTex ? 0xffffff : 0x383f35,
      map: skadisTex || null,
      roughness: 0.78,
      metalness: 0.12,
    }),
    darkInterior: new THREE.MeshStandardMaterial({
      color: 0x2d3034,
      roughness: 0.78,
      metalness: 0.10,
    }),
    warmInterior: new THREE.MeshStandardMaterial({
      color: 0xd8d2c6,
      roughness: 0.80,
      metalness: 0.02,
    }),
    sinkSteel: new THREE.MeshStandardMaterial({
      color: 0xc2c7cc,
      roughness: 0.28,
      metalness: 0.86,
    }),
    sinkDeep: new THREE.MeshStandardMaterial({
      color: 0x9aa0a6,
      roughness: 0.34,
      metalness: 0.82,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xb86646,
      roughness: 0.76,
      metalness: 0.02,
    }),
    terracottaDark: new THREE.MeshStandardMaterial({
      color: 0x944d33,
      roughness: 0.80,
      metalness: 0.02,
    }),
    pottingSoil: new THREE.MeshStandardMaterial({
      color: 0x3b2c22,
      roughness: 0.96,
      metalness: 0.0,
    }),
    perlite: new THREE.MeshStandardMaterial({
      color: 0xe6e2d8,
      roughness: 0.94,
      metalness: 0.0,
    }),
    sproutGreen: new THREE.MeshStandardMaterial({
      color: 0x628c45,
      roughness: 0.72,
      metalness: 0.02,
    }),
    leafDarkGreen: new THREE.MeshStandardMaterial({
      color: 0x456636,
      roughness: 0.76,
      metalness: 0.02,
    }),
    jarGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdceae6,
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    jarWater: new THREE.MeshStandardMaterial({
      color: 0xa9c8c4,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    rackBody: new THREE.MeshStandardMaterial({
      color: 0x202328,
      roughness: 0.56,
      metalness: 0.42,
    }),
    rackFaceSilver: new THREE.MeshStandardMaterial({
      color: 0xc5cad0,
      roughness: 0.34,
      metalness: 0.72,
    }),
    rackSmokedGlass: new THREE.MeshPhysicalMaterial({
      color: 0x1b2128,
      roughness: 0.08,
      metalness: 0.16,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      clearcoat: 0.55,
      clearcoatRoughness: 0.12,
    }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: 0x52f27a,
      emissive: 0x2de05a,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xffc44d,
      emissive: 0xffa01a,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
    ledCyan: new THREE.MeshStandardMaterial({
      color: 0x70d8ff,
      emissive: 0x34b8ff,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),
    patchBlue: new THREE.MeshStandardMaterial({
      color: 0x3b6fa0,
      roughness: 0.65,
      metalness: 0.05,
    }),
    fiberYellow: new THREE.MeshStandardMaterial({
      color: 0xe6c838,
      roughness: 0.52,
      metalness: 0.05,
    }),
    parkBlue: new THREE.MeshStandardMaterial({
      color: 0x2a5c8a,
      roughness: 0.46,
      metalness: 0.18,
    }),
    bikeFrame: new THREE.MeshStandardMaterial({
      color: 0x526142,
      roughness: 0.36,
      metalness: 0.38,
    }),
    bikeTire: new THREE.MeshStandardMaterial({
      color: 0x222427,
      roughness: 0.88,
      metalness: 0.04,
    }),
    bikeTanWall: new THREE.MeshStandardMaterial({
      color: 0xb68a5c,
      roughness: 0.82,
      metalness: 0.02,
    }),
    bikeCork: new THREE.MeshStandardMaterial({
      color: 0xa67a50,
      roughness: 0.86,
      metalness: 0.02,
    }),
    toolGripRust: new THREE.MeshStandardMaterial({
      color: 0xa34e36,
      roughness: 0.68,
      metalness: 0.04,
    }),
    toolYellow: new THREE.MeshStandardMaterial({
      color: 0xd9a838,
      roughness: 0.52,
      metalness: 0.08,
    }),
    conduitWhite: new THREE.MeshStandardMaterial({
      color: 0xe8e3da,
      roughness: 0.62,
      metalness: 0.04,
    }),
    rubberMat: new THREE.MeshStandardMaterial({
      color: 0x2c2f33,
      roughness: 0.92,
      metalness: 0.02,
    }),
  };

  // -------------------------------------------------------------------------
  // Shared Geometry Helpers
  // -------------------------------------------------------------------------
  function boxBounds(x0, x1, y0, y1, z0, z1, mat, castShadow = true, receiveShadow = true) {
    const w = Math.max(0.001, x1 - x0);
    const h = Math.max(0.001, y1 - y0);
    const d = Math.max(0.001, z1 - z0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }

  function cyl(rTop, rBot, h, mat, segs = 14, castShadow = false, receiveShadow = true) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }

  function tubeBetween(pA, pB, radius, mat, segs = 10, castShadow = false) {
    const a = new THREE.Vector3(...pA);
    const b = new THREE.Vector3(...pB);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.001) return new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, segs), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  }

  function makePullHandle(w, h, d, x, y, z, mat = mats.brushedNickel) {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    bar.position.set(x, y, z);
    bar.castShadow = false;
    g.add(bar);
    return g;
  }

  function buildTerracottaPot(x, y, z, rTop, h, mat = localMats.terracotta, withPlant = null) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const rBot = rTop * 0.68;
    const body = cyl(rTop, rBot, h, mat, 14, false, true);
    body.position.y = h * 0.5;
    const rim = cyl(rTop * 1.08, rTop * 1.04, h * 0.18, mat, 14, false, true);
    rim.position.y = h - h * 0.09;
    g.add(body, rim);

    if (withPlant) {
      const soil = cyl(rTop * 0.92, rTop * 0.90, 0.014, localMats.pottingSoil, 12, false, false);
      soil.position.y = h - 0.012;
      g.add(soil);

      if (withPlant === 'sprout' || withPlant === 'bush') {
        const count = withPlant === 'bush' ? 7 : 4;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + 0.3;
          const dist = rTop * (0.2 + (i % 2) * 0.25);
          const leafH = withPlant === 'bush' ? 0.09 + (i % 3) * 0.03 : 0.045;
          const leaf = new THREE.Mesh(
            new THREE.SphereGeometry(withPlant === 'bush' ? 0.034 : 0.018, 8, 6),
            i % 2 === 0 ? localMats.sproutGreen : localMats.leafDarkGreen
          );
          leaf.scale.set(0.65, 1.35, 0.45);
          leaf.position.set(Math.cos(ang) * dist, h + leafH * 0.55, Math.sin(ang) * dist);
          leaf.rotation.set(Math.sin(ang) * 0.35, ang, Math.cos(ang) * 0.35);
          leaf.castShadow = false;
          g.add(leaf);
        }
      } else if (withPlant === 'trailing') {
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const lf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), localMats.leafDarkGreen);
          lf.scale.set(0.8, 0.55, 1.1);
          lf.position.set(Math.cos(ang) * rTop * 0.55, h + 0.025 + (i % 2) * 0.02, Math.sin(ang) * rTop * 0.55);
          lf.castShadow = false;
          g.add(lf);
        }
        for (const sx of [-0.028, 0.032]) {
          for (let k = 0; k < 5; k++) {
            const vineLeaf = new THREE.Mesh(
              new THREE.SphereGeometry(0.022, 7, 5),
              k % 2 === 0 ? localMats.sproutGreen : localMats.leafDarkGreen
            );
            vineLeaf.scale.set(0.85, 0.35, 1.15);
            vineLeaf.position.set(sx + Math.sin(k * 1.1) * 0.015, h - 0.02 - k * 0.052, -(rTop + 0.025 + k * 0.008));
            vineLeaf.rotation.x = 0.45;
            vineLeaf.castShadow = false;
            g.add(vineLeaf);
          }
        }
      }
    }
    return g;
  }

  // =========================================================================
  // 0. ARCHITECTURAL BASEBOARDS (8 cm whiteMdf along exposed wall piers)
  // =========================================================================
  const baseboards = new THREE.Group();
  baseboards.name = 'workshop_baseboards';
  const bbH = 0.08;
  const bbT = 0.012;
  baseboards.add(boxBounds(0.0, 2.70, 0, bbH, 0, bbT, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(4.50, 5.30, 0, bbH, 0, bbT, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(0, bbT, 0, bbH, 0.0, 0.70, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(0, bbT, 0, bbH, 1.50, 2.20, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(0.0, 2.42, 0, bbH, 2.20 - bbT, 2.20, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(2.42, 2.42 + bbT, 0, bbH, 2.20, 3.83, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(3.57 - bbT, 3.57, 0, bbH, 3.23, 3.83, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(3.57, 5.30, 0, bbH, 3.23 - bbT, 3.23, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(5.30 - bbT, 5.30, 0, bbH, 0, 1.72, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(5.30 - bbT, 5.30, 0, bbH, 2.62, 3.23, mats.whiteMdf, false, true));
  root.add(baseboards);

  // =========================================================================
  // 1. WIFE'S POTTING, UTILITY SINK & FLOOR-STANDING GROW-LIGHT RACK (South wall Z=2.20)
  //    Facing South (+Z) toward the sink wall:
  //    - RIGHT of sink (West X=0.04..0.69, Z=1.74..2.18, Y=0.00..2.20): Floor-standing 5-tier IKEA BROR 65 cm
  //      Grow-Light Seedling Rack (ZERO levitation! 4x Barrina T5 LEDs synced 1:1 with P_4C + West window side-light!)
  //    - CENTER (X=0.72..1.32, Z=1.565..2.20): IKEA ENHET 60 cm Sink Cabinet + LÅNGUDDEN 56x53x18 sink
  //      + OMNIRES Y faucet + Wall-Mounted Stainless Pot Drainer (ociekacz na doniczki, Y=1.44..1.72)
  //      + Closed ENHET Upper Wall Cabinet (Y=1.84..2.57)!
  //    - LEFT of sink (East X=1.30..2.40, Z=1.565..2.20): Wide Dedicated Potting Countertop (110x63.5 cm SÄLJAN oak)
  //      with 60 cm ENHET Soil/Perlite Pull-Out Drawer + 46 cm Open Pot/Bag/Tray Cubby + Closed 2-Door ENHET Upper
  //      Wall Cabinets (106 cm, Y=1.84..2.57) + Under-Cabinet LED!
  //    Sync: P_SKT_28 (X=0.36, H=30) rack power/timer; P_SKT_29 (X=1.96, H=112) potting bench (66 cm from sink!).
  // =========================================================================
  const pottingGroup = new THREE.Group();
  pottingGroup.name = 'potting_zone';

  // =========================================================================
  // 1A-HELPER: Grounded 5-Tier IKEA BROR Grow-Light Seedling Rack (Y=0.00..2.20, ZERO levitation!)
  // Supports orientation 'X' (width along X, facing N/S) or 'Z' (width along Z, facing East in West window!)
  // =========================================================================
  function buildGroundedGrowLightRack({ name, x0, x1, z0, z1, orientation = 'X', seed = 1 }) {
    const rack = new THREE.Group();
    rack.name = name;
    const y0 = 0.00;
    const y1 = 2.20;

    // 4 full-height matte-black BROR steel posts seated solidly on floor Y=0.00 + rubber floor glides
    for (const px of [x0 + 0.016, x1 - 0.016]) {
      for (const pz of [z0 + 0.016, z1 - 0.016]) {
        rack.add(boxBounds(px - 0.016, px + 0.016, y0 + 0.012, y1, pz - 0.016, pz + 0.016, mats.matteBlack, true, true));
        rack.add(boxBounds(px - 0.020, px + 0.020, 0.0, 0.014, pz - 0.020, pz + 0.020, localMats.rubberMat, false, true));
      }
    }
    // Cross-brace bars on rear side (omitted on window rack so West daylight streams straight through!)
    if (orientation === 'X') {
      const bz = z1 > 1.0 ? z1 - 0.016 : z0 + 0.016;
      rack.add(tubeBetween([x0 + 0.02, 0.22, bz], [x1 - 0.02, 1.38, bz], 0.006, mats.matteBlack, 6, false));
      rack.add(tubeBetween([x1 - 0.02, 0.22, bz], [x0 + 0.02, 1.38, bz], 0.006, mats.matteBlack, 6, false));
    }

    // 5 sturdy BROR steel shelves (Y = 0.14, 0.58, 1.02, 1.46, 1.90) -> 44 cm seedling headroom per tier!
    for (const sy of [0.14, 0.58, 1.02, 1.46, 1.90]) {
      rack.add(boxBounds(x0, x1, sy, sy + 0.022, z0, z1, mats.matteBlack, false, true));
    }

    // 4 Barrina T5 Full-Spectrum LED Grow-Light linear housings beneath shelves 2..5 (synced 1:1 with P_4C!)
    for (const ly of [0.560, 1.000, 1.440, 1.880]) {
      if (orientation === 'X') {
        const cz = (z0 + z1) * 0.5;
        rack.add(boxBounds(x0 + 0.045, x1 - 0.045, ly, ly + 0.020, cz - 0.022, cz + 0.022, mats.matteBlack, false, false));
      } else {
        const cx = (x0 + x1) * 0.5;
        rack.add(boxBounds(cx - 0.022, cx + 0.022, ly, ly + 0.020, z0 + 0.055, z1 - 0.055, mats.matteBlack, false, false));
      }
    }

    // Helper: multi-cell seedling tray with soil & dense green sprouts
    const addTray = (yTop, tx0, tx1, tz0, tz1, tall = false) => {
      rack.add(boxBounds(tx0, tx1, yTop, yTop + 0.044, tz0, tz1, mats.matteBlack, false, true));
      rack.add(boxBounds(tx0 + 0.014, tx1 - 0.014, yTop + 0.036, yTop + 0.049, tz0 + 0.014, tz1 - 0.014, localMats.pottingSoil, false, false));
      const cols = 3;
      const rows = 3;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const sx = tx0 + 0.042 + ix * ((tx1 - tx0 - 0.084) / (cols - 1));
          const sz = tz0 + 0.042 + iz * ((tz1 - tz0 - 0.084) / (rows - 1));
          const stemH = tall ? 0.076 : 0.044;
          const stem = cyl(0.0028, 0.0032, stemH, localMats.sproutGreen, 5, false, false);
          stem.position.set(sx, yTop + 0.049 + stemH * 0.5, sz);
          const l1 = new THREE.Mesh(new THREE.SphereGeometry(tall ? 0.020 : 0.015, 6, 5), localMats.sproutGreen);
          l1.scale.set(1.25, 0.35, 0.75);
          l1.position.set(sx + 0.012, yTop + 0.051 + stemH, sz);
          l1.rotation.z = 0.24;
          l1.castShadow = false;
          const l2 = new THREE.Mesh(new THREE.SphereGeometry(tall ? 0.019 : 0.014, 6, 5), localMats.leafDarkGreen);
          l2.scale.set(1.25, 0.35, 0.75);
          l2.position.set(sx - 0.012, yTop + 0.049 + stemH, sz + 0.006);
          l2.rotation.z = -0.24;
          l2.castShadow = false;
          rack.add(stem, l1, l2);
        }
      }
    };

    if (orientation === 'X') {
      const zIn0 = z0 + 0.04;
      const zIn1 = z1 - 0.04;
      const zMid = (z0 + z1) * 0.5;
      // Tier 1 (Y=0.162): Substrate organizer box + stacked pots + seed box
      rack.add(boxBounds(x0 + 0.05, x0 + 0.30, 0.162, 0.34, z0 + 0.07, z1 - 0.09, mats.greigeMdf, false, true));
      rack.add(buildTerracottaPot(x0 + 0.41, 0.162, zMid, 0.068, 0.135, localMats.terracotta));
      rack.add(buildTerracottaPot(x0 + 0.41, 0.218, zMid, 0.062, 0.125, localMats.terracottaDark));
      rack.add(boxBounds(x0 + 0.50, x1 - 0.04, 0.162, 0.30, z0 + 0.08, z1 - 0.10, mats.oliveMdf, false, true));
      // Tier 2 (Y=0.602): Tall tomato seedling tray + translucent mini-propagator dome
      addTray(0.602, x0 + 0.04, x0 + 0.31, zIn0, zIn1, seed % 2 === 1);
      addTray(0.602, x0 + 0.34, x1 - 0.04, zIn0, zIn1, seed % 2 === 0);
      rack.add(boxBounds(x0 + 0.342, x1 - 0.042, 0.646, 0.775, zIn0 + 0.002, zIn1 - 0.002, localMats.jarGlass, false, false));
      rack.add(boxBounds(x0 + 0.43, x0 + 0.52, 0.775, 0.788, zMid - 0.04, zMid + 0.04, mats.oliveMdf, false, false));
      // Tier 3 (Y=1.042): Terracotta & sage seedling pots + mister
      const potSpecs = [
        [x0 + 0.10, zMid - 0.06, localMats.terracotta, 'bush'],
        [x0 + 0.24, zMid + 0.06, localMats.terracottaDark, 'sprout'],
        [x0 + 0.38, zMid - 0.05, mats.ceramicSage, 'bush'],
        [x0 + 0.50, zMid + 0.05, localMats.terracotta, 'sprout'],
      ];
      for (const [px, pz, pm, pt] of potSpecs) {
        rack.add(buildTerracottaPot(px, 1.042, pz, 0.050, 0.102, pm, pt));
      }
      const misterBody = cyl(0.028, 0.032, 0.128, mats.oliveMdf, 10, false, false);
      misterBody.position.set(x1 - 0.07, 1.042 + 0.064, zMid - 0.03);
      rack.add(misterBody, boxBounds(x1 - 0.092, x1 - 0.048, 1.170, 1.202, zMid - 0.05, zMid - 0.01, mats.matteBlack, false, false));
      // Tier 4 (Y=1.482): 2 dense multi-cell herb & lettuce trays
      addTray(1.482, x0 + 0.04, x0 + 0.31, zIn0, zIn1, false);
      addTray(1.482, x0 + 0.34, x1 - 0.04, zIn0, zIn1, true);
      // Tier 5 (Y=1.922): Trailing foliage & ceramic herb pots
      rack.add(buildTerracottaPot(x0 + 0.12, 1.922, zMid, 0.064, 0.130, localMats.terracotta, 'trailing'));
      rack.add(buildTerracottaPot((x0 + x1) * 0.5, 1.922, zMid + 0.02, 0.066, 0.135, mats.ceramicWhite, 'bush'));
      rack.add(buildTerracottaPot(x1 - 0.12, 1.922, zMid, 0.062, 0.125, mats.ceramicSage, 'trailing'));
    } else {
      // Orientation 'Z' (West window rack X=0.04..0.44, Z=0.70..1.50, facing East +X!)
      const xIn0 = x0 + 0.04;
      const xIn1 = x1 - 0.04;
      const xMid = (x0 + x1) * 0.5;
      // Tier 1 (Y=0.162): Substrate trays & spare terracotta pots
      rack.add(boxBounds(xIn0 + 0.02, xIn1 - 0.02, 0.162, 0.34, z0 + 0.06, z0 + 0.34, mats.greigeMdf, false, true));
      rack.add(buildTerracottaPot(xMid, 0.162, z0 + 0.48, 0.070, 0.140, localMats.terracotta));
      rack.add(buildTerracottaPot(xMid, 0.222, z0 + 0.48, 0.064, 0.128, localMats.terracottaDark));
      rack.add(boxBounds(xIn0 + 0.02, xIn1 - 0.02, 0.162, 0.31, z1 - 0.24, z1 - 0.06, mats.oliveMdf, false, true));
      // Tier 2 (Y=0.602): 2 lush seedling trays + humidity dome
      addTray(0.602, xIn0, xIn1, z0 + 0.04, z0 + 0.38, true);
      addTray(0.602, xIn0, xIn1, z0 + 0.42, z1 - 0.04, false);
      rack.add(boxBounds(xIn0 + 0.002, xIn1 - 0.002, 0.646, 0.775, z0 + 0.422, z1 - 0.042, localMats.jarGlass, false, false));
      rack.add(boxBounds(xMid - 0.045, xMid + 0.045, 0.775, 0.788, z0 + 0.56, z0 + 0.64, mats.oliveMdf, false, false));
      // Tier 3 (Y=1.042): 5 potted peppers/herbs catching full West window daylight
      for (const [px, pz, pm, pt] of [
        [xMid - 0.06, z0 + 0.11, localMats.terracotta, 'bush'],
        [xMid + 0.07, z0 + 0.24, localMats.terracottaDark, 'sprout'],
        [xMid - 0.05, z0 + 0.39, mats.ceramicSage, 'bush'],
        [xMid + 0.06, z0 + 0.54, mats.ceramicWhite, 'sprout'],
        [xMid - 0.04, z0 + 0.69, localMats.terracotta, 'bush'],
      ]) {
        rack.add(buildTerracottaPot(px, 1.042, pz, 0.052, 0.104, pm, pt));
      }
      // Tier 4 (Y=1.482): 2 dense multi-cell seedling trays
      addTray(1.482, xIn0, xIn1, z0 + 0.04, z0 + 0.38, false);
      addTray(1.482, xIn0, xIn1, z0 + 0.42, z1 - 0.04, true);
      // Tier 5 (Y=1.922): Trailing sun-loving houseplants & pots
      rack.add(buildTerracottaPot(xMid, 1.922, z0 + 0.14, 0.064, 0.130, localMats.terracotta, 'trailing'));
      rack.add(buildTerracottaPot(xMid, 1.922, (z0 + z1) * 0.5, 0.068, 0.138, mats.ceramicWhite, 'bush'));
      rack.add(buildTerracottaPot(xMid, 1.922, z1 - 0.14, 0.062, 0.125, mats.ceramicSage, 'trailing'));
    }

    return rack;
  }

  // --- 1A. U-SHAPED WEST GROW-LIGHT SEEDLING NURSERY (3 Grounded Racks: SW + West Window + NW!) ---
  // Rack #1 (SW — right of sink, X=0.04..0.69, Z=1.74..2.18, Y=0.00..2.20)
  pottingGroup.add(buildGroundedGrowLightRack({
    name: 'workshop_seedling_rack_bror', x0: 0.04, x1: 0.69, z0: 1.74, z1: 2.18, orientation: 'X', seed: 1,
  }));
  // Rack #2 (West Window — inside ext_p_w1 X=0.04..0.44, Z=0.70..1.50, Y=0.00..2.20 — 24 cm clear of Rack #1 & Rack #3!)
  pottingGroup.add(buildGroundedGrowLightRack({
    name: 'workshop_seedling_rack_window', x0: 0.04, x1: 0.44, z0: 0.70, z1: 1.50, orientation: 'Z', seed: 2,
  }));
  // Rack #3 (NW — opposite side mirroring Rack #1, X=0.04..0.69, Z=0.02..0.46, Y=0.00..2.20!)
  pottingGroup.add(buildGroundedGrowLightRack({
    name: 'workshop_seedling_rack_nw', x0: 0.04, x1: 0.69, z0: 0.02, z1: 0.46, orientation: 'X', seed: 3,
  }));

  // --- 1B. CENTER WIDE POTTING BENCH (X=0.70..1.72 -> 102 cm!) + LEFT SINK AT DOOR END (X=1.72..2.40) ---
  // Swapped so potting bench sits right beside the 3-rack seedling nursery in West daylight,
  // while sink moves East near the garden door, bike zone & Parter Bath plumbing wall (with 10 cm splash-guard margin X=2.30..2.40)!
  // Signature IKEA ENHET 12.5 cm matte-black tubular legs (Y=0.00..0.125)
  const legXs = [0.75, 1.29, 1.35, 1.69, 1.75, 2.29, 2.36];
  const legZs = [1.62, 2.15];
  for (const lx of legXs) {
    for (const lz of legZs) {
      const leg = cyl(0.014, 0.012, 0.125, mats.matteBlack, 8, false, true);
      leg.position.set(lx, 0.0625, lz);
      pottingGroup.add(leg);
    }
  }

  // ENHET closed carcasses: Soil Drawer Bay (X=0.72..1.32) + Sink Bay (X=1.72..2.32), Y=0.125..0.875
  // Bay 1: Soil & Perlite Drawer carcass (X=0.72..1.32)
  pottingGroup.add(boxBounds(0.72, 0.745, 0.125, 0.875, 1.59, 2.19, mats.sageMdf, true, true));
  pottingGroup.add(boxBounds(1.295, 1.32, 0.125, 0.875, 1.59, 2.19, mats.sageMdf, true, true));
  pottingGroup.add(boxBounds(0.745, 1.295, 0.125, 0.15, 1.60, 2.19, localMats.warmInterior, false, true));
  pottingGroup.add(boxBounds(0.745, 1.295, 0.15, 0.875, 2.165, 2.19, localMats.warmInterior, false, true));

  // Bay 2 (X=1.32..1.72): 40 cm ENHET Open Anthracite Metal Pot, Soil-Bag & Tray Cubby
  for (const fx of [1.332, 1.708]) {
    for (const fz of [1.61, 2.16]) {
      pottingGroup.add(boxBounds(fx - 0.011, fx + 0.011, 0.125, 0.875, fz - 0.011, fz + 0.011, mats.matteBlack, false, true));
    }
  }
  pottingGroup.add(boxBounds(1.332, 1.708, 0.125, 0.145, 1.61, 2.16, mats.matteBlack, false, true));
  pottingGroup.add(boxBounds(1.332, 1.708, 0.48, 0.50, 1.61, 2.16, mats.matteBlack, false, true));
  pottingGroup.add(boxBounds(1.37, 1.55, 0.145, 0.43, 1.72, 2.08, mats.greigeMdf, false, true));
  pottingGroup.add(buildTerracottaPot(1.63, 0.145, 1.88, 0.072, 0.148, localMats.terracotta));
  pottingGroup.add(buildTerracottaPot(1.44, 0.50, 1.88, 0.068, 0.138, mats.ceramicWhite));
  pottingGroup.add(buildTerracottaPot(1.61, 0.50, 1.88, 0.064, 0.130, localMats.terracottaDark));

  // Bay 3 (X=1.72..2.32): Sink Cabinet carcass + slim 8 cm East end tray slot (X=2.32..2.40)
  pottingGroup.add(boxBounds(1.72, 1.745, 0.125, 0.875, 1.59, 2.19, mats.sageMdf, true, true));
  pottingGroup.add(boxBounds(2.295, 2.32, 0.125, 0.875, 1.59, 2.19, mats.sageMdf, true, true));
  pottingGroup.add(boxBounds(1.745, 2.295, 0.125, 0.15, 1.60, 2.19, localMats.warmInterior, false, true));
  pottingGroup.add(boxBounds(1.745, 2.295, 0.15, 0.875, 2.165, 2.19, localMats.warmInterior, false, true));
  // Slim 8 cm East end brush/tray slot supporting the 10 cm splash-guard countertop margin (X=2.32..2.40)
  pottingGroup.add(boxBounds(2.378, 2.40, 0.125, 0.875, 1.59, 2.19, mats.sageMdf, true, true));
  pottingGroup.add(boxBounds(2.32, 2.378, 0.125, 0.145, 1.61, 2.16, mats.matteBlack, false, true));

  // --- Bay 1 (X=0.72..1.32): ENHET 60 cm Soil & Perlite Pull-Out Drawer + Lower Crate ---
  pottingGroup.add(boxBounds(0.745, 1.295, 0.42, 0.445, 1.61, 2.165, mats.naturalOak, false, true));
  pottingGroup.add(boxBounds(0.78, 1.08, 0.15, 0.36, 1.66, 2.04, mats.naturalOak, false, true));
  pottingGroup.add(boxBounds(0.80, 1.06, 0.17, 0.37, 1.68, 2.02, localMats.pottingSoil, false, false));
  pottingGroup.add(buildTerracottaPot(1.18, 0.15, 1.84, 0.072, 0.145, localMats.terracottaDark));

  const soilDrawer = new THREE.Group();
  soilDrawer.name = 'workshop_soil_drawer';
  soilDrawer.add(boxBounds(0.725, 1.315, 0.455, 0.87, 1.575, 1.598, mats.sageMdf, true, true));
  soilDrawer.add(makePullHandle(0.20, 0.015, 0.022, 1.02, 0.80, 1.564));
  soilDrawer.add(boxBounds(0.755, 0.775, 0.48, 0.79, 1.598, 2.10, mats.naturalOak, false, true));
  soilDrawer.add(boxBounds(1.265, 1.285, 0.48, 0.79, 1.598, 2.10, mats.naturalOak, false, true));
  soilDrawer.add(boxBounds(0.775, 1.265, 0.48, 0.50, 1.598, 2.10, mats.naturalOak, false, true));
  soilDrawer.add(boxBounds(0.775, 1.265, 0.50, 0.79, 2.08, 2.10, mats.naturalOak, false, true));
  soilDrawer.add(boxBounds(0.785, 1.015, 0.50, 0.74, 1.62, 2.06, localMats.pottingSoil, false, false));
  soilDrawer.add(boxBounds(1.035, 1.255, 0.50, 0.73, 1.62, 2.06, localMats.perlite, false, false));
  soilDrawer.add(boxBounds(1.015, 1.035, 0.50, 0.77, 1.62, 2.06, mats.naturalOak, false, false));
  pottingGroup.add(soilDrawer);
  interactives.registerOpenable({
    id: 'workshop_soil_drawer',
    label: 'Szuflada ENHET na ziemię i perlit (blat do przesadzania)',
    type: 'slideZ',
    object: soilDrawer,
    closedVal: 0,
    openVal: -0.34,
  });

  // --- Bay 3 (X=1.72..2.32, centered at X=2.02): Sink Cabinet + Siphon, Fertilizer & Interactive Double Doors ---
  const drainPipe = cyl(0.022, 0.022, 0.26, mats.whiteMdf, 10, false, false);
  drainPipe.position.set(2.02, 0.58, 1.90);
  const wallPipe = cyl(0.022, 0.022, 0.26, mats.whiteMdf, 10, false, false);
  wallPipe.rotation.x = Math.PI / 2;
  wallPipe.position.set(2.02, 0.47, 2.03);
  const fertBottle = cyl(0.04, 0.044, 0.24, mats.oliveMdf, 10, false, false);
  fertBottle.position.set(1.86, 0.27, 1.88);
  const sprayJug = cyl(0.048, 0.052, 0.27, mats.ceramicWhite, 10, false, false);
  sprayJug.position.set(2.18, 0.285, 1.92);
  pottingGroup.add(drainPipe, wallPipe, fertBottle, sprayJug);

  const sinkDoorLPivot = new THREE.Group();
  sinkDoorLPivot.position.set(1.725, 0.13, 1.586);
  sinkDoorLPivot.add(boxBounds(0.0, 0.292, 0.0, 0.74, -0.011, 0.011, mats.sageMdf, true, true));
  sinkDoorLPivot.add(makePullHandle(0.015, 0.14, 0.022, 0.258, 0.60, -0.021));
  pottingGroup.add(sinkDoorLPivot);
  interactives.registerOpenable({
    id: 'workshop_sink_door_l',
    label: 'Szafka ENHET pod zlewem gospodarczym (P)',
    type: 'hingeY',
    object: sinkDoorLPivot,
    closedVal: 0,
    openVal: Math.PI * 0.52,
  });

  const sinkDoorRPivot = new THREE.Group();
  sinkDoorRPivot.position.set(2.315, 0.13, 1.586);
  sinkDoorRPivot.add(boxBounds(-0.292, 0.0, 0.0, 0.74, -0.011, 0.011, mats.sageMdf, true, true));
  sinkDoorRPivot.add(makePullHandle(0.015, 0.14, 0.022, -0.258, 0.60, -0.021));
  pottingGroup.add(sinkDoorRPivot);
  interactives.registerOpenable({
    id: 'workshop_sink_door_r',
    label: 'Szafka ENHET pod zlewem gospodarczym (L)',
    type: 'hingeY',
    object: sinkDoorRPivot,
    closedVal: 0,
    openVal: -Math.PI * 0.52,
  });

  // --- IKEA SÄLJAN Oak-Look Countertop (170x63.5x3.8 cm: X=0.70..2.40, Y=0.875..0.913) cut around East Sink ---
  // Wide 104 cm potting bench right next to grow-light racks (X=0.70..1.74) + Sink (X=1.74..2.30) + 10 cm splash margin (X=2.30..2.40)!
  const ctY0 = 0.875;
  const ctY1 = 0.913;
  pottingGroup.add(boxBounds(0.70, 1.74, ctY0, ctY1, 1.565, 2.20, mats.naturalOak, true, true)); // 104 cm potting bench!
  pottingGroup.add(boxBounds(2.30, 2.40, ctY0, ctY1, 1.565, 2.20, mats.naturalOak, true, true)); // 10 cm splash-guard margin!
  pottingGroup.add(boxBounds(1.74, 2.30, ctY0, ctY1, 1.565, 1.64, mats.naturalOak, true, true));
  pottingGroup.add(boxBounds(1.74, 2.30, ctY0, ctY1, 2.13, 2.20, mats.naturalOak, true, true));

  // IKEA LÅNGUDDEN Recessed 1-Bowl Stainless Utility Sink (56x53x18 cm -> X=1.74..2.30, Y=0.733..0.913)
  pottingGroup.add(boxBounds(1.73, 2.31, ctY1 - 0.002, ctY1 + 0.008, 1.63, 1.65, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(1.73, 2.31, ctY1 - 0.002, ctY1 + 0.008, 2.12, 2.14, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(1.73, 1.75, ctY1 - 0.002, ctY1 + 0.008, 1.65, 2.12, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(2.29, 2.31, ctY1 - 0.002, ctY1 + 0.008, 1.65, 2.12, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(1.74, 2.30, 0.733, 0.748, 1.64, 2.13, localMats.sinkDeep, false, true));
  pottingGroup.add(boxBounds(1.74, 1.755, 0.748, ctY1, 1.64, 2.13, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(2.285, 2.30, 0.748, ctY1, 1.64, 2.13, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(1.755, 2.285, 0.748, ctY1, 1.64, 1.655, localMats.sinkSteel, false, true));
  pottingGroup.add(boxBounds(1.755, 2.285, 0.748, ctY1, 2.115, 2.13, localMats.sinkSteel, false, true));
  const strainer = cyl(0.036, 0.036, 0.006, mats.matteBlack, 14, false, false);
  strainer.position.set(2.02, 0.751, 1.90);
  pottingGroup.add(strainer);

  // Soap pump & scrub brush neatly parked on 10 cm splash-guard left margin (X=2.35, Z=1.96)
  const soapBody = cyl(0.030, 0.034, 0.125, mats.ceramicWhite, 12, false, false);
  soapBody.position.set(2.35, ctY1 + 0.0625, 1.98);
  const soapNoz = cyl(0.006, 0.006, 0.035, mats.brushedNickel, 8, false, false);
  soapNoz.position.set(2.35, ctY1 + 0.140, 1.98);
  pottingGroup.add(soapBody, soapNoz);

  // OMNIRES Y (Y1251NI) Brushed-Nickel High-Arc Gooseneck Kitchen Faucet (X=2.02, Z=2.16, Y=0.913..1.32)
  const faucetBase = cyl(0.024, 0.028, 0.04, mats.brushedNickel, 14, false, true);
  faucetBase.position.set(2.02, 0.933, 2.16);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.02, 0.945, 2.16),
    new THREE.Vector3(2.02, 1.23, 2.16),
    new THREE.Vector3(2.02, 1.32, 2.08),
    new THREE.Vector3(2.02, 1.29, 1.97),
    new THREE.Vector3(2.02, 1.19, 1.95),
  ]);
  const faucetTube = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 22, 0.011, 10, false), mats.brushedNickel);
  faucetTube.castShadow = false;
  const faucetNozzle = cyl(0.012, 0.016, 0.042, mats.brushedNickel, 12, false, false);
  faucetNozzle.position.set(2.02, 1.17, 1.95);
  const faucetLever = cyl(0.006, 0.006, 0.085, mats.brushedNickel, 8, false, false);
  faucetLever.rotation.z = Math.PI / 2;
  faucetLever.position.set(2.07, 0.975, 2.16);
  pottingGroup.add(faucetBase, faucetTube, faucetNozzle, faucetLever);

  // Thin 6 mm Waterproof Vertical Ceramic Tile Backsplash (X=0.70..2.40, Y=0.913..1.84, Z=2.194..2.20 -> keeps P_SKT_29 proud!)
  pottingGroup.add(boxBounds(0.70, 2.40, ctY1, 1.84, 2.194, 2.20, mats.tileCocoWhite, false, true));

  // --- 1C. WALL-MOUNTED POT DRAINING RACK ABOVE EAST SINK (Ociekacz na doniczki: X=1.74..2.30, Y=1.44..1.72, Z=1.91..2.19) ---
  {
    const drainer = new THREE.Group();
    drainer.name = 'workshop_sink_pot_drainer';
    pottingGroup.add(drainer);

    for (const dx of [1.75, 2.29]) {
      drainer.add(boxBounds(dx - 0.008, dx + 0.008, 1.44, 1.72, 2.172, 2.194, mats.matteBlack, false, false));
      drainer.add(boxBounds(dx - 0.008, dx + 0.008, 1.45, 1.466, 1.91, 2.19, mats.matteBlack, false, false));
      drainer.add(boxBounds(dx - 0.008, dx + 0.008, 1.54, 1.556, 1.91, 2.19, mats.matteBlack, false, false));
      drainer.add(boxBounds(dx - 0.008, dx + 0.008, 1.45, 1.56, 1.908, 1.924, mats.matteBlack, false, false));
      drainer.add(tubeBetween([dx, 1.71, 2.18], [dx, 1.55, 1.915], 0.005, mats.matteBlack, 6, false));
    }
    const frontRail = cyl(0.005, 0.005, 0.54, mats.matteBlack, 8, false, false);
    frontRail.rotation.z = Math.PI / 2;
    frontRail.position.set(2.02, 1.548, 1.916);
    drainer.add(frontRail);
    for (let r = 0; r < 6; r++) {
      const rz = 1.94 + r * 0.044;
      const rod = cyl(0.004, 0.004, 0.54, localMats.sinkSteel, 6, false, false);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(2.02, 1.472, rz);
      drainer.add(rod);
    }
    drainer.add(boxBounds(1.76, 2.28, 1.444, 1.452, 1.93, 2.17, localMats.sinkSteel, false, true));

    const dryPots = [
      { x: 1.85, z: 2.04, r: 0.058, h: 0.115, mat: localMats.terracotta },
      { x: 1.99, z: 2.05, r: 0.052, h: 0.105, mat: mats.ceramicSage },
      { x: 2.12, z: 2.04, r: 0.062, h: 0.125, mat: localMats.terracottaDark },
    ];
    for (const dp of dryPots) {
      const invPot = buildTerracottaPot(dp.x, 1.476 + dp.h, dp.z, dp.r, dp.h, dp.mat);
      invPot.rotation.z = Math.PI;
      drainer.add(invPot);
    }
    for (let sc = 0; sc < 2; sc++) {
      const saucer = cyl(0.058, 0.052, 0.016, localMats.terracotta, 12, false, false);
      saucer.rotation.z = Math.PI / 2 - 0.18;
      saucer.position.set(2.225 + sc * 0.028, 1.535, 2.04);
      drainer.add(saucer);
    }
  }

  // IKEA KUNGSFORS Stainless Wall Rail on Potting Backsplash (X=0.78..1.64, Y=1.38, cleanly above P_SKT_29 at X=1.06, Y=1.12!)
  {
    const rail = cyl(0.007, 0.007, 0.86, mats.brushedNickel, 8, false, false);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(1.21, 1.38, 2.16);
    pottingGroup.add(rail);
    pottingGroup.add(boxBounds(0.81, 0.824, 1.373, 1.387, 2.16, 2.194, mats.brushedNickel, false, false));
    pottingGroup.add(boxBounds(1.596, 1.61, 1.373, 1.387, 2.16, 2.194, mats.brushedNickel, false, false));
  }

  // --- 1D. CLOSED UPPER WALL CABINETS ABOVE POTTING BENCH & SINK (X=0.72..2.38, Y=1.84..2.57, Z=1.88..2.20) ---
  // 166 cm continuous closed ENHET wall cabinets (2x50 cm over potting bench + 66 cm over sink & drainer)!
  {
    const uY0 = 1.84;
    const uY1 = 2.57;
    const uZ0 = 1.885;
    const uZ1 = 2.20;

    pottingGroup.add(boxBounds(0.72, 2.38, uY0, uY0 + 0.022, uZ0, uZ1, mats.sageMdf, true, true));         // bottom
    pottingGroup.add(boxBounds(0.72, 2.38, uY1 - 0.022, uY1, uZ0, uZ1, mats.sageMdf, true, true));         // top
    pottingGroup.add(boxBounds(0.72, 0.742, uY0 + 0.022, uY1 - 0.022, uZ0, uZ1, mats.sageMdf, true, true)); // West cheek
    pottingGroup.add(boxBounds(1.709, 1.731, uY0 + 0.022, uY1 - 0.022, uZ0, uZ1, localMats.warmInterior, false, true)); // divider
    pottingGroup.add(boxBounds(2.358, 2.38, uY0 + 0.022, uY1 - 0.022, uZ0, uZ1, mats.sageMdf, true, true)); // East cheek
    pottingGroup.add(boxBounds(0.742, 2.358, uY0 + 0.022, uY1 - 0.022, uZ1 - 0.018, uZ1, localMats.warmInterior, false, true)); // back
    pottingGroup.add(boxBounds(0.742, 1.709, uY0 + 0.35, uY0 + 0.37, uZ0 + 0.02, uZ1 - 0.018, localMats.warmInterior, false, true));
    pottingGroup.add(boxBounds(1.731, 2.358, uY0 + 0.35, uY0 + 0.37, uZ0 + 0.02, uZ1 - 0.018, localMats.warmInterior, false, true));
    for (const [jx, fillMat] of [[0.92, localMats.perlite], [1.10, localMats.pottingSoil]]) {
      const fill = cyl(0.040, 0.040, 0.125, fillMat, 10, false, false);
      fill.position.set(jx, uY0 + 0.088, 2.04);
      const jar = cyl(0.044, 0.044, 0.155, localMats.jarGlass, 10, false, false);
      jar.position.set(jx, uY0 + 0.100, 2.04);
      const lid = cyl(0.046, 0.046, 0.016, mats.naturalOak, 10, false, false);
      lid.position.set(jx, uY0 + 0.182, 2.04);
      pottingGroup.add(fill, jar, lid);
    }
    pottingGroup.add(boxBounds(1.28, 1.62, uY0 + 0.022, uY0 + 0.17, 1.94, 2.14, mats.oliveMdf, false, false));
    pottingGroup.add(boxBounds(1.84, 2.26, uY0 + 0.022, uY0 + 0.18, 1.94, 2.14, mats.greigeMdf, false, false));

    // 1) Over Potting Bench West-half (X=0.725..1.217)
    const pCabPotL = new THREE.Group();
    pCabPotL.position.set(0.725, uY0 + 0.005, uZ0 - 0.011);
    pCabPotL.add(boxBounds(0.0, 0.492, 0.0, 0.72, -0.011, 0.011, mats.oliveMdf, true, true));
    pCabPotL.add(makePullHandle(0.015, 0.14, 0.022, 0.448, 0.12, -0.021));
    pottingGroup.add(pCabPotL);
    interactives.registerOpenable({
      id: 'workshop_potting_upper_l',
      label: 'Szafka wisząca ENHET nad blatem ogrodniczym (P)',
      type: 'hingeY',
      object: pCabPotL,
      closedVal: 0,
      openVal: Math.PI * 0.52,
    });

    // 2) Over Potting Bench East-half (X=1.223..1.715)
    const pCabPotR = new THREE.Group();
    pCabPotR.position.set(1.715, uY0 + 0.005, uZ0 - 0.011);
    pCabPotR.add(boxBounds(-0.492, 0.0, 0.0, 0.72, -0.011, 0.011, mats.oliveMdf, true, true));
    pCabPotR.add(makePullHandle(0.015, 0.14, 0.022, -0.448, 0.12, -0.021));
    pottingGroup.add(pCabPotR);
    interactives.registerOpenable({
      id: 'workshop_potting_upper_r',
      label: 'Szafka wisząca ENHET nad blatem ogrodniczym (L)',
      type: 'hingeY',
      object: pCabPotR,
      closedVal: 0,
      openVal: -Math.PI * 0.52,
    });

    // 3) Over East Sink & Drainer (X=1.725..2.375)
    const pCabSink = new THREE.Group();
    pCabSink.position.set(2.375, uY0 + 0.005, uZ0 - 0.011);
    pCabSink.add(boxBounds(-0.650, 0.0, 0.0, 0.72, -0.011, 0.011, mats.oliveMdf, true, true));
    pCabSink.add(makePullHandle(0.015, 0.14, 0.022, -0.605, 0.12, -0.021));
    pottingGroup.add(pCabSink);
    interactives.registerOpenable({
      id: 'workshop_potting_upper_sink',
      label: 'Szafka wisząca ENHET nad zlewem i ociekaczem',
      type: 'hingeY',
      object: pCabSink,
      closedVal: 0,
      openVal: -Math.PI * 0.52,
    });

    // Slim matte-black under-cabinet task LED housing beneath potting bench wall cabinets (X=0.76..1.68, Y=1.832, Z=2.02)
    pottingGroup.add(boxBounds(0.76, 1.68, 1.828, 1.840, 2.005, 2.035, mats.matteBlack, false, false));
  }

  // --- 1E. WIDE 104 cm POTTING COUNTERTOP PROPS RIGHT BESIDE SEEDLING RACKS (X=0.74..1.70, all castShadow = false!) ---
  // Oak Potting Tray + Soil Mound + Hand Trowel (X=0.76..1.16, Z=1.68..2.04)
  pottingGroup.add(boxBounds(0.76, 1.16, ctY1, ctY1 + 0.042, 1.68, 2.04, mats.naturalOak, false, true));
  pottingGroup.add(boxBounds(0.78, 1.14, ctY1 + 0.01, ctY1 + 0.036, 1.70, 2.02, localMats.pottingSoil, false, true));
  const soilMound = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 7), localMats.pottingSoil);
  soilMound.scale.set(1.15, 0.30, 0.95);
  soilMound.position.set(0.93, ctY1 + 0.036, 1.88);
  soilMound.castShadow = false;
  pottingGroup.add(soilMound);
  const trowelHandle = cyl(0.010, 0.012, 0.095, mats.naturalOak, 8, false, false);
  trowelHandle.rotation.z = Math.PI / 2 - 0.15;
  trowelHandle.position.set(1.06, ctY1 + 0.046, 1.78);
  const trowelBlade = boxBounds(0.96, 1.03, ctY1 + 0.036, ctY1 + 0.042, 1.76, 1.80, mats.brushedNickel, false, false);
  pottingGroup.add(trowelHandle, trowelBlade);

  // Freshly potted herb/seedling standing beside potting tray
  pottingGroup.add(buildTerracottaPot(1.26, ctY1, 1.98, 0.056, 0.112, localMats.terracotta, 'bush'));

  // Olive Watering Can + 3 Glass Propagation Jars on left half of potting bench (X=1.38..1.69)
  const canBody = cyl(0.066, 0.075, 0.175, mats.oliveMdf, 14, false, true);
  canBody.position.set(1.52, ctY1 + 0.088, 1.80);
  const canSpout = tubeBetween([1.46, ctY1 + 0.05, 1.80], [1.35, ctY1 + 0.21, 1.78], 0.0085, mats.oliveMdf, 8, false);
  const canRose = cyl(0.019, 0.009, 0.021, mats.brushedNickel, 10, false, false);
  canRose.rotation.z = Math.PI / 3;
  canRose.position.set(1.34, ctY1 + 0.22, 1.78);
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 8, 16, Math.PI * 1.15), mats.oliveMdf);
  canHandle.position.set(1.58, ctY1 + 0.11, 1.80);
  canHandle.rotation.z = -Math.PI * 0.55;
  canHandle.castShadow = false;
  pottingGroup.add(canBody, canSpout, canRose, canHandle);

  for (const j of [
    { x: 1.66, z: 2.01, r: 0.032, h: 0.125 },
    { x: 1.56, z: 2.06, r: 0.038, h: 0.145 },
    { x: 1.44, z: 2.03, r: 0.030, h: 0.115 },
  ]) {
    const water = cyl(j.r * 0.88, j.r * 0.88, j.h * 0.58, localMats.jarWater, 12, false, false);
    water.position.set(j.x, ctY1 + 0.005 + j.h * 0.29, j.z);
    const glass = cyl(j.r, j.r, j.h, localMats.jarGlass, 12, false, false);
    glass.position.set(j.x, ctY1 + j.h * 0.5, j.z);
    const cuttingStem = tubeBetween([j.x, ctY1 + 0.02, j.z], [j.x + 0.014, ctY1 + j.h + 0.062, j.z - 0.01], 0.003, localMats.sproutGreen, 6, false);
    const cuttingLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.023, 7, 5), localMats.leafDarkGreen);
    cuttingLeaf.scale.set(0.9, 0.35, 1.3);
    cuttingLeaf.position.set(j.x + 0.018, ctY1 + j.h + 0.066, j.z - 0.014);
    pottingGroup.add(water, glass, cuttingStem, cuttingLeaf);
  }

  root.add(pottingGroup);

  // =========================================================================
  // 2. HUSBAND'S DIY WORKBENCH & TOOL WALL (North wall Z=0.02..0.57, X=0.74..2.44 -> 170 cm!)
  //    Shortened cleanly on the West end so Grow-Light Rack #3 stands at X=0.04..0.69 (mirroring Rack #1)!
  //    - 170x55x88 cm IKEA BROR workbench (54 cm 3-drawer tool unit + 56 cm knee bay/stool + 52 cm cabinet/vise)
  //    - 2x IKEA SKÅDIS Pegboards (76x56 cm -> X=0.80..2.34, Y=1.20..1.76, above Y=1.10 sockets!)
  //    - 2x IKEA ENHET Wall Cabinets (56x32x75 cm) + center 56 cm open steel/oak frame (X=0.76..2.44, Y=1.82..2.57)
  //    Aligned 1:1 with P_4B task LED (X=0.78..2.42, Y=1.81, Z=0.18) & P_SKT_25/26/27/32!
  // =========================================================================
  const benchGroup = new THREE.Group();
  benchGroup.name = 'diy_workbench_zone';

  const brorTopY0 = 0.84;
  const brorTopY1 = 0.88;
  // Outer BROR steel end-legs (X=0.758 & X=2.422) + continuous front/rear steel apron rails
  for (const lx of [0.758, 2.422]) {
    benchGroup.add(boxBounds(lx - 0.018, lx + 0.018, 0.0, brorTopY0, 0.025, 0.060, mats.matteBlack, true, true));
    benchGroup.add(boxBounds(lx - 0.018, lx + 0.018, 0.0, brorTopY0, 0.530, 0.565, mats.matteBlack, true, true));
    benchGroup.add(boxBounds(lx - 0.015, lx + 0.015, 0.14, 0.17, 0.06, 0.53, mats.matteBlack, false, true));
    benchGroup.add(boxBounds(lx - 0.015, lx + 0.015, 0.805, brorTopY0, 0.06, 0.53, mats.matteBlack, false, true));
  }
  benchGroup.add(boxBounds(0.776, 2.404, 0.805, brorTopY0, 0.032, 0.055, mats.matteBlack, false, true));
  benchGroup.add(boxBounds(0.776, 2.404, 0.805, brorTopY0, 0.535, 0.558, mats.matteBlack, false, true));
  benchGroup.add(boxBounds(0.74, 2.44, brorTopY0, brorTopY1, 0.02, 0.57, mats.naturalOak, true, true));

  // --- West BROR Bench Module (X=0.78..1.32): Integrated 3-Drawer Tool Module (54 cm) ---
  benchGroup.add(boxBounds(0.78, 0.805, 0.14, 0.805, 0.05, 0.54, mats.matteBlack, true, true));
  benchGroup.add(boxBounds(1.295, 1.32, 0.14, 0.805, 0.05, 0.54, mats.matteBlack, true, true));
  benchGroup.add(boxBounds(0.805, 1.295, 0.14, 0.165, 0.05, 0.54, localMats.darkInterior, false, true));
  benchGroup.add(boxBounds(0.805, 1.295, 0.165, 0.805, 0.05, 0.07, localMats.darkInterior, false, true));

  benchGroup.add(boxBounds(0.79, 1.31, 0.17, 0.39, 0.535, 0.56, mats.oliveMdf, true, true));
  benchGroup.add(makePullHandle(0.22, 0.015, 0.022, 1.05, 0.33, 0.571));

  const toolDrawer2 = new THREE.Group();
  toolDrawer2.name = 'workshop_tool_drawer_2';
  toolDrawer2.add(boxBounds(0.79, 1.31, 0.405, 0.595, 0.535, 0.56, mats.oliveMdf, true, true));
  toolDrawer2.add(makePullHandle(0.22, 0.015, 0.022, 1.05, 0.54, 0.571));
  toolDrawer2.add(boxBounds(0.81, 1.29, 0.425, 0.445, 0.08, 0.535, localMats.darkInterior, false, true));
  toolDrawer2.add(boxBounds(0.81, 0.83, 0.445, 0.565, 0.08, 0.535, localMats.darkInterior, false, true));
  toolDrawer2.add(boxBounds(1.27, 1.29, 0.445, 0.565, 0.08, 0.535, localMats.darkInterior, false, true));
  toolDrawer2.add(boxBounds(0.86, 1.14, 0.445, 0.48, 0.22, 0.48, mats.matteBlack, false, false));
  for (let s = 0; s < 5; s++) {
    const sock = cyl(0.011, 0.011, 0.032, mats.brushedNickel, 8, false, false);
    sock.position.set(0.90 + s * 0.048, 0.496, 0.36);
    toolDrawer2.add(sock);
  }
  benchGroup.add(toolDrawer2);
  interactives.registerOpenable({
    id: 'workshop_tool_drawer_2',
    label: 'Szuflada warsztatowa BROR środkowa (klucze nasadowe)',
    type: 'slideZ',
    object: toolDrawer2,
    closedVal: 0,
    openVal: 0.34,
  });

  const toolDrawer1 = new THREE.Group();
  toolDrawer1.name = 'workshop_tool_drawer_1';
  toolDrawer1.add(boxBounds(0.79, 1.31, 0.61, 0.795, 0.535, 0.56, mats.oliveMdf, true, true));
  toolDrawer1.add(makePullHandle(0.22, 0.015, 0.022, 1.05, 0.74, 0.571));
  toolDrawer1.add(boxBounds(0.81, 1.29, 0.63, 0.65, 0.08, 0.535, localMats.darkInterior, false, true));
  toolDrawer1.add(boxBounds(0.81, 0.83, 0.65, 0.765, 0.08, 0.535, localMats.darkInterior, false, true));
  toolDrawer1.add(boxBounds(1.27, 1.29, 0.65, 0.765, 0.08, 0.535, localMats.darkInterior, false, true));
  for (let k = 0; k < 4; k++) {
    toolDrawer1.add(boxBounds(0.86 + k * 0.052, 0.875 + k * 0.052, 0.65, 0.665, 0.22, 0.46 - k * 0.02, mats.brushedNickel, false, false));
  }
  toolDrawer1.add(boxBounds(1.09, 1.25, 0.65, 0.688, 0.26, 0.46, localMats.toolGripRust, false, false));
  benchGroup.add(toolDrawer1);
  interactives.registerOpenable({
    id: 'workshop_tool_drawer_1',
    label: 'Szuflada warsztatowa BROR górna (imbusy i bity)',
    type: 'slideZ',
    object: toolDrawer1,
    closedVal: 0,
    openVal: 0.34,
  });

  // Solid floor support feet under inner drawer & cabinet modules (X=1.305 & X=1.895, Y=0..0.145)
  for (const fx of [1.305, 1.895]) {
    benchGroup.add(boxBounds(fx - 0.015, fx + 0.015, 0.0, 0.145, 0.055, 0.085, mats.matteBlack, false, true));
    benchGroup.add(boxBounds(fx - 0.015, fx + 0.015, 0.0, 0.145, 0.505, 0.535, mats.matteBlack, false, true));
  }

  // Center knee bay (X=1.32..1.88) holds workshop stool & clears P_SKT_27 (X=1.58, Y=0.30)!
  const stool = new THREE.Group();
  stool.position.set(1.60, 0, 0.45);
  const seat = cyl(0.17, 0.17, 0.036, mats.naturalOak, 18, true, true);
  seat.position.y = 0.60;
  stool.add(seat);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    stool.add(tubeBetween(
      [Math.cos(ang) * 0.105, 0.585, Math.sin(ang) * 0.105],
      [Math.cos(ang) * 0.17, 0.012, Math.sin(ang) * 0.17],
      0.010, mats.matteBlack, 8, false
    ));
    const footCap = cyl(0.012, 0.012, 0.012, localMats.rubberMat, 8, false, false);
    footCap.position.set(Math.cos(ang) * 0.17, 0.006, Math.sin(ang) * 0.17);
    stool.add(footCap);
  }
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.008, 8, 20), mats.matteBlack);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.21;
  footRing.castShadow = false;
  stool.add(footRing);
  benchGroup.add(stool);

  // --- East BROR Bench Cabinet (X=1.88..2.40, Z=0.05..0.55, Y=0.14..0.805) ---
  benchGroup.add(boxBounds(1.88, 1.905, 0.14, 0.805, 0.05, 0.54, mats.matteBlack, true, true));
  benchGroup.add(boxBounds(2.375, 2.40, 0.14, 0.805, 0.05, 0.54, mats.matteBlack, true, true));
  benchGroup.add(boxBounds(1.905, 2.375, 0.14, 0.165, 0.05, 0.54, localMats.darkInterior, false, true));
  benchGroup.add(boxBounds(1.905, 2.375, 0.46, 0.485, 0.07, 0.51, mats.naturalOak, false, true));
  benchGroup.add(boxBounds(1.905, 2.375, 0.165, 0.805, 0.05, 0.07, localMats.darkInterior, false, true));
  benchGroup.add(boxBounds(1.96, 2.30, 0.165, 0.39, 0.18, 0.45, mats.matteBlack, false, false));
  benchGroup.add(boxBounds(2.02, 2.26, 0.485, 0.59, 0.22, 0.41, localMats.toolGripRust, false, false));

  const benchCabPivot = new THREE.Group();
  benchCabPivot.position.set(2.39, 0.15, 0.55);
  benchCabPivot.add(boxBounds(-0.50, 0.0, 0.0, 0.65, -0.011, 0.011, mats.oliveMdf, true, true));
  benchCabPivot.add(makePullHandle(0.015, 0.15, 0.022, -0.46, 0.52, 0.021));
  benchGroup.add(benchCabPivot);
  interactives.registerOpenable({
    id: 'workshop_bench_cab_door',
    label: 'Szafka warsztatowa BROR (elektronarzędzia)',
    type: 'hingeY',
    object: benchCabPivot,
    closedVal: 0,
    openVal: Math.PI * 0.46,
  });

  // --- Cast-Iron Bench Vise on front-right corner of shortened BROR top (X=2.26, Z=0.52, Y=0.88..1.00) ---
  const vise = new THREE.Group();
  vise.position.set(2.26, brorTopY1, 0.52);
  vise.add(boxBounds(-0.075, 0.075, 0.0, 0.022, -0.065, 0.055, mats.stainlessDark, false, true));
  vise.add(boxBounds(-0.060, 0.060, 0.022, 0.120, -0.060, -0.014, mats.stainlessDark, false, true));
  vise.add(boxBounds(-0.060, 0.060, 0.022, 0.120, 0.022, 0.062, mats.stainlessDark, false, true));
  vise.add(boxBounds(-0.060, 0.060, 0.095, 0.121, -0.016, -0.008, mats.brushedNickel, false, false));
  vise.add(boxBounds(-0.060, 0.060, 0.095, 0.121, 0.016, 0.024, mats.brushedNickel, false, false));
  const viseScrew = cyl(0.013, 0.013, 0.13, mats.brushedNickel, 10, false, false);
  viseScrew.rotation.x = Math.PI / 2;
  viseScrew.position.set(0, 0.052, 0.052);
  const viseBar = cyl(0.0055, 0.0055, 0.17, mats.brushedNickel, 8, false, false);
  viseBar.rotation.z = Math.PI / 2;
  viseBar.position.set(0, 0.052, 0.11);
  vise.add(viseScrew, viseBar);
  benchGroup.add(vise);

  // Workbench desktop props (castShadow = false)
  benchGroup.add(boxBounds(0.84, 1.16, brorTopY1, brorTopY1 + 0.024, 0.14, 0.34, mats.mediumSmokedOak, false, true));
  benchGroup.add(boxBounds(0.86, 1.14, brorTopY1 + 0.018, brorTopY1 + 0.027, 0.16, 0.32, localMats.rubberMat, false, false));
  const tapeBody = cyl(0.035, 0.035, 0.026, localMats.toolYellow, 12, false, false);
  tapeBody.rotation.x = Math.PI / 2;
  tapeBody.position.set(1.28, brorTopY1 + 0.035, 0.24);
  benchGroup.add(tapeBody);

  // --- 2x IKEA SKÅDIS Perforated Pegboards (76x56 cm each -> X=0.80..2.34, Y=1.20..1.76) ---
  // Mounted at Y=1.20 so Y=1.10 sockets P_SKT_25 (X=1.12), P_SKT_26 (X=1.98) & P_SKT_32 2xRJ45 (X=2.38) stay 100% clear!
  const pegY0 = 1.20;
  for (let p = 0; p < 2; p++) {
    const px0 = 0.80 + p * 0.78;
    benchGroup.add(boxBounds(px0, px0 + 0.76, pegY0, pegY0 + 0.56, 0.014, 0.030, localMats.skadisBoard, false, true));
    benchGroup.add(boxBounds(px0 + 0.02, px0 + 0.74, pegY0 + 0.52, pegY0 + 0.55, 0.002, 0.014, mats.matteBlack, false, false));
  }

  // SKÅDIS Tools (all castShadow = false, aligned on X=0.80..2.34, Y=1.20..1.76):
  // 1) Set of 5 graduated chrome wrenches on Panel 1 (X=0.88..1.20)
  for (let i = 0; i < 5; i++) {
    const wx = 0.90 + i * 0.068;
    const wLen = 0.22 - i * 0.022;
    const wyTop = pegY0 + 0.47 - i * 0.012;
    benchGroup.add(boxBounds(wx - 0.008, wx + 0.008, wyTop - wLen, wyTop, 0.036, 0.045, mats.brushedNickel, false, false));
    const headTop = cyl(0.017 - i * 0.0014, 0.017 - i * 0.0014, 0.009, mats.brushedNickel, 10, false, false);
    headTop.rotation.x = Math.PI / 2;
    headTop.position.set(wx, wyTop, 0.040);
    const headBot = cyl(0.015 - i * 0.0014, 0.015 - i * 0.0014, 0.009, mats.brushedNickel, 10, false, false);
    headBot.rotation.x = Math.PI / 2;
    headBot.position.set(wx, wyTop - wLen, 0.040);
    benchGroup.add(headTop, headBot);
  }
  // 2) 4 Screwdrivers + Hammer on Panel 1 right (X=1.22..1.52)
  benchGroup.add(boxBounds(1.24, 1.52, pegY0 + 0.25, pegY0 + 0.268, 0.031, 0.056, mats.matteBlack, false, false));
  for (let i = 0; i < 4; i++) {
    const sx = 1.27 + i * 0.068;
    const handle = cyl(0.012, 0.010, 0.088, i % 2 === 0 ? localMats.toolGripRust : mats.oliveMdf, 8, false, false);
    handle.position.set(sx, pegY0 + 0.30, 0.045);
    const shaft = cyl(0.0034, 0.0034, 0.13 - i * 0.010, mats.brushedNickel, 6, false, false);
    shaft.position.set(sx, pegY0 + 0.19, 0.045);
    benchGroup.add(handle, shaft);
  }
  // 3) Spirit level 55 cm + Hammer/Mallet + Cordless Drill + 3 containers on Panel 2 (X=1.58..2.34)
  benchGroup.add(boxBounds(1.66, 2.24, pegY0 + 0.45, pegY0 + 0.495, 0.035, 0.054, mats.oliveMdf, false, false));
  benchGroup.add(boxBounds(1.92, 1.98, pegY0 + 0.462, pegY0 + 0.484, 0.052, 0.058, localMats.sproutGreen, false, false));
  const hammerHandle = cyl(0.011, 0.013, 0.25, mats.naturalOak, 8, false, false);
  hammerHandle.position.set(1.68, pegY0 + 0.22, 0.046);
  benchGroup.add(hammerHandle);
  benchGroup.add(boxBounds(1.62, 1.74, pegY0 + 0.33, pegY0 + 0.368, 0.033, 0.060, mats.stainlessDark, false, false));
  const malletHandle = cyl(0.011, 0.013, 0.24, mats.naturalOak, 8, false, false);
  malletHandle.position.set(1.82, pegY0 + 0.21, 0.046);
  const malletHead = cyl(0.026, 0.026, 0.095, localMats.rubberMat, 10, false, false);
  malletHead.rotation.z = Math.PI / 2;
  malletHead.position.set(1.82, pegY0 + 0.33, 0.048);
  benchGroup.add(malletHandle, malletHead);
  // Cordless Drill
  benchGroup.add(boxBounds(1.98, 2.16, pegY0 + 0.30, pegY0 + 0.36, 0.036, 0.094, mats.oliveMdf, false, false));
  const chuck = cyl(0.017, 0.020, 0.052, mats.matteBlack, 10, false, false);
  chuck.rotation.z = Math.PI / 2;
  chuck.position.set(1.95, pegY0 + 0.33, 0.065);
  benchGroup.add(chuck);
  benchGroup.add(boxBounds(2.07, 2.12, pegY0 + 0.19, pegY0 + 0.30, 0.045, 0.084, mats.matteBlack, false, false));
  benchGroup.add(boxBounds(2.04, 2.15, pegY0 + 0.14, pegY0 + 0.19, 0.036, 0.094, localMats.toolGripRust, false, false));
  // 3 SKÅDIS snap-on containers along lower right rail
  for (let b = 0; b < 3; b++) {
    const bx = 1.72 + b * 0.195;
    benchGroup.add(boxBounds(bx, bx + 0.155, pegY0 + 0.03, pegY0 + 0.115, 0.031, 0.118, b === 1 ? mats.sageMdf : mats.greigeMdf, false, true));
  }

  // --- Upper Wall Cabinets above shortened DIY bench: 2x ENHET 56x32x75 + Center 56 cm Open Frame ---
  //     Span X = 0.76..2.44 (168 cm), Z = 0.00..0.32, Y = 1.82..2.57 (live P_4B LED at X=0.78..2.42, Y=1.81, Z=0.18!)
  const cabY0 = 1.82;
  const cabY1 = 2.57;

  // Left ENHET 56x32x75 cm Cabinet (X=0.76..1.32)
  benchGroup.add(boxBounds(0.76, 1.32, cabY0, cabY0 + 0.025, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(0.76, 1.32, cabY1 - 0.025, cabY1, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(0.76, 0.782, cabY0 + 0.025, cabY1 - 0.025, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(1.298, 1.32, cabY0 + 0.025, cabY1 - 0.025, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(0.782, 1.298, cabY0 + 0.025, cabY1 - 0.025, 0.00, 0.02, localMats.warmInterior, false, true));
  benchGroup.add(boxBounds(0.782, 1.298, cabY0 + 0.36, cabY0 + 0.38, 0.02, 0.28, localMats.warmInterior, false, true));

  const upperCabLPivot = new THREE.Group();
  upperCabLPivot.position.set(0.765, cabY0 + 0.005, 0.312);
  upperCabLPivot.add(boxBounds(0.0, 0.55, 0.0, 0.74, -0.011, 0.011, mats.oliveMdf, true, true));
  upperCabLPivot.add(makePullHandle(0.015, 0.14, 0.022, 0.505, 0.12, 0.021));
  benchGroup.add(upperCabLPivot);
  interactives.registerOpenable({
    id: 'workshop_upper_cab_l',
    label: 'Szafka ścienna ENHET 56×32×75 (L)',
    type: 'hingeY',
    object: upperCabLPivot,
    closedVal: 0,
    openVal: -Math.PI * 0.52,
  });

  // Center ENHET Open Steel Frame (56x32x75 cm, X=1.32..1.88, Y=1.82..2.57)
  for (const fx of [1.33, 1.87]) {
    for (const fz of [0.02, 0.305]) {
      benchGroup.add(boxBounds(fx - 0.010, fx + 0.010, cabY0, cabY1, fz - 0.010, fz + 0.010, mats.matteBlack, false, true));
    }
  }
  benchGroup.add(boxBounds(1.33, 1.87, cabY0, cabY0 + 0.022, 0.01, 0.315, mats.naturalOak, true, true));
  benchGroup.add(boxBounds(1.33, 1.87, cabY0 + 0.37, cabY0 + 0.392, 0.01, 0.315, mats.naturalOak, false, true));
  benchGroup.add(boxBounds(1.33, 1.87, cabY1 - 0.022, cabY1, 0.01, 0.315, mats.naturalOak, false, true));
  benchGroup.add(boxBounds(1.38, 1.82, cabY0 + 0.022, cabY0 + 0.20, 0.05, 0.28, mats.greigeMdf, false, true));
  benchGroup.add(boxBounds(1.40, 1.80, cabY0 + 0.392, cabY0 + 0.56, 0.06, 0.27, mats.sageMdf, false, true));

  // Right ENHET 56x32x75 cm Cabinet (X=1.88..2.44)
  benchGroup.add(boxBounds(1.88, 2.44, cabY0, cabY0 + 0.025, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(1.88, 2.44, cabY1 - 0.025, cabY1, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(1.88, 1.902, cabY0 + 0.025, cabY1 - 0.025, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(2.418, 2.44, cabY0 + 0.025, cabY1 - 0.025, 0.00, 0.305, mats.sageMdf, true, true));
  benchGroup.add(boxBounds(1.902, 2.418, cabY0 + 0.025, cabY1 - 0.025, 0.00, 0.02, localMats.warmInterior, false, true));
  benchGroup.add(boxBounds(1.902, 2.418, cabY0 + 0.36, cabY0 + 0.38, 0.02, 0.28, localMats.warmInterior, false, true));

  const upperCabRPivot = new THREE.Group();
  upperCabRPivot.position.set(2.435, cabY0 + 0.005, 0.312);
  upperCabRPivot.add(boxBounds(-0.55, 0.0, 0.0, 0.74, -0.011, 0.011, mats.oliveMdf, true, true));
  upperCabRPivot.add(makePullHandle(0.015, 0.14, 0.022, -0.505, 0.12, 0.021));
  benchGroup.add(upperCabRPivot);
  interactives.registerOpenable({
    id: 'workshop_upper_cab_r',
    label: 'Szafka ścienna ENHET 56×32×75 (P)',
    type: 'hingeY',
    object: upperCabRPivot,
    closedVal: 0,
    openVal: Math.PI * 0.52,
  });

  // Slim matte-black housing channel for live P_4B task LED (X=0.78..2.42, Y=1.812..1.822, Z=0.18)
  benchGroup.add(boxBounds(0.775, 2.425, 1.812, 1.822, 0.165, 0.195, mats.matteBlack, false, false));

  root.add(benchGroup);

  // =========================================================================
  // 3. NETWORK RACK 12U & FIBER HUB (Schowek pod schodami, East spine wall X=6.53, facing West -X)
  //    Off-the-shelf: Lanberg WF01-6412-10B (60x45x64.5 cm) — unified NVR kit (#87, rotated #164)
  //    Bounds: X = 6.08..6.53 (45 cm deep flush on East stair spine wall X=6.53; smoked-glass front
  //                           at X=6.08 facing WEST straight at the open Workshop portal Z=1.72..2.62,
  //                           leaving 53 cm alcove + 25 cm portal = 78 cm direct front standing room!),
  //            Z = 1.87..2.47 (60 cm wide centered on portal, 21 cm clear to South wall Z=2.68),
  //            Y = 1.25..1.895 (50+ cm clear headroom under Steps 15..17 underside Y=2.40..2.92 m!)
  //    Aligned 1:1 with P_SKT_30 (UPS power H=112, X=6.522, Z=2.17) & P_SKT_31 (FTTH H=148, X=6.522, Z=2.32)!
  // =========================================================================
  const rackGroup = new THREE.Group();
  rackGroup.name = 'network_rack_12u_under_stairs';

  const rx0 = 6.08;  // Front smoked-glass door face (facing West -X straight into Workshop portal!)
  const rx1 = 6.53;  // Back plate flush against stair spine wall X=6.53 (45 cm deep)
  const rz0 = 1.87;  // North side
  const rz1 = 2.47;  // South side (60 cm wide, 21 cm clear to South wall Z=2.68)
  const ry0 = 1.25;
  const ry1 = 1.895; // 64.5 cm tall (Lanberg WF01-6412-10B)
  const wallT = 0.020;

  // Matte-black steel enclosure (back East, top, bottom, North & South sides)
  rackGroup.add(boxBounds(rx1 - wallT, rx1, ry0, ry1, rz0, rz1, localMats.rackBody, true, true));     // Back plate (E)
  rackGroup.add(boxBounds(rx0, rx1, ry1 - wallT, ry1, rz0, rz1, localMats.rackBody, true, true));     // Top plate
  rackGroup.add(boxBounds(rx0, rx1, ry0, ry0 + wallT, rz0, rz1, localMats.rackBody, true, true));     // Bottom plate
  rackGroup.add(boxBounds(rx0, rx1, ry0, ry1, rz0, rz0 + wallT, localMats.rackBody, true, true));     // North side
  rackGroup.add(boxBounds(rx0, rx1, ry0, ry1, rz1 - wallT, rz1, localMats.rackBody, true, true));     // South side

  // Side cooling louver slots on North & South faces
  for (let i = 0; i < 6; i++) {
    const ly = ry0 + 0.13 + i * 0.022;
    rackGroup.add(boxBounds(rx0 + 0.10, rx1 - 0.12, ly, ly + 0.008, rz0 - 0.002, rz0 + 0.002, mats.stainlessDark, false, false));
    rackGroup.add(boxBounds(rx0 + 0.10, rx1 - 0.12, ly, ly + 0.008, rz1 - 0.002, rz1 + 0.002, mats.stainlessDark, false, false));
  }

  // Internal 19" vertical brushed-steel mounting rails near front face (X = rx0 + 0.075..0.095)
  const railX0 = rx0 + 0.075;
  const railX1 = rx0 + 0.095;
  rackGroup.add(boxBounds(railX0, railX1, ry0 + 0.022, ry1 - 0.022, rz0 + 0.035, rz0 + 0.055, mats.brushedNickel, false, false));
  rackGroup.add(boxBounds(railX0, railX1, ry0 + 0.022, ry1 - 0.022, rz1 - 0.055, rz1 - 0.035, mats.brushedNickel, false, false));

  const frontX = rx0 + 0.065; // Front equipment faceplate plane (facing -X)

  // 1) 2x 1U Lanberg PPSA-1024-B 24-Port Cat6A Patch Panels (matching BOM CSV4: Y=1.780..1.832 & Y=1.724..1.774)
  for (const [py0, py1] of [[1.780, 1.832], [1.724, 1.774]]) {
    rackGroup.add(boxBounds(frontX, frontX + 0.18, py0, py1, rz0 + 0.04, rz1 - 0.04, mats.matteBlack, false, true));
    const portY0 = (py0 + py1) * 0.5 - 0.010;
    const portY1 = (py0 + py1) * 0.5 + 0.010;
    for (let p = 0; p < 12; p++) {
      const pz = rz0 + 0.095 + p * 0.037;
      rackGroup.add(boxBounds(frontX - 0.007, frontX + 0.001, portY0, portY1, pz - 0.008, pz + 0.008, localMats.rackFaceSilver, false, false));
    }
  }

  // 2) Slim Brush Cable Manager (Y = 1.698..1.718)
  rackGroup.add(boxBounds(frontX, frontX + 0.05, 1.698, 1.718, rz0 + 0.04, rz1 - 0.04, localMats.rackBody, false, false));

  // 3) 1U Ubiquiti UniFi USW-Pro-24-PoE (400W PoE+/PoE++ + cyan 1.3" LCM + 2x 10G SFP+, Y = 1.638..1.694)
  rackGroup.add(boxBounds(frontX, frontX + 0.285, 1.638, 1.694, rz0 + 0.04, rz1 - 0.04, localMats.rackFaceSilver, false, true));
  // Left (North) 1.3" cyan touchscreen LCM
  rackGroup.add(boxBounds(frontX - 0.007, frontX + 0.001, 1.653, 1.679, rz0 + 0.062, rz0 + 0.102, localMats.ledCyan, false, false));
  // 10 visible PoE+ activity LEDs & RJ45 ports
  for (let p = 0; p < 10; p++) {
    const pz = rz0 + 0.140 + p * 0.033;
    const ledMat = p % 3 === 0 ? localMats.ledAmber : localMats.ledGreen;
    rackGroup.add(boxBounds(frontX - 0.007, frontX + 0.001, 1.670, 1.680, pz - 0.005, pz + 0.005, ledMat, false, false));
    rackGroup.add(boxBounds(frontX - 0.006, frontX + 0.001, 1.652, 1.664, pz - 0.007, pz + 0.007, mats.matteBlack, false, false));
  }
  // 2x 10G SFP+ fiber uplink cages on South edge of USW-Pro-24-PoE
  for (let s = 0; s < 2; s++) {
    const sz = rz1 - 0.105 + s * 0.026;
    rackGroup.add(boxBounds(frontX - 0.006, frontX + 0.001, 1.653, 1.678, sz - 0.008, sz + 0.008, mats.matteBlack, false, false));
  }
  // Neat short blue Cat6A patch loops connecting Patch Panels -> USW-Pro-24-PoE
  for (let p = 0; p < 6; p++) {
    const pz = rz0 + 0.148 + p * 0.058;
    const startY = p % 2 === 0 ? 1.806 : 1.749;
    const patchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(frontX - 0.003, startY, pz),
      new THREE.Vector3(frontX - 0.034, (startY + 1.660) * 0.5 + 0.015, pz + 0.006),
      new THREE.Vector3(frontX - 0.032, (startY + 1.660) * 0.5 - 0.015, pz + 0.005),
      new THREE.Vector3(frontX - 0.003, 1.660, pz),
    ]);
    const patchMesh = new THREE.Mesh(new THREE.TubeGeometry(patchCurve, 10, 0.0032, 6, false), localMats.patchBlue);
    patchMesh.castShadow = false;
    rackGroup.add(patchMesh);
  }

  // 4) 1U Ventilated Shelf (Y = 1.545..1.565) holding Fiber ONT + Ubiquiti UniFi Cloud Gateway Max (UCG-Max NVR)
  rackGroup.add(boxBounds(frontX + 0.005, rx1 - 0.05, 1.545, 1.565, rz0 + 0.04, rz1 - 0.04, localMats.rackBody, false, true));
  // Fiber ONT (North side of shelf)
  rackGroup.add(boxBounds(frontX + 0.015, frontX + 0.19, 1.565, 1.612, rz0 + 0.08, rz0 + 0.25, mats.whiteMdf, false, true));
  rackGroup.add(boxBounds(frontX + 0.009, frontX + 0.015, 1.584, 1.594, rz0 + 0.11, rz0 + 0.125, localMats.ledGreen, false, false));
  rackGroup.add(boxBounds(frontX + 0.009, frontX + 0.015, 1.584, 1.594, rz0 + 0.14, rz0 + 0.155, localMats.ledGreen, false, false));
  // Yellow SC/APC single-mode fiber patch loop connected directly from inner backplate P_SKT_31 (6.509, 1.59, 2.02) into ONT!
  const fiberCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6.509, 1.590, 2.020),
    new THREE.Vector3(frontX + 0.24, 1.586, 1.985),
    new THREE.Vector3(frontX + 0.12, 1.585, 1.965),
    new THREE.Vector3(frontX + 0.025, 1.588, rz0 + 0.12),
  ]);
  const fiberMesh = new THREE.Mesh(new THREE.TubeGeometry(fiberCurve, 12, 0.0028, 6, false), localMats.fiberYellow);
  fiberMesh.castShadow = false;
  rackGroup.add(fiberMesh);
  // Ubiquiti UniFi Cloud Gateway Max (UCG-Max 1-2 TB NVMe NVR, South side of shelf)
  rackGroup.add(boxBounds(frontX + 0.015, frontX + 0.145, 1.565, 1.600, rz0 + 0.34, rz0 + 0.485, mats.whiteMdf, false, true));
  rackGroup.add(boxBounds(frontX + 0.009, frontX + 0.015, 1.576, 1.592, rz0 + 0.37, rz0 + 0.41, localMats.ledCyan, false, false));

  // 5) Bottom Floor of 12U RACK (Y = 1.272..1.515): CyberPower VP700ELCD Tower UPS + rear PDU seated flush on Y=1.272!
  rackGroup.add(boxBounds(frontX + 0.015, frontX + 0.245, 1.272, 1.515, rz0 + 0.10, rz0 + 0.21, mats.matteBlack, false, true));
  rackGroup.add(boxBounds(frontX + 0.009, frontX + 0.015, 1.445, 1.485, rz0 + 0.13, rz0 + 0.18, localMats.ledCyan, false, false));
  rackGroup.add(boxBounds(frontX + 0.010, frontX + 0.015, 1.415, 1.428, rz0 + 0.148, rz0 + 0.162, localMats.ledGreen, false, false));
  // Rear 19" 1U power strip PDU seated cleanly on RACK bottom plate (Y=1.272..1.322, 0 mm float!)
  rackGroup.add(boxBounds(rx1 - 0.11, rx1 - 0.04, 1.272, 1.322, rz0 + 0.26, rz1 - 0.06, mats.stainlessDark, false, false));

  // Interactive Smoked-Glass Front Door (hinged South at X=6.09, Z=2.46, swings outward West -X -> +angle!)
  const rackDoorPivot = new THREE.Group();
  rackDoorPivot.position.set(rx0 + 0.01, ry0 + 0.01, rz1 - 0.01);
  const rdH = (ry1 - ry0) - 0.02; // 0.625 m
  const rdW = (rz1 - rz0) - 0.02; // 0.58 m
  const fr = 0.044;
  rackDoorPivot.add(boxBounds(-0.012, 0.010, 0, fr, -rdW, 0, localMats.rackBody, true, true));
  rackDoorPivot.add(boxBounds(-0.012, 0.010, rdH - fr, rdH, -rdW, 0, localMats.rackBody, true, true));
  rackDoorPivot.add(boxBounds(-0.012, 0.010, fr, rdH - fr, -rdW, -rdW + fr, localMats.rackBody, true, true));
  rackDoorPivot.add(boxBounds(-0.012, 0.010, fr, rdH - fr, -fr, 0, localMats.rackBody, true, true));
  rackDoorPivot.add(boxBounds(-0.004, 0.002, fr, rdH - fr, -rdW + fr, -fr, localMats.rackSmokedGlass, false, false));
  const rackLock = cyl(0.012, 0.012, 0.022, mats.brushedNickel, 10, false, false);
  rackLock.rotation.z = Math.PI / 2;
  rackLock.position.set(-0.016, rdH * 0.5, -rdW + 0.022);
  rackDoorPivot.add(rackLock);
  rackGroup.add(rackDoorPivot);

  interactives.registerOpenable({
    id: 'workshop_rack_door',
    label: 'Szafa sieciowa Lanberg RACK 12U pod schodami (drzwi szklane)',
    type: 'hingeY',
    object: rackDoorPivot,
    closedVal: 0,
    openVal: Math.PI * 0.52,
  });

  // Clean White Vertical Cable Raceway rising along East spine wall (X=6.48..6.53, Z=2.13..2.21)
  // cleanly to Step 16 underside (Y=2.74 m) + lower power drop duct down to P_SKT_30 (H=112 cm)
  rackGroup.add(boxBounds(rx1 - 0.05, rx1, ry1, 2.74, 2.13, 2.21, localMats.conduitWhite, false, true));
  rackGroup.add(boxBounds(rx1 - 0.036, rx1, 1.16, ry0, 2.15, 2.19, localMats.conduitWhite, false, true));

  root.add(rackGroup);

  // =========================================================================
  // 4. HUSBAND'S BIKE STORAGE & REPAIR ZONE (East Half)
  //    4A) NE Oak-Slat Wall (Y=0.44..2.24, clearing P_SKT_33 at Y=0.30, Z=1.25!)
  //        + 2x Steadyrack Classic Wall Racks + Spare Wheel + Pump
  //    4B) SE Park Tool PCS-9.3 Repair Stand + 3D Gravel Bike
  // =========================================================================
  const bikeZone = new THREE.Group();
  bikeZone.name = 'bike_zone';

  function buildBikeWheel(radius = 0.305) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.020, 10, 28), localMats.bikeTire);
    tire.castShadow = false;
    const tanWall = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.016, 0.009, 8, 28), localMats.bikeTanWall);
    tanWall.castShadow = false;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.028, 0.008, 8, 28), mats.matteBlack);
    rim.castShadow = false;
    const hub = cyl(0.018, 0.018, 0.068, mats.matteBlack, 10, false, false);
    hub.rotation.x = Math.PI / 2;
    const rotor = cyl(0.072, 0.072, 0.004, mats.brushedNickel, 14, false, false);
    rotor.rotation.x = Math.PI / 2;
    rotor.position.z = 0.026;
    wg.add(tire, tanWall, rim, hub, rotor);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const spk = cyl(0.0018, 0.0018, (radius - 0.032) * 2, mats.brushedNickel, 4, false, false);
      spk.rotation.z = ang;
      wg.add(spk);
    }
    return wg;
  }

  // --- 4A. North-East Oak-Slat Wall + 2x Steadyrack Classic (Y=0.44..2.24 clears P_SKT_33 at Y=0.30!) ---
  bikeZone.add(boxBounds(5.284, 5.30, 0.44, 2.24, 0.08, 1.62, localMats.rubberMat, false, true));
  for (let i = 0; i < 14; i++) {
    const sz0 = 0.095 + i * 0.108;
    bikeZone.add(boxBounds(5.258, 5.286, 0.44, 2.24, sz0, sz0 + 0.068, mats.naturalOak, false, true));
  }

  // Upper Cycling Gear Shelf (X=5.02..5.28, Z=0.10..1.60, Y=2.00)
  bikeZone.add(boxBounds(5.02, 5.28, 2.00, 2.03, 0.10, 1.60, mats.naturalOak, true, true));
  for (const bz of [0.26, 0.85, 1.44]) {
    bikeZone.add(boxBounds(5.05, 5.26, 1.982, 2.00, bz - 0.012, bz + 0.012, mats.matteBlack, false, false));
  }
  const helmetShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.sageMdf
  );
  helmetShell.scale.set(0.88, 0.86, 1.18);
  helmetShell.position.set(5.14, 2.045, 0.45);
  helmetShell.castShadow = false;
  const helmetRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 8, 18), mats.matteBlack);
  helmetRim.rotation.x = Math.PI / 2;
  helmetRim.scale.set(0.88, 1.16, 1);
  helmetRim.position.set(5.14, 2.045, 0.45);
  helmetRim.castShadow = false;
  bikeZone.add(helmetShell, helmetRim);
  bikeZone.add(boxBounds(5.05, 5.24, 2.03, 2.19, 0.72, 1.06, mats.greigeMdf, false, true));
  const lube1 = cyl(0.028, 0.028, 0.16, mats.oliveMdf, 10, false, false);
  lube1.position.set(5.14, 2.11, 1.24);
  const lube2 = cyl(0.032, 0.032, 0.19, mats.ceramicWhite, 10, false, false);
  lube2.position.set(5.14, 2.125, 1.36);
  bikeZone.add(lube1, lube2);

  // Two Steadyrack Classic Vertical Swivel Racks (Z=0.52 & Z=1.12)
  for (const srz of [0.52, 1.12]) {
    bikeZone.add(boxBounds(5.225, 5.26, 1.18, 1.88, srz - 0.032, srz + 0.032, mats.matteBlack, false, true));
    bikeZone.add(boxBounds(5.24, 5.26, 0.46, 0.70, srz - 0.045, srz + 0.045, localMats.rubberMat, false, true));
    bikeZone.add(tubeBetween([5.23, 1.82, srz - 0.025], [5.07, 1.66, srz - 0.042], 0.009, mats.matteBlack, 8, false));
    bikeZone.add(tubeBetween([5.23, 1.82, srz + 0.025], [5.07, 1.66, srz + 0.042], 0.009, mats.matteBlack, 8, false));
    bikeZone.add(tubeBetween([5.07, 1.66, srz - 0.042], [5.14, 1.24, srz - 0.032], 0.009, mats.matteBlack, 8, false));
    bikeZone.add(tubeBetween([5.07, 1.66, srz + 0.042], [5.14, 1.24, srz + 0.032], 0.009, mats.matteBlack, 8, false));
    bikeZone.add(boxBounds(5.06, 5.10, 1.64, 1.68, srz - 0.045, srz + 0.045, localMats.toolGripRust, false, false));
  }

  const spareWheel = buildBikeWheel(0.305);
  spareWheel.rotation.y = Math.PI / 2;
  spareWheel.position.set(5.15, 1.45, 0.52);
  bikeZone.add(spareWheel);

  // Rubber Drip Mat + Floor-Standing High-Pressure Bicycle Pump (X=5.08, Z=1.48)
  bikeZone.add(boxBounds(4.96, 5.26, 0.0, 0.008, 0.14, 1.58, localMats.rubberMat, false, true));
  const pumpBase = boxBounds(5.00, 5.16, 0.008, 0.028, 1.40, 1.56, mats.matteBlack, false, true);
  const pumpBarrel = cyl(0.019, 0.019, 0.58, mats.oliveMdf, 12, false, true);
  pumpBarrel.position.set(5.08, 0.315, 1.48);
  const pumpShaft = cyl(0.007, 0.007, 0.10, mats.brushedNickel, 8, false, false);
  pumpShaft.position.set(5.08, 0.63, 1.48);
  const pumpHandle = cyl(0.015, 0.015, 0.22, mats.naturalOak, 10, false, false);
  pumpHandle.rotation.x = Math.PI / 2;
  pumpHandle.position.set(5.08, 0.675, 1.48);
  const pumpGauge = cyl(0.032, 0.032, 0.016, mats.ceramicWhite, 12, false, false);
  pumpGauge.position.set(5.04, 0.042, 1.48);
  bikeZone.add(pumpBase, pumpBarrel, pumpShaft, pumpHandle, pumpGauge);

  // --- 4B. South-East Park Tool PCS-9.3 Folding Mechanic Repair Stand + 3D Gravel Bicycle ---
  //     Strictly inside X = 3.64..5.22, Z = 2.70..3.20 (clears door_under_stairs Z<=2.62 & door_oos_p_nw X<=3.45!)
  const standX = 4.44;
  const standZ = 3.04;

  const legEnds = [
    [standX - 0.30, 0.018, standZ - 0.24],
    [standX + 0.30, 0.018, standZ - 0.24],
    [standX, 0.018, standZ + 0.14],
  ];
  for (const le of legEnds) {
    bikeZone.add(tubeBetween([standX, 0.24, standZ], le, 0.015, mats.matteBlack, 8, true));
    const foot = cyl(0.018, 0.020, 0.018, localMats.rubberMat, 8, false, false);
    foot.position.set(le[0], 0.009, le[2]);
    bikeZone.add(foot);
  }
  const mastLower = cyl(0.022, 0.022, 0.80, mats.matteBlack, 12, true, true);
  mastLower.position.set(standX, 0.56, standZ);
  const mastUpper = cyl(0.017, 0.017, 0.42, mats.stainlessDark, 12, false, true);
  mastUpper.position.set(standX, 1.14, standZ);
  const collar = cyl(0.028, 0.028, 0.048, localMats.parkBlue, 12, false, false);
  collar.position.set(standX, 0.96, standZ);
  bikeZone.add(boxBounds(standX - 0.08, standX + 0.08, 0.88, 0.905, standZ - 0.11, standZ - 0.02, mats.matteBlack, false, true));
  bikeZone.add(tubeBetween([standX, 1.24, standZ], [standX, 1.00, 2.88], 0.015, mats.matteBlack, 10, false));
  bikeZone.add(boxBounds(standX - 0.045, standX + 0.045, 0.975, 1.025, 2.855, 2.905, localMats.parkBlue, false, false));
  bikeZone.add(mastLower, mastUpper, collar);

  // --- Sculptural 3D Gravel/Road Bicycle clamped on Park Tool PCS-9.3 Stand ---
  const bike = new THREE.Group();
  bike.name = 'gravel_bicycle_3d';
  const bz = 2.88;
  const wheelY = 0.58;
  const frontHub = [3.96, wheelY, bz];
  const rearHub = [4.92, wheelY, bz];
  const bb = [4.48, 0.53, bz];
  const seatCluster = [4.62, 0.99, bz];
  const headTop = [4.13, 1.01, bz];
  const headBot = [4.10, 0.88, bz];

  const frontWheel = buildBikeWheel(0.305);
  frontWheel.position.set(...frontHub);
  const rearWheel = buildBikeWheel(0.305);
  rearWheel.position.set(...rearHub);
  bike.add(frontWheel, rearWheel);

  const cassette = cyl(0.056, 0.032, 0.028, mats.brushedNickel, 12, false, false);
  cassette.rotation.x = Math.PI / 2;
  cassette.position.set(rearHub[0], rearHub[1], bz - 0.024);
  bike.add(cassette);

  const fm = localMats.bikeFrame;
  bike.add(tubeBetween(headTop, seatCluster, 0.016, fm, 10, true));
  bike.add(tubeBetween(headBot, bb, 0.020, fm, 10, true));
  bike.add(tubeBetween(bb, seatCluster, 0.016, fm, 10, true));
  bike.add(tubeBetween(headBot, headTop, 0.021, fm, 10, false));
  for (const s of [-1, 1]) {
    bike.add(tubeBetween([bb[0], bb[1], bz + s * 0.022], [rearHub[0], rearHub[1], bz + s * 0.040], 0.009, fm, 8, false));
    bike.add(tubeBetween([seatCluster[0], seatCluster[1] - 0.02, bz + s * 0.012], [rearHub[0], rearHub[1], bz + s * 0.040], 0.008, fm, 8, false));
    bike.add(tubeBetween([headBot[0], headBot[1], bz + s * 0.018], [frontHub[0], frontHub[1], bz + s * 0.038], 0.011, fm, 8, false));
  }

  const bidon = cyl(0.034, 0.034, 0.16, mats.ceramicWhite, 10, false, false);
  bidon.position.set(4.35, 0.74, bz);
  bidon.rotation.z = -0.82;
  bike.add(bidon);

  const seatTop = [4.67, 1.15, bz];
  bike.add(tubeBetween(seatCluster, seatTop, 0.013, mats.matteBlack, 8, false));
  bike.add(boxBounds(seatTop[0] - 0.10, seatTop[0] + 0.13, seatTop[1], seatTop[1] + 0.034, bz - 0.068, bz + 0.068, localMats.bikeCork, false, true));

  const stemTop = [4.15, 1.08, bz];
  const barCenter = [4.06, 1.095, bz];
  bike.add(tubeBetween(headTop, stemTop, 0.014, mats.matteBlack, 8, false));
  bike.add(tubeBetween(stemTop, barCenter, 0.013, mats.matteBlack, 8, false));
  bike.add(tubeBetween([barCenter[0], barCenter[1], bz - 0.19], [barCenter[0], barCenter[1], bz + 0.19], 0.012, localMats.bikeCork, 8, false));
  for (const s of [-1, 1]) {
    const hz = bz + s * 0.19;
    const dropCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(barCenter[0], barCenter[1], hz),
      new THREE.Vector3(barCenter[0] - 0.075, barCenter[1] - 0.015, hz + s * 0.008),
      new THREE.Vector3(barCenter[0] - 0.085, barCenter[1] - 0.095, hz + s * 0.018),
      new THREE.Vector3(barCenter[0] + 0.015, barCenter[1] - 0.125, hz + s * 0.022),
    ]);
    const dropMesh = new THREE.Mesh(new THREE.TubeGeometry(dropCurve, 12, 0.012, 8, false), localMats.bikeCork);
    dropMesh.castShadow = false;
    const hood = boxBounds(barCenter[0] - 0.095, barCenter[0] - 0.055, barCenter[1] - 0.01, barCenter[1] + 0.055, hz - 0.014, hz + 0.014, mats.matteBlack, false, false);
    bike.add(dropMesh, hood);
  }

  const chainring = cyl(0.082, 0.082, 0.008, mats.matteBlack, 16, false, false);
  chainring.rotation.x = Math.PI / 2;
  chainring.position.set(bb[0], bb[1], bz - 0.036);
  bike.add(chainring);
  bike.add(tubeBetween([bb[0], bb[1] + 0.076, bz - 0.034], [rearHub[0], rearHub[1] + 0.044, bz - 0.026], 0.004, mats.stainlessDark, 6, false));
  bike.add(tubeBetween([bb[0], bb[1] - 0.076, bz - 0.034], [rearHub[0], rearHub[1] - 0.044, bz - 0.026], 0.004, mats.stainlessDark, 6, false));
  bike.add(tubeBetween([bb[0], bb[1], bz - 0.042], [bb[0] - 0.11, bb[1] - 0.10, bz - 0.042], 0.009, mats.matteBlack, 6, false));
  bike.add(tubeBetween([bb[0], bb[1], bz + 0.042], [bb[0] + 0.11, bb[1] + 0.10, bz + 0.042], 0.009, mats.matteBlack, 6, false));
  bike.add(boxBounds(bb[0] - 0.145, bb[0] - 0.075, bb[1] - 0.112, bb[1] - 0.094, bz - 0.11, bz - 0.048, mats.matteBlack, false, false));
  bike.add(boxBounds(bb[0] + 0.075, bb[0] + 0.145, bb[1] + 0.094, bb[1] + 0.112, bz + 0.048, bz + 0.11, mats.matteBlack, false, false));

  bikeZone.add(bike);

  // Slim Natural Oak Bike Maintenance Wall Ledge on South-East wall Z=3.23 (X=3.70..5.14, Y=1.74)
  bikeZone.add(boxBounds(3.70, 5.14, 1.74, 1.77, 3.06, 3.23, mats.naturalOak, false, true));
  for (const lx of [3.88, 4.42, 4.96]) {
    bikeZone.add(boxBounds(lx - 0.012, lx + 0.012, 1.66, 1.74, 3.205, 3.228, mats.matteBlack, false, false));
  }
  bikeZone.add(boxBounds(3.80, 4.14, 1.77, 1.84, 3.10, 3.20, mats.matteBlack, false, false));
  bikeZone.add(boxBounds(4.26, 4.52, 1.77, 1.91, 3.10, 3.20, localMats.terracotta, false, false));
  bikeZone.add(boxBounds(4.64, 4.96, 1.77, 1.88, 3.10, 3.20, mats.sageMdf, false, false));

  root.add(bikeZone);

  // =========================================================================
  // 5. WALL-MOUNTED PULL-UP BAR (Marbo Sport MH-D202 — matte-black steel)
  //    Anchored with M10 chemical anchors into 25 cm load-bearing wall (X=5.30)
  //    above the open under-stair portal (Z=1.72..2.62, lintel Y>=2.08).
  //    Main bar: X=4.80, Y=2.22, Z=1.67..2.77 (110 cm wide, 50 cm projection,
  //    58 cm clear headroom to 2.80 m ceiling; 0 collisions with bike/stand!).
  // =========================================================================
  const pullUpBar = new THREE.Group();
  pullUpBar.name = 'workshop_pullup_bar_mhd202';

  const barX = 4.80;
  const barY = 2.22;

  // Main 110 cm horizontal pull-up crossbar (Ø30 mm matte-black steel, Z=1.67..2.77)
  const mainBar = cyl(0.015, 0.015, 1.10, mats.matteBlack, 12, false, true);
  mainBar.rotation.x = Math.PI / 2;
  mainBar.position.set(barX, barY, 2.22);
  pullUpBar.add(mainBar);

  // Ergonomic textured rubber grip sleeves on wide & medium grip positions
  for (const [gz0, gz1] of [[1.685, 1.855], [1.94, 2.08], [2.36, 2.50], [2.585, 2.755]]) {
    const grip = cyl(0.0175, 0.0175, gz1 - gz0, localMats.rubberMat, 10, false, false);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(barX, barY, (gz0 + gz1) * 0.5);
    pullUpBar.add(grip);
  }

  // Two vertical wall anchor plates (X=5.292..5.30, Y=2.14..2.46, Z=1.82 & 2.62)
  // + horizontal 40x40 steel support arms + diagonal upper tension braces + M10 hex bolts
  for (const az of [1.82, 2.62]) {
    // Anchor plate flush on load-bearing East masonry wall (X=5.30)
    pullUpBar.add(boxBounds(5.290, 5.300, 2.14, 2.46, az - 0.040, az + 0.040, mats.matteBlack, false, true));
    // 4 brushed-nickel M10 chemical anchor hex bolt heads per plate
    for (const by of [2.175, 2.425]) {
      for (const bzOff of [-0.022, 0.022]) {
        const bolt = cyl(0.006, 0.006, 0.010, mats.brushedNickel, 6, false, false);
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(5.286, by, az + bzOff);
        pullUpBar.add(bolt);
      }
    }
    // Horizontal 38x38 mm projection arm (X=4.80..5.292, Y=2.22)
    pullUpBar.add(boxBounds(barX, 5.292, barY - 0.019, barY + 0.019, az - 0.019, az + 0.019, mats.matteBlack, false, true));
    // Diagonal upper tension strut from plate top (X=5.288, Y=2.425) down to arm (X=4.96, Y=2.22)
    pullUpBar.add(tubeBetween([5.288, 2.425, az], [4.96, barY, az], 0.013, mats.matteBlack, 8, false));
  }

  // Two parallel neutral-grip (hammer) handles projecting -X at shoulder width (Z=2.02 & 2.42)
  for (const hz of [2.02, 2.42]) {
    const stem = cyl(0.014, 0.014, 0.145, mats.matteBlack, 10, false, true);
    stem.rotation.z = Math.PI / 2;
    stem.position.set(barX - 0.0725, barY, hz);
    const hGrip = cyl(0.0168, 0.0168, 0.11, localMats.rubberMat, 10, false, false);
    hGrip.rotation.z = Math.PI / 2;
    hGrip.position.set(barX - 0.085, barY, hz);
    pullUpBar.add(stem, hGrip);
  }

  root.add(pullUpBar);

  // =========================================================================
  // 6. JOOLZ DAY+ / DAY5 BABY STROLLER (Unfolded: 90 × 60 × 105 cm)
  //    Parked straight-in inside the open doorless under-stair alcove directly
  //    beneath the 12U Network RACK (X=5.57..6.47, Z=1.87..2.47, Y=0.00..1.05):
  //    - 20 cm vertical clearance below RACK 12U bottom (Y=1.25 m)
  //    - 15 cm side margin on each side of the 90 cm portal (Z=1.72..2.62)
  //    - 0 cm stolen from Hobby Room main floor!
  //    - Marked userData.noBatch = true so main.js can roll it aside into
  //      Hobby Room whenever the randomized `patryk=rack_switch` scene spawns!
  // =========================================================================
  {
    const joolz = new THREE.Group();
    joolz.name = 'Workshop_JoolzStroller';
    joolz.userData.noBatch = true;
    joolz.position.set(6.02, 0.0, 2.17); // Handlebar (-X) at X=5.57 ready to pull straight out!

    const jFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.42, metalness: 0.55 });
    const jLeatherMat = new THREE.MeshStandardMaterial({ color: 0x8d5732, roughness: 0.58, metalness: 0.04 });
    const jFabricMat = new THREE.MeshStandardMaterial({ color: 0x62705d, roughness: 0.88, metalness: 0.02 });
    const jPadMat = new THREE.MeshStandardMaterial({ color: 0xddd6c9, roughness: 0.92, metalness: 0.0 });
    const jBasketMat = new THREE.MeshStandardMaterial({ color: 0x25282c, roughness: 0.86, metalness: 0.04 });
    const jRimMat = new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.30, metalness: 0.72 });

    const jBox = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = false;
      m.receiveShadow = true;
      joolz.add(m);
      return m;
    };

    const addJoolzWheel = (wx, r, thick, wz) => {
      const wg = new THREE.Group();
      wg.position.set(wx, r, wz);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(r - thick, thick, 8, 22), localMats.bikeTire);
      tire.castShadow = false;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r - thick * 1.9, 0.007, 6, 18), jRimMat);
      rim.castShadow = false;
      const hub = cyl(0.018, 0.018, thick * 1.6, jFrameMat, 10, false, false);
      hub.rotation.x = Math.PI / 2;
      wg.add(tire, rim, hub);
      for (let s = 0; s < 5; s++) {
        const spk = cyl(0.004, 0.004, (r - thick * 2.0) * 2, jFrameMat, 5, false, false);
        spk.rotation.z = (s / 5) * Math.PI;
        wg.add(spk);
      }
      joolz.add(wg);
    };

    // 1) Large Rear Wheels (Ø29 cm, outer width 60.0 cm -> Z = ±0.278 ± 0.020) + Rear Axle & Foot Brake
    for (const sz of [-1, 1]) {
      addJoolzWheel(-0.26, 0.145, 0.020, sz * 0.278);
      // Front Swivel Wheels (Ø18 cm, Z = ±0.215) + Vertical Suspension Caster Forks
      addJoolzWheel(0.34, 0.090, 0.015, sz * 0.215);
      joolz.add(tubeBetween([0.34, 0.090, sz * 0.215], [0.34, 0.245, sz * 0.215], 0.010, jFrameMat, 8));
      // Lower chassis side rail + rear diagonal strut + signature sweeping A-frame upright to handlebar
      joolz.add(tubeBetween([0.34, 0.240, sz * 0.215], [-0.26, 0.145, sz * 0.255], 0.011, jFrameMat, 8));
      joolz.add(tubeBetween([-0.26, 0.145, sz * 0.255], [-0.01, 0.585, sz * 0.235], 0.011, jFrameMat, 8));
      joolz.add(tubeBetween([0.24, 0.228, sz * 0.222], [-0.01, 0.585, sz * 0.235], 0.012, jFrameMat, 8));
      joolz.add(tubeBetween([-0.01, 0.585, sz * 0.235], [-0.425, 1.032, sz * 0.235], 0.012, jFrameMat, 8));
      // Brushed-aluminum telescopic height-adjust collar
      const collar = cyl(0.015, 0.015, 0.045, jRimMat, 8, false, false);
      collar.position.set(-0.22, 0.81, sz * 0.235);
      collar.rotation.z = 0.74;
      joolz.add(collar);
    }
    // Rear axle bar + matte-black central brake pedal + front stabilizing crossbar
    joolz.add(tubeBetween([-0.26, 0.145, -0.265], [-0.26, 0.145, 0.265], 0.010, jFrameMat, 8));
    jBox(0.055, 0.016, 0.075, jFrameMat, -0.295, 0.155, 0.12);
    joolz.add(tubeBetween([0.34, 0.240, -0.215], [0.34, 0.240, 0.215], 0.010, jFrameMat, 8));

    // 2) Signature Joolz Cognac-Brown Leatherette Ergonomic Handlebar (H = 104.8 cm)
    const handleBar = cyl(0.0165, 0.0165, 0.47, jLeatherMat, 12, false, true);
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(-0.432, 1.035, 0);
    joolz.add(handleBar);
    for (const sz of [-1, 1]) {
      const bend = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 8, 8), jLeatherMat);
      bend.position.set(-0.432, 1.035, sz * 0.235);
      bend.castShadow = false;
      joolz.add(bend);
    }

    // 3) Spacious Under-Seat XL Shopping Basket (Y=0.17..0.34) + Folded Muslin Blanket & Pouch
    jBox(0.46, 0.018, 0.37, jBasketMat, 0.02, 0.18, 0);
    jBox(0.46, 0.15, 0.016, jBasketMat, 0.02, 0.255, -0.182);
    jBox(0.46, 0.15, 0.016, jBasketMat, 0.02, 0.255, 0.182);
    jBox(0.016, 0.15, 0.37, jBasketMat, -0.205, 0.255, 0);
    jBox(0.016, 0.12, 0.37, jBasketMat, 0.245, 0.240, 0);
    // Neatly rolled cream muslin swaddle + olive diaper pouch inside basket
    const blanket = cyl(0.048, 0.048, 0.26, jPadMat, 10, false, true);
    blanket.rotation.x = Math.PI / 2;
    blanket.position.set(-0.08, 0.238, 0);
    joolz.add(blanket);
    jBox(0.15, 0.09, 0.22, jFabricMat, 0.11, 0.235, 0.02);

    // 4) Ergonomic High-Mounted Joolz Seat Unit (Sage-Olive Woven Fabric + Oatmeal Liner)
    // Seat frame perimeter & cushioned seat pan (Y = 0.56..0.63)
    const seatBase = jBox(0.29, 0.068, 0.35, jFabricMat, 0.07, 0.59, 0);
    seatBase.rotation.z = -0.10;
    const seatLiner = jBox(0.26, 0.022, 0.31, jPadMat, 0.07, 0.628, 0);
    seatLiner.rotation.z = -0.10;
    // Slightly reclined padded ergonomic backrest (Y = 0.61..0.95)
    const backRest = jBox(0.072, 0.39, 0.35, jFabricMat, -0.095, 0.78, 0);
    backRest.rotation.z = 0.34;
    const backLiner = jBox(0.024, 0.34, 0.29, jPadMat, -0.058, 0.785, 0);
    backLiner.rotation.z = 0.34;
    // Side protective seat bolsters
    for (const sz of [-1, 1]) {
      const bolster = jBox(0.22, 0.14, 0.028, jFabricMat, 0.01, 0.68, sz * 0.168);
      bolster.rotation.z = 0.18;
    }
    // Adjustable calf support + matte-black footrest
    const calfRest = jBox(0.042, 0.22, 0.31, jFabricMat, 0.25, 0.48, 0);
    calfRest.rotation.z = 0.52;
    const footRest = jBox(0.095, 0.020, 0.29, jFrameMat, 0.325, 0.385, 0);
    footRest.rotation.z = -0.25;

    // 5) Signature Joolz Cognac-Brown Leatherette Swivel Bumper Bar across front of seat
    for (const sz of [-1, 1]) {
      joolz.add(tubeBetween([0.08, 0.67, sz * 0.185], [0.22, 0.735, sz * 0.175], 0.010, jFrameMat, 8));
    }
    const bumper = cyl(0.014, 0.014, 0.35, jLeatherMat, 10, false, true);
    bumper.rotation.x = Math.PI / 2;
    bumper.position.set(0.22, 0.735, 0);
    joolz.add(bumper);

    // 6) Sculpted 3-Panel Extendable Sage Sun Canopy (arches cleanly OVER seat Y=0.88..1.05, clears RACK 12U Y=1.25 by 20 cm!)
    // CylinderGeometry(x = r*sin(t), z = r*cos(t)) + rotation.x = -PI/2 -> (x' = r*sin(t), y' = r*cos(t))!
    const canopyGeo = new THREE.CylinderGeometry(0.215, 0.215, 0.365, 16, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
    const canopyMesh = new THREE.Mesh(canopyGeo, jFabricMat);
    canopyMesh.rotation.x = -Math.PI / 2;
    canopyMesh.position.set(-0.04, 0.835, 0);
    canopyMesh.castShadow = false;
    canopyMesh.receiveShadow = true;
    joolz.add(canopyMesh);
    // Double-sided inner canopy shell
    const canopyInMat = jFabricMat.clone();
    canopyInMat.side = THREE.BackSide;
    const canopyIn = new THREE.Mesh(canopyGeo, canopyInMat);
    canopyIn.rotation.x = -Math.PI / 2;
    canopyIn.position.set(-0.04, 0.835, 0);
    canopyIn.castShadow = false;
    joolz.add(canopyIn);
    // Matching side canopy arch trim bows (span a = +0.12*PI .. +0.88*PI, peak at +0.50*PI -> Y = 0.835 + 0.216 = 1.051!)
    for (const sz of [-1, 1]) {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.216, 0.008, 6, 16, Math.PI * 0.76), jFrameMat);
      bow.position.set(-0.04, 0.835, sz * 0.182);
      bow.rotation.z = Math.PI * 0.12;
      bow.castShadow = false;
      joolz.add(bow);
    }

    root.add(joolz);
  }

  return root;
}

import * as THREE from 'three';

/**
 * Builds Pokój Gościnny / Craftroom z włóczką (p_oos_wm) on Parter (Y = 0.00..2.80 m).
 *
 * Room interior bounds (from blueprint.js & shellAndStairs.js):
 * - p_oos_wm: X = 0.00..2.30 m (230 cm) x Z = 2.32..5.88 m (356 cm) = 8.19 m²
 * - Floor: oakHerringbone (rendered by shellAndStairs.js)
 *
 * Off-the-shelf catalog alignment (#99):
 * 1. North wall (Z=2.32..3.21, X=0.10..2.19): IKEA HEMNES daybed-sofa (209x89x83 cm, unfolds to 160x200 cm
 *    reaching Z=4.00 — clearing door_oos_p_wm Z=4.14 by 14 cm!) + 3 interactive drawers + plush pe es studio
 *    pillows/throw + wicker yarn basket + knitting floor lamp (X=0.24, Z=3.64).
 * 2. North upper wall (X=0.27..2.02, Z=2.32..2.57, Y=1.44..2.14): 5x2 modular IKEA EKET open yarn wall
 *    (35x25x35 cm cubes) stocked with color-curated yarn skeins & button jars (housing P_11B LED at Y=1.435!).
 * 3. South-West corner (X=0.04..1.24, Z=5.28..5.88, Y=0..0.75): IKEA LAGKAPTEN/ALEX 120x60x75 cm craft desk
 *    (oak top + 5-drawer ALEX with 2 interactive drawers) + upholstered craft chair + sewing machine
 *    + yarn ball winder + self-healing cutting mat + FORSÅ desk lamp + IKEA SKÅDIS 76x56 pegboard
 *    (Y=1.18..1.74, cleanly above H=105 cm desk sockets!).
 * 4. South-East corner (X=1.28..2.28, Z=5.30..5.88, Y=0..2.36): IKEA PAX sage sliding-door wardrobe (100x58x236 cm)
 *    + KOMPLEMENT guest rail & yarn basket shelves (2 interactive 50 cm sliding doors — ZERO swing into door_oos_p_wm or sw_P11A/11B!).
 * 5. West window (ext_p_w2, X=0, Z=3.82..5.02, hp=0): ceiling sheer + linen drape + wool flatweave rug.
 *
 * Mandatory clear zones preserved 100%:
 * - ext_p_w2 (West window X=0, Z=3.82..5.02, Y=0..2.50): 100% unobstructed daylight!
 * - door_oos_p_wm (East door X=2.30, Z=4.14..5.04, swings WEST into X=1.40..2.30): 100% clear!
 */
export function buildGuestCraftRoom({ mats, interactives }) {
  const root = new THREE.Group();
  root.name = 'GuestCraftRoom';

  // -------------------------------------------------------------------------
  // Procedural Warm White/Beige IKEA SKÅDIS Pegboard Texture (guarded for Node)
  // -------------------------------------------------------------------------
  function createCraftSkadisTexture() {
    if (typeof document === 'undefined') return null;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#e6dfd3';
    ctx.fillRect(0, 0, size, size);

    const cols = 12;
    const rows = 9;
    const dx = size / cols;
    const dy = size / rows;
    for (let r = 0; r < rows; r++) {
      const xOff = (r % 2) * (dx * 0.5);
      for (let col = -1; col <= cols; col++) {
        const cx = col * dx + xOff + dx * 0.5;
        const cy = r * dy + dy * 0.5;
        ctx.fillStyle = '#8b8377';
        ctx.beginPath();
        ctx.roundRect(cx - 2.0, cy - 6.0, 4.0, 12.0, 2.0);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.5, 1.15);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const skadisTex = createCraftSkadisTexture();

  // Lightweight local materials calibrated to pe es studio ACES Filmic palette (ZERO transmission!)
  const localMats = {
    skadisCream: new THREE.MeshStandardMaterial({
      color: skadisTex ? 0xffffff : 0xe6dfd3,
      map: skadisTex || null,
      roughness: 0.72,
      metalness: 0.04,
    }),
    warmInterior: new THREE.MeshStandardMaterial({
      color: 0xe6e0d6,
      roughness: 0.80,
      metalness: 0.02,
    }),
    linenBed: new THREE.MeshStandardMaterial({
      color: 0xe9e3d8,
      roughness: 0.92,
      metalness: 0.0,
    }),
    wicker: new THREE.MeshStandardMaterial({
      color: 0xb9986b,
      roughness: 0.88,
      metalness: 0.02,
    }),
    rugOatmeal: new THREE.MeshStandardMaterial({
      color: 0xd9d0c1,
      roughness: 0.95,
      metalness: 0.0,
    }),
    rugBorder: new THREE.MeshStandardMaterial({
      color: 0x9aa38e,
      roughness: 0.94,
      metalness: 0.0,
    }),
    cuttingMat: new THREE.MeshStandardMaterial({
      color: 0x5c735a,
      roughness: 0.76,
      metalness: 0.04,
    }),
    sewingBody: new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      roughness: 0.34,
      metalness: 0.06,
    }),
    lampShade: new THREE.MeshStandardMaterial({
      color: 0xf4ece0,
      emissive: 0xffe4bd,
      emissiveIntensity: 0.55,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
    jarGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe2eeea,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    // Curated pe es studio Yarn Palette (matte soft wool yarn skeins!)
    yarnSage: new THREE.MeshStandardMaterial({ color: 0x849477, roughness: 0.94, metalness: 0 }),
    yarnOlive: new THREE.MeshStandardMaterial({ color: 0x5d6942, roughness: 0.94, metalness: 0 }),
    yarnCream: new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.95, metalness: 0 }),
    yarnTerracotta: new THREE.MeshStandardMaterial({ color: 0xb86649, roughness: 0.93, metalness: 0 }),
    yarnMustard: new THREE.MeshStandardMaterial({ color: 0xc99c4c, roughness: 0.93, metalness: 0 }),
    yarnBurgundy: new THREE.MeshStandardMaterial({ color: 0x6e2734, roughness: 0.93, metalness: 0 }),
    yarnSlate: new THREE.MeshStandardMaterial({ color: 0x6f8494, roughness: 0.94, metalness: 0 }),
    yarnGreige: new THREE.MeshStandardMaterial({ color: 0xb7ada0, roughness: 0.95, metalness: 0 }),
    yarnCocoa: new THREE.MeshStandardMaterial({ color: 0x7b5c46, roughness: 0.94, metalness: 0 }),
    yarnBlush: new THREE.MeshStandardMaterial({ color: 0xcfa99b, roughness: 0.94, metalness: 0 }),
  };

  const yarnPalette = [
    localMats.yarnSage,
    localMats.yarnCream,
    localMats.yarnTerracotta,
    localMats.yarnMustard,
    localMats.yarnBurgundy,
    localMats.yarnSlate,
    localMats.yarnOlive,
    localMats.yarnGreige,
    localMats.yarnBlush,
    localMats.yarnCocoa,
  ];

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

  function cyl(rTop, rBot, h, mat, segs = 12, castShadow = false, receiveShadow = true) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }

  function tubeBetween(pA, pB, radius, mat, segs = 8, castShadow = false) {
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

  // Reusable lightweight yarn skein (capsule-like rounded cylinder + subtle paper yarn band)
  const skeinGeo = new THREE.CapsuleGeometry(0.032, 0.082, 4, 10);
  const bandGeo = new THREE.CylinderGeometry(0.0332, 0.0332, 0.026, 10);
  function makeYarnSkein(x, y, z, mat, rotX = Math.PI / 2, rotY = 0, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(rotX, rotY, rotZ);
    const body = new THREE.Mesh(skeinGeo, mat);
    body.castShadow = false;
    body.receiveShadow = true;
    const band = new THREE.Mesh(bandGeo, localMats.linenBed);
    band.castShadow = false;
    g.add(body, band);
    return g;
  }

  // =========================================================================
  // 0. ARCHITECTURAL BASEBOARDS (8 cm whiteMdf along exposed wall piers)
  // =========================================================================
  const baseboards = new THREE.Group();
  baseboards.name = 'craft_baseboards';
  const bbH = 0.08;
  const bbT = 0.012;
  // North wall Z=2.32
  baseboards.add(boxBounds(0.0, 2.30, 0, bbH, 2.32, 2.32 + bbT, mats.whiteMdf, false, true));
  // South wall Z=5.88
  baseboards.add(boxBounds(0.0, 2.30, 0, bbH, 5.88 - bbT, 5.88, mats.whiteMdf, false, true));
  // West piers flanking ext_p_w2 (Z=2.32..3.82 & Z=5.02..5.88)
  baseboards.add(boxBounds(0.0, bbT, 0, bbH, 2.32, 3.82, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(0.0, bbT, 0, bbH, 5.02, 5.88, mats.whiteMdf, false, true));
  // East piers flanking door_oos_p_wm (Z=2.32..4.14 & Z=5.04..5.88)
  baseboards.add(boxBounds(2.30 - bbT, 2.30, 0, bbH, 2.32, 4.14, mats.whiteMdf, false, true));
  baseboards.add(boxBounds(2.30 - bbT, 2.30, 0, bbH, 5.04, 5.88, mats.whiteMdf, false, true));
  root.add(baseboards);

  // =========================================================================
  // 1. NORTH WALL: IKEA HEMNES DAYBED-SOFA (209x89x83 cm -> unfolds 160x200!)
  //    Bounds: X = 0.10..2.19, Z = 2.32..3.21, Y = 0.00..0.83
  //    Unfolded 160x200 reaches Z=4.00 (clears door_oos_p_wm Z=4.14 by 14 cm!)
  // =========================================================================
  const daybedGroup = new THREE.Group();
  daybedGroup.name = 'hemnes_daybed_sofa';

  const hx0 = 0.10;
  const hx1 = 2.19;
  const hz0 = 2.33;
  const hz1 = 3.21;
  const bedMat = mats.whiteMdf;

  // Signature HEMNES corner posts (5.5x5.5 cm) & paneled backrest/armrests
  for (const px of [hx0, hx1 - 0.055]) {
    daybedGroup.add(boxBounds(px, px + 0.055, 0.0, 0.83, hz0, hz0 + 0.055, bedMat, true, true));
    daybedGroup.add(boxBounds(px, px + 0.055, 0.0, 0.83, hz1 - 0.055, hz1, bedMat, true, true));
  }
  // Back paneled rail (North, Z=2.33..2.37)
  daybedGroup.add(boxBounds(hx0 + 0.055, hx1 - 0.055, 0.77, 0.825, hz0 + 0.008, hz0 + 0.048, bedMat, true, true)); // Top cap
  daybedGroup.add(boxBounds(hx0 + 0.055, hx1 - 0.055, 0.34, 0.77, hz0 + 0.015, hz0 + 0.040, bedMat, true, true));  // Recessed back panel
  // Subtle vertical beadboard grooves along HEMNES backrest
  for (let i = 1; i < 12; i++) {
    const gx = hx0 + 0.055 + i * ((hx1 - hx0 - 0.11) / 12);
    daybedGroup.add(boxBounds(gx - 0.003, gx + 0.003, 0.36, 0.76, hz0 + 0.039, hz0 + 0.044, mats.greigeMdf, false, false));
  }
  // West & East paneled armrests
  for (const [ax0, ax1] of [[hx0 + 0.008, hx0 + 0.048], [hx1 - 0.048, hx1 - 0.008]]) {
    daybedGroup.add(boxBounds(ax0, ax1, 0.77, 0.825, hz0 + 0.055, hz1 - 0.055, bedMat, true, true));
    daybedGroup.add(boxBounds(ax0 + 0.006, ax1 - 0.006, 0.34, 0.77, hz0 + 0.055, hz1 - 0.055, bedMat, true, true));
    daybedGroup.add(boxBounds(ax0, ax1, 0.04, 0.34, hz0 + 0.055, hz1 - 0.055, bedMat, true, true));
  }
  // Slatted mattress support deck (Y=0.33..0.36)
  daybedGroup.add(boxBounds(hx0 + 0.048, hx1 - 0.048, 0.33, 0.36, hz0 + 0.04, hz1 - 0.03, mats.naturalOak, false, true));

  // Three Large Interactive HEMNES Under-Bed Drawers (pulling South +Z by 0.34 m)
  const drSpan = (hx1 - hx0 - 0.11) / 3; // ~0.66 m each
  for (let d = 0; d < 3; d++) {
    const dx0 = hx0 + 0.058 + d * drSpan;
    const dx1 = dx0 + drSpan - 0.012;
    const dGroup = new THREE.Group();
    dGroup.name = `craft_hemnes_drawer_${d + 1}`;
    // Drawer front panel with subtle shaker inset + brushed-nickel round knob
    dGroup.add(boxBounds(dx0, dx1, 0.045, 0.32, hz1 - 0.032, hz1 - 0.008, bedMat, true, true));
    dGroup.add(boxBounds(dx0 + 0.04, dx1 - 0.04, 0.085, 0.28, hz1 - 0.009, hz1 - 0.003, localMats.warmInterior, false, true));
    const knob = cyl(0.015, 0.011, 0.022, mats.brushedNickel, 12, false, false);
    knob.rotation.x = Math.PI / 2;
    knob.position.set((dx0 + dx1) * 0.5, 0.21, hz1 + 0.004);
    dGroup.add(knob);
    // Drawer interior carcass
    dGroup.add(boxBounds(dx0 + 0.015, dx1 - 0.015, 0.06, 0.08, hz0 + 0.10, hz1 - 0.032, localMats.warmInterior, false, true));
    dGroup.add(boxBounds(dx0 + 0.015, dx0 + 0.033, 0.08, 0.27, hz0 + 0.10, hz1 - 0.032, localMats.warmInterior, false, true));
    dGroup.add(boxBounds(dx1 - 0.033, dx1 - 0.015, 0.08, 0.27, hz0 + 0.10, hz1 - 0.032, localMats.warmInterior, false, true));
    // Contents inside each drawer: folded guest duvet (d=0,1) or spare yarn stash (d=2)
    if (d < 2) {
      dGroup.add(boxBounds(dx0 + 0.06, dx1 - 0.06, 0.08, 0.22, hz0 + 0.22, hz1 - 0.08, localMats.linenBed, false, false));
    } else {
      for (let s = 0; s < 5; s++) {
        dGroup.add(makeYarnSkein(dx0 + 0.11 + s * 0.11, 0.13, hz1 - 0.22, yarnPalette[(s * 2) % yarnPalette.length], Math.PI / 2, 0.15, 0));
      }
    }
    daybedGroup.add(dGroup);
    interactives.registerOpenable({
      id: `craft_hemnes_drawer_${d + 1}`,
      label: `Szuflada leżanki HEMNES ${d + 1}/3 (pościel / włóczki)`,
      type: 'slideZ',
      object: dGroup,
      closedVal: 0,
      openVal: 0.34,
    });
  }

  // Thick Stacked Twin Guest Mattresses (ready to unfold 160x200!) wrapped in Cream Bouclé cover (Y=0.36..0.54)
  daybedGroup.add(boxBounds(hx0 + 0.055, hx1 - 0.055, 0.36, 0.535, hz0 + 0.048, hz1 - 0.032, mats.creamBoucle, true, true));

  // Plush pe es studio Backrest Pillows & Bolsters along HEMNES backrest (castShadow = false)
  const pillows = [
    { x: 0.48, w: 0.52, h: 0.36, d: 0.14, mat: mats.oliveFabric, rotX: -0.18, rotY: 0.08 },
    { x: 1.02, w: 0.50, h: 0.38, d: 0.14, mat: mats.creamBoucle, rotX: -0.15, rotY: -0.05 },
    { x: 1.56, w: 0.52, h: 0.36, d: 0.14, mat: mats.burgundyVelvet, rotX: -0.18, rotY: -0.06 },
    { x: 1.94, w: 0.32, h: 0.32, d: 0.13, mat: mats.caramelWoven, rotX: -0.22, rotY: -0.25 },
  ];
  for (const p of pillows) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), p.mat);
    pil.position.set(p.x, 0.53 + p.h * 0.44, hz0 + 0.14);
    pil.rotation.set(p.rotX, p.rotY, 0);
    pil.castShadow = false;
    pil.receiveShadow = true;
    daybedGroup.add(pil);
  }
  // Soft knitted terracotta throw blanket draped gracefully across West seat edge
  daybedGroup.add(boxBounds(0.20, 0.68, 0.534, 0.555, hz0 + 0.38, hz1 - 0.015, localMats.yarnTerracotta, false, true));
  daybedGroup.add(boxBounds(0.20, 0.68, 0.30, 0.545, hz1 - 0.025, hz1 - 0.002, localMats.yarnTerracotta, false, true));

  // --- Cozy Knitting Nook beside HEMNES (X=0.08..0.46, Z=3.24..3.76, clear of ext_p_w2 Z=3.82!) ---
  // Round Woven Wicker Yarn Basket brimming with colorful skeins & wooden knitting needles (X=0.28, Z=3.38)
  // Wicker Yarn Basket placed cleanly clear of HEMNES drawer_1 pullout & floor lamp (X=0.28, Z=3.92)
  const basket = new THREE.Group();
  basket.position.set(0.28, 0, 3.92);
  const bShell = cyl(0.155, 0.13, 0.29, localMats.wicker, 16, true, true);
  bShell.position.y = 0.145;
  const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 8, 20), localMats.wicker);
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 0.29;
  bRim.castShadow = false;
  basket.add(bShell, bRim);
  // Skeins peeking out of the wicker basket + twin oak knitting needles
  basket.add(makeYarnSkein(-0.05, 0.28, -0.02, localMats.yarnSage, 0.35, 0.4, 0.2));
  basket.add(makeYarnSkein(0.04, 0.29, 0.03, localMats.yarnBurgundy, -0.25, 0.8, 0.35));
  basket.add(makeYarnSkein(0.0, 0.31, -0.04, localMats.yarnCream, 0.5, -0.3, 0.15));
  basket.add(makeYarnSkein(-0.02, 0.27, 0.06, localMats.yarnMustard, 0.2, 0.5, -0.4));
  basket.add(tubeBetween([-0.06, 0.22, 0.01], [0.11, 0.47, -0.05], 0.0038, mats.naturalOak, 6, false));
  basket.add(tubeBetween([-0.03, 0.22, 0.04], [0.14, 0.45, -0.01], 0.0038, mats.naturalOak, 6, false));
  daybedGroup.add(basket);

  // Warm Knitting Floor Lamp beside daybed & West window (X=0.24, Z=3.66, Y=0..1.52 — 16 cm clear of ext_p_w2!)
  const lampBase = cyl(0.125, 0.13, 0.020, mats.matteBlack, 16, false, true);
  lampBase.position.set(0.24, 0.010, 3.66);
  const lampPole = cyl(0.009, 0.009, 1.38, mats.matteBlack, 10, false, true);
  lampPole.position.set(0.24, 0.70, 3.66);
  const lampArm = tubeBetween([0.24, 1.38, 3.66], [0.36, 1.46, 3.54], 0.007, mats.brushedNickel, 8, false);
  const lampShade = cyl(0.095, 0.155, 0.22, localMats.lampShade, 18, false, false);
  lampShade.position.set(0.36, 1.37, 3.54);
  daybedGroup.add(lampBase, lampPole, lampArm, lampShade);

  root.add(daybedGroup);

  // =========================================================================
  // 2. NORTH UPPER WALL: MODULAR IKEA EKET YARN WALL (Ściana włóczek)
  //    5x2 open cubes (35x25x35 cm each): X = 0.27..2.02, Z = 2.32..2.57, Y = 1.44..2.14
  //    Aligned with P_11B warm-neutral LED strip flush underneath at Y=1.435!
  // =========================================================================
  const yarnWall = new THREE.Group();
  yarnWall.name = 'eket_yarn_wall';

  const cubeW = 0.35;
  const cubeH = 0.35;
  const cubeD = 0.25;
  const cubeT = 0.016;
  const wallX0 = 0.27;
  const wallY0 = 1.44;
  const wallZ0 = 2.32;

  // Alternating calm pe es studio cube finishes (white / oak / sage)
  const cubeStyles = [
    [mats.whiteMdf, mats.naturalOak, mats.sageMdf, mats.whiteMdf, mats.naturalOak],
    [mats.sageMdf, mats.whiteMdf, mats.naturalOak, mats.sageMdf, mats.whiteMdf],
  ];

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const cx0 = wallX0 + col * cubeW;
      const cx1 = cx0 + cubeW - 0.002;
      const cy0 = wallY0 + row * cubeH;
      const cy1 = cy0 + cubeH - 0.002;
      const cMat = cubeStyles[row][col];

      // 4 sides + recessed back panel of each EKET cube
      yarnWall.add(boxBounds(cx0, cx1, cy0, cy0 + cubeT, wallZ0, wallZ0 + cubeD, cMat, true, true));
      yarnWall.add(boxBounds(cx0, cx1, cy1 - cubeT, cy1, wallZ0, wallZ0 + cubeD, cMat, true, true));
      yarnWall.add(boxBounds(cx0, cx0 + cubeT, cy0 + cubeT, cy1 - cubeT, wallZ0, wallZ0 + cubeD, cMat, true, true));
      yarnWall.add(boxBounds(cx1 - cubeT, cx1, cy0 + cubeT, cy1 - cubeT, wallZ0, wallZ0 + cubeD, cMat, true, true));
      yarnWall.add(boxBounds(cx0 + cubeT, cx1 - cubeT, cy0 + cubeT, cy1 - cubeT, wallZ0, wallZ0 + 0.012, cMat, false, true));

      // Stock each cube with neat boutique yarn skeins or button jars (all castShadow = false!)
      const cubeIdx = row * 5 + col;
      if (cubeIdx === 8) {
        // Glass jars of wooden buttons & stitch markers in upper-right-center cube
        for (let j = 0; j < 2; j++) {
          const jx = cx0 + 0.11 + j * 0.13;
          const fill = cyl(0.036, 0.036, 0.09, j === 0 ? mats.naturalOak : localMats.yarnTerracotta, 10, false, false);
          fill.position.set(jx, cy0 + cubeT + 0.048, wallZ0 + 0.13);
          const jar = cyl(0.042, 0.042, 0.13, localMats.jarGlass, 10, false, false);
          jar.position.set(jx, cy0 + cubeT + 0.065, wallZ0 + 0.13);
          const lid = cyl(0.044, 0.044, 0.016, mats.naturalOak, 10, false, false);
          lid.position.set(jx, cy0 + cubeT + 0.136, wallZ0 + 0.13);
          yarnWall.add(fill, jar, lid);
        }
      } else if (cubeIdx === 4) {
        // Neatly stacked flat yarn cakes (cylinders)
        const cakeMats = [localMats.yarnCream, localMats.yarnSage, localMats.yarnTerracotta];
        for (let k = 0; k < 3; k++) {
          const cake = cyl(0.068, 0.068, 0.062, cakeMats[k], 14, false, true);
          cake.position.set(cx0 + 0.12 + (k % 2) * 0.11, cy0 + cubeT + 0.031 + Math.floor(k / 2) * 0.062, wallZ0 + 0.14);
          yarnWall.add(cake);
        }
      } else {
        // Pyramid of 6 color-sorted horizontal yarn skeins (3 bottom + 2 mid + 1 top)
        const ymA = yarnPalette[cubeIdx % yarnPalette.length];
        const ymB = yarnPalette[(cubeIdx + 1) % yarnPalette.length];
        const baseY = cy0 + cubeT + 0.034;
        for (let s = 0; s < 3; s++) {
          yarnWall.add(makeYarnSkein(cx0 + 0.095 + s * 0.078, baseY, wallZ0 + 0.14, ymA, Math.PI / 2, 0, 0));
        }
        for (let s = 0; s < 2; s++) {
          yarnWall.add(makeYarnSkein(cx0 + 0.134 + s * 0.078, baseY + 0.056, wallZ0 + 0.14, ymB, Math.PI / 2, 0, 0));
        }
        yarnWall.add(makeYarnSkein(cx0 + 0.173, baseY + 0.112, wallZ0 + 0.14, ymA, Math.PI / 2, 0, 0));
      }
    }
  }
  // Slim matte-black housing bar under EKET yarn wall for live P_11B LED strip (X=0.30..2.00, Y=1.435, Z=2.48)
  yarnWall.add(boxBounds(0.295, 2.005, 1.432, 1.440, 2.465, 2.495, mats.matteBlack, false, false));

  root.add(yarnWall);

  // =========================================================================
  // 3. SOUTH-WEST CORNER: IKEA LAGKAPTEN / ALEX CRAFT DESK (120x60x75 cm)
  //    + Upholstered Craft Chair + Sewing Machine + Yarn Winder + SKÅDIS 76x56
  //    Bounds: X = 0.04..1.24, Z = 5.28..5.88, Y = 0.00..0.75 (clears ext_p_w2 by 26 cm!)
  // =========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.name = 'craft_desk_alex';

  // Left OLOV Matte-Black Tubular Legs (X=0.10, Z=5.34 & 5.82)
  for (const lz of [5.34, 5.82]) {
    const leg = cyl(0.018, 0.016, 0.716, mats.matteBlack, 10, true, true);
    leg.position.set(0.10, 0.358, lz);
    deskGroup.add(leg);
  }

  // Right IKEA ALEX 5-Drawer Craft Unit (X=0.86..1.22, Z=5.30..5.86, Y=0.00..0.716)
  deskGroup.add(boxBounds(0.86, 0.878, 0.0, 0.716, 5.30, 5.86, mats.whiteMdf, true, true));
  deskGroup.add(boxBounds(1.202, 1.22, 0.0, 0.716, 5.30, 5.86, mats.whiteMdf, true, true));
  deskGroup.add(boxBounds(0.878, 1.202, 0.0, 0.020, 5.30, 5.86, localMats.warmInterior, false, true));
  deskGroup.add(boxBounds(0.878, 1.202, 0.02, 0.716, 5.84, 5.86, localMats.warmInterior, false, true));

  // Bottom 3 fixed ALEX drawers (Y=0.025..0.46)
  const alexBottomYs = [[0.025, 0.168], [0.175, 0.318], [0.325, 0.458]];
  for (const [ay0, ay1] of alexBottomYs) {
    deskGroup.add(boxBounds(0.878, 1.202, ay0, ay1, 5.295, 5.315, mats.whiteMdf, true, true));
    // Signature ALEX top cut-out shadow pull
    deskGroup.add(boxBounds(0.99, 1.09, ay1 - 0.022, ay1 - 0.003, 5.293, 5.298, mats.greigeMdf, false, false));
  }

  // Top 2 Interactive ALEX Drawers (slideZ pulling North -Z by -0.28 m)
  const alexTopSpecs = [
    { id: 'craft_alex_drawer_2', label: 'Szuflada ALEX 2 (szydełka, miarki, nici)', y0: 0.465, y1: 0.582 },
    { id: 'craft_alex_drawer_1', label: 'Szuflada ALEX 1 (druty dziewiarskie i nożyczki)', y0: 0.590, y1: 0.706 },
  ];
  for (const spec of alexTopSpecs) {
    const ad = new THREE.Group();
    ad.name = spec.id;
    ad.add(boxBounds(0.878, 1.202, spec.y0, spec.y1, 5.295, 5.315, mats.whiteMdf, true, true));
    ad.add(boxBounds(0.99, 1.09, spec.y1 - 0.020, spec.y1 - 0.003, 5.293, 5.298, mats.greigeMdf, false, false));
    ad.add(boxBounds(0.888, 1.192, spec.y0 + 0.008, spec.y0 + 0.022, 5.315, 5.82, localMats.warmInterior, false, true));
    ad.add(boxBounds(0.888, 0.902, spec.y0 + 0.022, spec.y1 - 0.015, 5.315, 5.82, localMats.warmInterior, false, true));
    ad.add(boxBounds(1.178, 1.192, spec.y0 + 0.022, spec.y1 - 0.015, 5.315, 5.82, localMats.warmInterior, false, true));
    // Knitting needles / colored spools inside drawers
    for (let k = 0; k < 4; k++) {
      const needle = cyl(0.004, 0.004, 0.30, k % 2 === 0 ? mats.naturalOak : mats.brushedNickel, 6, false, false);
      needle.rotation.x = Math.PI / 2;
      needle.position.set(0.94 + k * 0.055, spec.y0 + 0.032, 5.56);
      ad.add(needle);
    }
    deskGroup.add(ad);
    interactives.registerOpenable({
      id: spec.id,
      label: spec.label,
      type: 'slideZ',
      object: ad,
      closedVal: 0,
      openVal: -0.28,
    });
  }

  // Thick Natural Oak LAGKAPTEN Desktop (120x60x3.4 cm, X=0.04..1.24, Z=5.28..5.88, Y=0.716..0.750)
  deskGroup.add(boxBounds(0.04, 1.24, 0.716, 0.750, 5.28, 5.88, mats.naturalOak, true, true));

  // --- Craftroom Desktop Equipment (all castShadow = false) ---
  // 1) Compact Cream-White 3D Sewing Machine (X=0.22..0.56, Z=5.56..5.74, Y=0.75..1.00)
  const sew = new THREE.Group();
  sew.position.set(0.39, 0.75, 5.65);
  sew.add(boxBounds(-0.17, 0.17, 0.0, 0.052, -0.075, 0.075, localMats.sewingBody, false, true));  // Flatbed base
  sew.add(boxBounds(0.06, 0.17, 0.052, 0.23, -0.065, 0.065, localMats.sewingBody, false, true));  // Right pillar
  sew.add(boxBounds(-0.15, 0.17, 0.165, 0.24, -0.058, 0.058, localMats.sewingBody, false, true)); // Upper arm
  sew.add(boxBounds(-0.15, -0.09, 0.09, 0.165, -0.048, 0.048, localMats.sewingBody, false, true)); // Head
  const needleBar = cyl(0.004, 0.004, 0.055, mats.brushedNickel, 6, false, false);
  needleBar.position.set(-0.12, 0.075, 0);
  const handWheel = cyl(0.042, 0.042, 0.022, mats.greigeMdf, 14, false, false);
  handWheel.rotation.z = Math.PI / 2;
  handWheel.position.set(0.18, 0.18, 0);
  const spool = cyl(0.012, 0.012, 0.036, localMats.yarnBurgundy, 10, false, false);
  spool.position.set(0.08, 0.258, 0);
  sew.add(needleBar, handWheel, spool);
  deskGroup.add(sew);

  // 2) Self-Healing Sage Cutting Mat (X=0.58..0.92, Z=5.36..5.62, Y=0.75..0.755) + Scissors
  deskGroup.add(boxBounds(0.58, 0.92, 0.750, 0.755, 5.36, 5.62, localMats.cuttingMat, false, true));
  deskGroup.add(boxBounds(0.66, 0.80, 0.755, 0.761, 5.46, 5.475, mats.brushedNickel, false, false));

  // 3) Tabletop Yarn Ball Winder (zwijarka do włóczki, X=1.06, Z=5.46) with Burgundy Yarn Cake
  deskGroup.add(boxBounds(1.01, 1.11, 0.750, 0.79, 5.42, 5.50, mats.naturalOak, false, true));
  const winderCake = cyl(0.052, 0.056, 0.072, localMats.yarnBurgundy, 14, false, true);
  winderCake.position.set(1.06, 0.826, 5.46);
  const winderArm = tubeBetween([1.11, 0.77, 5.46], [1.16, 0.81, 5.43], 0.005, mats.brushedNickel, 6, false);
  deskGroup.add(winderCake, winderArm);

  // 4) Articulated Craft Desk Lamp (IKEA FORSÅ brushed nickel, X=0.14, Z=5.76, Y=0.75..1.18)
  const dlBase = cyl(0.068, 0.072, 0.016, mats.brushedNickel, 14, false, true);
  dlBase.position.set(0.14, 0.758, 5.76);
  deskGroup.add(dlBase);
  deskGroup.add(tubeBetween([0.14, 0.766, 5.76], [0.10, 0.98, 5.78], 0.006, mats.brushedNickel, 6, false));
  deskGroup.add(tubeBetween([0.10, 0.98, 5.78], [0.24, 1.15, 5.66], 0.006, mats.brushedNickel, 6, false));
  const dlShade = cyl(0.025, 0.065, 0.09, mats.brushedNickel, 12, false, false);
  dlShade.position.set(0.27, 1.11, 5.64);
  dlShade.rotation.set(0.3, 0, -0.35);
  deskGroup.add(dlShade);

  // --- Upholstered Craft Chair tucked neatly at Desk (X=0.48, Z=5.24, facing South +Z) ---
  const chair = new THREE.Group();
  chair.position.set(0.48, 0, 5.24);
  // 4 tapered natural oak legs (Y=0.00..0.44)
  for (const [lx, lz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) {
    chair.add(tubeBetween([lx * 0.82, 0.44, lz * 0.82], [lx, 0.005, lz], 0.014, mats.naturalOak, 8, false));
  }
  // Curved cream-bouclé upholstered seat & wrap backrest
  chair.add(boxBounds(-0.22, 0.22, 0.43, 0.49, -0.21, 0.21, mats.creamBoucle, true, true));
  chair.add(boxBounds(-0.22, 0.22, 0.49, 0.82, -0.22, -0.16, mats.creamBoucle, true, true));
  chair.add(boxBounds(-0.22, -0.165, 0.49, 0.67, -0.18, 0.12, mats.creamBoucle, false, true));
  chair.add(boxBounds(0.165, 0.22, 0.49, 0.67, -0.18, 0.12, mats.creamBoucle, false, true));
  deskGroup.add(chair);

  // --- IKEA SKÅDIS Pegboard 76x56 cm above Craft Desk (X=0.26..1.02, Z=5.854..5.870, Y=1.18..1.74) ---
  // Mounted at Y=1.18 cleanly ABOVE H=105 cm countertop sockets!
  deskGroup.add(boxBounds(0.26, 1.02, 1.18, 1.74, 5.854, 5.870, localMats.skadisCream, false, true));
  deskGroup.add(boxBounds(0.28, 1.00, 1.70, 1.73, 5.870, 5.879, mats.whiteMdf, false, false));
  // Craft accessories hung on SKÅDIS (castShadow = false): 2 wooden embroidery hoops, scissors, 2 containers
  for (const [hx, hy, hr] of [[0.42, 1.56, 0.095], [0.64, 1.58, 0.075]]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.008, 8, 20), mats.naturalOak);
    hoop.position.set(hx, hy, 5.844);
    hoop.castShadow = false;
    deskGroup.add(hoop);
  }
  // Small sage & white SKÅDIS containers + mini skeins on lower rail
  deskGroup.add(boxBounds(0.32, 0.48, 1.24, 1.33, 5.77, 5.852, mats.sageMdf, false, true));
  deskGroup.add(boxBounds(0.52, 0.68, 1.24, 1.33, 5.77, 5.852, mats.whiteMdf, false, true));
  deskGroup.add(makeYarnSkein(0.84, 1.56, 5.825, localMats.yarnMustard, 0, 0, 0.12));
  deskGroup.add(makeYarnSkein(0.92, 1.56, 5.825, localMats.yarnSlate, 0, 0, -0.08));
  // Hanging fabric shears on peg
  deskGroup.add(boxBounds(0.76, 0.778, 1.24, 1.40, 5.840, 5.850, mats.brushedNickel, false, false));

  root.add(deskGroup);

  // =========================================================================
  // 4. SOUTH-EAST CORNER: IKEA PAX / GRIMO SAGE WARDROBE (100x58x236 cm)
  //    Bounds: X = 1.28..2.28, Z = 5.30..5.88, Y = 0.00..2.36
  //    Clears door_oos_p_wm (Z=5.04) by 26 cm & light switch (Z=5.16) by 14 cm!
  // =========================================================================
  const paxGroup = new THREE.Group();
  paxGroup.name = 'craft_pax_wardrobe';

  const px0 = 1.28;
  const px1 = 2.28;
  const pz0 = 5.30;
  const pz1 = 5.88;
  const py1 = 2.36;

  // PAX 100x58x236 carcass (white oak-warm interior + sage-green outer end panels)
  paxGroup.add(boxBounds(px0, px0 + 0.020, 0.0, py1, pz0 + 0.02, pz1, mats.sageMdf, true, true));         // West side
  paxGroup.add(boxBounds(px1 - 0.020, px1, 0.0, py1, pz0 + 0.02, pz1, mats.sageMdf, true, true));         // East side
  paxGroup.add(boxBounds(px0 + 0.02, px1 - 0.02, 0.0, 0.08, pz0 + 0.04, pz1, mats.sageMdf, true, true));  // Toe-kick
  paxGroup.add(boxBounds(px0 + 0.02, px1 - 0.02, 0.08, 0.10, pz0 + 0.02, pz1, localMats.warmInterior, false, true));
  paxGroup.add(boxBounds(px0 + 0.02, px1 - 0.02, py1 - 0.02, py1, pz0 + 0.02, pz1, mats.sageMdf, true, true));
  paxGroup.add(boxBounds(px0 + 0.02, px1 - 0.02, 0.08, py1 - 0.02, pz1 - 0.015, pz1, localMats.warmInterior, false, true));
  // Center vertical KOMPLEMENT divider (X=1.77..1.79)
  paxGroup.add(boxBounds(1.77, 1.79, 0.10, 1.98, pz0 + 0.05, pz1 - 0.015, localMats.warmInterior, false, true));
  // Top full-width shelf (Y=1.98)
  paxGroup.add(boxBounds(px0 + 0.02, px1 - 0.02, 1.98, 2.00, pz0 + 0.05, pz1 - 0.015, localMats.warmInterior, false, true));

  // Left Half (X=1.30..1.77): Guest clothes rail + 4 wooden coat hangers
  const rail = cyl(0.011, 0.011, 0.46, mats.brushedNickel, 10, false, false);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(1.535, 1.88, 5.59);
  paxGroup.add(rail);
  for (let h = 0; h < 4; h++) {
    const hx = 1.38 + h * 0.095;
    paxGroup.add(boxBounds(hx - 0.006, hx + 0.006, 1.78, 1.86, 5.44, 5.74, mats.naturalOak, false, false));
  }

  // Right Half (X=1.79..2.26): 4 KOMPLEMENT shelves with folded guest bedding & yarn baskets
  for (const sy of [0.54, 0.96, 1.38, 1.70]) {
    paxGroup.add(boxBounds(1.79, px1 - 0.02, sy, sy + 0.02, pz0 + 0.05, pz1 - 0.015, localMats.warmInterior, false, true));
  }
  paxGroup.add(boxBounds(1.84, 2.21, 0.10, 0.36, 5.40, 5.80, localMats.wicker, false, true));
  paxGroup.add(boxBounds(1.84, 2.21, 0.56, 0.80, 5.40, 5.80, localMats.wicker, false, true));
  paxGroup.add(boxBounds(1.86, 2.20, 0.98, 1.24, 5.42, 5.78, localMats.linenBed, false, true));
  paxGroup.add(boxBounds(1.86, 2.20, 1.40, 1.62, 5.42, 5.78, mats.creamBoucle, false, true));

  // Two Interactive PAX Sliding Doors (2x50 cm, slideX on twin aluminum tracks -> 0 collision with door_oos_p_wm or sw_P11A/11B!)
  // Top & bottom matte-black sliding tracks
  paxGroup.add(boxBounds(px0, px1, 0.078, 0.095, pz0 - 0.014, pz0 + 0.032, mats.matteBlack, false, true));
  paxGroup.add(boxBounds(px0, px1, py1 - 0.018, py1, pz0 - 0.014, pz0 + 0.032, mats.matteBlack, false, true));

  const doorW = 0.50;
  // Left Sliding Leaf (front track Z=pz0-0.012..pz0+0.006, slides East +X by 0.46 m)
  const paxDoorL = new THREE.Group();
  paxDoorL.name = 'craft_pax_door_l';
  paxDoorL.add(boxBounds(px0, px0 + doorW, 0.095, py1 - 0.018, pz0 - 0.012, pz0 + 0.006, mats.sageMdf, true, true));
  paxDoorL.add(boxBounds(px0 + 0.055, px0 + doorW - 0.055, 0.16, py1 - 0.09, pz0 - 0.014, pz0 - 0.011, mats.sageMdf, false, true));
  paxDoorL.add(boxBounds(px0 + 0.022, px0 + 0.036, 0.94, 1.32, pz0 - 0.026, pz0 - 0.012, mats.brushedNickel, false, false));
  paxGroup.add(paxDoorL);
  interactives.registerOpenable({
    id: 'craft_pax_door_l',
    label: 'Szafa PAX przesuwna gościnna (L — drążek)',
    type: 'slideX',
    object: paxDoorL,
    closedVal: 0,
    openVal: 0.44,
  });

  // Right Sliding Leaf (rear track Z=pz0+0.010..pz0+0.028, slides West -X by -0.46 m)
  const paxDoorR = new THREE.Group();
  paxDoorR.name = 'craft_pax_door_r';
  paxDoorR.add(boxBounds(px1 - doorW, px1, 0.095, py1 - 0.018, pz0 + 0.010, pz0 + 0.028, mats.sageMdf, true, true));
  paxDoorR.add(boxBounds(px1 - doorW + 0.055, px1 - 0.055, 0.16, py1 - 0.09, pz0 + 0.008, pz0 + 0.011, mats.sageMdf, false, true));
  paxDoorR.add(boxBounds(px1 - 0.036, px1 - 0.022, 0.94, 1.32, pz0 + 0.007, pz0 + 0.010, mats.brushedNickel, false, false));
  paxGroup.add(paxDoorR);
  interactives.registerOpenable({
    id: 'craft_pax_door_r',
    label: 'Szafa PAX przesuwna gościnna (P — półki i włóczki)',
    type: 'slideX',
    object: paxDoorR,
    closedVal: 0,
    openVal: -0.44,
  });

  root.add(paxGroup);

  // =========================================================================
  // 5. TEXTILES: WOOL FLATWEAVE RUG (130x180) + WEST WINDOW SHEER & LINEN DRAPE
  // =========================================================================
  const textiles = new THREE.Group();
  textiles.name = 'craft_textiles';

  // Soft Flatweave Wool Rug (X=0.36..1.66, Z=3.28..5.08, Y=0.00..0.008)
  textiles.add(boxBounds(0.36, 1.66, 0.0, 0.007, 3.28, 5.08, localMats.rugOatmeal, false, true));
  textiles.add(boxBounds(0.42, 1.60, 0.007, 0.009, 3.34, 3.40, localMats.rugBorder, false, true));
  textiles.add(boxBounds(0.42, 1.60, 0.007, 0.009, 4.96, 5.02, localMats.rugBorder, false, true));

  // Ceiling Curtain Track + Sheer + Stacked Linen Side Drapes flanking ext_p_w2 (Z=3.82..5.02)
  textiles.add(boxBounds(0.05, 0.11, 2.78, 2.80, 3.68, 5.16, mats.whiteMdf, false, false));
  // Soft full-width sheer veil
  textiles.add(boxBounds(0.06, 0.072, 0.02, 2.78, 3.74, 5.10, mats.curtainSheer, false, false));
  // Stacked linen drape pleats tucked cleanly on North & South window jambs
  for (const [zStart, pleats] of [[3.69, 4], [4.98, 4]]) {
    for (let i = 0; i < pleats; i++) {
      const dr = cyl(0.022, 0.025, 2.76, mats.curtainBeige, 8, false, true);
      dr.position.set(0.095 + (i % 2) * 0.012, 1.40, zStart + i * 0.042);
      textiles.add(dr);
    }
  }

  root.add(textiles);

  // =========================================================================
  // 6. EAST WALL FOCAL FEATURE: WALL-HUNG 4/4 ACOUSTIC GUITAR (X=2.30, Z=3.64, Y=1.09..2.14)
  //    Clean 86 cm pier between HEMNES daybed (Z=3.21) & door_oos_p_wm (Z=4.14),
  //    79 cm above P_SKT_35 (Y=0.30) & 55 cm above unfolded HEMNES guest bed!
  // =========================================================================
  {
    const ag = new THREE.Group();
    ag.name = 'Craftroom_WallAcousticGuitar';
    ag.position.set(2.272, 1.33, 3.64);
    ag.rotation.y = -Math.PI / 2; // local +Z faces West (-X) into room; local z=-0.028 sits flush on East wall X=2.30!
    root.add(ag);

    const spruceTopMat = new THREE.MeshStandardMaterial({ color: 0xdab47b, roughness: 0.34, metalness: 0.04 });
    const mahoganyBodyMat = new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.38, metalness: 0.05 });
    const rosewoodMat = new THREE.MeshStandardMaterial({ color: 0x2e1b13, roughness: 0.50, metalness: 0.04 });
    const tortoiseMat = new THREE.MeshStandardMaterial({ color: 0x4b1f14, roughness: 0.28, metalness: 0.08 });
    const bindingCreamMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.45, metalness: 0.02 });
    const stringMetalMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.24, metalness: 0.85 });

    // Walnut wall hanger base plaque (flush on East wall X=2.30) + black steel stem + padded U-yoke catching nut (y=0.65)
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.115, 0.020), mahoganyBodyMat);
    plaque.position.set(0, 0.675, -0.018);
    plaque.castShadow = false;
    ag.add(plaque);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.092, 8), mats.matteBlack);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(0, 0.655, 0.030);
    stem.castShadow = false;
    ag.add(stem);
    for (const sx of [-0.028, 0.028]) {
      const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.058, 8), mats.matteBlack);
      prong.rotation.x = Math.PI / 2;
      prong.position.set(sx, 0.655, 0.088);
      prong.castShadow = false;
      ag.add(prong);
    }
    const yokeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.060, 8), mats.matteBlack);
    yokeBar.rotation.z = Math.PI / 2;
    yokeBar.position.set(0, 0.655, 0.064);
    yokeBar.castShadow = false;
    ag.add(yokeBar);

    // Classic curved figure-8 Dreadnought / Auditorium body silhouette (49 cm tall × 39 cm wide × 10.2 cm deep)
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, -0.245);
    bodyShape.bezierCurveTo(0.145, -0.245, 0.196, -0.185, 0.194, -0.095); // lower bout right
    bodyShape.bezierCurveTo(0.192, -0.025, 0.120, -0.005, 0.118, 0.032);  // waist right
    bodyShape.bezierCurveTo(0.116, 0.075, 0.150, 0.115, 0.146, 0.172);    // upper bout right
    bodyShape.bezierCurveTo(0.142, 0.228, 0.078, 0.248, 0.0, 0.248);      // shoulder right -> neck heel
    bodyShape.bezierCurveTo(-0.078, 0.248, -0.142, 0.228, -0.146, 0.172); // upper bout left
    bodyShape.bezierCurveTo(-0.150, 0.115, -0.116, 0.075, -0.118, 0.032); // waist left
    bodyShape.bezierCurveTo(-0.120, -0.005, -0.192, -0.025, -0.194, -0.095); // lower bout left
    bodyShape.bezierCurveTo(-0.196, -0.185, -0.145, -0.245, 0, -0.245);

    // Mahogany sides & back carcass (z = 0.000..0.098)
    const bodyBackGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.096,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 20,
    });
    const bodyBack = new THREE.Mesh(bodyBackGeo, mahoganyBodyMat);
    bodyBack.castShadow = false;
    bodyBack.receiveShadow = true;
    ag.add(bodyBack);

    // Cream binding trim edge + natural golden-spruce soundboard top (z = 0.098..0.104)
    const bindingGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.005, bevelEnabled: false, curveSegments: 20 });
    const binding = new THREE.Mesh(bindingGeo, bindingCreamMat);
    binding.position.z = 0.096;
    binding.castShadow = false;
    ag.add(binding);

    const topGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.003, bevelEnabled: false, curveSegments: 20 });
    topGeo.scale(0.968, 0.974, 1);
    const soundboard = new THREE.Mesh(topGeo, spruceTopMat);
    soundboard.position.z = 0.0995;
    soundboard.castShadow = false;
    soundboard.receiveShadow = true;
    ag.add(soundboard);

    // Recessed dark soundhole (Ø10 cm) + concentric wooden rosette rings
    const hole = cyl(0.049, 0.049, 0.004, mats.matteBlack, 22, false, false);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(0, 0.082, 0.1025);
    ag.add(hole);
    for (const [r, t, m] of [[0.055, 0.0022, bindingCreamMat], [0.060, 0.0026, mahoganyBodyMat]]) {
      const ros = new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 26), m);
      ros.position.set(0, 0.082, 0.1032);
      ros.castShadow = false;
      ag.add(ros);
    }

    // Classic tortoiseshell teardrop pickguard beside soundhole
    const pgShape = new THREE.Shape();
    pgShape.moveTo(0.048, 0.115);
    pgShape.quadraticCurveTo(0.112, 0.090, 0.105, -0.025);
    pgShape.quadraticCurveTo(0.082, -0.052, 0.052, -0.015);
    pgShape.quadraticCurveTo(0.064, 0.055, 0.048, 0.115);
    const pg = new THREE.Mesh(new THREE.ExtrudeGeometry(pgShape, { depth: 0.0018, bevelEnabled: false, curveSegments: 12 }), tortoiseMat);
    pg.position.z = 0.1028;
    pg.castShadow = false;
    ag.add(pg);

    // Rosewood bridge + cream bone saddle + 6 bridge pins
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.032, 0.009), rosewoodMat);
    bridge.position.set(0, -0.096, 0.107);
    bridge.castShadow = false;
    ag.add(bridge);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.004, 0.004), bindingCreamMat);
    saddle.position.set(0, -0.088, 0.112);
    saddle.castShadow = false;
    ag.add(saddle);

    // Mahogany neck + dark rosewood fretboard + 14 delicate nickel frets + cream nut
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.41, 0.022), mahoganyBodyMat);
    neck.position.set(0, 0.445, 0.085);
    neck.castShadow = false;
    ag.add(neck);
    const fretBoard = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.505, 0.007), rosewoodMat);
    fretBoard.position.set(0, 0.398, 0.101);
    fretBoard.castShadow = false;
    ag.add(fretBoard);
    for (let f = 0; f < 14; f++) {
      const fy = 0.165 + f * 0.034;
      const fret = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.0018, 0.002), stringMetalMat);
      fret.position.set(0, fy, 0.1052);
      fret.castShadow = false;
      ag.add(fret);
    }
    const nut = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.005, 0.005), bindingCreamMat);
    nut.position.set(0, 0.652, 0.1055);
    nut.castShadow = false;
    ag.add(nut);

    // Slightly angled paddle headstock + 6 brushed-nickel tuning pegs (3 left, 3 right)
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.654, 0.094);
    headGrp.rotation.x = -0.15;
    ag.add(headGrp);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.155, 0.015), mahoganyBodyMat);
    head.position.set(0, 0.078, 0);
    head.castShadow = false;
    headGrp.add(head);
    const headFace = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.153, 0.002), rosewoodMat);
    headFace.position.set(0, 0.078, 0.0085);
    headFace.castShadow = false;
    headGrp.add(headFace);
    for (const side of [-1, 1]) {
      for (let t = 0; t < 3; t++) {
        const ty = 0.036 + t * 0.042;
        const pegPost = cyl(0.0032, 0.0032, 0.018, mats.brushedNickel, 6, false, false);
        pegPost.rotation.x = Math.PI / 2;
        pegPost.position.set(side * 0.020, ty, 0.012);
        const pegBtn = cyl(0.0065, 0.0065, 0.014, mats.brushedNickel, 8, false, false);
        pegBtn.rotation.z = Math.PI / 2;
        pegBtn.position.set(side * 0.046, ty, -0.002);
        headGrp.add(pegPost, pegBtn);
      }
    }

    // 6 taut metallic strings spanning bridge saddle -> nut
    for (let s = 0; s < 6; s++) {
      const t = s / 5 - 0.5;
      const sxBridge = t * 0.056;
      const sxNut = t * 0.038;
      ag.add(tubeBetween([sxBridge, -0.088, 0.1125], [sxNut, 0.652, 0.1078], 0.00075 + (5 - s) * 0.00010, stringMetalMat, 4, false));
    }
  }

  return root;
}

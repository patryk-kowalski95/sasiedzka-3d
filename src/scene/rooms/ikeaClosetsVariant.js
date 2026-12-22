import * as THREE from 'three';
import { LEVELS } from '../../data/blueprint.js';

/**
 * Live-toggleable IKEA closets & pantry variant (`pe es ↔ IKEA`) for 3 rooms:
 *  1. Spiżarnia Parter (`p_spizarnia`: X = 7.87..9.37, Z = 5.47..8.15, Y = 0..2.80)
 *     — Hybrid IKEA METOD (lower) + SÄLJAN oak countertop + IKEA BOAXEL (upper to ceiling)
 *  2. Garderoba Parter (`p_garderoba`: X = 4.08..5.45, Z = 5.47..8.15, Y = 0..2.80)
 *     — Open doorless IKEA PAX (50+100+100 W + 75×35 N, H = 2.36 m) + KOMPLEMENT + SKUBB/luggage above
 *  3. Garderoba Master (`f_gard_master`: X = 12.52..15.15, Z = 2.67..4.47, Y = 3.15..5.75)
 *     — L-shaped open IKEA PAX + KOMPLEMENT (100+75 W + 100+100 N, H = 2.36 m) + ÖVERSIDAN LEDs + SKUBB
 *       (leaves center clear for shared Olive Velvet Waterfall Bench at 13.55, 4.16 & South wall mirror)
 *
 * Performance rules:
 *  - castShadow = false on all meshes
 *  - ZERO transmission materials (lightweight alpha glass only)
 */
export function buildIkeaClosetsVariant({ mats, interactives }) {
  const Y_PIETRO = LEVELS.PIETRO_FFL; // 3.15

  // Shared lightweight local materials (0 transmission, warm editorial pe es + IKEA palette)
  const lm = {
    ikeaWhite: new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.48, metalness: 0.02 }),
    ikeaWhiteInterior: new THREE.MeshStandardMaterial({ color: 0xebe8e0, roughness: 0.58, metalness: 0.01 }),
    metodSage: new THREE.MeshStandardMaterial({ color: 0xc2c8bc, roughness: 0.46, metalness: 0.02 }),
    boaxelMetal: new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.34, metalness: 0.32 }),
    glassAlpha: new THREE.MeshStandardMaterial({
      color: 0xe3eff2,
      roughness: 0.14,
      metalness: 0.10,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    darkGlass: new THREE.MeshStandardMaterial({
      color: 0x2c3627,
      roughness: 0.16,
      metalness: 0.08,
      transparent: true,
      opacity: 0.84,
    }),
    ledWarm: new THREE.MeshStandardMaterial({
      color: 0xfff3d8,
      emissive: 0xffd594,
      emissiveIntensity: 1.15,
      roughness: 0.3,
    }),
    feltGrey: new THREE.MeshStandardMaterial({ color: 0x9b9892, roughness: 0.94, metalness: 0 }),
    skubbCream: new THREE.MeshStandardMaterial({ color: 0xe7e1d6, roughness: 0.88, metalness: 0 }),
    skubbTaupe: new THREE.MeshStandardMaterial({ color: 0xc8bfb0, roughness: 0.88, metalness: 0 }),
    skubbCharcoal: new THREE.MeshStandardMaterial({ color: 0x4b4d50, roughness: 0.86, metalness: 0 }),
    samlaFrosted: new THREE.MeshStandardMaterial({
      color: 0xeaece9,
      roughness: 0.42,
      metalness: 0.02,
      transparent: true,
      opacity: 0.62,
    }),
    wireMetal: new THREE.MeshStandardMaterial({ color: 0xd8d7d2, roughness: 0.36, metalness: 0.55 }),
    wireDark: new THREE.MeshStandardMaterial({ color: 0x45484c, roughness: 0.42, metalness: 0.62 }),
    luggageCharcoal: new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.42, metalness: 0.14 }),
    luggageSand: new THREE.MeshStandardMaterial({ color: 0xc9bcab, roughness: 0.40, metalness: 0.10 }),
    coatCamel: new THREE.MeshStandardMaterial({ color: 0xb6956e, roughness: 0.90, metalness: 0 }),
    coatCharcoal: new THREE.MeshStandardMaterial({ color: 0x3c3e42, roughness: 0.90, metalness: 0 }),
    coatCream: new THREE.MeshStandardMaterial({ color: 0xe8e1d5, roughness: 0.92, metalness: 0 }),
    coatOlive: new THREE.MeshStandardMaterial({ color: 0x647052, roughness: 0.88, metalness: 0 }),
    coatBurgundy: new THREE.MeshStandardMaterial({ color: 0x62222c, roughness: 0.88, metalness: 0 }),
    coatNavy: new THREE.MeshStandardMaterial({ color: 0x2f3b4c, roughness: 0.88, metalness: 0 }),
    shoeLeather: new THREE.MeshStandardMaterial({ color: 0x6d4b32, roughness: 0.58, metalness: 0.04 }),
    shoeWhite: new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.62, metalness: 0.02 }),
    shoeBlack: new THREE.MeshStandardMaterial({ color: 0x242629, roughness: 0.54, metalness: 0.05 }),
    pastaAmber: new THREE.MeshStandardMaterial({ color: 0xdcb464, roughness: 0.68, metalness: 0 }),
    grainOat: new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.88, metalness: 0 }),
    coffeeBean: new THREE.MeshStandardMaterial({ color: 0x4a3121, roughness: 0.85, metalness: 0 }),
    waterBlue: new THREE.MeshStandardMaterial({
      color: 0xd0e8f4,
      roughness: 0.22,
      metalness: 0.05,
      transparent: true,
      opacity: 0.68,
    }),
    dysonCopper: new THREE.MeshStandardMaterial({ color: 0xd46a1c, roughness: 0.30, metalness: 0.72 }),
    dysonBlue: new THREE.MeshStandardMaterial({ color: 0x2258ad, roughness: 0.42, metalness: 0.18 }),
    applianceCream: new THREE.MeshStandardMaterial({ color: 0xf6f2e9, roughness: 0.22, metalness: 0.06 }),
    goldAccent: new THREE.MeshStandardMaterial({ color: 0xcfb06a, roughness: 0.28, metalness: 0.82 }),
  };

  // ---------- Lightweight Geometry Helpers (castShadow = false everywhere!) ----------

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

  /**
   * Builds a hollow drawer box (bottom + left/right/back walls) extending along -Z from front z = 0.
   */
  function createDrawerCarcass(w, h, d, mat = lm.ikeaWhiteInterior) {
    const g = new THREE.Group();
    const t = 0.012;
    addBox(g, w - t * 2, t, d, mat, 0, -h / 2 + t / 2, -d / 2);
    addBox(g, t, h, d, mat, -w / 2 + t / 2, 0, -d / 2);
    addBox(g, t, h, d, mat, w / 2 - t / 2, 0, -d / 2);
    addBox(g, w - t * 2, h, t, mat, 0, 0, -d + t / 2);
    return g;
  }

  /**
   * Sleek brushed-nickel IKEA edge/bar pull projecting along +Z.
   */
  function createEdgePull(len = 0.16, mat = mats.brushedNickel) {
    const g = new THREE.Group();
    addBox(g, len, 0.010, 0.016, mat, 0, 0, 0.008);
    addBox(g, len, 0.018, 0.004, mat, 0, -0.004, 0.016);
    return g;
  }

  /**
   * Realistic IKEA SKUBB fabric storage box with front pull loop.
   */
  function addSkubbBox(parent, w, h, d, x, yBot, z, mat = lm.skubbCream, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, yBot, z);
    g.rotation.y = rotY;
    addBox(g, w, h, d, mat, 0, h / 2, 0);
    // Subtle top lip & front fabric handle strap
    addBox(g, w + 0.004, 0.014, d + 0.004, mat, 0, h - 0.007, 0);
    addBox(g, Math.min(0.08, w * 0.26), 0.016, 0.008, lm.feltGrey, 0, h * 0.52, d / 2 + 0.004);
    parent.add(g);
    return g;
  }

  /**
   * Realistic open wire basket (BOAXEL / KOMPLEMENT mesh basket).
   */
  function addWireBasket(parent, w, h, d, x, yBot, z, mat = lm.wireMetal) {
    const g = new THREE.Group();
    g.position.set(x, yBot, z);
    const r = 0.003;
    addBox(g, w, 0.006, d, mat, 0, 0.003, 0);
    // Perimeter top & mid rails
    for (const ry of [h * 0.5, h]) {
      for (const sz of [-d / 2, d / 2]) {
        const bx = addCyl(g, r, r, w, 6, mat, 0, ry, sz);
        bx.rotation.z = Math.PI / 2;
      }
      for (const sx of [-w / 2, w / 2]) {
        const bz = addCyl(g, r, r, d, 6, mat, sx, ry, 0);
        bz.rotation.x = Math.PI / 2;
      }
    }
    for (const sx of [-w / 2, 0, w / 2]) {
      for (const sz of [-d / 2, d / 2]) {
        addCyl(g, r, r, h, 6, mat, sx, h / 2, sz);
      }
    }
    parent.add(g);
    return g;
  }

  /**
   * Stylized glass dry-goods jar with oak lid and visible food fill.
   */
  function addPantryJar(parent, x, yBot, z, r = 0.048, h = 0.18, fillMat = lm.pastaAmber) {
    const g = new THREE.Group();
    g.position.set(x, yBot, z);
    addCyl(g, r, r * 0.96, h, 12, lm.glassAlpha, 0, h / 2, 0);
    addCyl(g, r * 0.84, r * 0.82, h * 0.68, 10, fillMat, 0, h * 0.36, 0);
    addCyl(g, r * 1.03, r * 1.03, 0.015, 12, mats.naturalOak, 0, h + 0.0075, 0);
    parent.add(g);
    return g;
  }

  /**
   * Stylized folded sweater stack (3-4 soft layers).
   */
  function addFoldedStack(parent, x, yBot, z, w, d, colors, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, yBot, z);
    g.rotation.y = rotY;
    const layerH = 0.042;
    for (let i = 0; i < colors.length; i++) {
      addBox(g, w - i * 0.008, layerH - 0.004, d - i * 0.008, colors[i], 0, (i + 0.5) * layerH, 0);
    }
    parent.add(g);
    return g;
  }

  /**
   * Stylized coat / garment hanging on a PAX rail (hanger + shoulders + draped body).
   * In local space, shoulders span X (width ~0.40 m), thickness along Z (~0.06 m).
   * Pass rotY = 0 for West-wall rails (running along Z), rotY = Math.PI/2 for North-wall rails (running along X).
   */
  function addGarment(parent, x, yRail, z, bodyMat, length = 0.88, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, yRail, z);
    g.rotation.y = rotY;
    // Slim brushed-nickel hanger hook + triangular shoulder bar
    addCyl(g, 0.003, 0.003, 0.045, 6, mats.brushedNickel, 0, -0.02, 0);
    addBox(g, 0.38, 0.014, 0.016, mats.naturalOak, 0, -0.055, 0);
    // Draped garment shoulders + torso
    addBox(g, 0.40, 0.14, 0.052, bodyMat, 0, -0.125, 0);
    addBox(g, 0.36, length - 0.14, 0.044, bodyMat, 0, -0.195 - (length - 0.14) / 2, 0);
    parent.add(g);
    return g;
  }

  /**
   * Stylized pair of minimalist shoes on angled or flat shelf.
   */
  function addShoePair(parent, x, yBot, z, mat = lm.shoeWhite, rotY = 0, tiltX = 0) {
    const g = new THREE.Group();
    g.position.set(x, yBot, z);
    g.rotation.y = rotY;
    g.rotation.x = tiltX;
    for (const sx of [-0.046, 0.046]) {
      addBox(g, 0.072, 0.018, 0.22, lm.ikeaWhite, sx, 0.009, 0); // sole
      addBox(g, 0.068, 0.052, 0.19, mat, sx, 0.042, -0.008); // upper
      addBox(g, 0.062, 0.030, 0.07, mat, sx, 0.032, 0.075); // toe box
    }
    parent.add(g);
    return g;
  }

  /**
   * Hard-shell rolling cabin suitcase (for above-PAX storage Y = 2.36..2.76).
   */
  function addSuitcase(parent, x, yBot, z, mat = lm.luggageCharcoal, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, yBot, z);
    g.rotation.y = rotY;
    // Resting flat horizontally on top of PAX (52 x 23 x 36 cm)
    addBox(g, 0.52, 0.23, 0.36, mat, 0, 0.115, 0);
    // Molded horizontal ribs + telescopic handle accent
    for (const ry of [0.06, 0.115, 0.17]) {
      addBox(g, 0.528, 0.008, 0.368, mats.matteBlack, 0, ry, 0);
    }
    addBox(g, 0.12, 0.020, 0.022, mats.brushedNickel, 0, 0.115, 0.188);
    parent.add(g);
    return g;
  }

  /**
   * Builds an open doorless IKEA PAX cabinet frame (back, bottom plinth, top, left/right side panels)
   * facing local +Z. Local origin sits at bottom-center-back (x = 0, y = 0, z = 0..depth).
   */
  function createPaxShell(w, h, d, mat = lm.ikeaWhite) {
    const g = new THREE.Group();
    const t = 0.018;
    const plinthH = 0.07;
    // Left & right full-height side walls
    addBox(g, t, h, d, mat, -w / 2 + t / 2, h / 2, d / 2);
    addBox(g, t, h, d, mat, w / 2 - t / 2, h / 2, d / 2);
    // Back board (4 mm recessed)
    addBox(g, w - t * 2, h - plinthH, 0.008, lm.ikeaWhiteInterior, 0, plinthH + (h - plinthH) / 2, 0.008);
    // Front toe-kick plinth + bottom deck + top deck
    addBox(g, w - t * 2, plinthH, 0.018, mat, 0, plinthH / 2, d - 0.035);
    addBox(g, w - t * 2, t, d - 0.012, mat, 0, plinthH + t / 2, d / 2 + 0.006);
    addBox(g, w - t * 2, t, d, mat, 0, h - t / 2, d / 2);
    return g;
  }

  // =========================================================================
  // 1. SPIŻARNIA PARTER — IKEA METOD (Lower) + SÄLJAN Oak + BOAXEL (Upper)
  //    Bounds: X = 7.87..9.37 (1.50 m), Z = 5.47..8.15 (2.68 m), Y = 0..2.80
  //    East Doorway: Z = 6.45..7.43 (H = 2.20); Switch sw_P8A: E wall Z = 6.38
  //    Sockets: P_SKT_10 (8.46, 1.10, N), P_SKT_11 (8.99, 1.10, N), P_SKT_12 (7.886, 1.10, Z=7.12, W)
  // =========================================================================
  function buildIkeaPantry() {
    const g = new THREE.Group();
    g.name = 'IkeaPantrySpizarnia';

    const x0 = 7.87;
    const x1 = 9.37;
    const z0 = 5.47;
    const z1 = 8.15;

    // --- 1a. West Wall IKEA METOD Base Run (X = 7.87..8.47, Z = 5.51..8.11, 60+60+80+60 = 260 cm) ---
    const cabD = 0.59; // front face at X = 8.46..8.48
    const plinthH = 0.08;
    const cabH = 0.80; // Y = 0.08..0.88

    // Continuous recessed white METOD toe-kick plinth
    addBox(g, 0.53, plinthH, 2.60, lm.ikeaWhite, x0 + 0.265, plinthH / 2, 6.81);
    // Continuous West carcass back + bottom deck
    addBox(g, 0.016, cabH, 2.60, lm.ikeaWhiteInterior, x0 + 0.008, plinthH + cabH / 2, 6.81);
    addBox(g, cabD - 0.02, 0.018, 2.60, lm.ikeaWhiteInterior, x0 + (cabD - 0.02) / 2 + 0.01, plinthH + 0.009, 6.81);

    // Module boundaries (N -> S): 5.51 | 6.11 | 6.71 | 7.51 | 8.11
    const modBounds = [5.51, 6.11, 6.71, 7.51, 8.11];
    for (const bz of modBounds) {
      addBox(g, cabD - 0.01, cabH, 0.018, lm.ikeaWhite, x0 + (cabD - 0.01) / 2, plinthH + cabH / 2, bz);
    }

    // Helper: add a METOD MAXIMERA drawer (interactive on unobstructed center modules 2 & 3; static on end modules 1 & 4 clearing N/S BOAXEL!)
    function addMetodDrawer({ id, label, zStart, zEnd, y0, y1, interactive, fillKind }) {
      const w = zEnd - zStart - 0.008;
      const h = y1 - y0 - 0.006;
      const cz = (zStart + zEnd) / 2;
      const cy = (y0 + y1) / 2;

      const cont = new THREE.Group();
      cont.position.set(x0 + cabD + 0.005, cy, cz);
      g.add(cont);

      const mover = new THREE.Group();
      cont.add(mover);

      // Matte sage-greige BODARP/METOD front facing East (+X)
      addBox(mover, 0.018, h, w, lm.metodSage, 0, 0, 0);
      const pull = createEdgePull(Math.min(0.22, w * 0.34), mats.brushedNickel);
      pull.rotation.y = Math.PI / 2;
      pull.position.set(0.009, h / 2 - 0.016, 0);
      mover.add(pull);

      if (interactive) {
        const boxH = h > 0.22 ? 0.14 : 0.085;
        const dBox = createDrawerCarcass(w - 0.05, boxH, 0.46, lm.ikeaWhiteInterior);
        dBox.rotation.y = Math.PI / 2;
        dBox.position.set(-0.01, -h / 2 + boxH / 2 + 0.02, 0);
        mover.add(dBox);

        // Stocked drawer contents
        if (fillKind === 'cutlery') {
          for (let i = -2; i <= 2; i++) {
            addBox(mover, 0.42, 0.04, 0.01, mats.naturalOak, -0.24, -h / 2 + 0.048, i * (w * 0.16));
          }
        } else if (fillKind === 'jars') {
          for (let j = -1; j <= 1; j++) {
            addPantryJar(mover, -0.23, -h / 2 + 0.032, j * (w * 0.25), 0.042, 0.11, j === 0 ? lm.coffeeBean : lm.pastaAmber);
          }
        } else {
          addSkubbBox(mover, 0.34, 0.11, w * 0.40, -0.23, -h / 2 + 0.032, -w * 0.22, lm.skubbCream, 0);
          addSkubbBox(mover, 0.34, 0.11, w * 0.40, -0.23, -h / 2 + 0.032, w * 0.22, lm.skubbTaupe, 0);
        }

        interactives?.registerOpenable({
          id,
          label,
          type: 'slideX',
          object: mover,
          closedVal: 0,
          openVal: 0.36, // slides cleanly into 90 cm center aisle (X=8.47..9.37), clear of N/S BOAXEL!
        });
      }
    }

    // Module 1 (60 cm North, Z = 5.51..6.11): static 3-drawer front (clears North BOAXEL at Z <= 5.87)
    addMetodDrawer({ zStart: 5.51, zEnd: 6.11, y0: 0.68, y1: 0.88, interactive: false });
    addMetodDrawer({ zStart: 5.51, zEnd: 6.11, y0: 0.38, y1: 0.68, interactive: false });
    addMetodDrawer({ zStart: 5.51, zEnd: 6.11, y0: 0.08, y1: 0.38, interactive: false });

    // Module 2 (60 cm Center-North, Z = 6.11..6.71): 3 interactive MAXIMERA drawers
    addMetodDrawer({ id: 'ikea_pantry_m2_top', label: 'IKEA METOD — szuflada MAXIMERA 60 (górna)', zStart: 6.11, zEnd: 6.71, y0: 0.68, y1: 0.88, interactive: true, fillKind: 'cutlery' });
    addMetodDrawer({ id: 'ikea_pantry_m2_mid', label: 'IKEA METOD — szuflada MAXIMERA 60 (środkowa)', zStart: 6.11, zEnd: 6.71, y0: 0.38, y1: 0.68, interactive: true, fillKind: 'jars' });
    addMetodDrawer({ id: 'ikea_pantry_m2_bot', label: 'IKEA METOD — szuflada MAXIMERA 60 (dolna)', zStart: 6.11, zEnd: 6.71, y0: 0.08, y1: 0.38, interactive: true, fillKind: 'bins' });

    // Module 3 (80 cm Center-South, Z = 6.71..7.51, directly visible through Hawa doorway): 3 wide interactive MAXIMERA drawers
    addMetodDrawer({ id: 'ikea_pantry_m3_top', label: 'IKEA METOD — szeroka MAXIMERA 80 (górna)', zStart: 6.71, zEnd: 7.51, y0: 0.68, y1: 0.88, interactive: true, fillKind: 'cutlery' });
    addMetodDrawer({ id: 'ikea_pantry_m3_mid', label: 'IKEA METOD — szeroka MAXIMERA 80 (środkowa)', zStart: 6.71, zEnd: 7.51, y0: 0.38, y1: 0.68, interactive: true, fillKind: 'jars' });
    addMetodDrawer({ id: 'ikea_pantry_m3_bot', label: 'IKEA METOD — szeroka MAXIMERA 80 (dolna)', zStart: 6.71, zEnd: 7.51, y0: 0.08, y1: 0.38, interactive: true, fillKind: 'bins' });

    // Module 4 (60 cm South, Z = 7.51..8.11): static 2 deep drawer fronts (clears South BOAXEL at Z >= 7.73)
    addMetodDrawer({ zStart: 7.51, zEnd: 8.11, y0: 0.48, y1: 0.88, interactive: false });
    addMetodDrawer({ zStart: 7.51, zEnd: 8.11, y0: 0.08, y1: 0.48, interactive: false });

    // Continuous SÄLJAN Natural Oak Countertop (Y = 0.88..0.918, thick 3.8 cm laminate oak slab)
    addBox(g, 0.62, 0.038, 2.66, mats.naturalOak, x0 + 0.31, 0.899, 6.81);
    const ctTopY = 0.918;

    // Countertop Appliances (keeping P_SKT_12 at W wall Z = 7.12, Y = 1.10 cleanly visible & unobstructed!)
    // 1. Cream Espresso Machine (Z = 6.18)
    {
      const cm = new THREE.Group();
      cm.position.set(8.18, ctTopY, 6.18);
      cm.rotation.y = Math.PI / 2;
      addBox(cm, 0.22, 0.29, 0.24, lm.applianceCream, 0, 0.145, -0.02);
      addBox(cm, 0.224, 0.014, 0.244, mats.brushedNickel, 0, 0.295, -0.02);
      addBox(cm, 0.18, 0.085, 0.10, lm.applianceCream, 0, 0.24, 0.10);
      addBox(cm, 0.20, 0.028, 0.12, mats.brushedNickel, 0, 0.014, 0.11);
      addCyl(cm, 0.022, 0.017, 0.046, 10, mats.ceramicWhite, -0.035, 0.051, 0.11);
      addCyl(cm, 0.022, 0.017, 0.046, 10, mats.ceramicWhite, 0.040, 0.051, 0.11);
      g.add(cm);
    }
    // 2. White Stand Mixer (Z = 6.72)
    {
      const mx = new THREE.Group();
      mx.position.set(8.18, ctTopY, 6.72);
      mx.rotation.y = Math.PI / 2;
      addBox(mx, 0.18, 0.024, 0.28, lm.applianceCream, 0, 0.012, 0);
      addCyl(mx, 0.052, 0.064, 0.23, 14, lm.applianceCream, 0, 0.135, -0.09);
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.16, 8, 14), lm.applianceCream);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 0.265, -0.01);
      head.castShadow = false;
      mx.add(head);
      addCyl(mx, 0.090, 0.064, 0.14, 16, mats.brushedNickel, 0, 0.095, 0.055);
      g.add(mx);
    }
    // 3. Retro Cream Toaster (Z = 7.46, clearly South of P_SKT_12 at Z = 7.12)
    {
      const tst = new THREE.Group();
      tst.position.set(8.18, ctTopY, 7.46);
      addBox(tst, 0.16, 0.155, 0.25, lm.applianceCream, 0, 0.092, 0);
      addBox(tst, 0.17, 0.016, 0.26, mats.brushedNickel, 0, 0.008, 0);
      for (const sx of [-0.028, 0.028]) addBox(tst, 0.020, 0.004, 0.17, mats.matteBlack, sx, 0.171, 0);
      g.add(tst);
    }
    // 4. Dry-goods glass jars + oak cutting board on countertop ends
    addPantryJar(g, 8.12, ctTopY, 5.72, 0.052, 0.21, lm.grainOat);
    addPantryJar(g, 8.24, ctTopY, 5.84, 0.046, 0.16, lm.coffeeBean);
    const leanBoard = addBox(g, 0.018, 0.34, 0.26, mats.naturalOak, 7.92, ctTopY + 0.17, 7.82);
    leanBoard.rotation.z = -0.14;

    // --- 1b. West Wall Upper IKEA BOAXEL System (Y = 1.25..2.75, Z = 5.55..8.07, 40 cm deep white shelves) ---
    {
      const railZs = [5.58, 6.40, 7.22, 8.04]; // 3 × 82 cm bays (IKEA BOAXEL 80 cm modules)
      // Horizontal suspension track at Y = 2.73
      addBox(g, 0.014, 0.032, 2.52, lm.boaxelMetal, x0 + 0.007, 2.73, 6.81);
      // 4 vertical white slotted BOAXEL wall uprights (Y = 1.25..2.75 — cleanly above P_SKT_12 at Y = 1.10!)
      for (const rz of railZs) {
        addBox(g, 0.018, 1.50, 0.024, lm.boaxelMetal, x0 + 0.009, 2.00, rz);
      }
      // 4 tiers of white BOAXEL 40 cm deep shelves + tapered steel click-in brackets
      const boaxelYs = [1.38, 1.80, 2.22, 2.62];
      for (const sy of boaxelYs) {
        addBox(g, 0.39, 0.018, 2.50, lm.ikeaWhite, x0 + 0.016 + 0.195, sy, 6.81);
        for (const rz of railZs) {
          addBox(g, 0.35, 0.022, 0.012, lm.boaxelMetal, x0 + 0.195, sy - 0.020, rz);
        }
      }

      // Rich pantry styling on BOAXEL West shelves
      // Tier 1 (Y = 1.389): Glass jars + olive oil bottles
      const fills = [lm.pastaAmber, lm.grainOat, lm.coffeeBean, lm.pastaAmber, lm.grainOat, lm.coffeeBean];
      for (let i = 0; i < 6; i++) {
        addPantryJar(g, x0 + 0.20, 1.389, 5.74 + i * 0.22, 0.048, 0.18 + (i % 2) * 0.04, fills[i]);
      }
      for (let i = 0; i < 4; i++) {
        const bx = x0 + 0.18 + (i % 2) * 0.08;
        const bz = 7.18 + i * 0.18;
        addCyl(g, 0.032, 0.034, 0.24, 10, lm.darkGlass, bx, 1.389 + 0.12, bz);
        addCyl(g, 0.014, 0.014, 0.03, 8, mats.naturalOak, bx, 1.389 + 0.25, bz);
      }

      // Tier 2 (Y = 1.809): Wire baskets + stacked ceramic bowls + jars
      addWireBasket(g, 0.32, 0.16, 0.44, x0 + 0.21, 1.809, 5.95, lm.wireMetal);
      addWireBasket(g, 0.32, 0.16, 0.44, x0 + 0.21, 1.809, 6.62, lm.wireMetal);
      for (let b = 0; b < 4; b++) {
        addCyl(g, 0.095, 0.062, 0.042, 14, mats.ceramicWhite, x0 + 0.21, 1.809 + 0.021 + b * 0.028, 7.22);
      }
      addSkubbBox(g, 0.32, 0.18, 0.40, x0 + 0.21, 1.809, 7.72, lm.skubbCream, 0);

      // Tier 3 (Y = 2.229): Calm linen & frosted SAMLA pantry boxes
      for (let i = 0; i < 4; i++) {
        const mat = i % 2 === 0 ? lm.skubbCream : lm.samlaFrosted;
        addSkubbBox(g, 0.33, 0.22, 0.46, x0 + 0.21, 2.229, 5.88 + i * 0.62, mat, 0);
      }

      // Tier 4 (Y = 2.629): Upper bulk reserves (clearing ceiling 2.80)
      for (let i = 0; i < 4; i++) {
        addBox(g, 0.32, 0.13, 0.44, i % 2 === 0 ? lm.skubbTaupe : lm.skubbCream, x0 + 0.21, 2.629 + 0.065, 5.88 + i * 0.62);
      }
    }

    // --- 1c. South Wall Narrow BOAXEL 80×40 Shelving (X = 8.51..9.35, Z = 7.73..8.15, clears doorway Z <= 7.43!) ---
    {
      const sx0 = 8.53;
      const sx1 = 9.33;
      const scx = (sx0 + sx1) / 2; // 8.93
      const sBackZ = z1 - 0.01; // 8.14
      const sDepth = 0.39;
      // 2 BOAXEL vertical wall uprights on South wall (Y = 0.08..2.74)
      for (const ux of [sx0 + 0.02, sx1 - 0.02]) {
        addBox(g, 0.024, 2.66, 0.018, lm.boaxelMetal, ux, 1.41, sBackZ);
      }
      addBox(g, 0.82, 0.032, 0.014, lm.boaxelMetal, scx, 2.73, sBackZ);

      // 6 BOAXEL 80×40 shelves from floor up to ceiling
      const southYs = [0.14, 0.56, 0.98, 1.42, 1.86, 2.30];
      for (const sy of southYs) {
        addBox(g, 0.80, 0.018, sDepth, lm.ikeaWhite, scx, sy, sBackZ - 0.01 - sDepth / 2);
        for (const ux of [sx0 + 0.02, sx1 - 0.02]) {
          addBox(g, 0.012, 0.022, 0.35, lm.boaxelMetal, ux, sy - 0.020, sBackZ - 0.19);
        }
      }
      // Stocked items on South BOAXEL
      // Bottom: 2×6-pack bottled water (zgrzewki wody)
      for (const wx of [8.74, 9.12]) {
        for (let bx = -1; bx <= 1; bx++) {
          for (let bz = 0; bz < 2; bz++) {
            addCyl(g, 0.036, 0.036, 0.28, 8, lm.waterBlue, wx + bx * 0.085, 0.149 + 0.14, 7.86 + bz * 0.10);
          }
        }
      }
      addWireBasket(g, 0.34, 0.18, 0.32, 8.74, 0.569, 7.93, lm.wireMetal);
      addWireBasket(g, 0.34, 0.18, 0.32, 9.12, 0.569, 7.93, lm.wireMetal);
      for (let i = 0; i < 4; i++) {
        addPantryJar(g, 8.64 + i * 0.19, 0.989, 7.94, 0.048, 0.20, i % 2 === 0 ? lm.pastaAmber : lm.grainOat);
      }
      addSkubbBox(g, 0.34, 0.22, 0.32, 8.74, 1.429, 7.93, lm.skubbCream, Math.PI);
      addSkubbBox(g, 0.34, 0.22, 0.32, 9.12, 1.429, 7.93, lm.skubbTaupe, Math.PI);
      addSkubbBox(g, 0.70, 0.24, 0.33, scx, 1.869, 7.93, lm.samlaFrosted, Math.PI);
      addSkubbBox(g, 0.70, 0.24, 0.33, scx, 2.309, 7.93, lm.skubbCream, Math.PI);
    }

    // --- 1d. North Wall BOAXEL 80×40 + Tall Dyson Bay & Water Packs (X = 8.53..9.33, Z = 5.47..5.87) ---
    // Stops at Z = 5.87 -> 51 cm clear of sw_P8A (Z=6.38) & 58 cm clear of doorway (Z=6.45); P_SKT_11 (8.99, 1.10) feeds Dyson dock!
    {
      const nx0 = 8.53;
      const nx1 = 9.33;
      const ncx = (nx0 + nx1) / 2; // 8.93
      const nBackZ = z0 + 0.01; // 5.48
      const nDepth = 0.39;

      for (const ux of [nx0 + 0.02, nx1 - 0.02]) {
        addBox(g, 0.024, 2.66, 0.018, lm.boaxelMetal, ux, 1.41, nBackZ);
      }
      addBox(g, 0.82, 0.032, 0.014, lm.boaxelMetal, ncx, 2.73, nBackZ);

      // 2 Upper BOAXEL shelves above tall Dyson bay (Y = 1.78, 2.26)
      for (const sy of [1.78, 2.26]) {
        addBox(g, 0.80, 0.018, nDepth, lm.ikeaWhite, ncx, sy, nBackZ + 0.01 + nDepth / 2);
        for (const ux of [nx0 + 0.02, nx1 - 0.02]) {
          addBox(g, 0.012, 0.022, 0.35, lm.boaxelMetal, ux, sy - 0.020, nBackZ + 0.19);
        }
      }
      addSkubbBox(g, 0.36, 0.22, 0.32, 8.74, 1.789, 5.68, lm.skubbCream, 0);
      addSkubbBox(g, 0.36, 0.22, 0.32, 9.12, 1.789, 5.68, lm.skubbTaupe, 0);
      addSkubbBox(g, 0.72, 0.24, 0.32, ncx, 2.269, 5.68, lm.samlaFrosted, 0);

      // Water packs stacked neatly on floor on West half of North bay (X = 8.72, Z = 5.68)
      for (let bx = -1; bx <= 1; bx++) {
        for (let bz = 0; bz < 2; bz++) {
          addCyl(g, 0.036, 0.036, 0.28, 8, lm.waterBlue, 8.71 + bx * 0.085, 0.14, 5.62 + bz * 0.10);
        }
      }

      // Wall-mounted Dyson Stick Vacuum Bay on East half (X = 9.12, flush on floor & wall dock above P_SKT_11!)
      const dCx = 9.12;
      addBox(g, 0.11, 0.22, 0.055, mats.matteBlack, dCx, 1.38, nBackZ + 0.035); // dock front at 5.5425
      const dys = new THREE.Group();
      dys.position.set(dCx, 0.00, nBackZ + 0.155);
      addBox(dys, 0.23, 0.052, 0.11, mats.stainlessDark, 0, 0.026, 0);
      const roll = addCyl(dys, 0.020, 0.020, 0.21, 10, lm.dysonBlue, 0, 0.022, 0.03);
      roll.rotation.z = Math.PI / 2;
      addCyl(dys, 0.016, 0.016, 0.88, 12, lm.dysonCopper, 0, 0.49, -0.01);
      addCyl(dys, 0.055, 0.055, 0.22, 14, lm.glassAlpha, 0, 1.03, -0.01);
      addCyl(dys, 0.032, 0.032, 0.18, 10, lm.dysonCopper, 0, 1.03, -0.01);
      addCyl(dys, 0.050, 0.058, 0.14, 14, mats.brushedNickel, 0, 1.21, -0.01);
      addCyl(dys, 0.038, 0.046, 0.072, 14, lm.dysonBlue, 0, 1.315, -0.01);
      addBox(dys, 0.032, 0.14, 0.09, mats.matteBlack, 0, 1.28, -0.055);
      addBox(dys, 0.066, 0.05, 0.10, mats.matteBlack, 0, 1.38, -0.045);
      g.add(dys);
    }

    return g;
  }

  // =========================================================================
  // 2. GARDEROBA PARTER — Open Doorless IKEA PAX (50+100+100 W + 75×35 N, H=2.36)
  //    Bounds: X = 4.08..5.45 (1.37 m), Z = 5.47..8.15 (2.68 m), Y = 0..2.80
  //    East Pocket Doorway: Z = 6.55..7.35 (H = 2.50); 79 cm clear aisle (X=4.66..5.45)
  // =========================================================================
  function buildIkeaGarderobaParter() {
    const g = new THREE.Group();
    g.name = 'IkeaGarderobaParter';

    const x0 = 4.08;
    const z0 = 5.47;
    const paxH = 2.36;
    const paxD = 0.58; // West PAX: X = 4.08..4.66

    // --- 2a. West Wall Open PAX 50 + 100 + 100 = 250 cm (Z = 5.49..7.99) + 16 cm Utility Niche (Z = 7.99..8.15) ---
    // Module 1 (North): PAX 50×58×236 (Z = 5.49..5.99, open shelves + angled shoe shelves — zero sliding drawers clearing North PAX!)
    {
      const m1 = createPaxShell(0.50, paxH, paxD);
      m1.rotation.y = Math.PI / 2;
      m1.position.set(x0, 0, 5.74);
      g.add(m1);

      // 2 Angled KOMPLEMENT metal shoe shelves + 4 flat shelves
      for (const sy of [0.22, 0.46]) {
        const sh = addBox(m1, 0.46, 0.014, 0.48, lm.boaxelMetal, 0, sy, 0.30);
        sh.rotation.x = 0.22;
        addBox(m1, 0.46, 0.022, 0.008, lm.boaxelMetal, 0, sy - 0.044, 0.53); // front heel lip
        addShoePair(m1, -0.10, sy + 0.008, 0.30, sy < 0.3 ? lm.shoeLeather : lm.shoeWhite, 0, 0.22);
        addShoePair(m1, 0.11, sy + 0.008, 0.30, lm.shoeBlack, 0, 0.22);
      }
      for (const sy of [0.80, 1.18, 1.56, 1.94]) {
        addBox(m1, 0.464, 0.018, paxD - 0.03, lm.ikeaWhite, 0, sy, paxD / 2);
      }
      addFoldedStack(m1, 0, 0.81, 0.30, 0.34, 0.30, [lm.coatCream, lm.coatCamel, lm.coatOlive]);
      addSkubbBox(m1, 0.38, 0.22, 0.44, 0, 1.19, 0.30, lm.skubbCream, 0);
      addSkubbBox(m1, 0.38, 0.22, 0.44, 0, 1.57, 0.30, lm.skubbTaupe, 0);
      addFoldedStack(m1, 0, 1.95, 0.30, 0.34, 0.28, [lm.coatCharcoal, lm.coatCream]);
    }

    // Helper: add interactive KOMPLEMENT drawer inside West PAX module (slides East +X into 79 cm aisle)
    function addPaxWestDrawer({ id, label, cz, w, y0, y1, glassFront = false, contents = 'folded' }) {
      const h = y1 - y0 - 0.006;
      const cy = (y0 + y1) / 2;
      const cont = new THREE.Group();
      cont.position.set(x0 + paxD - 0.012, cy, cz);
      g.add(cont);

      const mover = new THREE.Group();
      cont.add(mover);

      if (glassFront) {
        addBox(mover, 0.018, 0.036, w - 0.04, lm.ikeaWhite, 0, -h / 2 + 0.018, 0);
        addBox(mover, 0.018, 0.024, w - 0.04, lm.ikeaWhite, 0, h / 2 - 0.012, 0);
        for (const sz of [-(w - 0.04) / 2 + 0.014, (w - 0.04) / 2 - 0.014]) {
          addBox(mover, 0.018, h, 0.028, lm.ikeaWhite, 0, 0, sz);
        }
        addBox(mover, 0.006, h - 0.06, w - 0.096, lm.glassAlpha, 0, 0.006, 0);
      } else {
        addBox(mover, 0.018, h, w - 0.04, lm.ikeaWhite, 0, 0, 0);
        // Signature KOMPLEMENT recessed top finger groove shadow
        addBox(mover, 0.006, 0.012, w - 0.08, lm.feltGrey, 0.008, h / 2 - 0.012, 0);
      }

      const dBox = createDrawerCarcass(w - 0.06, h - 0.03, 0.48, lm.ikeaWhiteInterior);
      dBox.rotation.y = Math.PI / 2;
      dBox.position.set(-0.01, -0.008, 0);
      mover.add(dBox);

      if (contents === 'folded') {
        addFoldedStack(mover, -0.24, -h / 2 + 0.022, -w * 0.22, 0.34, w * 0.36, [lm.coatCream, lm.coatCamel]);
        addFoldedStack(mover, -0.24, -h / 2 + 0.022, w * 0.22, 0.34, w * 0.36, [lm.coatOlive, lm.coatCharcoal]);
      } else {
        addSkubbBox(mover, 0.34, 0.09, w * 0.38, -0.24, -h / 2 + 0.022, -w * 0.22, lm.skubbCream, 0);
        addSkubbBox(mover, 0.34, 0.09, w * 0.38, -0.24, -h / 2 + 0.022, w * 0.22, lm.skubbTaupe, 0);
      }

      interactives?.registerOpenable({
        id,
        label,
        type: 'slideX',
        object: mover,
        closedVal: 0,
        openVal: 0.38,
      });
    }

    // Module 2 (Center, directly facing pocket door Z = 6.55..7.35): PAX 100×58×236 (Z = 5.99..6.99)
    {
      const m2 = createPaxShell(1.00, paxH, paxD);
      m2.rotation.y = Math.PI / 2;
      m2.position.set(x0, 0, 6.49);
      g.add(m2);

      // Angled bottom shoe shelf (Y = 0.22) + 2 clickable KOMPLEMENT drawers (Y = 0.42..0.82)
      const shShoe = addBox(m2, 0.96, 0.014, 0.48, lm.boaxelMetal, 0, 0.22, 0.30);
      shShoe.rotation.x = 0.20;
      addShoePair(m2, -0.32, 0.228, 0.30, lm.shoeWhite, 0, 0.20);
      addShoePair(m2, -0.02, 0.228, 0.30, lm.shoeLeather, 0, 0.20);
      addShoePair(m2, 0.28, 0.228, 0.30, lm.shoeBlack, 0, 0.20);

      addPaxWestDrawer({ id: 'ikea_gard_p_d1', label: 'PAX Garderoba — szuflada KOMPLEMENT 1', cz: 6.49, w: 1.00, y0: 0.42, y1: 0.62, glassFront: false, contents: 'folded' });
      addPaxWestDrawer({ id: 'ikea_gard_p_d2', label: 'PAX Garderoba — szuflada KOMPLEMENT 2', cz: 6.49, w: 1.00, y0: 0.62, y1: 0.82, glassFront: true, contents: 'boxes' });

      // Deck above drawers (Y = 0.84) + upper shelf (Y = 2.04) + hanging rail (Y = 1.96) + ÖVERSIDAN warm LED
      addBox(m2, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 0.84, paxD / 2);
      addBox(m2, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 2.04, paxD / 2);
      addBox(m2, 0.92, 0.008, 0.016, lm.ledWarm, 0, 2.025, paxD - 0.05);
      const rail = addCyl(m2, 0.012, 0.012, 0.96, 10, mats.brushedNickel, 0, 1.95, 0.30);
      rail.rotation.z = Math.PI / 2;

      // Coats & jackets hanging neatly
      const coatMats = [lm.coatCamel, lm.coatCharcoal, lm.coatCream, lm.coatOlive, lm.coatNavy, lm.coatCamel];
      for (let i = 0; i < coatMats.length; i++) {
        addGarment(m2, -0.37 + i * 0.145, 1.95, 0.30, coatMats[i], 0.86 + (i % 2) * 0.12, Math.PI / 2);
      }
      addSkubbBox(m2, 0.42, 0.22, 0.44, -0.24, 2.05, 0.30, lm.skubbCream, 0);
      addSkubbBox(m2, 0.42, 0.22, 0.44, 0.24, 2.05, 0.30, lm.skubbTaupe, 0);
    }

    // Module 3 (South): PAX 100×58×236 (Z = 6.99..7.99)
    {
      const m3 = createPaxShell(1.00, paxH, paxD);
      m3.rotation.y = Math.PI / 2;
      m3.position.set(x0, 0, 7.49);
      g.add(m3);

      // 3 Clickable KOMPLEMENT drawers at bottom (Y = 0.09..0.69)
      addPaxWestDrawer({ id: 'ikea_gard_p_d3', label: 'PAX Garderoba — szuflada KOMPLEMENT 3', cz: 7.49, w: 1.00, y0: 0.09, y1: 0.29, glassFront: false, contents: 'folded' });
      addPaxWestDrawer({ id: 'ikea_gard_p_d4', label: 'PAX Garderoba — szuflada KOMPLEMENT 4', cz: 7.49, w: 1.00, y0: 0.29, y1: 0.49, glassFront: false, contents: 'folded' });
      addPaxWestDrawer({ id: 'ikea_gard_p_d5', label: 'PAX Garderoba — szuflada KOMPLEMENT 5', cz: 7.49, w: 1.00, y0: 0.49, y1: 0.69, glassFront: true, contents: 'boxes' });

      // Deck (Y = 0.71) + upper shelf (Y = 2.04) + long-coat rail (Y = 1.95)
      addBox(m3, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 0.71, paxD / 2);
      addBox(m3, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 2.04, paxD / 2);
      addBox(m3, 0.92, 0.008, 0.016, lm.ledWarm, 0, 2.025, paxD - 0.05);
      const rail = addCyl(m3, 0.012, 0.012, 0.96, 10, mats.brushedNickel, 0, 1.95, 0.30);
      rail.rotation.z = Math.PI / 2;

      const longCoats = [lm.coatCharcoal, lm.coatCream, lm.coatBurgundy, lm.coatOlive, lm.coatCamel];
      for (let i = 0; i < longCoats.length; i++) {
        addGarment(m3, -0.34 + i * 0.165, 1.95, 0.30, longCoats[i], 1.06 + (i % 2) * 0.08, Math.PI / 2);
      }
      addFoldedStack(m3, -0.24, 2.05, 0.30, 0.38, 0.34, [lm.coatCream, lm.coatCamel, lm.coatOlive]);
      addSkubbBox(m3, 0.42, 0.22, 0.44, 0.24, 2.05, 0.30, lm.skubbCharcoal, 0);
    }

    // Above PAX (Y = 2.36..2.76): Cabin Suitcases + SKUBB / SAMLA boxes
    addSuitcase(g, x0 + 0.30, paxH, 5.82, lm.luggageCharcoal, Math.PI / 2);
    addSuitcase(g, x0 + 0.30, paxH, 6.46, lm.luggageSand, Math.PI / 2);
    addSkubbBox(g, 0.44, 0.26, 0.48, x0 + 0.30, paxH, 7.12, lm.skubbCream, Math.PI / 2);
    addSkubbBox(g, 0.44, 0.26, 0.48, x0 + 0.30, paxH, 7.66, lm.samlaFrosted, Math.PI / 2);

    // Slim 16 cm Utility Niche at South End (Z = 7.99..8.15): Folded Ironing Board + Umbrellas
    {
      const ib = new THREE.Group();
      ib.position.set(x0 + 0.28, 0, 8.07);
      const board = addBox(ib, 0.36, 1.24, 0.036, lm.skubbCream, 0, 0.64, 0.01);
      board.rotation.x = 0.04;
      addCyl(ib, 0.008, 0.008, 1.12, 8, mats.matteBlack, -0.10, 0.56, -0.02);
      addCyl(ib, 0.008, 0.008, 1.12, 8, mats.matteBlack, 0.10, 0.56, -0.02);
      // 2 slim umbrellas tucked beside ironing board
      addCyl(ib, 0.022, 0.014, 0.82, 8, lm.coatCharcoal, 0.22, 0.41, 0.0);
      addCyl(ib, 0.020, 0.012, 0.78, 8, lm.coatOlive, 0.27, 0.39, -0.02);
      g.add(ib);
    }

    // --- 2b. North Wall Shallow Open PAX 75×35×236 (X = 4.68..5.43, Z = 5.47..5.82) ---
    // Leaves full 79 cm clear aisle (X = 4.66..5.45) and stops 73 cm North of pocket door (Z = 6.55..7.35)!
    {
      const nPax = createPaxShell(0.75, paxH, 0.35);
      nPax.position.set(5.055, 0, z0); // faces South (+Z)
      g.add(nPax);

      // 7 tiers for shoes, handbags, hats & scarves
      const shelfYs = [0.28, 0.52, 0.78, 1.12, 1.46, 1.80, 2.10];
      for (const sy of shelfYs) {
        addBox(nPax, 0.714, 0.016, 0.32, lm.ikeaWhite, 0, sy, 0.175);
      }
      // Shoes on lower 3 shelves
      addShoePair(nPax, -0.20, 0.088, 0.18, lm.shoeBlack, 0, 0);
      addShoePair(nPax, 0.04, 0.088, 0.18, lm.shoeWhite, 0, 0);
      addShoePair(nPax, 0.24, 0.088, 0.18, lm.shoeLeather, 0, 0);
      addShoePair(nPax, -0.18, 0.288, 0.18, lm.shoeWhite, 0, 0);
      addShoePair(nPax, 0.16, 0.288, 0.18, lm.shoeBlack, 0, 0);
      addShoePair(nPax, -0.18, 0.528, 0.18, lm.shoeLeather, 0, 0);
      addShoePair(nPax, 0.16, 0.528, 0.18, lm.coatOlive, 0, 0);

      // Handbags & clutch totes on eye-level shelves (Y = 0.79, 1.13)
      for (const [hx, hy, mat] of [
        [-0.18, 0.79, lm.shoeLeather],
        [0.16, 0.79, lm.shoeBlack],
        [-0.16, 1.13, lm.coatCamel],
        [0.18, 1.13, lm.coatBurgundy],
      ]) {
        addBox(nPax, 0.24, 0.20, 0.11, mat, hx, hy + 0.10, 0.18);
        const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 6, 14, Math.PI), mat);
        hdl.position.set(hx, hy + 0.20, 0.18);
        hdl.castShadow = false;
        nPax.add(hdl);
      }
      // Hats & woven trays on upper shelves
      addCyl(nPax, 0.14, 0.14, 0.012, 16, lm.coatCamel, -0.16, 1.475, 0.18);
      addCyl(nPax, 0.08, 0.09, 0.09, 14, lm.coatCamel, -0.16, 1.52, 0.18);
      addSkubbBox(nPax, 0.30, 0.18, 0.28, 0.18, 1.47, 0.18, lm.skubbCream, 0);
      addSkubbBox(nPax, 0.64, 0.20, 0.28, 0, 1.81, 0.18, lm.skubbTaupe, 0);
      addSkubbBox(nPax, 0.64, 0.22, 0.30, 0, paxH, 0.18, lm.skubbCream, 0); // on top of PAX (Y=2.36..2.58)
    }

    return g;
  }

  // =========================================================================
  // 3. GARDEROBA MASTER — L-Shaped Open IKEA PAX + KOMPLEMENT (H = 2.36 -> Y = 3.15..5.51)
  //    Bounds: X = 12.52..15.15 (2.63 m), Z = 2.67..4.47 (1.80 m), Y = 3.15..5.75
  //    Shared elements kept clear & NOT duplicated:
  //      - Olive Velvet Waterfall Bench (X = 13.24..13.86, Z = 3.99..4.33, Y = 3.15..3.63)
  //      - South Wall Mirror (X = 13.12..13.86, Z = 4.458), F_SKT_16 & sw_F14A (X = 14.01, Z = 4.47)
  //      - South Archway (X = 14.10..15.00, Z = 4.47), East Window (X = 15.15, Z = 3.87..4.47)
  // =========================================================================
  function buildIkeaGarderobaMaster() {
    const g = new THREE.Group();
    g.name = 'IkeaGarderobaMaster';

    const x0 = 12.52;
    const z0 = 2.67;
    const paxH = 2.36; // top at Y = 3.15 + 2.36 = 5.51 (leaving 24 cm for SKUBB boxes below ceiling 5.75!)
    const paxD = 0.58;

    // --- 3a. West Wall Open PAX 100×58 + 75×58 = 175 cm (X = 12.52..13.10, Z = 2.69..4.44) ---
    // Module W1 (North-West Corner): PAX 100×58×236 (Z = 2.69..3.69) — long dresses + open shelves (no drawers crossing N corner)
    {
      const w1 = createPaxShell(1.00, paxH, paxD);
      w1.rotation.y = Math.PI / 2;
      w1.position.set(x0, Y_PIETRO, 3.19);
      g.add(w1);

      // Bottom open shoe/bag deck + high dress rail + warm ÖVERSIDAN LED strip
      addBox(w1, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 0.36, paxD / 2);
      addBox(w1, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 2.04, paxD / 2);
      addBox(w1, 0.92, 0.008, 0.016, lm.ledWarm, 0, 2.025, paxD - 0.05);
      const rail = addCyl(w1, 0.012, 0.012, 0.96, 10, mats.brushedNickel, 0, 1.94, 0.30);
      rail.rotation.z = Math.PI / 2;

      // Long dresses & shirts hanging (accessible East of Z = 3.25!)
      const dressMats = [lm.coatCream, lm.coatOlive, lm.coatBurgundy, lm.coatCamel, lm.coatCharcoal];
      for (let i = 0; i < dressMats.length; i++) {
        addGarment(w1, -0.34 + i * 0.165, 1.94, 0.30, dressMats[i], 1.18 + (i % 2) * 0.12, Math.PI / 2);
      }
      addShoePair(w1, -0.24, 0.09, 0.32, lm.shoeBlack, 0, 0);
      addShoePair(w1, 0.04, 0.09, 0.32, lm.shoeLeather, 0, 0);
      addShoePair(w1, 0.30, 0.09, 0.32, lm.shoeWhite, 0, 0);
      addSkubbBox(w1, 0.42, 0.22, 0.44, -0.24, 2.05, 0.30, lm.skubbCream, 0);
      addSkubbBox(w1, 0.42, 0.22, 0.44, 0.24, 2.05, 0.30, lm.skubbTaupe, 0);
    }

    // Module W2 (South-West): PAX 75×58×236 (Z = 3.69..4.44) — glass-front KOMPLEMENT drawers + shirt rail + ÖVERSIDAN LED
    // Note: Lower 2 drawers (Y = 3.23..3.63) are static to never collide with Olive Bench (X=13.24..13.86, Y=3.15..3.63);
    //       Upper 2 glass-front drawers (Y = 3.69..4.09) are interactive (slideX +0.34, cleanly ABOVE bench top 3.63!).
    {
      const w2 = createPaxShell(0.75, paxH, paxD);
      w2.rotation.y = Math.PI / 2;
      w2.position.set(x0, Y_PIETRO, 4.065);
      g.add(w2);

      // 2 Static lower KOMPLEMENT drawers (Y_rel = 0.09..0.49 -> world 3.24..3.64)
      for (const cy of [0.19, 0.39]) {
        addBox(w2, 0.71, 0.192, 0.018, lm.ikeaWhite, 0, cy, paxD - 0.012);
        addBox(w2, 0.67, 0.012, 0.006, lm.feltGrey, 0, cy + 0.084, paxD - 0.002);
      }

      // 2 Interactive Glass-Front KOMPLEMENT drawers (world Y = 3.69..4.09, cleanly clearing bench top 3.63!)
      for (const [idx, y0r, y1r] of [[1, 0.54, 0.74], [2, 0.74, 0.94]]) {
        const h = y1r - y0r - 0.006;
        const cont = new THREE.Group();
        cont.position.set(x0 + paxD - 0.012, Y_PIETRO + (y0r + y1r) / 2, 4.065);
        g.add(cont);

        const mover = new THREE.Group();
        cont.add(mover);

        const dw = 0.71;
        addBox(mover, 0.018, 0.036, dw, lm.ikeaWhite, 0, -h / 2 + 0.018, 0);
        addBox(mover, 0.018, 0.024, dw, lm.ikeaWhite, 0, h / 2 - 0.012, 0);
        for (const sz of [-dw / 2 + 0.014, dw / 2 - 0.014]) addBox(mover, 0.018, h, 0.028, lm.ikeaWhite, 0, 0, sz);
        addBox(mover, 0.006, h - 0.06, dw - 0.056, lm.glassAlpha, 0, 0.006, 0);

        const dBox = createDrawerCarcass(dw - 0.02, h - 0.03, 0.46, lm.ikeaWhiteInterior);
        dBox.rotation.y = Math.PI / 2;
        dBox.position.set(-0.01, -0.008, 0);
        mover.add(dBox);
        addFoldedStack(mover, -0.23, -h / 2 + 0.022, -0.15, 0.34, 0.28, [lm.coatCream, lm.coatCamel]);
        addFoldedStack(mover, -0.23, -h / 2 + 0.022, 0.16, 0.34, 0.28, [lm.coatOlive, lm.coatBurgundy]);

        interactives?.registerOpenable({
          id: `ikea_master_w_glass_${idx}`,
          label: `PAX Master — szklana szuflada zach. #${idx}`,
          type: 'slideX',
          object: mover,
          closedVal: 0,
          openVal: 0.34,
        });
      }

      // Deck above glass drawers (Y_rel = 0.96) + shirt rail (Y_rel = 1.94) + top shelf (Y_rel = 2.04) + ÖVERSIDAN LED
      addBox(w2, 0.714, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 0.96, paxD / 2);
      addBox(w2, 0.714, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 2.04, paxD / 2);
      addBox(w2, 0.67, 0.008, 0.016, lm.ledWarm, 0, 2.025, paxD - 0.05);
      const rail = addCyl(w2, 0.012, 0.012, 0.71, 10, mats.brushedNickel, 0, 1.94, 0.30);
      rail.rotation.z = Math.PI / 2;

      const shirtMats = [lm.coatCream, lm.coatOlive, lm.coatCamel, lm.coatNavy];
      for (let i = 0; i < shirtMats.length; i++) {
        addGarment(w2, -0.22 + i * 0.145, 1.94, 0.30, shirtMats[i], 0.78, Math.PI / 2);
      }
      addSkubbBox(w2, 0.56, 0.22, 0.44, 0, 2.05, 0.30, lm.skubbCream, 0);
    }

    // --- 3b. North Wall Open PAX 100×58 + 100×58 = 200 cm (X = 13.12..15.12, Z = 2.67..3.25) ---
    // Slides South (+Z up to 3.63 -> 36 cm clear of Olive Bench at Z = 3.99 & 84 cm clear of Archway at Z = 4.47!)
    // Module N1 (Center-North): PAX 100×58×236 (X = 13.12..14.12) — 2 white drawers + glass drawer + jewelry tray + folded sweaters
    {
      const n1 = createPaxShell(1.00, paxH, paxD);
      n1.position.set(13.62, Y_PIETRO, z0); // faces South (+Z)
      g.add(n1);

      // Helper for North PAX clickable drawers / pull-out trays sliding South (+Z)
      const addNorthPaxSlide = ({ id, label, cx, y0r, y1r, kind }) => {
        const h = y1r - y0r - 0.006;
        const cont = new THREE.Group();
        cont.position.set(cx, Y_PIETRO + (y0r + y1r) / 2, z0 + paxD - 0.012);
        g.add(cont);

        const mover = new THREE.Group();
        cont.add(mover);

        const dw = 0.96;
        if (kind === 'glass') {
          addBox(mover, dw, 0.036, 0.018, lm.ikeaWhite, 0, -h / 2 + 0.018, 0);
          addBox(mover, dw, 0.024, 0.018, lm.ikeaWhite, 0, h / 2 - 0.012, 0);
          for (const sx of [-dw / 2 + 0.014, dw / 2 - 0.014]) addBox(mover, 0.028, h, 0.018, lm.ikeaWhite, sx, 0, 0);
          addBox(mover, dw - 0.056, h - 0.06, 0.006, lm.glassAlpha, 0, 0.006, 0);
          const dBox = createDrawerCarcass(dw - 0.02, h - 0.03, 0.48, lm.ikeaWhiteInterior);
          dBox.position.set(0, -0.008, -0.01);
          mover.add(dBox);
          addFoldedStack(mover, -0.22, -h / 2 + 0.022, -0.24, 0.36, 0.34, [lm.coatCream, lm.coatCamel]);
          addFoldedStack(mover, 0.22, -h / 2 + 0.022, -0.24, 0.36, 0.34, [lm.coatOlive, lm.coatBurgundy]);
        } else if (kind === 'jewelry') {
          // KOMPLEMENT felt-lined pull-out jewelry & watch tray
          addBox(mover, dw, h, 0.016, lm.ikeaWhite, 0, 0, 0);
          addBox(mover, dw - 0.04, 0.012, 0.48, lm.feltGrey, 0, -h / 2 + 0.008, -0.25);
          // Compartments + watches/jewelry accents
          for (const dx of [-0.30, -0.10, 0.10, 0.30]) {
            addBox(mover, 0.010, 0.034, 0.46, lm.feltGrey, dx, -h / 2 + 0.024, -0.25);
          }
          addBox(mover, dw - 0.04, 0.034, 0.010, lm.feltGrey, 0, -h / 2 + 0.024, -0.25);
          for (const jx of [-0.20, 0.0, 0.20]) {
            addCyl(mover, 0.020, 0.020, 0.012, 12, lm.goldAccent, jx, -h / 2 + 0.020, -0.14);
            addCyl(mover, 0.016, 0.016, 0.010, 12, mats.brushedNickel, jx, -h / 2 + 0.020, -0.34);
          }
        } else {
          addBox(mover, dw, h, 0.018, lm.ikeaWhite, 0, 0, 0);
          addBox(mover, dw - 0.04, 0.012, 0.006, lm.feltGrey, 0, h / 2 - 0.012, 0.008);
          const dBox = createDrawerCarcass(dw - 0.02, h - 0.03, 0.48, lm.ikeaWhiteInterior);
          dBox.position.set(0, -0.008, -0.01);
          mover.add(dBox);
          addSkubbBox(mover, 0.40, 0.11, 0.36, -0.22, -h / 2 + 0.022, -0.24, lm.skubbCream, 0);
          addSkubbBox(mover, 0.40, 0.11, 0.36, 0.22, -h / 2 + 0.022, -0.24, lm.skubbTaupe, 0);
        }

        interactives?.registerOpenable({
          id,
          label,
          type: 'slideZ',
          object: mover,
          closedVal: 0,
          openVal: 0.36,
        });
      };

      addNorthPaxSlide({ id: 'ikea_master_n1_d1', label: 'PAX Master — szuflada płn. #1', cx: 13.62, y0r: 0.09, y1r: 0.29, kind: 'solid' });
      addNorthPaxSlide({ id: 'ikea_master_n1_d2', label: 'PAX Master — szuflada płn. #2', cx: 13.62, y0r: 0.29, y1r: 0.49, kind: 'solid' });
      addNorthPaxSlide({ id: 'ikea_master_n1_glass', label: 'PAX Master — szklana szuflada płn.', cx: 13.62, y0r: 0.49, y1r: 0.69, kind: 'glass' });
      addNorthPaxSlide({ id: 'ikea_master_n1_jewelry', label: 'PAX Master — tacka KOMPLEMENT na biżuterię', cx: 13.62, y0r: 0.70, y1r: 0.79, kind: 'jewelry' });

      // Glass display shelf directly above jewelry tray (Y_rel = 0.87) + 3 shelves for folded sweaters & bags + ÖVERSIDAN LED
      addBox(n1, 0.96, 0.010, paxD - 0.04, lm.glassAlpha, 0, 0.87, paxD / 2);
      for (const sy of [1.22, 1.58, 1.94]) {
        addBox(n1, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, sy, paxD / 2);
      }
      addBox(n1, 0.92, 0.008, 0.016, lm.ledWarm, 0, 2.33, paxD - 0.05);

      // Folded cashmere sweaters & designer handbags
      addFoldedStack(n1, -0.23, 0.88, 0.30, 0.36, 0.32, [lm.coatCream, lm.coatCamel, lm.coatOlive, lm.coatCream]);
      addFoldedStack(n1, 0.23, 0.88, 0.30, 0.36, 0.32, [lm.coatCharcoal, lm.coatBurgundy, lm.coatCream]);
      addFoldedStack(n1, -0.23, 1.23, 0.30, 0.36, 0.32, [lm.coatOlive, lm.coatCream, lm.coatCamel]);
      // Leather handbag & structured tote on Y = 1.23
      addBox(n1, 0.24, 0.20, 0.12, lm.shoeLeather, 0.22, 1.33, 0.30);
      addFoldedStack(n1, -0.23, 1.59, 0.30, 0.36, 0.32, [lm.coatNavy, lm.coatCream, lm.coatCamel]);
      addSkubbBox(n1, 0.40, 0.22, 0.42, 0.23, 1.59, 0.30, lm.skubbCream, 0);
      addSkubbBox(n1, 0.42, 0.24, 0.44, -0.24, 1.95, 0.30, lm.skubbCream, 0);
      addSkubbBox(n1, 0.42, 0.24, 0.44, 0.24, 1.95, 0.30, lm.skubbTaupe, 0);
    }

    // Module N2 (East-North): PAX 100×58×236 (X = 14.12..15.12) — pull-out KOMPLEMENT trouser rack + blazers rail + ÖVERSIDAN LED
    {
      const n2 = createPaxShell(1.00, paxH, paxD);
      n2.position.set(14.62, Y_PIETRO, z0); // faces South (+Z)
      g.add(n2);

      // Pull-out KOMPLEMENT trouser hanger rack (interactive slideZ +0.36 at Y_rel = 0.72)
      const trCont = new THREE.Group();
      trCont.position.set(14.62, Y_PIETRO + 0.72, z0 + paxD / 2);
      g.add(trCont);

      const trMover = new THREE.Group();
      trCont.add(trMover);

      // Slim steel pull-out perimeter frame + 8 trouser rails with folded wool trousers
      addBox(trMover, 0.94, 0.022, 0.018, lm.boaxelMetal, 0, 0, paxD / 2 - 0.025);
      addBox(trMover, 0.94, 0.022, 0.018, lm.boaxelMetal, 0, 0, -paxD / 2 + 0.04);
      for (const sx of [-0.46, 0.46]) addBox(trMover, 0.018, 0.022, paxD - 0.06, lm.boaxelMetal, sx, 0, 0.01);

      const trMats = [lm.coatCharcoal, lm.coatCamel, lm.coatNavy, lm.coatOlive, lm.coatCream, lm.coatCharcoal, lm.coatCamel];
      for (let i = 0; i < trMats.length; i++) {
        const tx = -0.36 + i * 0.12;
        const bar = addCyl(trMover, 0.005, 0.005, paxD - 0.09, 6, mats.brushedNickel, tx, 0, 0.01);
        bar.rotation.x = Math.PI / 2;
        // Draped folded trousers hanging cleanly down 54 cm (Y_rel 0.72 -> 0.18, above plinth 0.09!)
        addBox(trMover, 0.036, 0.52, 0.34, trMats[i], tx, -0.26, 0.01);
      }

      interactives?.registerOpenable({
        id: 'ikea_master_n2_trousers',
        label: 'PAX Master — wysuwany wieszak KOMPLEMENT na spodnie',
        type: 'slideZ',
        object: trMover,
        closedVal: 0,
        openVal: 0.36,
      });

      // Mid shelf above trouser rack (Y_rel = 0.88) + blazer clothes rail (Y_rel = 1.94) + top shelf (Y_rel = 2.04) + ÖVERSIDAN LED
      addBox(n2, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 0.88, paxD / 2);
      addBox(n2, 0.964, 0.018, paxD - 0.03, lm.ikeaWhite, 0, 2.04, paxD / 2);
      addBox(n2, 0.92, 0.008, 0.016, lm.ledWarm, 0, 2.025, paxD - 0.05);
      const rail = addCyl(n2, 0.012, 0.012, 0.96, 10, mats.brushedNickel, 0, 1.94, 0.30);
      rail.rotation.z = Math.PI / 2;

      const blazerMats = [lm.coatNavy, lm.coatCamel, lm.coatCharcoal, lm.coatCream, lm.coatOlive, lm.coatBurgundy];
      for (let i = 0; i < blazerMats.length; i++) {
        addGarment(n2, -0.37 + i * 0.145, 1.94, 0.30, blazerMats[i], 0.84, Math.PI / 2);
      }
      addSkubbBox(n2, 0.42, 0.22, 0.44, -0.24, 2.05, 0.30, lm.skubbTaupe, 0);
      addSkubbBox(n2, 0.42, 0.22, 0.44, 0.24, 2.05, 0.30, lm.skubbCream, 0);
    }

    // --- 3c. Discreet White IKEA BESTÅ Concealment Cabinet (X=14.62..15.14, Z=3.27..3.85, Y=3.15..3.79) ---
    // Hides the bolted Class S1 Safe (Konsmetal Koliber 2.0 43: X=14.792..15.145, Z=3.37..3.74, Y=3.27..3.702)!
    {
      const scX0 = 14.62;
      const scX1 = 15.14;
      const scZ0 = 3.27;
      const scZ1 = 3.85;
      const scH = 0.64;
      // Carcass: 12 cm reinforced plinth deck matching safe sy0=Y_PIETRO+0.12, top lid (0.64), North & South cheeks (open back to East wall!)
      addBox(g, scX1 - scX0, 0.12, scZ1 - scZ0, lm.ikeaWhite, (scX0 + scX1) * 0.5, Y_PIETRO + 0.06, (scZ0 + scZ1) * 0.5);
      addBox(g, scX1 - scX0, 0.022, scZ1 - scZ0, lm.ikeaWhite, (scX0 + scX1) * 0.5, Y_PIETRO + scH - 0.011, (scZ0 + scZ1) * 0.5);
      addBox(g, scX1 - scX0, scH, 0.020, lm.ikeaWhite, (scX0 + scX1) * 0.5, Y_PIETRO + scH * 0.5, scZ0 + 0.010);
      addBox(g, scX1 - scX0, scH, 0.020, lm.ikeaWhite, (scX0 + scX1) * 0.5, Y_PIETRO + scH * 0.5, scZ1 - 0.010);
      // Small ceramic watch/valet tray resting neatly on top of the concealment cabinet
      addCyl(g, 0.09, 0.08, 0.018, 16, lm.skubbCream, 14.88, Y_PIETRO + scH + 0.009, 3.56);

      // Interactive white push-to-open door hinged South at Z=3.84 -> swings outward West (-X) revealing S1 safe!
      const scDoorW = 0.56;
      const scDoorH = scH - 0.02;
      const scPiv = new THREE.Group();
      scPiv.position.set(scX0, Y_PIETRO + 0.01, scZ1 - 0.01);
      g.add(scPiv);
      addBox(scPiv, 0.020, scDoorH, scDoorW, lm.ikeaWhite, 0.010, scDoorH * 0.5, -scDoorW * 0.5);
      interactives?.registerOpenable({
        id: 'ikea_master_safe_cab',
        label: 'Szafka IKEA BESTÅ maskująca sejf S1 (Garderoba Master)',
        type: 'hingeY',
        object: scPiv,
        closedVal: 0,
        openVal: 1.52,
      });
    }

    // Above 236 cm PAX tops (Y = 5.51..5.72, 21 cm tall SKUBB boxes clearing ceiling 5.75!)
    const topY = Y_PIETRO + paxH; // 5.51
    for (const [bx, mat] of [[13.40, lm.skubbCream], [13.92, lm.skubbTaupe], [14.44, lm.skubbCream], [14.92, lm.skubbTaupe]]) {
      addSkubbBox(g, 0.44, 0.20, 0.46, bx, topY, z0 + 0.30, mat, 0);
    }
    for (const [bz, mat] of [[3.04, lm.skubbTaupe], [3.58, lm.skubbCream], [4.12, lm.skubbTaupe]]) {
      addSkubbBox(g, 0.44, 0.20, 0.46, x0 + 0.30, topY, bz, mat, Math.PI / 2);
    }

    return g;
  }

  const pantry = buildIkeaPantry();
  const garderobaParter = buildIkeaGarderobaParter();
  const garderobaMaster = buildIkeaGarderobaMaster();

  const parterGroup = new THREE.Group();
  parterGroup.name = 'IkeaClosetsParter';
  parterGroup.add(pantry, garderobaParter);

  const pietroGroup = new THREE.Group();
  pietroGroup.name = 'IkeaClosetsPietro';
  pietroGroup.add(garderobaMaster);

  return {
    parterGroup,
    pietroGroup,
    groups: { pantry, garderobaParter, garderobaMaster },
  };
}

import * as THREE from 'three';

/**
 * Builds Phase 5 Technical & Utility Rooms (completing 100% of Sąsiedzka 3D):
 * 1. Kotłownia (p_oos_sw, Parter X=0.00..2.30, Z=6.00..8.15, Y=0.00..2.80, terrazzoGround)
 *    - Masonry 2-flue chimney/MEP shaft in NW corner (X=0.00..0.36, Z=6.12..6.75, Y=0.00..2.80, per 01.pdf!)
 *    - Viessmann Vitodens 100-W 19 kW condensing gas boiler (X=0.52..0.92, Y=1.24..1.94) + concentric Ø60/100 flue
 *      into NW chimney + yellow g40 gas pipe/shutoff + Gazex DK-12 gas detector (Y=2.42..2.56)
 *    - Viessmann Vitocell 100-W CUGB 150L DHW cylinder below boiler (X=0.43..1.01, Z=6.04..6.64, Y=0.00..0.98)
 *    - Future Heat Pump reserve: sealed Ø110 wall sleeve (X=0.44, Y=0.35, Z=8.13) + P_SKT_39 400V clearance (x=1.04, Y=1.82)
 *    - Viessmann Aquahome 20-N (X=1.08..1.52) + UFH manifold (X=1.58..2.22) + Zehnder ComfoAir Q350 (Y=1.42..2.27)
 *    - Huawei SUN2000-10KTL-M1 PV inverter + Hager Golf VF418PD RG board (interactive door) + IKEA BROR 65x40x190
 *    - Floor drain + AROT Ø50 fiber entry; preserves ext_p_w3 landing, ext_p_s1 window & P_SKT_34!
 * 2. Pralnia (f_pralnia, Piętro X=8.12..10.98, Z=4.17..5.98, Y=3.15..5.75, terrazzoGround)
 *    - Side-by-side Bosch Serie 6 WGG244F9PL washer (X=8.16..8.76) + WQG245D0PL dryer (X=8.80..9.40) under ONE
 *      full-width 286x64 cm sinkless IKEA SÄLJAN oak folding countertop (X=8.12..10.98, Y=4.02..4.058, NO sink!)
 *    - IKEA ENHET 60x60 supplies cabinet (X=9.44..10.04) + 3x ENHET 60x32x75 upper cabinets (X=8.14..9.94) + MULIG rail
 *    - 90 cm OPEN Master-Bath pass-through laundry chute bay (X=10.08..10.98): IKEA JONAXEL sorter + low catch basket
 *      directly below live bath_master_vanity_laundry cutout (X=10.62..10.96, Y=3.55..3.93, Z=5.935..5.98)!
 *    - Expanded Clothes Drying Zone: freestanding winged Leifheit Pegasus 180 Solid (55 cm deep Z=4.22..4.77)
 *      + 6-rod ceiling drying rack + West wall Leifheit Telegant 81 & folded IKEA DÄNKA ironing board!
 * 3. Schowek (f_oos_nm, Piętro X=3.50..5.30, Z=0.00..2.01, Y=3.15..5.75, oakHerringbone)
 *    - U-shape IKEA BOAXEL wall shelving system (H=240 cm) with full brackets + SAMLA bins + wheeled suitcases
 *    - SE wall cordless stick-vacuum charging dock (lowered cleanly below sw_F20A & F_SKT_37); outward door X=4.20..5.10!
 */
export function buildUtilityRooms({ mats, interactives }) {
  const kotlowniaGroup = new THREE.Group();
  kotlowniaGroup.name = 'KotlowniaRoom';

  const pralniaGroup = new THREE.Group();
  pralniaGroup.name = 'PralniaRoom';

  const schowekGroup = new THREE.Group();
  schowekGroup.name = 'SchowekRoom';

  // Lightweight local materials calibrated to pe es studio ACES Filmic palette (ZERO transmission!)
  const localMats = {
    applianceWhite: new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.28, metalness: 0.08 }),
    applianceGrey: new THREE.MeshStandardMaterial({ color: 0x565c64, roughness: 0.36, metalness: 0.45 }),
    darkControl: new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.22, metalness: 0.18 }),
    portholeGlass: new THREE.MeshPhysicalMaterial({
      color: 0x1b2228,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      clearcoat: 0.65,
    }),
    drumSteel: new THREE.MeshStandardMaterial({ color: 0xadb4bc, roughness: 0.28, metalness: 0.84 }),
    copperPipe: new THREE.MeshStandardMaterial({ color: 0xb6724c, roughness: 0.34, metalness: 0.82 }),
    ductSilver: new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.44, metalness: 0.64 }),
    // Rigid graphite EPP ventilation ducts (lesson from real boiler room: avoid silver flex/"harmonijki")
    eppGraphite: new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.92, metalness: 0.02 }),
    pipeInsul: new THREE.MeshStandardMaterial({ color: 0x383c42, roughness: 0.88, metalness: 0.04 }),
    pexRed: new THREE.MeshStandardMaterial({ color: 0xb04538, roughness: 0.55, metalness: 0.04 }),
    pexBlue: new THREE.MeshStandardMaterial({ color: 0x3b6fa0, roughness: 0.55, metalness: 0.04 }),
    gasYellow: new THREE.MeshStandardMaterial({ color: 0xdca828, roughness: 0.48, metalness: 0.14 }),
    ledGreen: new THREE.MeshStandardMaterial({ color: 0x52f27a, emissive: 0x2de05a, emissiveIntensity: 2.0, roughness: 0.2 }),
    ledCyan: new THREE.MeshStandardMaterial({ color: 0x70d8ff, emissive: 0x34b8ff, emissiveIntensity: 1.7, roughness: 0.2 }),
    ledAmber: new THREE.MeshStandardMaterial({ color: 0xffc44d, emissive: 0xffa01a, emissiveIntensity: 1.8, roughness: 0.2 }),
    sinkSteel: new THREE.MeshStandardMaterial({ color: 0xc2c7cc, roughness: 0.28, metalness: 0.86 }),
    sinkDeep: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.34, metalness: 0.82 }),
    warmInterior: new THREE.MeshStandardMaterial({ color: 0xdcd6cb, roughness: 0.80, metalness: 0.02 }),
    samlaFrosted: new THREE.MeshPhysicalMaterial({
      color: 0xe6eae8,
      roughness: 0.42,
      metalness: 0.02,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
    suitcaseOlive: new THREE.MeshStandardMaterial({ color: 0x4b5542, roughness: 0.42, metalness: 0.14 }),
    suitcaseSand: new THREE.MeshStandardMaterial({ color: 0xc2b6a4, roughness: 0.44, metalness: 0.10 }),
    laundryLinen: new THREE.MeshStandardMaterial({ color: 0xe8e2d7, roughness: 0.92, metalness: 0 }),
    laundrySlate: new THREE.MeshStandardMaterial({ color: 0x6f8291, roughness: 0.90, metalness: 0 }),
    laundrySage: new THREE.MeshStandardMaterial({ color: 0x86947c, roughness: 0.90, metalness: 0 }),
    saltBagBlue: new THREE.MeshStandardMaterial({ color: 0x4b7496, roughness: 0.72, metalness: 0.04 }),
    ironCover: new THREE.MeshStandardMaterial({ color: 0xd4cdc0, roughness: 0.88, metalness: 0 }),
    thuleBlack: new THREE.MeshStandardMaterial({ color: 0x222529, roughness: 0.78, metalness: 0.06 }),
    thuleSlate: new THREE.MeshStandardMaterial({ color: 0x3f586c, roughness: 0.82, metalness: 0.04 }),
    thuleMesh: new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.65, metalness: 0.05, transparent: true, opacity: 0.52 }),
    bikeFrameTeal: new THREE.MeshStandardMaterial({ color: 0x2d5e66, roughness: 0.36, metalness: 0.45 }),
    bikeFrameTerracotta: new THREE.MeshStandardMaterial({ color: 0xa9523b, roughness: 0.38, metalness: 0.42 }),
    bikeFrameOlive: new THREE.MeshStandardMaterial({ color: 0x5c7347, roughness: 0.40, metalness: 0.38 }),
    bikeFrameGold: new THREE.MeshStandardMaterial({ color: 0xcba032, roughness: 0.32, metalness: 0.65 }),
    tireRubber: new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.90, metalness: 0.04 }),
    reflectorOrange: new THREE.MeshStandardMaterial({ color: 0xe66f24, roughness: 0.35, metalness: 0.10 }),
  };

  // Shared Geometry Helpers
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

  function tubeBetween(p1, p2, r, mat, segs = 8, castShadow = false) {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const dir = new THREE.Vector3().subVectors(v2, v1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, segs), mat);
    mesh.position.addVectors(v1, v2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  }

  function makePullHandle(w, h, d, x, y, z, mat = mats.brushedNickel) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    return mesh;
  }

  // =========================================================================
  // 1. KOTŁOWNIA (p_oos_sw, Parter X=0.00..2.30, Z=6.00..8.15, Y=0.00..2.80)
  //    Clears ext_p_w3 (X=0, Z=6.85..7.75), ext_p_s1 (Z=8.15, X=1.40..2.00) & P_SKT_34 (2.292, 1.40, 6.85)!
  // =========================================================================
  {
    const K = kotlowniaGroup;
    const bbH = 0.08;
    const bbT = 0.010;
    // Clean ceramic/white baseboards along exposed walls
    K.add(boxBounds(0.0, 2.30, 0, bbH, 6.00, 6.00 + bbT, mats.whiteMdf, false, true));
    K.add(boxBounds(2.30 - bbT, 2.30, 0, bbH, 6.00, 8.15, mats.whiteMdf, false, true));
    K.add(boxBounds(0.0, 1.40, 0, bbH, 8.15 - bbT, 8.15, mats.whiteMdf, false, true));
    K.add(boxBounds(2.00, 2.30, 0, bbH, 8.15 - bbT, 8.15, mats.whiteMdf, false, true));
    K.add(boxBounds(0.0, bbT, 0, bbH, 6.00, 6.85, mats.whiteMdf, false, true));
    K.add(boxBounds(0.0, bbT, 0, bbH, 7.75, 8.15, mats.whiteMdf, false, true));

    // Helper: create a sub-group in Kotłownia and register hover info tooltip (Orbit + FPS walkthrough)
    const addInfoGroup = (id, label, buildFn) => {
      const grp = new THREE.Group();
      grp.name = id;
      buildFn(grp);
      K.add(grp);
      interactives?.registerInfo?.({ id, label, object: grp });
      return grp;
    };

    // --- 1.0 Masonry 2-Flue Chimney / MEP Shaft (NW corner per 01.pdf: X=0.00..0.36, Z=6.12..6.75, Y=0.00..2.80) ---
    addInfoGroup('kotlownia_chimney', 'Komin spalinowy + szacht instalacyjny NW (wyczystka + pion czerpni/wyrzutni na strych/dach)', (g) => {
      g.add(boxBounds(0.00, 0.36, 0.0, 2.80, 6.12, 6.75, mats.wallWhite, true, true));
      // Baseboards wrapping chimney East & South faces + brushed-nickel inspection hatch (wyczystka)
      g.add(boxBounds(0.36, 0.37, 0.0, bbH, 6.12, 6.76, mats.whiteMdf, false, true));
      g.add(boxBounds(0.00, 0.37, 0.0, bbH, 6.75, 6.76, mats.whiteMdf, false, true));
      g.add(boxBounds(0.358, 0.372, 0.38, 0.56, 6.36, 6.52, mats.brushedNickel, false, true));
      // Clean wall alcove fill behind chimney (Z=6.00..6.12, X=0.00..0.36) as technical pipe chase riser
      g.add(boxBounds(0.00, 0.36, 0.0, 2.80, 6.00, 6.12, mats.wallWhite, false, true));
    });

    // --- 1A. Viessmann Vitodens 100-W 19 kW Gas Boiler (40x36x70 cm) + Upgraded Vitocell 100-W 200L DHW Cylinder ---
    // Realistic 200L floor-standing DHW cylinder for 4-person 211 m² house (heat-pump ready: 60x60x126 cm, X=0.43..1.03, Z=6.04..6.64, Y=0.00..1.26)
    addInfoGroup('kotlownia_cwu', 'Zasobnik CWU Viessmann Vitocell 100-W 200 L (gotowy pod przyszłą pompę ciepła)', (g) => {
      g.add(boxBounds(0.43, 1.03, 0.02, 1.235, 6.04, 6.64, localMats.applianceWhite, true, true));
      g.add(boxBounds(0.45, 1.01, 0.0, 0.02, 6.06, 6.62, mats.matteBlack, false, true));
      g.add(boxBounds(0.43, 1.03, 1.235, 1.26, 6.04, 6.64, localMats.applianceGrey, false, true));
    });
    // Viessmann Vitodens 100-W B1HF hanging condensing boiler cleanly above 200L cylinder (40x36x70 cm, X=0.52..0.92, Z=6.02..6.38, Y=1.46..2.16)
    addInfoGroup('kotlownia_boiler', 'Kocioł gazowy kondensacyjny Viessmann Vitodens 100-W (19 kW) + komin Ø60/100', (g) => {
      g.add(boxBounds(0.52, 0.92, 1.46, 2.16, 6.02, 6.38, localMats.applianceWhite, true, true));
      // Signature Viessmann lower dark-anthracite touch control fascia + cyan OLED + manometer dial
      g.add(boxBounds(0.54, 0.90, 1.50, 1.65, 6.378, 6.388, localMats.darkControl, false, true));
      g.add(boxBounds(0.67, 0.77, 1.545, 1.605, 6.386, 6.392, localMats.ledCyan, false, false));
      g.add(boxBounds(0.84, 0.855, 1.57, 1.585, 6.386, 6.392, localMats.ledGreen, false, false));
      // Concentric Ø60/100 flue pipe rising from boiler top (X=0.72, Y=2.16..2.38) & elbowing West into NW chimney (X=0.36)!
      const flueVert = cyl(0.052, 0.052, 0.23, localMats.applianceWhite, 14, false, true);
      flueVert.position.set(0.72, 2.275, 6.18);
      const flueHoriz = cyl(0.052, 0.052, 0.38, localMats.applianceWhite, 14, false, true);
      flueHoriz.rotation.z = Math.PI / 2;
      flueHoriz.position.set(0.54, 2.38, 6.18);
      const flueCollar = cyl(0.072, 0.072, 0.018, localMats.applianceWhite, 14, false, false);
      flueCollar.rotation.z = Math.PI / 2;
      flueCollar.position.set(0.368, 2.38, 6.18);
      g.add(flueVert, flueHoriz, flueCollar);
      // Copper DHW & heating connection pipes between Vitodens boiler & Vitocell 200L cylinder (Y=1.26..1.46)
      for (const px of [0.58, 0.65, 0.79, 0.86]) {
        const cPipe = cyl(0.012, 0.012, 0.21, localMats.copperPipe, 8, false, true);
        cPipe.position.set(px, 1.36, 6.16);
        g.add(cPipe);
      }
    });
    // Yellow-marked gas supply pipe (g 40) from West/chimney chase (X=0.36..0.72, Y=1.34) + manual yellow shut-off valve!
    addInfoGroup('kotlownia_gas', 'Przyłącze gazu g40 + zawór odcinający (żółty)', (g) => {
      const gasHoriz = cyl(0.013, 0.013, 0.36, localMats.gasYellow, 10, false, true);
      gasHoriz.rotation.z = Math.PI / 2;
      gasHoriz.position.set(0.54, 1.34, 6.06);
      const gasVert = cyl(0.013, 0.013, 0.13, localMats.gasYellow, 10, false, true);
      gasVert.position.set(0.72, 1.40, 6.06);
      g.add(boxBounds(0.41, 0.47, 1.315, 1.365, 6.045, 6.085, localMats.gasYellow, false, false));
      g.add(boxBounds(0.43, 0.45, 1.365, 1.435, 6.065, 6.085, localMats.gasYellow, false, false));
      g.add(gasHoriz, gasVert);
    });
    // Gazex DK-12 Natural Gas (Methane) Detector mounted high ~28 cm below ceiling (X=0.88..0.965, Y=2.48..2.62)
    addInfoGroup('kotlownia_gazex', 'Detektor metanu Gazex DK-12 (czujnik gazu ziemnego pod sufitem)', (g) => {
      g.add(boxBounds(0.88, 0.965, 2.48, 2.62, 6.002, 6.056, localMats.applianceWhite, false, true));
      g.add(boxBounds(0.916, 0.928, 2.57, 2.582, 6.054, 6.060, localMats.ledGreen, false, false));
    });
    // Future Heat Pump Reserve: sealed Ø110 hydraulic/refrigerant wall sleeve in SW exterior wall (X=0.44, Y=0.35, Z=8.13)
    addInfoGroup('kotlownia_hp_sleeve', 'Rezerwa pod przyszłą pompę ciepła — zaślepiony przepust Ø110 w ścianie SW', (g) => {
      const hpSleeve = cyl(0.062, 0.062, 0.036, localMats.applianceGrey, 14, false, true);
      hpSleeve.rotation.x = Math.PI / 2;
      hpSleeve.position.set(0.44, 0.35, 8.132);
      g.add(hpSleeve);
    });

    // --- 1B. Viessmann Aquahome 20-N Water Softener (43.8x52.4x108.6 cm, X=1.08..1.52) ---
    // Bounds: X = 1.08..1.52, Z = 6.04..6.56, Y = 0.00..1.086 (aligned with P_SKT_40 at x=1.30!)
    addInfoGroup('kotlownia_softener', 'Zmiękczacz wody Viessmann Aquahome 20-N + 2 filtry wstępne narurowe', (g) => {
      g.add(boxBounds(1.08, 1.52, 0.0, 0.94, 6.04, 6.56, localMats.applianceWhite, true, true));
      g.add(boxBounds(1.08, 1.52, 0.94, 1.086, 6.04, 6.42, localMats.applianceGrey, true, true));
      g.add(boxBounds(1.09, 1.51, 0.94, 1.03, 6.42, 6.555, localMats.darkControl, false, true));
      g.add(boxBounds(1.25, 1.35, 0.98, 1.01, 6.552, 6.558, localMats.ledCyan, false, false));
      // Twin blue pre-filters with wall mounting brackets & 2 vertical copper pipes into Aquahome 20-N
      for (const fx of [1.14, 1.32]) {
        const filterCan = cyl(0.048, 0.045, 0.24, localMats.pexBlue, 12, false, true);
        filterCan.position.set(fx, 1.52, 6.08);
        const filterCap = cyl(0.052, 0.052, 0.042, mats.matteBlack, 12, false, false);
        filterCap.position.set(fx, 1.65, 6.08);
        // Wall mounting bracket connecting filter head cleanly to North wall Z=6.00
        g.add(boxBounds(fx - 0.03, fx + 0.03, 1.635, 1.69, 6.00, 6.08, mats.matteBlack, false, false));
        // Vertical copper supply/return drop pipe from filter head down into Aquahome top (Y=1.086..1.66)
        const dropPipe = cyl(0.011, 0.011, 0.57, localMats.copperPipe, 8, false, true);
        dropPipe.position.set(fx, 1.37, 6.08);
        g.add(filterCan, filterCap, dropPipe);
      }
      g.add(boxBounds(1.08, 1.38, 1.66, 1.685, 6.05, 6.10, localMats.copperPipe, false, false));
    });

    // --- 1C. Underfloor Heating (UFH) Collector Manifold Box + Expansion Vessel (N-E lower, X=1.58..2.22, Y=0.50..1.10 clearing P_SKT_45 at Y=0.45!) ---
    addInfoGroup('kotlownia_ufh', 'Rozdzielacz ogrzewania podłogowego CO (6 pętli Parter)', (g) => {
      g.add(boxBounds(1.58, 2.04, 0.50, 1.10, 6.00, 6.15, localMats.applianceWhite, true, true));
      g.add(boxBounds(1.61, 2.01, 0.53, 1.07, 6.145, 6.158, localMats.warmInterior, false, true));
      g.add(boxBounds(1.65, 1.98, 0.93, 0.97, 6.14, 6.175, mats.brushedNickel, false, false));
      g.add(boxBounds(1.65, 1.98, 0.75, 0.79, 6.14, 6.175, mats.brushedNickel, false, false));
      for (let i = 0; i < 6; i++) {
        const lx = 1.68 + i * 0.054;
        const pexR = cyl(0.006, 0.006, 0.42, localMats.pexRed, 6, false, false);
        pexR.position.set(lx, 0.72, 6.16);
        const pexB = cyl(0.006, 0.006, 0.24, localMats.pexBlue, 6, false, false);
        pexB.position.set(lx + 0.020, 0.63, 6.16);
        g.add(pexR, pexB);
      }
    });
    // Compact vertical white DHW expansion vessel beside manifold (X=2.16, Z=6.20, Y=0.35..0.88) + wall bracket & copper pipe
    addInfoGroup('kotlownia_exp_cwu', 'Naczynie wzbiorcze CWU (białe, przeponowe)', (g) => {
      const expTank = cyl(0.105, 0.105, 0.44, localMats.applianceWhite, 16, true, true);
      expTank.position.set(2.16, 0.64, 6.20);
      const expCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 8), localMats.applianceWhite);
      expCap.scale.set(1, 0.55, 1);
      expCap.position.set(2.16, 0.86, 6.20);
      expCap.castShadow = false;
      // Steel wall console bracket anchoring expansion vessel to North wall Z=6.00 + copper feed line to manifold
      g.add(boxBounds(2.12, 2.20, 0.60, 0.68, 6.00, 6.14, mats.matteBlack, false, false));
      g.add(tubeBetween([2.16, 0.42, 6.20], [2.16, 0.34, 6.14], 0.011, localMats.copperPipe, 8, false));
      g.add(tubeBetween([2.16, 0.34, 6.14], [1.96, 0.50, 6.14], 0.011, localMats.copperPipe, 8, false));
      g.add(expTank, expCap);
    });

    // --- 1D. Upgraded Zehnder ComfoAir Q450 Central Recuperator (72.5x57x85 cm for 211 m²!) + Overhead Silencers & Plenums ---
    // Bounds: X = 1.48..2.21, Z = 6.02..6.59, Y = 1.38..2.23
    addInfoGroup('kotlownia_rekuperator', 'Rekuperator centralny Zehnder ComfoAir Q450 (wentylacja mechaniczna)', (g) => {
      g.add(boxBounds(1.48, 2.21, 1.38, 2.23, 6.02, 6.59, localMats.applianceWhite, true, true));
      // Sculpted Zehnder dark-grey front diamond/panel accent + filter access doors
      g.add(boxBounds(1.50, 2.19, 1.42, 2.19, 6.588, 6.598, localMats.applianceGrey, false, true));
      g.add(boxBounds(1.56, 1.78, 1.68, 1.94, 6.596, 6.602, localMats.applianceWhite, false, false));
      g.add(boxBounds(1.90, 2.12, 1.68, 1.94, 6.596, 6.602, localMats.applianceWhite, false, false));
      g.add(boxBounds(1.80, 1.88, 2.00, 2.07, 6.596, 6.604, localMats.ledCyan, false, false));
    });

    // 4 insulated Ø160/200 rigid graphite EPP ducts routed cleanly with ZERO lintel penetrations & ZERO mid-air cutoffs:
    //   - Ports 1 & 2 (X=1.58, 1.75): Czerpnia & Wyrzutnia -> run West at Y=2.62 (Z=6.28, 6.52) into NW chimney/MEP shaft (X=0.36)
    //     to rise vertically to the attic/roof (clear of 250 cm door lintel ext_p_w3 and clear of carport car exhaust!)
    //   - Ports 3 & 4 (X=1.92, 2.09): Nawiew & Wywiew -> inline acoustic silencers -> ceiling-flush EPP distribution plenum (Y=2.54..2.80)
    addInfoGroup('kotlownia_epp', 'Kanały EPP + tłumiki + skrzynka rozdzielcza (czerpnia/wyrzutnia w szacht NW na dach; PE-Flex w strop)', (g) => {
      for (const [dx, dz] of [[1.58, 6.18], [1.75, 6.18], [1.92, 6.18], [2.09, 6.18]]) {
        const duct = cyl(0.080, 0.080, 0.42, localMats.eppGraphite, 16, false, true);
        duct.position.set(dx, 2.44, dz);
        g.add(duct);
      }

      // Ports 1 & 2 (Czerpnia + Wyrzutnia): elbow into horizontal runs West directly into NW MEP/chimney shaft East face (X = 0.36)
      for (const [dx, zRun] of [[1.58, 6.28], [1.75, 6.52]]) {
        const legLen = zRun - 6.18;
        const legZ = cyl(0.080, 0.080, legLen, localMats.eppGraphite, 16, false, true);
        legZ.rotation.x = Math.PI / 2;
        legZ.position.set(dx, 2.62, 6.18 + legLen * 0.5);
        g.add(legZ);
        for (const ez of [6.18, zRun]) {
          const elb = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), localMats.eppGraphite);
          elb.position.set(dx, 2.62, ez);
          g.add(elb);
        }
        const runLen = dx - 0.36;
        const runW = cyl(0.080, 0.080, runLen, localMats.eppGraphite, 16, false, true);
        runW.rotation.z = Math.PI / 2;
        runW.position.set(0.36 + runLen * 0.5, 2.62, zRun);
        g.add(runW);
        // Shaft-entry collar flange flush on NW chimney/MEP shaft East face (X = 0.36)
        const flange = cyl(0.105, 0.105, 0.025, mats.matteBlack, 16, false, true);
        flange.rotation.z = Math.PI / 2;
        flange.position.set(0.372, 2.62, zRun);
        g.add(flange);
      }

      // Ports 3 & 4 (Nawiew + Wywiew): 2 inline acoustic silencers connecting directly from risers (Z=6.18) into ceiling-flush plenum box
      for (const dx of [1.92, 2.09]) {
        const elb = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), localMats.eppGraphite);
        elb.position.set(dx, 2.62, 6.18);
        g.add(elb);
        const sil = cyl(0.095, 0.095, 0.34, localMats.eppGraphite, 16, false, true);
        sil.rotation.x = Math.PI / 2;
        sil.position.set(dx, 2.62, 6.35);
        g.add(sil);
      }

      // Ceiling-flush EPP distribution plenum box (X=1.80..2.24, Y=2.54..2.80, Z=6.46..6.86 — directly against ceiling slab Y=2.80!)
      g.add(boxBounds(1.80, 2.24, 2.54, 2.80, 6.46, 6.86, localMats.eppGraphite, false, true));
      // Molded EPP plenum seam line
      g.add(boxBounds(1.80, 2.24, 2.668, 2.674, 6.458, 6.862, mats.matteBlack, false, false));
    });

    // Secondary red CO heating expansion vessel (18L, Ø28 cm) wall-mounted cleanly beside boiler (X=1.22, Y=2.02, Z=6.20)
    addInfoGroup('kotlownia_exp_co', 'Naczynie wzbiorcze CO 18 L (czerwone, instalacja grzewcza)', (g) => {
      const coExp = cyl(0.125, 0.125, 0.34, localMats.pexRed, 14, false, true);
      coExp.position.set(1.22, 2.02, 6.18);
      g.add(coExp);
      g.add(boxBounds(1.18, 1.26, 1.98, 2.06, 6.00, 6.12, mats.matteBlack, false, false));
    });
    // 2x 25 kg softener salt bags tucked cleanly on floor directly below UFH manifold (X=1.58..2.14, Z=6.06..6.36, Y=0..0.34)
    addInfoGroup('kotlownia_salt', 'Sól tabletkowana do zmiękczacza wody (2 × 25 kg)', (g) => {
      g.add(boxBounds(1.58, 1.84, 0.0, 0.32, 6.06, 6.34, localMats.saltBagBlue, false, true));
      g.add(boxBounds(1.88, 2.14, 0.0, 0.30, 6.06, 6.34, localMats.saltBagBlue, false, true));
    });

    // --- 1E. Huawei SUN2000-10KTL-M1 Hybrid PV Inverter (52.5x16.6x47.0 cm, East wall) ---
    // Bounds: X = 2.13..2.30, Z = 7.00..7.52, Y = 1.24..1.71 (right beside P_SKT_34 at Z=6.85!)
    addInfoGroup('kotlownia_inverter', 'Falownik hybrydowy PV Huawei SUN2000-10KTL-M1 (3F 400V)', (g) => {
      g.add(boxBounds(2.134, 2.30, 1.24, 1.71, 7.00, 7.525, localMats.applianceWhite, true, true));
      // Matte-black Huawei bottom heatsink fin skirt + 3 glowing green LED status dots
      g.add(boxBounds(2.14, 2.29, 1.22, 1.27, 7.02, 7.50, mats.matteBlack, false, true));
      for (let i = 0; i < 3; i++) {
        g.add(boxBounds(2.129, 2.135, 1.38, 1.394, 7.16 + i * 0.045, 7.174 + i * 0.045, localMats.ledGreen, false, false));
      }
      // DC surge arrester & AC conduit below inverter (Y=1.10..1.22 cleanly clears 3-phase P_SKT_42 Y=1.007..1.093!)
      g.add(boxBounds(2.24, 2.30, 1.10, 1.22, 7.22, 7.30, mats.whiteMdf, false, false));
    });

    // --- 1F. Hager Golf VF418PD Main Electrical Board RG (46.0x9.8x68.8 cm, East wall SE) ---
    // Bounds: X = 2.20..2.30, Z = 7.58..8.04, Y = 1.22..1.91 (interactive door swings outward West!)
    K.add(boxBounds(2.21, 2.30, 1.22, 1.91, 7.58, 8.04, localMats.applianceWhite, true, true));
    // Recessed DIN-rail interior with 4 neat rows of MCB breakers & RCDs
    K.add(boxBounds(2.208, 2.222, 1.25, 1.88, 7.61, 8.01, localMats.warmInterior, false, true));
    for (let row = 0; row < 4; row++) {
      const ry = 1.32 + row * 0.145;
      K.add(boxBounds(2.204, 2.214, ry, ry + 0.068, 7.64, 7.98, localMats.applianceWhite, false, false));
      K.add(boxBounds(2.202, 2.206, ry + 0.028, ry + 0.042, 7.65, 7.97, row === 0 ? localMats.pexRed : localMats.pexBlue, false, false));
    }
    // Interactive Hager RG Door (hinged South at X=2.206, Z=8.03, leaf extends -Z, swings West -> +angle!)
    const rgDoorPivot = new THREE.Group();
    rgDoorPivot.position.set(2.206, 1.23, 8.03);
    rgDoorPivot.add(boxBounds(-0.008, 0.008, 0.0, 0.67, -0.44, 0.0, localMats.applianceWhite, true, true));
    rgDoorPivot.add(boxBounds(-0.014, -0.008, 0.28, 0.39, -0.415, -0.395, localMats.applianceGrey, false, false)); // Flush latch
    K.add(rgDoorPivot);
    interactives.registerOpenable({
      id: 'kotlownia_rg_door',
      label: 'Rozdzielnica Główna RG Hager Golf 72-mod. (drzwiczki)',
      type: 'hingeY',
      object: rgDoorPivot,
      closedVal: 0,
      openVal: Math.PI * 0.54,
    });

    // --- 1G. BIKE & STROLLER FLEET (IKEA BROR rack REMOVED per user request!) ---
    // Fits ALL 5 vehicles cleanly in Kotłownia (X=0.00..2.28, Z=6.64..8.15) with ZERO overlap:
    //   1) 2 Adult Bikes (178 cm) hanging vertically on Steadyrack swivel wall racks on SW pier (X=0.38 & 0.96, Z=7.52..8.14)
    //   2) Thule Chariot Sport 2 Double — EXACT official unfolded size 94.8 x 79.8 x 87 cm in SE bay (X=1.38..2.18, Z=7.12..8.07)
    //   3) Kid's 16" Bike (5 y/o, 118 x 44 x 72 cm) parked along NE open floor (X=1.14..2.24, Z=6.66..7.02)
    //   4) Kid's 12" Balance Bike (2 y/o, 82 x 34 x 52 cm) parked along N floor beside boiler (X=0.42..1.10, Z=6.68..6.96)

    // Helper: lightweight 3D bicycle (length along X, height along Y, wheelR, frameMat, castShadow=false)
    const buildBike = ({ wheelR = 0.34, wheelbase = 1.06, barW = 0.58, seatH = 0.94, frameMat }) => {
      const bk = new THREE.Group();
      const halfW = wheelbase * 0.5;
      for (const wx of [-halfW, halfW]) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(wheelR, Math.max(0.018, wheelR * 0.085), 8, 20), localMats.tireRubber);
        tire.position.set(wx, wheelR, 0);
        tire.castShadow = false;
        bk.add(tire);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR * 0.88, 0.008, 6, 18), localMats.drumSteel);
        rim.position.set(wx, wheelR, 0);
        rim.castShadow = false;
        bk.add(rim);
        const hub = cyl(0.016, 0.016, 0.06, localMats.drumSteel, 8, false, false);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wx, wheelR, 0);
        bk.add(hub);
      }
      const bb = [-halfW * 0.14, wheelR * 0.92, 0];
      const seatTop = [-halfW * 0.34, seatH * 0.78, 0];
      const headTop = [halfW * 0.62, seatH * 0.86, 0];
      const headBot = [halfW * 0.70, seatH * 0.68, 0];
      const rearAxle = [-halfW, wheelR, 0];
      const frontAxle = [halfW, wheelR, 0];
      const rTube = Math.max(0.010, wheelR * 0.044);
      bk.add(
        tubeBetween(rearAxle, bb, rTube * 0.85, frameMat, 6),
        tubeBetween(rearAxle, seatTop, rTube * 0.85, frameMat, 6),
        tubeBetween(bb, seatTop, rTube, frameMat, 6),
        tubeBetween(bb, headBot, rTube * 1.08, frameMat, 6),
        tubeBetween(seatTop, headTop, rTube, frameMat, 6),
        tubeBetween(headTop, headBot, rTube * 1.1, frameMat, 6),
        tubeBetween(headBot, frontAxle, rTube * 0.9, frameMat, 6),
        tubeBetween(seatTop, [seatTop[0] - 0.04, seatH, 0], rTube * 0.75, localMats.darkControl, 6)
      );
      // Saddle
      bk.add(boxBounds(seatTop[0] - 0.15, seatTop[0] + 0.07, seatH, seatH + 0.036, -0.065, 0.065, localMats.darkControl, false, true));
      // Stem & handlebars (spanning barW along Z)
      const stemTop = [headTop[0] - 0.02, seatH + 0.06, 0];
      bk.add(tubeBetween(headTop, stemTop, rTube * 0.85, localMats.darkControl, 6));
      const hbar = cyl(rTube * 0.8, rTube * 0.8, barW, localMats.darkControl, 8, false, true);
      hbar.rotation.x = Math.PI / 2;
      hbar.position.set(stemTop[0], stemTop[1], 0);
      bk.add(hbar);
      return bk;
    };

    // 1) 2 Adult Bikes hanging vertically on Steadyrack swivel wall racks (South wall SW pier X=0.38 & X=0.96, Z=8.14)
    const adultBikeSpecs = [
      { name: 'Kotlownia_AdultBike_1', x: 0.34, yaw: -0.32, frameMat: localMats.bikeFrameTeal },
      { name: 'Kotlownia_AdultBike_2', x: 0.90, yaw: -0.32, frameMat: localMats.bikeFrameTerracotta },
    ];
    for (const ab of adultBikeSpecs) {
      // Matte-black Steadyrack wheel cradle bolted to South wall Z=8.14 at Y=1.78
      K.add(boxBounds(ab.x - 0.055, ab.x + 0.055, 1.56, 2.02, 8.06, 8.145, mats.matteBlack, false, true));
      const holder = new THREE.Group();
      holder.name = ab.name;
      // Tires sit flush at South wall Z=8.12; rotation.y = -PI/2 sends bike +Y (saddle/bars) NORTH (-Z) into the room!
      holder.position.set(ab.x, 1.16, 8.11);
      holder.rotation.y = -Math.PI * 0.5 + ab.yaw;
      const bike = buildBike({ wheelR: 0.33, wheelbase: 1.04, barW: 0.54, seatH: 0.90, frameMat: ab.frameMat });
      bike.rotation.z = Math.PI * 0.5;
      holder.add(bike);
      K.add(holder);
    }

    // 2) Thule Chariot Sport 2 Double — EXACT unfolded 94.8 x 79.8 x 87 cm in SE bay (X=1.38..2.18, Z=7.12..8.07)
    {
      const thule = new THREE.Group();
      thule.name = 'Kotlownia_ThuleChariotSport2';
      // Centered at X=1.78 (span 1.38..2.18 = 80 cm wide!), Z=7.595 (span 7.12..8.07 = 95 cm long!), facing North (-Z toward exit!)
      thule.position.set(1.78, 0.0, 7.595);
      // 20" spoked main rear wheels (Ø50 cm, outer span 79.8 cm -> centers at X = ±0.375)
      for (const sx of [-0.375, 0.375]) {
        const wTire = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.022, 8, 22), localMats.tireRubber);
        wTire.rotation.y = Math.PI / 2;
        wTire.position.set(sx, 0.255, 0.14);
        wTire.castShadow = false;
        thule.add(wTire);
        const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.008, 6, 18), localMats.drumSteel);
        wRim.rotation.y = Math.PI / 2;
        wRim.position.set(sx, 0.255, 0.14);
        wRim.castShadow = false;
        thule.add(wRim);
        const hub = cyl(0.024, 0.024, 0.045, localMats.darkControl, 10, false, false);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, 0.255, 0.14);
        thule.add(hub);
      }
      // Twin small front swivel stroller wheels (Z = -0.36)
      for (const sx of [-0.26, 0.26]) {
        const sw = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 6, 14), localMats.tireRubber);
        sw.rotation.y = Math.PI / 2;
        sw.position.set(sx, 0.095, -0.36);
        sw.castShadow = false;
        thule.add(sw);
        thule.add(tubeBetween([sx, 0.10, -0.36], [sx, 0.24, -0.28], 0.012, localMats.drumSteel, 6));
      }
      // Anodized aluminum perimeter chassis + black fabric cabin tub (width 68 cm, length 82 cm)
      thule.add(boxBounds(-0.33, 0.33, 0.22, 0.34, -0.38, 0.32, localMats.thuleBlack, false, true));
      // Sleek aerodynamic Thule Chariot Sport 2 slate-blue & black double canopy (Y=0.34..0.84)
      thule.add(boxBounds(-0.32, 0.32, 0.34, 0.78, -0.14, 0.30, localMats.thuleSlate, false, true));
      thule.add(boxBounds(-0.31, 0.31, 0.34, 0.56, -0.36, -0.14, localMats.thuleBlack, false, true));
      // Sloped front mesh rain/bug shield + tinted side mesh windows
      const frontCanopy = boxBounds(-0.30, 0.30, 0.52, 0.77, -0.26, -0.24, localMats.thuleMesh, false, false);
      frontCanopy.rotation.x = 0.65;
      thule.add(frontCanopy);
      thule.add(boxBounds(-0.325, -0.315, 0.42, 0.72, -0.10, 0.22, localMats.thuleMesh, false, false));
      thule.add(boxBounds(0.315, 0.325, 0.42, 0.72, -0.10, 0.22, localMats.thuleMesh, false, false));
      // Iconic brushed-aluminum roll cage arches + rear ergonomic push handlebar (H = 87 cm!)
      for (const sx of [-0.325, 0.325]) {
        thule.add(
          tubeBetween([sx, 0.26, -0.38], [sx, 0.78, -0.10], 0.013, localMats.drumSteel, 6),
          tubeBetween([sx, 0.78, -0.10], [sx, 0.78, 0.28], 0.013, localMats.drumSteel, 6),
          tubeBetween([sx, 0.78, 0.28], [sx, 0.26, 0.32], 0.013, localMats.drumSteel, 6),
          // Rear angled push handle arms
          tubeBetween([sx, 0.72, 0.29], [sx, 0.87, 0.45], 0.013, localMats.darkControl, 6)
        );
      }
      const pushBar = cyl(0.015, 0.015, 0.66, localMats.darkControl, 10, false, true);
      pushBar.rotation.z = Math.PI / 2;
      pushBar.position.set(0, 0.87, 0.45);
      thule.add(pushBar);
      // Signature Thule rear orange safety reflector strip
      thule.add(boxBounds(-0.18, 0.18, 0.38, 0.42, 0.30, 0.315, localMats.reflectorOrange, false, false));
      K.add(thule);
    }

    // 3) Kid's 16" Bike (5-year-old: ~115 x 42 x 70 cm) parked cleanly along NE open floor (X=1.15..2.25, Z=6.66..7.02)
    {
      const kid5 = buildBike({ wheelR: 0.20, wheelbase: 0.72, barW: 0.42, seatH: 0.64, frameMat: localMats.bikeFrameOlive });
      kid5.position.set(1.70, 0.0, 6.84);
      kid5.rotation.y = Math.PI; // handlebars facing West toward exit
      K.add(kid5);
    }

    // 4) Kid's 12" Balance Bike (2-year-old: ~80 x 34 x 52 cm) parked cleanly along N floor beside boiler (X=0.44..1.10, Z=6.72..6.96)
    {
      const kid2 = buildBike({ wheelR: 0.15, wheelbase: 0.52, barW: 0.34, seatH: 0.46, frameMat: localMats.bikeFrameGold });
      kid2.position.set(0.77, 0.0, 6.84);
      K.add(kid2);
    }

    // --- 1H. Flush Stainless Floor Drain & AROT Ø50 Fiber Entry Conduit ---
    K.add(boxBounds(1.075, 1.225, 0.0, 0.005, 7.005, 7.155, localMats.sinkSteel, false, true));
    for (let s = 0; s < 5; s++) {
      K.add(boxBounds(1.09 + s * 0.028, 1.102 + s * 0.028, 0.005, 0.007, 7.02, 7.14, mats.matteBlack, false, false));
    }
    // AROT Ø50 Fiber Entry Conduit rising from slab & elbowing cleanly into South exterior wall (Z=8.15)
    const arotPipe = cyl(0.026, 0.026, 0.45, localMats.pexBlue, 10, false, true);
    arotPipe.position.set(0.56, 0.225, 8.10);
    const arotElbow = cyl(0.026, 0.026, 0.075, localMats.pexBlue, 10, false, true);
    arotElbow.rotation.x = Math.PI / 2;
    arotElbow.position.set(0.56, 0.44, 8.122);
    const arotCollar = cyl(0.036, 0.036, 0.014, mats.matteBlack, 10, false, false);
    arotCollar.rotation.x = Math.PI / 2;
    arotCollar.position.set(0.56, 0.44, 8.144);
    K.add(arotPipe, arotElbow, arotCollar);
  }

  // =========================================================================
  // 2. PRALNIA (f_pralnia, Piętro X=8.12..10.98, Z=4.17..5.98, Y=3.15..5.75)
  //    Preserves door_oos_f_pralnia swing (X=9.05..10.02, Z=4.17..5.08)
  //    AND live Łazienka Master pass-through laundry drawer (X=10.62..10.96, Y=3.55..3.93, Z=5.935..5.98)!
  // =========================================================================
  {
    const P = pralniaGroup;
    const Y0 = 3.15;
    const bbH = 0.08;
    const bbT = 0.010;
    // Clean baseboards along visible walls (synced to 02.pdf outward doorway X=8.98..9.88!)
    P.add(boxBounds(8.12, 8.98, Y0, Y0 + bbH, 4.17, 4.17 + bbT, mats.whiteMdf, false, true));
    P.add(boxBounds(9.88, 10.98, Y0, Y0 + bbH, 4.17, 4.17 + bbT, mats.whiteMdf, false, true));
    P.add(boxBounds(8.12, 8.12 + bbT, Y0, Y0 + bbH, 4.17, 5.34, mats.whiteMdf, false, true));
    P.add(boxBounds(10.98 - bbT, 10.98, Y0, Y0 + bbH, 4.17, 5.34, mats.whiteMdf, false, true));

    // Helper: Bosch Serie 6 front-load Washer / Dryer (59.8 cm W x 59-61 cm D x 84.5 cm H)
    function buildBoschMachine({ x0, yBase = Y0, z0, z1, h, id, label, hingeEast = false, isDryer = false }) {
      const x1 = x0 + 0.598;
      const g = new THREE.Group();
      // Crisp white steel body
      g.add(boxBounds(x0, x1, yBase, yBase + h, z0 + 0.02, z1, localMats.applianceWhite, true, true));
      // Top control fascia (dark display + detergent/condenser drawer + silver rotary program dial)
      g.add(boxBounds(x0 + 0.005, x1 - 0.005, yBase + h - 0.135, yBase + h - 0.005, z0 + 0.012, z0 + 0.024, localMats.applianceWhite, false, true));
      g.add(boxBounds(x0 + 0.025, x0 + 0.21, yBase + h - 0.115, yBase + h - 0.025, z0 + 0.008, z0 + 0.015, localMats.warmInterior, false, true)); // Drawer
      g.add(boxBounds(x0 + 0.36, x1 - 0.025, yBase + h - 0.115, yBase + h - 0.028, z0 + 0.008, z0 + 0.015, localMats.darkControl, false, false)); // Display
      g.add(boxBounds(x0 + 0.40, x0 + 0.50, yBase + h - 0.082, yBase + h - 0.056, z0 + 0.005, z0 + 0.009, localMats.ledCyan, false, false));
      const dial = cyl(0.026, 0.026, 0.020, mats.brushedNickel, 16, false, false);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(x0 + 0.295, yBase + h - 0.070, z0 + 0.004);
      g.add(dial);

      // Recessed dark steel inner drum cavity visible cleanly behind glass door (3 mm proud of body front -> 0 z-fighting!)
      const cx = (x0 + x1) * 0.5;
      const cy = yBase + 0.43;
      const drum = cyl(0.175, 0.175, 0.12, localMats.drumSteel, 20, false, false);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(cx, cy, z0 + 0.077);
      g.add(drum);

      // Interactive Porthole Door (pivoting outward North -Z, clamped to 0.48*PI so hinge stays 100% clear of West wall!)
      const rDoor = 0.205;
      const pivotX = hingeEast ? cx + rDoor : cx - rDoor;
      const signX = hingeEast ? -1 : 1;
      const doorPivot = new THREE.Group();
      doorPivot.position.set(pivotX, cy, z0 + 0.005);

      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(rDoor - 0.015, 0.024, 10, 24), localMats.darkControl);
      outerRing.position.set(signX * rDoor, 0, -0.014);
      outerRing.castShadow = false;
      const chromeTrim = new THREE.Mesh(new THREE.TorusGeometry(rDoor, 0.007, 8, 24), mats.brushedNickel);
      chromeTrim.position.set(signX * rDoor, 0, -0.018);
      chromeTrim.castShadow = false;
      const glassDisc = cyl(rDoor - 0.028, rDoor - 0.028, 0.012, localMats.portholeGlass, 20, false, false);
      glassDisc.rotation.x = Math.PI / 2;
      glassDisc.position.set(signX * rDoor, 0, -0.016);
      doorPivot.add(outerRing, chromeTrim, glassDisc);
      g.add(doorPivot);

      interactives.registerOpenable({
        id,
        label,
        type: 'hingeY',
        object: doorPivot,
        closedVal: 0,
        openVal: (hingeEast ? -1 : 1) * Math.PI * 0.47,
      });

      g.name = isDryer ? 'bosch_dryer' : 'bosch_washer';
      return g;
    }

    // --- 2A. Side-by-Side Bosch Serie 6 Washer (X=8.16..8.76) + Dryer (X=8.80..9.40) under full 286 cm Countertop ---
    P.add(buildBoschMachine({
      x0: 8.16, yBase: Y0, z0: 5.34, z1: 5.96, h: 0.845,
      id: 'pralnia_washer_door', label: 'Pralka Bosch Serie 6 WGG244F9PL (drzwiczki)',
      hingeEast: false, isDryer: false,
    }));
    P.add(buildBoschMachine({
      x0: 8.80, yBase: Y0, z0: 5.34, z1: 5.96, h: 0.843,
      id: 'pralnia_dryer_door', label: 'Suszarka Bosch Serie 6 WQG245D0PL (drzwiczki)',
      hingeEast: true, isDryer: true,
    }));

    // --- 2B. IKEA ENHET 60x60 Detergent & Supplies Base Cabinet (X=9.44..10.04, Z=5.36..5.96, Y=3.15..4.02) ---
    // Easy rear service access to F_SKT_33 (9.56) & F_SKT_34 (9.76) without pulling out appliances!
    const cabY0 = Y0 + 0.12;
    const cabY1 = Y0 + 0.87;
    for (const lx of [9.47, 10.01]) {
      for (const lz of [5.40, 5.92]) {
        const leg = cyl(0.013, 0.011, 0.12, mats.matteBlack, 8, false, true);
        leg.position.set(lx, Y0 + 0.06, lz);
        P.add(leg);
      }
    }
    P.add(boxBounds(9.44, 9.462, cabY0, cabY1, 5.38, 5.96, mats.sageMdf, true, true));
    P.add(boxBounds(10.018, 10.04, cabY0, cabY1, 5.38, 5.96, mats.sageMdf, true, true));
    P.add(boxBounds(9.462, 10.018, cabY0, cabY0 + 0.022, 5.38, 5.96, localMats.warmInterior, false, true));
    P.add(boxBounds(9.462, 10.018, cabY0 + 0.36, cabY0 + 0.38, 5.42, 5.94, localMats.warmInterior, false, true));
    // Split back panel leaving service cutout (X=9.48..9.88, Y=3.55..3.75) exposing F_SKT_33 & F_SKT_34 inside cabinet!
    P.add(boxBounds(9.462, 10.018, cabY0 + 0.022, 3.55, 5.94, 5.96, localMats.warmInterior, false, true));
    P.add(boxBounds(9.462, 10.018, 3.75, cabY1, 5.94, 5.96, localMats.warmInterior, false, true));
    P.add(boxBounds(9.88, 10.018, 3.55, 3.75, 5.94, 5.96, localMats.warmInterior, false, true));
    const detJug1 = cyl(0.048, 0.052, 0.26, mats.ceramicWhite, 10, false, false);
    detJug1.position.set(9.59, cabY0 + 0.15, 5.66);
    const detJug2 = cyl(0.044, 0.048, 0.24, mats.oliveMdf, 10, false, false);
    detJug2.position.set(9.88, cabY0 + 0.14, 5.68);
    P.add(detJug1, detJug2);

    const pBaseDoorL = new THREE.Group();
    pBaseDoorL.position.set(9.445, cabY0 + 0.005, 5.372);
    pBaseDoorL.add(boxBounds(0.0, 0.292, 0.0, 0.74, -0.011, 0.011, mats.sageMdf, true, true));
    pBaseDoorL.add(makePullHandle(0.015, 0.14, 0.022, 0.258, 0.60, -0.021));
    P.add(pBaseDoorL);
    interactives.registerOpenable({
      id: 'pralnia_base_door_l',
      label: 'Szafka ENHET na detergenty i środki (L)',
      type: 'hingeY',
      object: pBaseDoorL,
      closedVal: 0,
      openVal: Math.PI * 0.48,
    });

    const pBaseDoorR = new THREE.Group();
    pBaseDoorR.position.set(10.035, cabY0 + 0.005, 5.372);
    pBaseDoorR.add(boxBounds(-0.292, 0.0, 0.0, 0.74, -0.011, 0.011, mats.sageMdf, true, true));
    pBaseDoorR.add(makePullHandle(0.015, 0.14, 0.022, -0.258, 0.60, -0.021));
    P.add(pBaseDoorR);
    interactives.registerOpenable({
      id: 'pralnia_base_door_r',
      label: 'Szafka ENHET na detergenty i środki (P)',
      type: 'hingeY',
      object: pBaseDoorR,
      closedVal: 0,
      openVal: -Math.PI * 0.48,
    });

    // --- 2C. 90 cm OPEN Master-Bath Pass-Through Laundry Chute Bay (X=10.08..10.98) ---
    // Left half: IKEA JONAXEL 4-Basket Sorter (X=10.10..10.58, Z=5.38..5.89, Y=3.15..3.85)
    for (const jx of [10.112, 10.568]) {
      for (const jz of [5.392, 5.878]) {
        P.add(boxBounds(jx - 0.010, jx + 0.010, Y0, Y0 + 0.70, jz - 0.010, jz + 0.010, mats.whiteMdf, false, true));
      }
    }
    P.add(boxBounds(10.10, 10.58, Y0 + 0.685, Y0 + 0.702, 5.38, 5.89, mats.whiteMdf, false, true));
    const basketMats = [localMats.laundryLinen, localMats.laundrySlate, localMats.laundrySage];
    for (let b = 0; b < 3; b++) {
      const by0 = Y0 + 0.06 + b * 0.205;
      P.add(boxBounds(10.13, 10.55, by0, by0 + 0.16, 5.40, 5.86, mats.whiteMdf, false, true));
      P.add(boxBounds(10.16, 10.52, by0 + 0.08, by0 + 0.175, 5.44, 5.82, basketMats[b], false, false));
    }
    // Right half: 100% OPEN receiving bay directly under Master Bath pass-through chute (X=10.62..10.96, Y=3.55..3.93!)
    P.add(boxBounds(10.94, 10.97, Y0, Y0 + 0.87, 5.36, 5.40, mats.matteBlack, false, true)); // East counter support leg
    // Low catch basket directly beneath chute (Y=3.15..3.46, clearing chute bottom Y=3.55 by 9 cm!)
    P.add(boxBounds(10.62, 10.94, Y0, Y0 + 0.28, 5.44, 5.84, mats.greigeMdf, false, true));
    P.add(boxBounds(10.65, 10.91, Y0 + 0.18, Y0 + 0.30, 5.48, 5.80, localMats.laundryLinen, false, false));

    // --- 2D. Full-Width Continuous Sinkless IKEA SÄLJAN Oak Folding Countertop (286x64 cm, X=8.12..10.98, Y=4.02..4.058) ---
    const ctY0 = Y0 + 0.87;  // 4.02
    const ctY1 = Y0 + 0.908; // 4.058
    P.add(boxBounds(8.12, 10.98, ctY0, ctY1, 5.34, 5.98, mats.naturalOak, true, true));

    // Neat folded linen towel stack, detergent pod jar & handheld garment steamer on full 286 cm folding counter
    P.add(boxBounds(8.30, 8.66, ctY1, ctY1 + 0.055, 5.50, 5.78, localMats.laundryLinen, false, true));
    P.add(boxBounds(8.32, 8.64, ctY1 + 0.055, ctY1 + 0.105, 5.52, 5.76, localMats.laundrySage, false, true));
    P.add(boxBounds(8.34, 8.62, ctY1 + 0.105, ctY1 + 0.150, 5.54, 5.74, localMats.laundryLinen, false, true));
    const podJar = cyl(0.058, 0.058, 0.16, localMats.samlaFrosted, 12, false, false);
    podJar.position.set(9.10, ctY1 + 0.08, 5.82);
    const podLid = cyl(0.060, 0.060, 0.018, mats.naturalOak, 12, false, false);
    podLid.position.set(9.10, ctY1 + 0.168, 5.82);
    P.add(podJar, podLid);
    P.add(boxBounds(10.58, 10.70, ctY1, ctY1 + 0.21, 5.72, 5.86, localMats.applianceWhite, false, false));

    // Full-width thin 6 mm Ceramic Tile Backsplash (X=8.12..10.98, Z=5.974..5.98 -> keeps F_SKT_35/36 proud!)
    P.add(boxBounds(8.12, 10.98, ctY1, 4.66, 5.974, 5.98, mats.tileCocoWhite, false, true));

    // --- 2E. 3x IKEA ENHET Upper Wall Cabinets (60x32x75 cm, X=8.14..9.94, Y=4.66..5.41) + IKEA MULIG Shirt Rail (X=10.02..10.92) ---
    const uY0 = 4.66;
    const uY1 = 5.41;
    for (let c = 0; c < 3; c++) {
      const cx0 = 8.14 + c * 0.60;
      const cx1 = cx0 + 0.598;
      P.add(boxBounds(cx0, cx1, uY0, uY0 + 0.022, 5.68, 5.98, mats.sageMdf, true, true));
      P.add(boxBounds(cx0, cx1, uY1 - 0.022, uY1, 5.68, 5.98, mats.sageMdf, true, true));
      P.add(boxBounds(cx0, cx0 + 0.020, uY0 + 0.022, uY1 - 0.022, 5.68, 5.98, mats.sageMdf, true, true));
      P.add(boxBounds(cx1 - 0.020, cx1, uY0 + 0.022, uY1 - 0.022, 5.68, 5.98, mats.sageMdf, true, true));
      P.add(boxBounds(cx0 + 0.02, cx1 - 0.02, uY0 + 0.022, uY1 - 0.022, 5.96, 5.98, localMats.warmInterior, false, true));
      P.add(boxBounds(cx0 + 0.02, cx1 - 0.02, uY0 + 0.36, uY0 + 0.38, 5.70, 5.96, localMats.warmInterior, false, true));

      const hingeEast = c === 2;
      const pivot = new THREE.Group();
      pivot.position.set(hingeEast ? cx1 - 0.004 : cx0 + 0.004, uY0 + 0.005, 5.672);
      const dw = 0.59;
      if (hingeEast) {
        pivot.add(boxBounds(-dw, 0, 0, 0.74, -0.011, 0.011, mats.sageMdf, true, true));
        pivot.add(makePullHandle(0.015, 0.14, 0.022, -dw + 0.045, 0.12, -0.021));
      } else {
        pivot.add(boxBounds(0, dw, 0, 0.74, -0.011, 0.011, mats.sageMdf, true, true));
        pivot.add(makePullHandle(0.015, 0.14, 0.022, dw - 0.045, 0.12, -0.021));
      }
      P.add(pivot);
      interactives.registerOpenable({
        id: `pralnia_upper_cab_${c + 1}`,
        label: `Szafka wisząca ENHET Pralnia (${c + 1}/3)`,
        type: 'hingeY',
        object: pivot,
        closedVal: 0,
        openVal: (hingeEast ? -1 : 1) * Math.PI * 0.46,
      });
    }

    // Full 180 cm matte-black housing channel for live F1_19B MITTLED task LED (X=8.16..9.92, Y=4.652..4.66, Z=5.80)
    P.add(boxBounds(8.16, 9.92, 4.652, 4.660, 5.785, 5.815, mats.matteBlack, false, false));

    // IKEA MULIG Wall Clothes Rail above right folding counter & chute bay (X=10.02..10.92, Y=5.05, Z=5.70..5.98)
    const muligBar = cyl(0.011, 0.011, 0.90, mats.whiteMdf, 10, false, false);
    muligBar.rotation.z = Math.PI / 2;
    muligBar.position.set(10.47, 5.05, 5.72);
    P.add(muligBar);
    P.add(boxBounds(10.02, 10.05, 5.03, 5.07, 5.71, 5.98, mats.whiteMdf, false, false));
    P.add(boxBounds(10.89, 10.92, 5.03, 5.07, 5.71, 5.98, mats.whiteMdf, false, false));
    const shirtMats = [localMats.laundryLinen, localMats.laundrySlate, localMats.laundryLinen, localMats.laundrySage];
    for (let s = 0; s < 4; s++) {
      const sx = 10.18 + s * 0.19;
      P.add(boxBounds(sx - 0.016, sx + 0.016, 4.98, 5.00, 5.56, 5.88, mats.naturalOak, false, false));
      P.add(boxBounds(sx - 0.018, sx + 0.018, 4.46, 4.98, 5.58, 5.86, shirtMats[s], false, true));
    }

    // --- 2G. West Wall: Leifheit Telegant 81 Wall Drying Rack + Folded IKEA DÄNKA Ironing Board (X=8.12..8.32, Z=4.22..5.24) ---
    // Leifheit Telegant 81 wall-mounted accordion drying rack (Y=4.74..4.89, Z=4.24..5.22)
    P.add(boxBounds(8.12, 8.19, 4.74, 4.885, 4.24, 5.22, localMats.applianceWhite, false, true));
    P.add(boxBounds(8.19, 8.202, 4.76, 4.78, 4.26, 5.20, mats.brushedNickel, false, false)); // Integrated towel rail
    // Folded IKEA DÄNKA ironing board on wall hook neatly underneath (Y=3.32..4.54, Z=4.28..4.64)
    P.add(boxBounds(8.122, 8.155, 4.50, 4.56, 4.38, 4.54, mats.matteBlack, false, false));
    P.add(boxBounds(8.155, 8.205, 3.32, 4.52, 4.28, 4.64, localMats.ironCover, false, true));
    P.add(boxBounds(8.205, 8.225, 3.38, 4.38, 4.39, 4.43, mats.matteBlack, false, false));
    P.add(boxBounds(8.205, 8.225, 3.38, 4.38, 4.49, 4.53, mats.matteBlack, false, false));
    // Compact oak laundry accessories shelf beside ironing board (Z=4.80..5.18, Y=4.32)
    P.add(boxBounds(8.12, 8.30, 4.32, 4.345, 4.80, 5.18, mats.naturalOak, false, true));
    P.add(boxBounds(8.15, 8.27, 4.345, 4.48, 4.86, 5.12, mats.greigeMdf, false, false)); // Clothespin basket

    // --- 2H. EXPANDED EAST CLOTHES DRYING ZONE (X=9.92..10.94, Z=4.22..4.77) ---
    // Outward-swinging doorway (X=8.98..9.88) keeps East bay 100% clear AND true 55 cm Pegasus depth
    // opens a generous 57 cm walkway (Z=4.77..5.34) directly to Master-Bath chute, F_SKT_35 & MULIG rail!
    // 1) Freestanding Winged Drying Rack (Leifheit Pegasus 180 Solid: 55 cm deep Z=4.22..4.77, wings along X=9.92..10.94)
    const rackGroup = new THREE.Group();
    rackGroup.name = 'pralnia_leifheit_pegasus';
    const rY = Y0 + 0.87; // 4.02 m deck height
    // 2 parallel matte-white A-frame folding leg assemblies (at X=10.22 & X=10.64, Z=4.26..4.73)
    for (const rx of [10.22, 10.64]) {
      rackGroup.add(tubeBetween([rx, Y0 + 0.01, 4.27], [rx, rY, 4.44], 0.009, localMats.applianceWhite, 8, false));
      rackGroup.add(tubeBetween([rx, Y0 + 0.01, 4.72], [rx, rY, 4.55], 0.009, localMats.applianceWhite, 8, false));
      rackGroup.add(tubeBetween([rx, Y0 + 0.01, 4.27], [rx, Y0 + 0.01, 4.72], 0.009, mats.matteBlack, 8, false)); // Non-slip floor bar
    }
    // Central horizontal rectangular frame (X=10.12..10.74, Z=4.23..4.76, Y=4.02)
    rackGroup.add(boxBounds(10.12, 10.74, rY - 0.010, rY + 0.010, 4.23, 4.25, localMats.applianceWhite, false, true));
    rackGroup.add(boxBounds(10.12, 10.74, rY - 0.010, rY + 0.010, 4.74, 4.76, localMats.applianceWhite, false, true));
    rackGroup.add(boxBounds(10.12, 10.14, rY - 0.010, rY + 0.010, 4.23, 4.76, localMats.applianceWhite, false, true));
    rackGroup.add(boxBounds(10.72, 10.74, rY - 0.010, rY + 0.010, 4.23, 4.76, localMats.applianceWhite, false, true));
    // 6 slim brushed-nickel drying wires across central deck (running along Z)
    for (let i = 0; i < 6; i++) {
      const wx = 10.18 + i * 0.10;
      rackGroup.add(boxBounds(wx - 0.003, wx + 0.003, rY - 0.003, rY + 0.003, 4.25, 4.74, mats.brushedNickel, false, false));
    }
    // 2 raised folding side wings on short East & West ends (X=9.92..10.12 & X=10.74..10.94, angled gently to Y=4.11)
    for (const [xInner, xOuter] of [[10.13, 9.92], [10.73, 10.94]]) {
      rackGroup.add(tubeBetween([xInner, rY, 4.24], [xOuter, rY + 0.09, 4.24], 0.008, localMats.applianceWhite, 8, false));
      rackGroup.add(tubeBetween([xInner, rY, 4.75], [xOuter, rY + 0.09, 4.75], 0.008, localMats.applianceWhite, 8, false));
      rackGroup.add(tubeBetween([xOuter, rY + 0.09, 4.24], [xOuter, rY + 0.09, 4.75], 0.008, localMats.applianceWhite, 8, false));
      for (let i = 1; i <= 2; i++) {
        const t = i / 3;
        const wx = xInner + (xOuter - xInner) * t;
        const wy = rY + 0.09 * t;
        rackGroup.add(boxBounds(wx - 0.003, wx + 0.003, wy - 0.003, wy + 0.003, 4.25, 4.74, mats.brushedNickel, false, false));
      }
    }
    // 3 tasteful draped linen/sage/slate towels drying on Pegasus rods (pe es studio palette, castShadow = false)
    rackGroup.add(boxBounds(10.17, 10.195, rY - 0.42, rY + 0.012, 4.29, 4.70, localMats.laundryLinen, false, true));
    rackGroup.add(boxBounds(10.37, 10.395, rY - 0.36, rY + 0.012, 4.31, 4.68, localMats.laundrySage, false, true));
    rackGroup.add(boxBounds(10.67, 10.695, rY - 0.44, rY + 0.012, 4.29, 4.71, localMats.laundrySlate, false, true));
    P.add(rackGroup);

    // 2) 6-Rod Ceiling-Mounted Retractable Drying Rack ("Suszarka sufitowa 6-prętowa", X=9.96..10.90, Z=4.26..5.10, Y=5.48..5.75)
    for (const cz of [4.32, 5.04]) {
      P.add(boxBounds(9.96, 10.90, 5.72, 5.75, cz - 0.022, cz + 0.022, localMats.applianceWhite, false, false));
    }
    for (let r = 0; r < 6; r++) {
      const rx = 10.03 + r * 0.16;
      const rod = cyl(0.007, 0.007, 0.84, localMats.applianceWhite, 8, false, false);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(rx, 5.48, 4.68);
      P.add(rod);
      for (const cz of [4.32, 5.04]) {
        P.add(boxBounds(rx - 0.002, rx + 0.002, 5.48, 5.72, cz - 0.002, cz + 0.002, mats.greigeMdf, false, false));
      }
    }
  }

  // =========================================================================
  // 3. SCHOWEK (f_oos_nm, Piętro X=3.50..5.30, Z=0.00..2.01, Y=3.15..5.75)
  //    U-shape IKEA BOAXEL system (H=240 cm -> Y=3.15..5.55), SAMLA bins, wheeled suitcases,
  //    SE cordless stick-vacuum dock lowered below sw_F20A & F_SKT_37 (door swings OUTWARD X=4.20..5.10!)
  // =========================================================================
  {
    const S = schowekGroup;
    const Y0 = 3.15;
    const bbH = 0.08;
    const bbT = 0.010;
    // Clean oak-room white baseboards (synced to 02.pdf outward doorway X=4.20..5.10!)
    S.add(boxBounds(3.50, 5.30, Y0, Y0 + bbH, 0.00, bbT, mats.whiteMdf, false, true));
    S.add(boxBounds(3.50, 3.50 + bbT, Y0, Y0 + bbH, 0.00, 2.01, mats.whiteMdf, false, true));
    S.add(boxBounds(5.30 - bbT, 5.30, Y0, Y0 + bbH, 0.00, 2.01, mats.whiteMdf, false, true));
    S.add(boxBounds(3.50, 4.20, Y0, Y0 + bbH, 2.01 - bbT, 2.01, mats.whiteMdf, false, true));
    S.add(boxBounds(5.10, 5.30, Y0, Y0 + bbH, 2.01 - bbT, 2.01, mats.whiteMdf, false, true));

    // Helper: frosted translucent IKEA SAMLA storage bin with lid
    function addSamlaBin(x0, x1, y0, h, z0, z1) {
      S.add(boxBounds(x0, x1, y0, y0 + h - 0.018, z0, z1, localMats.samlaFrosted, false, true));
      S.add(boxBounds(x0 - 0.006, x1 + 0.006, y0 + h - 0.018, y0 + h, z0 - 0.006, z1 + 0.006, mats.whiteMdf, false, true));
    }

    // --- 3A. North Wall IKEA BOAXEL Run (X=3.54..5.26, Z=0.00..0.42, Y=3.55..5.55) ---
    for (const ux of [3.58, 4.14, 4.70, 5.24]) {
      S.add(boxBounds(ux - 0.012, ux + 0.012, Y0 + 0.40, Y0 + 2.40, 0.002, 0.022, mats.whiteMdf, false, true));
    }
    const nShelfYs = [Y0 + 0.80, Y0 + 1.28, Y0 + 1.78, Y0 + 2.26];
    for (const sy of nShelfYs) {
      S.add(boxBounds(3.54, 5.26, sy, sy + 0.022, 0.02, 0.42, mats.whiteMdf, true, true));
      for (const ux of [3.58, 4.14, 4.70, 5.24]) {
        S.add(boxBounds(ux - 0.008, ux + 0.008, sy - 0.05, sy, 0.02, 0.38, mats.whiteMdf, false, false));
      }
    }
    // Floor Suitcase Zone under North shelves (Y=3.15..3.90, Z=0.04..0.38) with 4 spinner wheels each resting on Y0!
    // Large olive-charcoal hard-shell suitcase (X=3.64..4.12, H=72 cm)
    S.add(boxBounds(3.64, 4.12, Y0 + 0.04, Y0 + 0.72, 0.06, 0.34, localMats.suitcaseOlive, true, true));
    S.add(boxBounds(3.80, 3.96, Y0 + 0.72, Y0 + 0.76, 0.17, 0.23, mats.matteBlack, false, false));
    for (const wx of [3.70, 4.06]) {
      for (const wz of [0.10, 0.30]) {
        const wh = cyl(0.018, 0.018, 0.04, mats.matteBlack, 8, false, false);
        wh.position.set(wx, Y0 + 0.02, wz);
        S.add(wh);
      }
    }
    // Medium sandy-greige cabin carry-on (X=4.22..4.58, H=54 cm)
    S.add(boxBounds(4.22, 4.58, Y0 + 0.04, Y0 + 0.56, 0.08, 0.32, localMats.suitcaseSand, true, true));
    S.add(boxBounds(4.34, 4.46, Y0 + 0.56, Y0 + 0.60, 0.17, 0.23, mats.matteBlack, false, false));
    for (const wx of [4.27, 4.53]) {
      for (const wz of [0.12, 0.28]) {
        const wh = cyl(0.016, 0.016, 0.04, mats.matteBlack, 8, false, false);
        wh.position.set(wx, Y0 + 0.02, wz);
        S.add(wh);
      }
    }
    // Large SAMLA 65L floor bin (X=4.68..5.22, H=43 cm)
    addSamlaBin(4.68, 5.22, Y0, 0.43, 0.04, 0.40);

    // North Shelves Contents: IKEA SAMLA 45L bins & folded seasonal bedding/towels (castShadow = false)
    addSamlaBin(3.58, 4.10, nShelfYs[0] + 0.022, 0.28, 0.04, 0.39);
    addSamlaBin(4.16, 4.68, nShelfYs[0] + 0.022, 0.28, 0.04, 0.39);
    addSamlaBin(4.74, 5.22, nShelfYs[0] + 0.022, 0.28, 0.04, 0.39);
    // Middle tier: neatly stacked spare guest duvets & linen storage boxes
    S.add(boxBounds(3.60, 4.10, nShelfYs[1] + 0.022, nShelfYs[1] + 0.30, 0.05, 0.38, localMats.laundryLinen, false, true));
    S.add(boxBounds(4.18, 4.68, nShelfYs[1] + 0.022, nShelfYs[1] + 0.26, 0.05, 0.38, mats.greigeMdf, false, true));
    S.add(boxBounds(4.76, 5.22, nShelfYs[1] + 0.022, nShelfYs[1] + 0.28, 0.05, 0.38, mats.sageMdf, false, true));
    // Upper tier: 3x SAMLA 45L seasonal holiday/sport boxes
    addSamlaBin(3.58, 4.10, nShelfYs[2] + 0.022, 0.28, 0.04, 0.39);
    addSamlaBin(4.16, 4.68, nShelfYs[2] + 0.022, 0.28, 0.04, 0.39);
    addSamlaBin(4.74, 5.22, nShelfYs[2] + 0.022, 0.28, 0.04, 0.39);

    // --- 3B. West Wall Slim BOAXEL Shelving (X=3.50..3.86, Z=0.44..1.90, with full wall brackets!) ---
    for (const uz of [0.50, 1.18, 1.84]) {
      S.add(boxBounds(3.502, 3.522, Y0 + 0.40, Y0 + 2.40, uz - 0.012, uz + 0.012, mats.whiteMdf, false, true));
    }
    const wShelfYs = [Y0 + 0.80, Y0 + 1.28, Y0 + 1.78, Y0 + 2.26];
    for (const sy of wShelfYs) {
      S.add(boxBounds(3.52, 3.86, sy, sy + 0.022, 0.46, 1.88, mats.whiteMdf, true, true));
      for (const uz of [0.50, 1.18, 1.84]) {
        S.add(boxBounds(3.52, 3.84, sy - 0.05, sy, uz - 0.008, uz + 0.008, mats.whiteMdf, false, false));
      }
    }
    // Lower West floor: rolled yoga mat + sport bag + SAMLA bin
    const yogaMat = cyl(0.068, 0.068, 0.62, mats.sageMdf, 12, false, true);
    yogaMat.position.set(3.68, Y0 + 0.31, 1.74);
    S.add(yogaMat);
    addSamlaBin(3.54, 3.85, Y0, 0.42, 0.52, 1.06);
    addSamlaBin(3.54, 3.85, Y0, 0.36, 1.12, 1.56);
    // West shelves bins
    addSamlaBin(3.54, 3.85, wShelfYs[0] + 0.022, 0.28, 0.52, 1.08);
    S.add(boxBounds(3.55, 3.84, wShelfYs[0] + 0.022, wShelfYs[0] + 0.24, 1.16, 1.78, mats.greigeMdf, false, true));
    S.add(boxBounds(3.55, 3.84, wShelfYs[1] + 0.022, wShelfYs[1] + 0.26, 0.54, 1.12, mats.oliveMdf, false, true));
    addSamlaBin(3.54, 3.85, wShelfYs[1] + 0.022, 0.28, 1.20, 1.78);

    // --- 3C. East Wall BOAXEL Shelves (Z=0.44..1.44, with full brackets) + SE Stick-Vacuum Dock ---
    // Lowered dock & vacuum (maxY=4.16) keeps sw_F20A (5.20, 4.35, 2.01) & F_SKT_37 (5.30, 4.35, 1.56) 100% unobstructed!
    for (const uz of [0.48, 0.96, 1.42]) {
      S.add(boxBounds(5.278, 5.298, Y0 + 0.40, Y0 + 2.40, uz - 0.012, uz + 0.012, mats.whiteMdf, false, true));
    }
    for (const sy of [Y0 + 0.80, Y0 + 1.28, Y0 + 1.78, Y0 + 2.26]) {
      S.add(boxBounds(4.92, 5.28, sy, sy + 0.022, 0.46, 1.44, mats.whiteMdf, true, true));
      for (const uz of [0.48, 0.96, 1.42]) {
        S.add(boxBounds(4.94, 5.28, sy - 0.05, sy, uz - 0.008, uz + 0.008, mats.whiteMdf, false, false));
      }
    }
    // BOAXEL pull-out wire basket with mounting brackets anchored directly to East wall uprights (0 mm air gap!)
    S.add(boxBounds(4.94, 5.26, Y0 + 0.45, Y0 + 0.62, 0.50, 1.38, mats.whiteMdf, false, true));
    for (const uz of [0.48, 0.96, 1.42]) {
      S.add(boxBounds(4.94, 5.28, Y0 + 0.59, Y0 + 0.625, uz - 0.010, uz + 0.010, mats.whiteMdf, false, false));
    }
    addSamlaBin(4.94, 5.26, Y0 + 0.822, 0.28, 0.50, 1.04);
    S.add(boxBounds(4.95, 5.25, Y0 + 1.302, Y0 + 1.54, 0.52, 1.36, mats.greigeMdf, false, true));
    addSamlaBin(4.94, 5.26, Y0 + 1.802, 0.28, 0.50, 1.06);

    // SE Cordless Stick-Vacuum Wall Charging Dock (X=5.11..5.295, Z=1.65..1.87, Y=3.15..4.18)
    // Compact lowered wall mount sits 17 cm BELOW sw_F20A (Y=4.35) & F_SKT_37 (Y=4.35) so switch is 100% clickable!
    const vacZ = 1.76;
    S.add(boxBounds(5.23, 5.295, Y0 + 0.88, Y0 + 1.03, vacZ - 0.05, vacZ + 0.05, mats.matteBlack, false, true)); // Wall dock
    const vacMotor = cyl(0.048, 0.044, 0.22, localMats.applianceGrey, 12, false, true);
    vacMotor.rotation.z = 0.14;
    vacMotor.position.set(5.19, Y0 + 0.88, vacZ);
    // Continuous wand solidly connecting motorized floor head (resting on Y0) directly into motor housing (0 mm gap!)
    S.add(tubeBetween([5.19, Y0 + 0.05, vacZ], [5.19, Y0 + 0.84, vacZ], 0.015, mats.brushedNickel, 10, false));
    S.add(boxBounds(5.11, 5.28, Y0, Y0 + 0.065, vacZ - 0.11, vacZ + 0.11, mats.matteBlack, false, true)); // Floor head on Y0
    S.add(vacMotor);
  }

  return { kotlowniaGroup, pralniaGroup, schowekGroup };
}

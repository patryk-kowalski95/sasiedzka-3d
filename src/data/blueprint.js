// Single source of truth for Sąsiedzka house geometry (1 Three.js unit = 1 meter)
// Coordinate convention:
//   X: 0 (West interior) -> 15.15 m (East interior)
//   Z: 0 (North/Garden interior) -> 8.15 m (South/Street interior)
//   Y: 0 (Parter FFL), 2.80 (Parter ceiling), 3.15 (Piętro FFL), 5.75 (Piętro ceiling), 9.03 (Gable ridge)

export const cm = (v) => v / 100;

export const LEVELS = {
  TERRAIN: -0.25,
  PARTER_FFL: 0.0,
  PARTER_CEIL: 2.80,
  PARTER_WIN_HEAD: 2.50,
  SLAB_THICKNESS: 0.35,
  PIETRO_FFL: 3.15,
  PIETRO_CEIL: 5.75,
  PIETRO_CLEAR_H: 2.60,
  PIETRO_WIN_SILL: 4.00, // hp=85 above +3.15
  PIETRO_WIN_HEAD: 5.50, // 235 above +3.15
  ATTIC_SLAB_TOP: 5.93,
  ROOF_EAVE: 6.07,
  ROOF_RIDGE: 9.03,
  ROOF_PITCH_DEG: 32,
};

export const HOUSE = {
  W: 15.15,       // clear interior width X
  D: 8.15,        // clear interior depth Z
  EXT_WALL: 0.45, // nominal exterior wall thickness
  LOAD_WALL: 0.25,
  PART_WALL: 0.12,
};

// Double-height void polygon over Salon/Jadalnia (Y = 0..5.75)
export const VOID_POLY = [
  [8.00, 0.00],
  [15.15, 0.00],
  [15.15, 2.55],
  [12.40, 2.55],
  [12.40, 2.80],
  [8.00, 2.80],
];

// Staircase bounding box & continuous walkable elevation function
export const STAIRCASE = {
  x0: 5.55,
  x1: 7.75,
  midX: 6.65,
  z0: 0.00,
  z1: 2.80,
  turnZ: 1.18,
  risers: 18,
  riserH: 0.175, // 18 * 0.175 = 3.15 m
  treadD: 0.27,
  // Continuous walkable Y for FPS controller inside stair zone
  getY(x, z, currentY = null) {
    // North winder zone (z < 1.18): steps 6..12 (Y = 1.05 .. 2.10), CCW around (6.65, 1.18)
    if (z < 1.18) {
      const angle = Math.atan2(1.18 - z, x - 6.65); // 0 at East, PI/2 at North, PI at West
      const t = Math.max(0, Math.min(1, angle / Math.PI));
      return 1.05 + t * 1.05;
    }
    // Right/East lower flight (x >= 6.65, z from 2.80 down to 1.18): steps 0..6 (Y = 0 .. 1.05)
    if (x >= 6.65) {
      if (currentY !== null && currentY >= 2.95) return 3.15;
      const t = Math.max(0, Math.min(1, (2.80 - z) / (2.80 - 1.18)));
      return t * 1.05;
    }
    // Left/West upper flight (x < 6.65, z from 1.18 to 2.80): steps 12..18 (Y = 2.10 .. 3.15)
    if (currentY !== null && currentY <= 0.2) return 0.0;
    const t = Math.max(0, Math.min(1, (z - 1.18) / (2.80 - 1.18)));
    return 2.10 + t * 1.05;
  },
};

// All rooms on Parter & Piętro (in meters)
export const ROOMS = {
  parter: [
    { id: 'p_oos_nw', name: 'Warsztat i Ogród', inScope: true, floorMat: 'terrazzoGround', x0: 0.00, x1: 5.30, z0: 0.00, z1: 2.20 },
    { id: 'p_oos_nw2', name: '', inScope: true, floorMat: 'terrazzoGround', x0: 2.42, x1: 5.30, z0: 2.20, z1: 3.23 },
    { id: 'p_oos_nw3', name: '', inScope: true, floorMat: 'terrazzoGround', x0: 2.42, x1: 3.57, z0: 3.23, z1: 3.83 },
    { id: 'p_oos_wm', name: 'Gościnny / Craftroom', inScope: true, floorMat: 'oakHerringbone', x0: 0.00, x1: 2.30, z0: 2.32, z1: 5.88 },
    { id: 'p_oos_sw', name: 'Kotłownia', inScope: true, floorMat: 'terrazzoGround', x0: 0.00, x1: 2.30, z0: 6.00, z1: 8.15 },
    { id: 'p_hol_w', name: 'Korytarz', inScope: true, floorMat: 'oakHerringbone', x0: 2.42, x1: 5.55, z0: 3.95, z1: 5.35 },
    { id: 'p_hol_c', name: 'Hol / Schody', inScope: true, floorMat: 'oakHerringbone', x0: 5.55, x1: 8.00, z0: 2.80, z1: 5.35 },
    { id: 'p_lazienka', name: 'Łazienka Parter', inScope: true, floorMat: 'terrazzoGround', x0: 2.42, x1: 3.96, z0: 5.47, z1: 8.15 },
    { id: 'p_garderoba', name: 'Garderoba Parter', inScope: true, floorMat: 'tileKasbah', x0: 4.08, x1: 5.45, z0: 5.47, z1: 8.15 },
    { id: 'p_wiatrolap', name: 'Wiatrołap', inScope: true, floorMat: 'tileKasbah', x0: 5.55, x1: 7.75, z0: 5.60, z1: 8.15 },
    { id: 'p_spizarnia', name: 'Spiżarnia', inScope: true, floorMat: 'oakHerringbone', x0: 7.87, x1: 9.37, z0: 5.47, z1: 8.15 },
    { id: 'p_salon', name: 'Salon i Jadalnia', inScope: true, floorMat: 'oakHerringbone', x0: 8.00, x1: 15.15, z0: 0.00, z1: 5.35 },
    { id: 'p_kuchnia', name: 'Kuchnia', inScope: true, floorMat: 'oakHerringbone', x0: 9.49, x1: 15.15, z0: 5.35, z1: 8.15 },
  ],
  pietro: [
    { id: 'f_oos_nw', name: 'Pokój Chłopca 1 (5 l.)', inScope: true, floorMat: 'oakHerringbone', x0: 0.00, x1: 3.38, z0: 0.00, z1: 3.93 },
    { id: 'f_oos_sw', name: 'Pokój Chłopca 2 (2 l.)', inScope: true, floorMat: 'oakHerringbone', x0: 0.00, x1: 3.38, z0: 4.05, z1: 8.15 },
    { id: 'f_oos_nm', name: 'Schowek', inScope: true, floorMat: 'oakHerringbone', x0: 3.50, x1: 5.30, z0: 0.00, z1: 2.01 },
    { id: 'f_hol_w', name: 'Korytarz Dzieci', inScope: true, floorMat: 'oakHerringbone', x0: 3.50, x1: 5.30, z0: 2.13, z1: 5.35 },
    { id: 'f_hol_e', name: 'Antresola / Korytarz', inScope: true, floorMat: 'oakHerringbone', x0: 5.55, x1: 12.40, z0: 2.80, z1: 4.05 },
    { id: 'f_laz_dzieci', name: 'Łazienka Dzieci', inScope: true, floorMat: 'terrazzoKids', x0: 3.50, x1: 5.30, z0: 5.47, z1: 8.15 },
    { id: 'f_oos_ms', name: 'Gabinet', inScope: true, floorMat: 'oakHerringbone', x0: 5.55, x1: 8.00, z0: 4.17, z1: 8.15 },
    { id: 'f_pralnia', name: 'Pralnia', inScope: true, floorMat: 'terrazzoGround', x0: 8.12, x1: 10.98, z0: 4.17, z1: 5.98 },
    { id: 'f_laz_master', name: 'Łazienka Master', inScope: true, floorMat: 'tileTesseraeFloor', x0: 8.12, x1: 10.98, z0: 6.10, z1: 8.15 },
    { id: 'f_gard_master', name: 'Garderoba Master', inScope: true, floorMat: 'oakHerringbone', x0: 12.52, x1: 15.15, z0: 2.67, z1: 4.47 },
    { id: 'f_syp_master', name: 'Sypialnia Master', inScope: true, floorMat: 'oakHerringbone', x0: 11.10, x1: 15.15, z0: 4.59, z1: 8.15 },
    { id: 'f_syp_neck', name: '', inScope: true, floorMat: 'oakHerringbone', x0: 11.10, x1: 12.40, z0: 4.17, z1: 4.59 },
  ],
};

// Exterior windows & exterior doors (coordinates along wall axis, sillY & headY in meters)
export const EXTERIOR_OPENINGS = {
  parter: [
    // North wall (z = 0)
    { id: 'ext_p_n1', wall: 'N', a0: 2.70, a1: 4.50, y0: 0.00, y1: 2.50, kind: 'door-double', label: 'Drzwi ogrodowe Warsztat 180×250' },
    { id: 'ext_p_n2', wall: 'N', a0: 8.55, a1: 10.95, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Jadalnia 240×250' },
    { id: 'ext_p_n3', wall: 'N', a0: 14.35, a1: 15.15, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Salon płn. 80×250' },
    // East wall (x = 15.15)
    { id: 'ext_p_e1', wall: 'E', a0: 3.55, a1: 7.55, y0: 0.00, y1: 2.50, kind: 'hst-slider', label: 'Okno HST Taras 400×250' },
    // South wall (z = 8.15)
    { id: 'ext_p_s1', wall: 'S', a0: 1.40, a1: 2.00, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Kotłownia 60×250' },
    { id: 'ext_p_s2', wall: 'S', a0: 2.42, a1: 3.02, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Łazienka Parter 60×250' },
    { id: 'ext_p_s3', wall: 'S', a0: 5.55, a1: 7.50, y0: 0.00, y1: 2.50, kind: 'entry-door', label: 'Drzwi wejściowe 195×250' },
    { id: 'ext_p_s4', wall: 'S', a0: 10.19, a1: 11.29, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Kuchnia 110×250' },
    // West wall (x = 0)
    { id: 'ext_p_w1', wall: 'W', a0: 0.70, a1: 1.50, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Warsztat zach. 80×250' },
    { id: 'ext_p_w2', wall: 'W', a0: 3.82, a1: 5.02, y0: 0.00, y1: 2.50, kind: 'window', label: 'Okno Gościnny / Craftroom 120×250' },
    { id: 'ext_p_w3', wall: 'W', a0: 6.85, a1: 7.75, y0: 0.00, y1: 2.50, kind: 'door', label: 'Drzwi boczne Kotłownia 90×250' },
  ],
  pietro: [
    // North wall (z = 0)
    { id: 'ext_f_n1', wall: 'N', a0: 1.28, a1: 2.48, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Pokój Dziecka 1 płn. 120×235' },
    { id: 'ext_f_n2', wall: 'N', a0: 8.55, a1: 10.95, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Pustka płn. 240×235' },
    { id: 'ext_f_n3', wall: 'N', a0: 13.60, a1: 14.40, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Pustka płn. 80×235' },
    // East wall (x = 15.15)
    { id: 'ext_f_e1', wall: 'E', a0: 1.75, a1: 2.55, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Pustka wsch. 80×235' },
    { id: 'ext_f_e2', wall: 'E', a0: 3.87, a1: 4.47, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Garderoba Master 60×235' },
    { id: 'ext_f_e3', wall: 'E', a0: 4.87, a1: 6.37, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Sypialnia Master 150×235' },
    // South wall (z = 8.15)
    { id: 'ext_f_s1', wall: 'S', a0: 0.65, a1: 2.15, y0: 4.00, y1: 5.50, kind: 'window', label: 'Okno Pokój Dziecka 2 płd. 150×150' },
    { id: 'ext_f_s2', wall: 'S', a0: 3.65, a1: 4.25, y0: 4.00, y1: 5.50, kind: 'window', label: 'Okno Łazienka Dzieci L 60×150' },
    { id: 'ext_f_s3', wall: 'S', a0: 4.60, a1: 5.20, y0: 4.00, y1: 5.50, kind: 'window', label: 'Okno Łazienka Dzieci P 60×150' },
    { id: 'ext_f_s4', wall: 'S', a0: 5.60, a1: 7.35, y0: 4.00, y1: 5.50, kind: 'window', label: 'Okno Gabinet 175×150' },
    { id: 'ext_f_s5', wall: 'S', a0: 9.08, a1: 10.28, y0: 4.00, y1: 5.50, kind: 'window', label: 'Okno Łazienka Master 120×150' },
    { id: 'ext_f_s6', wall: 'S', a0: 11.10, a1: 12.00, y0: 4.00, y1: 5.50, kind: 'window', label: 'Okno Sypialnia płd. 90×150' },
    // West wall (x = 0)
    { id: 'ext_f_w1', wall: 'W', a0: 2.28, a1: 3.18, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Pokój Dziecka 1 zach. 90×235' },
    { id: 'ext_f_w2', wall: 'W', a0: 4.90, a1: 5.80, y0: 3.15, y1: 5.50, kind: 'window', label: 'Okno Pokój Dziecka 2 zach. 90×235' },
  ],
};

// Camera quick-jump presets (position, target, recommended floorFilter)
export const CAMERA_PRESETS = [
  { id: 'overview', label: 'Cały dom', floor: 'all', pos: [19.5, 14.5, 16.5], target: [8.2, 2.0, 4.2] },
  { id: 'ext_front', label: 'Elewacja Front', floor: 'all', pos: [4.5, 3.8, 25.5], target: [6.8, 3.2, 8.6] },
  { id: 'ext_garden', label: 'Elewacja Ogród', floor: 'all', pos: [20.8, 4.2, -9.6], target: [10.0, 3.0, 2.6] },
  { id: 'plot_drone', label: 'Działka (Dron)', floor: 'all', pos: [19.0, 46.0, 42.0], target: [18.5, 0.5, 1.5] },
  { id: 'parter_top', label: 'Parter rzut', floor: 'parter', pos: [8.2, 13.0, 10.8], target: [8.2, 0.4, 4.3] },
  { id: 'salon', label: 'Salon & TV', floor: 'all', pos: [10.4, 2.0, 4.7], target: [13.2, 1.35, 1.3] },
  { id: 'jadalnia', label: 'Jadalnia (Pustka)', floor: 'all', pos: [12.4, 2.2, 4.6], target: [9.8, 2.2, 1.8] },
  { id: 'kuchnia', label: 'Kuchnia & Wyspa', floor: 'parter', pos: [14.1, 1.65, 3.8], target: [12.2, 1.05, 6.7] },
  { id: 'spizarnia', label: 'Spiżarnia', floor: 'parter', pos: [9.55, 1.55, 6.95], target: [8.25, 1.28, 7.25] },
  { id: 'wiatrolap', label: 'Wiatrołap', floor: 'parter', pos: [6.45, 1.55, 5.10], target: [7.00, 1.25, 6.85] },
  { id: 'laz_parter', label: 'Łazienka Parter', floor: 'parter', pos: [2.58, 1.58, 5.58], target: [3.75, 1.32, 6.42] },
  { id: 'warsztat', label: 'Warsztat & Ogród', floor: 'parter', pos: [4.55, 1.62, 1.05], target: [1.35, 1.15, 1.40] },
  { id: 'goscinny_craft', label: 'Gościnny / Craft', floor: 'parter', pos: [2.00, 1.58, 4.82], target: [0.85, 1.12, 2.85] },
  { id: 'kotlownia', label: 'Kotłownia', floor: 'parter', pos: [0.42, 1.56, 7.36], target: [1.55, 1.22, 6.42] },
  { id: 'pietro_top', label: 'Piętro rzut', floor: 'pietro', pos: [8.5, 15.8, 11.2], target: [8.5, 3.4, 4.6] },
  { id: 'antresola', label: 'Antresola & Schody', floor: 'all', pos: [11.6, 4.9, 3.45], target: [7.5, 4.0, 2.2] },
  { id: 'gabinet', label: 'Gabinet', floor: 'pietro', pos: [6.85, 4.72, 4.55], target: [6.45, 4.22, 6.75] },
  { id: 'pralnia', label: 'Pralnia', floor: 'pietro', pos: [9.55, 4.70, 4.42], target: [9.35, 4.18, 5.85] },
  { id: 'schowek', label: 'Schowek', floor: 'pietro', pos: [4.42, 4.68, 1.78], target: [4.38, 4.22, 0.25] },
  { id: 'pokoj_dziecka_1', label: 'Pokój 1 (5 lat)', floor: 'pietro', pos: [2.45, 4.74, 1.45], target: [1.15, 4.10, 3.65] },
  { id: 'pokoj_dziecka_2', label: 'Pokój 2 (2 lata)', floor: 'pietro', pos: [2.85, 4.72, 4.70], target: [1.25, 4.15, 6.75] },
  { id: 'sypialnia', label: 'Sypialnia Master', floor: 'pietro', pos: [11.6, 4.9, 5.1], target: [13.7, 4.1, 7.2] },
  { id: 'laz_master', label: 'Łazienka Master', floor: 'pietro', pos: [10.85, 4.78, 7.65], target: [9.35, 4.45, 6.45] },
  { id: 'laz_dzieci', label: 'Łazienka Dzieci', floor: 'pietro', pos: [5.05, 4.72, 5.65], target: [3.85, 4.35, 6.65] },
  { id: 'strych', label: 'Strych', floor: 'all', pos: [4.2, 7.45, 4.05], target: [8.8, 6.75, 4.05] },
];

export const FPS_SPAWNS = {
  parter: { pos: [6.65, 0, 7.1], yaw: 0 },        // Inside Wiatrołap facing North into Hol & Salon
  pietro: { pos: [6.65, 3.15, 3.45], yaw: -1.57 }, // Top of stairs on Gallery facing East
  strych: { pos: [4.85, 5.95, 3.28], yaw: -1.57 }, // Walkable OSB attic deck West of Fakro hatch facing East
};

import * as THREE from 'three';

const TEXTURE_BASE_URL = './textures/';

/**
 * Creates all calibrated architectural & interior PBR materials for Sąsiedzka 3D.
 * Loads pre-baked WebP textures from `public/textures/*.webp` (generated via
 * `npm run bake:textures` / `node scripts/bakeTextures.mjs`), eliminating
 * synchronous main-thread Canvas 2D generation during boot.
 *
 * @param {object} [options]
 * @param {() => void} [options.onTextureLoad] Invoked as each WebP texture finishes
 *   loading (used by On-Demand Rendering to request a redraw when maps arrive).
 * @returns {Record<string, THREE.Material>}
 */
export function createMaterials({ onTextureLoad } = {}) {
  const canLoadBrowserTextures = typeof window !== 'undefined' && typeof Image !== 'undefined';
  const loader = canLoadBrowserTextures ? new THREE.TextureLoader() : null;
  const notifyLoad = typeof onTextureLoad === 'function' ? onTextureLoad : null;

  function loadTex(file, repeatX = 1, repeatY = 1, isColor = true, opts = null) {
    const url = TEXTURE_BASE_URL + file;
    let tex;

    if (loader) {
      tex = loader.load(
        url,
        () => {
          if (notifyLoad) notifyLoad();
        },
        undefined,
        (err) => {
          console.warn(`[materials] Failed to load texture ${url}`, err);
        }
      );
    } else {
      // Headless Node smoke-test fallback (no browser Image/fetch)
      tex = new THREE.Texture();
    }

    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    if (opts && opts.rotation) {
      tex.center.set(0.5, 0.5);
      tex.rotation = opts.rotation;
    }
    tex.userData.src = url;
    return tex;
  }

  function loadPbrSet(prefix, repeatX = 1, repeatY = 1, hasRoughness = false, opts = null) {
    const set = {
      map: loadTex(`${prefix}_map.webp`, repeatX, repeatY, true, opts),
      bumpMap: loadTex(`${prefix}_bump.webp`, repeatX, repeatY, false, opts),
    };
    if (hasRoughness) {
      set.roughnessMap = loadTex(`${prefix}_rough.webp`, repeatX, repeatY, false, opts);
    }
    return set;
  }

  // Rotate 90° so herringbone V-columns run East–West (along X) per RZUTY Sheets 09 & 10
  const herring = loadPbrSet('oakHerringbone', 1, 1, true, { rotation: Math.PI / 2 });
  const natOak = loadPbrSet('naturalOak', 1, 1, true);
  const medSmokedOak = loadPbrSet('mediumSmokedOak', 1, 1, true);
  const darkOak = loadPbrSet('darkOak', 1, 1, true);
  const winchesterOak = loadPbrSet('winchesterOak', 1, 1, true);

  const masiaOlive = loadPbrSet('tileMasiaOlive', 2, 2);
  const cocoWhite = loadPbrSet('tileCocoWhite', 2, 2);
  const cocoVerd = loadPbrSet('tileCocoVerd', 2, 2);
  const pillWhite = loadPbrSet('tilePillWhite', 2, 2);
  const waveBlue = loadPbrSet('tileWaveMoodyBlue', 2.5, 2.5);
  const tesserae = loadPbrSet('tileTesseraeFloor', 3, 3);
  const linenWall = loadPbrSet('wallpaperLinen', 3, 3);
  const corridorWall = loadPbrSet('wallpaperCorridor', 3, 3);
  const limewash = loadPbrSet('limewashSand', 2, 2);
  const quartzMap = loadTex('countertopCream_map.webp', 2, 2, true);
  const cordBeige = loadPbrSet('paperCordBeige', 3, 3);
  const cordBlack = loadPbrSet('paperCordBlack', 3, 3);
  const tweedCaramel = loadPbrSet('caramelWoven', 4, 4);
  const extBrick = loadPbrSet('exteriorBrick', 4, 4);
  const flutedBump = loadTex('flutedGlass_bump.webp', 2, 1, false);
  const pebbledBump = loadTex('pebbledGlass_bump.webp', 3, 5, false);
  const roofTex = loadPbrSet('roofTile', 1, 1);
  const grassMap = loadTex('grass_map.webp', 12, 12, true);

  return {
    // Floors
    oakHerringbone: new THREE.MeshStandardMaterial({
      map: herring.map,
      bumpMap: herring.bumpMap,
      bumpScale: 0.007,
      roughnessMap: herring.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
    }),
    tileKasbah: new THREE.MeshStandardMaterial({
      map: loadTex('tileKasbah_map.webp', 2.5, 2.5, true),
      roughness: 0.42,
      metalness: 0.04,
    }),
    terrazzoGround: new THREE.MeshStandardMaterial({
      map: loadTex('terrazzoGround_map.webp', 1, 1, true),
      roughness: 0.60,
      metalness: 0.02,
    }),
    terrazzoKids: new THREE.MeshStandardMaterial({
      map: loadTex('terrazzoKids_map.webp', 1, 1, true),
      roughness: 0.60,
      metalness: 0.02,
    }),
    terrazzoMaster: new THREE.MeshStandardMaterial({
      map: loadTex('terrazzoMaster_map.webp', 2, 2, true),
      roughness: 0.36,
      metalness: 0.03,
    }),
    tileTesseraeFloor: new THREE.MeshStandardMaterial({
      map: tesserae.map, bumpMap: tesserae.bumpMap, bumpScale: 0.006, roughness: 0.42, metalness: 0.04,
    }),

    // Walls & Tiles (calibrated 1:1 to pees.interiors renders under ACES Filmic)
    wallWhite: new THREE.MeshStandardMaterial({ color: 0xeee9e0, roughness: 0.90, metalness: 0 }),
    wallGreenCorridor: new THREE.MeshStandardMaterial({ color: 0x7c8671, roughness: 0.85, metalness: 0 }),
    wallOliveVestibule: new THREE.MeshStandardMaterial({ color: 0x4c542e, roughness: 0.84, metalness: 0 }),
    wallGreyBeigeBath: new THREE.MeshStandardMaterial({ color: 0xc9c1b4, roughness: 0.86, metalness: 0 }),
    wallBurgundyCeiling: new THREE.MeshStandardMaterial({ color: 0x4c1720, roughness: 0.84, metalness: 0 }),
    wallpaperLinen: new THREE.MeshStandardMaterial({
      map: linenWall.map, bumpMap: linenWall.bumpMap, bumpScale: 0.004, roughness: 0.90, metalness: 0,
    }),
    wallpaperCorridor: new THREE.MeshStandardMaterial({
      map: corridorWall.map, bumpMap: corridorWall.bumpMap, bumpScale: 0.003, roughness: 0.88, metalness: 0,
    }),
    limewashSand: new THREE.MeshStandardMaterial({
      map: limewash.map, bumpMap: limewash.bumpMap, bumpScale: 0.005, roughness: 0.92, metalness: 0,
    }),
    tileMasiaOlive: new THREE.MeshStandardMaterial({
      map: masiaOlive.map, bumpMap: masiaOlive.bumpMap, bumpScale: 0.008,
      roughness: 0.14, metalness: 0.06,
    }),
    tileCocoWhite: new THREE.MeshStandardMaterial({
      map: cocoWhite.map, bumpMap: cocoWhite.bumpMap, bumpScale: 0.012, roughness: 0.16, metalness: 0.04,
    }),
    tileCocoVerd: new THREE.MeshStandardMaterial({
      map: cocoVerd.map, bumpMap: cocoVerd.bumpMap, bumpScale: 0.008, roughness: 0.14, metalness: 0.05,
    }),
    tilePillWhite: new THREE.MeshStandardMaterial({
      map: pillWhite.map, bumpMap: pillWhite.bumpMap, bumpScale: 0.009, roughness: 0.62, metalness: 0.02,
    }),
    tileWaveMoodyBlue: new THREE.MeshStandardMaterial({
      map: waveBlue.map, bumpMap: waveBlue.bumpMap, bumpScale: 0.012, roughness: 0.22, metalness: 0.04,
    }),

    // Wood & Joinery (3-tier oak with pore bump & roughness maps)
    naturalOak: new THREE.MeshStandardMaterial({
      map: natOak.map, bumpMap: natOak.bumpMap, bumpScale: 0.007, roughnessMap: natOak.roughnessMap, roughness: 1.0, metalness: 0.02,
    }),
    mediumSmokedOak: new THREE.MeshStandardMaterial({
      map: medSmokedOak.map, bumpMap: medSmokedOak.bumpMap, bumpScale: 0.007, roughnessMap: medSmokedOak.roughnessMap, roughness: 1.0, metalness: 0.02,
    }),
    darkOak: new THREE.MeshStandardMaterial({
      map: darkOak.map, bumpMap: darkOak.bumpMap, bumpScale: 0.007, roughnessMap: darkOak.roughnessMap, roughness: 1.0, metalness: 0.02,
    }),
    winchesterOak: new THREE.MeshStandardMaterial({
      map: winchesterOak.map, bumpMap: winchesterOak.bumpMap, bumpScale: 0.007, roughnessMap: winchesterOak.roughnessMap, roughness: 1.0, metalness: 0.03,
    }),
    greigeMdf: new THREE.MeshStandardMaterial({ color: 0xb0a799, roughness: 0.58, metalness: 0.02 }),
    whiteMdf: new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.48, metalness: 0.02 }),
    oliveMdf: new THREE.MeshStandardMaterial({ color: 0x525b3a, roughness: 0.62, metalness: 0.03 }),
    islandOliveMdf: new THREE.MeshStandardMaterial({ color: 0x7b8955, roughness: 0.54, metalness: 0.03 }),
    sageMdf: new THREE.MeshStandardMaterial({ color: 0x8a957e, roughness: 0.66, metalness: 0.02 }),
    burgundyLacquer: new THREE.MeshStandardMaterial({
      color: 0x5e1b24, roughness: 0.56, metalness: 0.02,
    }),
    burgundyMetal: new THREE.MeshStandardMaterial({ color: 0x601d27, roughness: 0.36, metalness: 0.20 }),
    countertopCream: new THREE.MeshStandardMaterial({
      map: quartzMap, roughness: 0.22, metalness: 0.04,
    }),
    ceramicWhite: new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: 0.16, metalness: 0.03 }),
    ceramicSage: new THREE.MeshStandardMaterial({ color: 0x9ca494, roughness: 0.38, metalness: 0.02 }),

    // Fabrics & Upholstery
    burgundyVelvet: new THREE.MeshStandardMaterial({
      color: 0x6c2330, roughness: 0.88, metalness: 0,
    }),
    oliveFabric: new THREE.MeshStandardMaterial({
      color: 0x626b45, roughness: 0.88, metalness: 0,
    }),
    creamBoucle: new THREE.MeshStandardMaterial({ color: 0xdfd7ca, roughness: 0.94, metalness: 0 }),
    caramelWoven: new THREE.MeshStandardMaterial({
      map: tweedCaramel.map, bumpMap: tweedCaramel.bumpMap, bumpScale: 0.012, roughness: 0.90, metalness: 0,
    }),
    paperCordBeige: new THREE.MeshStandardMaterial({
      map: cordBeige.map, bumpMap: cordBeige.bumpMap, bumpScale: 0.014, roughness: 0.86, metalness: 0,
    }),
    paperCordBlack: new THREE.MeshStandardMaterial({
      map: cordBlack.map, bumpMap: cordBlack.bumpMap, bumpScale: 0.014, roughness: 0.86, metalness: 0,
    }),
    curtainSheer: new THREE.MeshStandardMaterial({
      color: 0xf0ebe2, roughness: 0.90, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
    }),
    curtainBeige: new THREE.MeshStandardMaterial({ color: 0xcbc2b5, roughness: 0.92, side: THREE.DoubleSide }),

    // Metals & Glass
    brushedNickel: new THREE.MeshStandardMaterial({ color: 0xcbd0d6, roughness: 0.28, metalness: 0.88 }),
    stainlessDark: new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.32, metalness: 0.82 }),
    matteBlack: new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.52, metalness: 0.25 }),
    inductionGlass: new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.08, metalness: 0.2 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.08, metalness: 0.78 }),
    clearGlass: new THREE.MeshStandardMaterial({
      color: 0xdff0f5, roughness: 0.06, metalness: 0.08, transparent: true, opacity: 0.28,
    }),
    exteriorWindowGlass: new THREE.MeshStandardMaterial({
      color: 0x3b4852, opacity: 0.62, transparent: true, roughness: 0.08, metalness: 0.35,
    }),
    flutedGlass: new THREE.MeshStandardMaterial({
      color: 0xe6f0ec, roughness: 0.14, metalness: 0.08,
      transparent: true, opacity: 0.36, depthWrite: false,
      envMapIntensity: 1.25,
      bumpMap: flutedBump, bumpScale: 0.028, side: THREE.DoubleSide,
    }),
    pebbledGlass: new THREE.MeshStandardMaterial({
      color: 0xf0f5f2, roughness: 0.12, metalness: 0.08,
      transparent: true, opacity: 0.38, depthWrite: false,
      envMapIntensity: 1.20,
      bumpMap: pebbledBump, bumpScale: 0.024, side: THREE.DoubleSide,
    }),

    // Exterior & Out-of-scope (calibrated 1:1 to bez_zaluzji2.jpg & nowy4/5/7.jpg under ACES Filmic)
    exteriorPlaster: new THREE.MeshStandardMaterial({ color: 0xdad4cc, roughness: 0.88, metalness: 0 }),
    exteriorBrick: new THREE.MeshStandardMaterial({
      map: extBrick.map, bumpMap: extBrick.bumpMap, bumpScale: 0.015, roughness: 0.85, metalness: 0,
    }),
    roofTile: new THREE.MeshStandardMaterial({
      map: roofTex.map, bumpMap: roofTex.bumpMap, bumpScale: 0.018, roughness: 0.68, metalness: 0.08,
    }),
    outOfScopeFloor: new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.92, metalness: 0 }),
    grass: new THREE.MeshStandardMaterial({ map: grassMap, roughness: 0.95, metalness: 0 }),
    paving: new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.85, metalness: 0 }),
  };
}

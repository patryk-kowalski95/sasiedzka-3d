import * as THREE from 'three';

import { store } from './state/store.js';
import { CAMERA_PRESETS, ROOMS, STAIRCASE } from './data/blueprint.js';
import { LIGHTING_CIRCUITS } from './data/lightingCircuits.js';
import { ELECTRICAL_SOCKETS } from './data/electricalSockets.js';
import { createMaterials } from './scene/materials.js';
import { InteractiveRegistry } from './scene/interactives.js';
import { CameraRig } from './scene/cameraRig.js';
import { buildShellAndStairs } from './scene/shellAndStairs.js';
import { buildTerraceAndPlayground } from './scene/terraceAndPlayground.js';
import { buildKitchenAndPantry } from './scene/rooms/kitchenAndPantry.js';
import { buildBathrooms } from './scene/rooms/bathrooms.js';
import { buildLivingAndHall } from './scene/rooms/livingAndHall.js';
import { buildMasterSuite } from './scene/rooms/masterSuite.js';
import { buildWorkshopRoom } from './scene/rooms/workshopRoom.js';
import { buildGuestCraftRoom } from './scene/rooms/guestCraftRoom.js';
import { buildOfficeAndKidsRooms } from './scene/rooms/officeAndKidsRooms.js';
import { buildUtilityRooms } from './scene/rooms/utilityRooms.js';
import { buildIkeaClosetsVariant } from './scene/rooms/ikeaClosetsVariant.js';
import { buildLightingSystem } from './scene/lightingSystem.js';
import { buildSocketsSystem } from './scene/socketsSystem.js';
import { buildIndoorPlants } from './scene/indoorPlants.js';
import { buildMartaKoniecznyGallery } from './scene/martaKoniecznyArt.js';
import { buildMercedesB180 } from './scene/mercedesB180.js';
import { buildVolvoXC90 } from './scene/volvoXC90.js';
import { rollFamilyScenario, buildFamilyCharacters, FAMILY_SCENARIO_LABELS } from './scene/familyCharacters.js';
import { batchStaticHouseScene, batchStaticScope, disposeUnreferencedGeometries } from './scene/staticBatcher.js';
import { initHUD } from './components/hud.js';

function createWarmArchitecturalEnvScene() {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xd8d0c4);

  const disposables = [];
  const addPanel = (w, h, colorHex, pos, rot, intensity = 1.0) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // Warm architectural room enclosure (14 x 6 x 14 m)
  addPanel(14, 14, 0xece5da, [0, 3.0, 0], [Math.PI / 2, 0, 0], 1.15);   // Ivory ceiling
  addPanel(14, 14, 0x947758, [0, -3.0, 0], [-Math.PI / 2, 0, 0], 0.95); // Warm oak floor
  addPanel(14, 6, 0xc4bbb0, [0, 0, -7.0], [0, 0, 0], 1.0);              // North warm taupe wall
  addPanel(14, 6, 0xc9c0b5, [0, 0, 7.0], [0, Math.PI, 0], 1.0);         // South warm taupe wall
  addPanel(14, 6, 0xbeb5aa, [-7.0, 0, 0], [0, Math.PI / 2, 0], 0.96);   // West warm taupe wall
  addPanel(14, 6, 0xc8bfb4, [7.0, 0, 0], [0, -Math.PI / 2, 0], 1.02);   // East warm taupe wall

  // Two bright soft daylight window panels + gentle warm overhead bounce
  addPanel(6.5, 3.8, 0xfff7ea, [6.9, 0.3, -1.2], [0, -Math.PI / 2, 0], 2.4);
  addPanel(5.8, 3.4, 0xfff7ea, [1.5, 0.3, 6.9], [0, Math.PI, 0], 2.1);
  addPanel(5.0, 5.0, 0xfff4e4, [0, 2.92, 0], [Math.PI / 2, 0, 0], 1.45);

  return {
    envScene,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

function boot() {
  const canvas = document.getElementById('canvas-3d');
  const viewport3d = document.getElementById('viewport-3d');
  const svgPlan = document.getElementById('svg-plan');
  const loadingOverlay = document.getElementById('loading-overlay');

  // 1. Renderer & PBR Environment
  const bootStartMs = performance.now();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const getRestPixelRatio = (isLow) => (isLow ? 0.72 : Math.min(window.devicePixelRatio || 1, 1.25));
  const getMovePixelRatio = (isLow) => (isLow ? 0.65 : Math.min(window.devicePixelRatio || 1, 0.82));
  let currentDpr = getRestPixelRatio(false);
  renderer.setPixelRatio(currentDpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc8dcf0);
  scene.fog = new THREE.FogExp2(0xc8dcf0, 0.005);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const warmEnv = createWarmArchitecturalEnvScene();
  const envTex = pmrem.fromScene(warmEnv.envScene, 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.25;
  warmEnv.dispose();
  pmrem.dispose();

  // 2. Camera (extended far plane to 240 m for full 2001 m² plot drone views)
  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.08, 240);

  // On-demand render scheduler (0% GPU while idle; wakes on any user/state/texture/animation event)
  let pendingRenderFrames = 2;
  let renderedFrames = 0;
  let isIdle = false;
  function requestRender(frames = 1) {
    if (frames > pendingRenderFrames) pendingRenderFrames = frames;
    isIdle = false;
  }

  // 3. Materials, Store & Interactive Registry
  const mats = createMaterials({ onTextureLoad: () => requestRender(1) });
  const interactives = new InteractiveRegistry();
  store.initCircuits(LIGHTING_CIRCUITS);

  // Calibrated warm flat fallback colors for Low Quality ("⚡ Lekki") mode (zero texture sampling, 100% reversible!)
  const LOW_QUALITY_COLORS = {
    oakHerringbone: 0xb8966e,
    naturalOak: 0xc4a47c,
    mediumSmokedOak: 0x8c6d4e,
    darkOak: 0x5b4634,
    winchesterOak: 0xa47b4e,
    tileKasbah: 0xc6beb2,
    terrazzoGround: 0xe4e0d8,
    terrazzoKids: 0xdfd8cd,
    terrazzoMaster: 0xd9d2c7,
    tileTesseraeFloor: 0xd5cec2,
    wallpaperLinen: 0xe3dcd0,
    wallpaperCorridor: 0xdcd5c8,
    limewashSand: 0xdfd6c7,
    tileMasiaOlive: 0x5a6342,
    tileCocoWhite: 0xeeebe4,
    tileCocoVerd: 0x4c6858,
    tilePillWhite: 0xf0ede6,
    tileWaveMoodyBlue: 0x5d7884,
    countertopCream: 0xeae4da,
    caramelWoven: 0xb38254,
    paperCordBeige: 0xc7b59a,
    paperCordBlack: 0x2c2b29,
    exteriorBrick: 0xd2cac0,
    roofTile: 0xc2c6c8,
    grass: 0x75884a,
    flutedGlass: 0xe6f0ec,
    pebbledGlass: 0xf0f5f2,
  };
  const matSnapshots = new Map();
  const snapshottedMats = new Set();
  const snapshotMaterial = (key, mat, fallbackColorHex = undefined) => {
    if (!mat || !mat.isMaterial || matSnapshots.has(key) || snapshottedMats.has(mat)) return;
    snapshottedMats.add(mat);
    if (mat.map || mat.bumpMap || mat.roughnessMap || mat.normalMap || mat.alphaMap) {
      // Protect PBR-mapped materials from ever being vertex-color merged during ?lq=1 lazy loading!
      mat.userData.hasPbrMaps = true;
    }
    matSnapshots.set(key, {
      mat,
      map: mat.map || null,
      bumpMap: mat.bumpMap || null,
      roughnessMap: mat.roughnessMap || null,
      clearcoat: 'clearcoat' in mat ? mat.clearcoat : undefined,
      sheen: 'sheen' in mat ? mat.sheen : undefined,
      roughness: typeof mat.roughness === 'number' ? mat.roughness : undefined,
      colorHex: mat.color ? mat.color.getHex() : null,
      fallbackColorHex: fallbackColorHex !== undefined ? fallbackColorHex : LOW_QUALITY_COLORS[key],
    });
  };
  for (const [key, mat] of Object.entries(mats)) {
    snapshotMaterial(key, mat);
  }
  const applyQualityToSnapshot = (snap, isLow) => {
    const { mat } = snap;
    if (isLow) {
      if ('map' in mat) mat.map = null;
      if ('bumpMap' in mat) mat.bumpMap = null;
      if ('roughnessMap' in mat) mat.roughnessMap = null;
      if (snap.clearcoat !== undefined) mat.clearcoat = 0;
      if (snap.sheen !== undefined) mat.sheen = 0;
      if (snap.roughnessMap && typeof mat.roughness === 'number') mat.roughness = 0.72;
      if (snap.fallbackColorHex !== undefined && mat.color) {
        mat.color.setHex(snap.fallbackColorHex);
      }
    } else {
      if ('map' in mat) mat.map = snap.map;
      if ('bumpMap' in mat) mat.bumpMap = snap.bumpMap;
      if ('roughnessMap' in mat) mat.roughnessMap = snap.roughnessMap;
      if (snap.clearcoat !== undefined) mat.clearcoat = snap.clearcoat;
      if (snap.sheen !== undefined) mat.sheen = snap.sheen;
      if (snap.roughness !== undefined) mat.roughness = snap.roughness;
      if (snap.colorHex !== null && mat.color) {
        mat.color.setHex(snap.colorHex);
      }
    }
    mat.needsUpdate = true;
  };
  let activeLowQuality = false;
  function applyQualityMode(isLow) {
    const nextLow = Boolean(isLow);
    if (nextLow === activeLowQuality) return;
    activeLowQuality = nextLow;

    for (const snap of matSnapshots.values()) {
      applyQualityToSnapshot(snap, nextLow);
    }
    terraceAndPlayground?.applyLowQuality?.(nextLow);

    renderer.shadowMap.enabled = !nextLow;
    scene.environment = nextLow ? null : envTex;
    if (!nextLow) {
      renderer.shadowMap.needsUpdate = true;
    }
    currentDpr = getRestPixelRatio(nextLow);
    renderer.setPixelRatio(currentDpr);
    resize();
    requestRender(4);
  }

  // 4. Build All Core House Layers (plotEnvironment & floorPlan2D load lazily on demand!)
  const shell = buildShellAndStairs({ mats, interactives });
  // Two family cars parked East-West (driven straight East off the West cobbled driveway into the carport!):
  // 1) North bay: 2015 Mercedes-Benz B 180 (WA 7896E) — X=0.18..4.62, Z=10.10..12.10 (73 cm door gap to Volvo!)
  const mercedesCar = buildMercedesB180({ x: 2.40, y: -0.025, z: 11.10, rotY: Math.PI / 2, plateText: 'WA 7896E' });
  shell.exteriorGroup.add(mercedesCar);
  shell.colliders.push({ minX: 0.16, maxX: 4.65, minZ: 10.15, maxZ: 12.05, yMin: -0.1, yMax: 1.75, floor: 'parter' });
  // 2) South bay: Volvo XC90 (2nd Gen SPA) — X=-0.20..4.76, Z=12.62..14.74 (fits cleanly inside roof & brick columns!)
  const volvoCar = buildVolvoXC90({ x: 2.28, y: -0.025, z: 13.68, rotY: Math.PI / 2, plateText: 'WA 902XC' });
  shell.exteriorGroup.add(volvoCar);
  shell.colliders.push({ minX: -0.22, maxX: 4.78, minZ: 12.68, maxZ: 14.68, yMin: -0.1, yMax: 1.85, floor: 'parter' });
  const terraceAndPlayground = buildTerraceAndPlayground({ mats });
  // Attach playgroundGroup inside terraceGroup so both travertine terrace & playground stay visible beside the house
  terraceAndPlayground.terraceGroup.add(terraceAndPlayground.playgroundGroup);
  // Protect travertine & mulch procedural textures from vertex-color merging so applyLowQuality(isLq) stays 100% reversible
  terraceAndPlayground.terraceGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mList = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mList) {
      if (m && (m.map || m.bumpMap || m.roughnessMap)) m.userData.hasPbrMaps = true;
    }
  });
  const kitchenGroup = buildKitchenAndPantry({ mats, interactives });
  const baths = buildBathrooms({ mats, interactives });
  const livingHallGroup = buildLivingAndHall({ mats, interactives });
  const masterSuiteGroup = buildMasterSuite({ mats, interactives });
  const workshopGroup = buildWorkshopRoom({ mats, interactives });
  const guestCraftGroup = buildGuestCraftRoom({ mats, interactives });
  const officeAndKidsGroup = buildOfficeAndKidsRooms({ mats, interactives });
  const utilityRooms = buildUtilityRooms({ mats, interactives });
  const ikeaClosets = buildIkeaClosetsVariant({ mats, interactives });
  const indoorPlants = buildIndoorPlants();
  const martaArt = buildMartaKoniecznyGallery({ mats, onTextureLoad: () => requestRender(2) });
  const lighting = buildLightingSystem({ scene, mats, interactives });
  const sockets = buildSocketsSystem({ mats });

  // Independently toggleable closet variants (pe es studio custom <-> IKEA PAX/METOD/BOAXEL)
  const customClosetGroups = [
    kitchenGroup.pantryCustomGroup || kitchenGroup.userData?.pantryCustomGroup,
    livingHallGroup.garderobaParterCustomGroup || livingHallGroup.userData?.garderobaParterCustomGroup,
    masterSuiteGroup.garderobaMasterCustomGroup || masterSuiteGroup.userData?.garderobaMasterCustomGroup,
  ].filter(Boolean);
  const ikeaClosetSubGroups = [
    ikeaClosets.groups?.pantry,
    ikeaClosets.groups?.garderobaParter,
    ikeaClosets.groups?.garderobaMaster,
  ].filter(Boolean);
  const ikeaClosetFloorGroups = [ikeaClosets.parterGroup, ikeaClosets.pietroGroup].filter(Boolean);

  // Compose floor groups cleanly so floor filtering hides/shows everything in sync
  const parterRoot = new THREE.Group();
  parterRoot.name = 'ParterRoot';
  parterRoot.add(
    shell.parterGroup,
    kitchenGroup,
    baths.parterBathGroup,
    livingHallGroup,
    workshopGroup,
    guestCraftGroup,
    utilityRooms.kotlowniaGroup,
    ikeaClosets.parterGroup,
    indoorPlants.parterGroup,
    martaArt.parterGroup,
    lighting.parterGroup,
    sockets.parterGroup
  );

  const pietroRoot = new THREE.Group();
  pietroRoot.name = 'PietroRoot';
  pietroRoot.add(
    shell.pietroGroup,
    baths.pietroBathsGroup,
    masterSuiteGroup,
    officeAndKidsGroup,
    utilityRooms.pralniaGroup,
    utilityRooms.schowekGroup,
    ikeaClosets.pietroGroup,
    indoorPlants.pietroGroup,
    martaArt.pietroGroup,
    lighting.pietroGroup,
    sockets.pietroGroup
  );

  scene.add(
    shell.exteriorGroup,
    terraceAndPlayground.terraceGroup,
    parterRoot,
    pietroRoot,
    shell.ceilingParterGroup,
    shell.ceilingPietroGroup,
    shell.atticGroup,
    shell.roofGroup
  );

  // Cull castShadow on tiny decorative/hardware meshes (< 28 cm) to keep directional shadow passes fast
  const _boxSize = new THREE.Vector3();
  const _worldScale = new THREE.Vector3();
  let culledShadowMeshes = 0;
  let keptShadowMeshes = 0;
  function cullSmallShadows(rootObj) {
    rootObj.updateMatrixWorld(true);
    rootObj.traverse((obj) => {
      if (!obj.isMesh) return;
      // Guard against accidental transmission > 0 materials (triggers expensive 2x full-scene WebGL pre-pass!)
      const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of matsArr) {
        if (m && m.transmission > 0) {
          m.transmission = 0;
          m.transparent = true;
          if ((m.opacity ?? 1) >= 0.99) m.opacity = 0.72;
          m.needsUpdate = true;
        }
      }
      if (!obj.castShadow || !obj.geometry) return;
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      if (!bb) return;
      bb.getSize(_boxSize);
      obj.getWorldScale(_worldScale);
      const sx = _boxSize.x * Math.abs(_worldScale.x);
      const sy = _boxSize.y * Math.abs(_worldScale.y);
      const sz = _boxSize.z * Math.abs(_worldScale.z);
      const maxDim = Math.max(sx, sy, sz);
      const midDim = sx + sy + sz - maxDim - Math.min(sx, sy, sz);
      if (maxDim < 0.28 || (maxDim < 0.65 && midDim < 0.045)) {
        obj.castShadow = false;
        culledShadowMeshes++;
      } else {
        keptShadowMeshes++;
      }
    });
  }
  cullSmallShadows(scene);

  // Static Mesh Batching per visibility scope (keeping pe es custom & IKEA closet variants strictly isolated!)
  const batchStats = batchStaticHouseScene({
    scene,
    parterRoot,
    pietroRoot,
    shell,
    lighting,
    sockets,
    interactives,
    extraProtectedScopes: [...customClosetGroups, ...ikeaClosetSubGroups],
  });
  {
    const terraceReplaced = new Set();
    const tBatch = batchStaticScope(terraceAndPlayground.terraceGroup, { replacedGeos: terraceReplaced });
    const tDisposed = disposeUnreferencedGeometries(scene, terraceReplaced);
    batchStats.removed += tBatch.removed;
    batchStats.created += tBatch.created;
    batchStats.disposedGeos += tDisposed;
  }

  // Lazy-loaded 2001 m² Plot Environment (chunk is NEVER fetched when ?plot=0 until user toggles Działka ON!)
  let plotEnvInstance = null;
  let plotEnvPromise = null;
  let gardenExtrasGroupRef = null;

  // Shared backend feature-flag fetch (/garden-config.json -> { "gardenExtras": true/false }, no UI button!)
  const gardenConfigPromise = fetch('./garden-config.json', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

  // Randomized living-home family characters (Franio, Martyna, Patryk, Babcia & Dziadek!)
  let familyBuckets = null;
  const familyMounted = { parter: false, pietro: false, terrace: false, plot: false, gardenExtras: false };
  const mountFamilyBucket = (bucketKey, targetGroup) => {
    if (!familyBuckets || familyMounted[bucketKey] || !targetGroup) return;
    const items = familyBuckets[bucketKey];
    familyMounted[bucketKey] = true;
    if (!items || items.length === 0) return;
    const holder = new THREE.Group();
    holder.name = `FamilyCharacters_${bucketKey}`;
    for (const ch of items) holder.add(ch);
    const famReplaced = new Set();
    const famBatch = batchStaticScope(holder, { replacedGeos: famReplaced });
    targetGroup.add(holder);
    const famDisposed = disposeUnreferencedGeometries(scene, famReplaced);
    batchStats.removed += famBatch.removed;
    batchStats.created += famBatch.created;
    batchStats.disposedGeos += famDisposed;
    requestRender(3);
  };

  gardenConfigPromise.then((cfg) => {
    const allowGardenExtras = Boolean(cfg && cfg.gardenExtras === true);
    const allowPlot = Boolean(store.get().showPlot);
    const scenario = rollFamilyScenario({ allowPlot, allowGardenExtras });
    familyBuckets = buildFamilyCharacters(scenario);
    mountFamilyBucket('parter', parterRoot);
    mountFamilyBucket('pietro', pietroRoot);
    mountFamilyBucket('terrace', terraceAndPlayground.terraceGroup);
    if (plotEnvInstance) mountFamilyBucket('plot', plotEnvInstance.group);
    if (gardenExtrasGroupRef) mountFamilyBucket('gardenExtras', gardenExtrasGroupRef);
    // Keep the Joolz stroller clear of Patryk whenever he's patching the UniFi switch in RACK 12U!
    const joolzStroller = workshopGroup.getObjectByName('Workshop_JoolzStroller');
    if (joolzStroller) {
      if (scenario.patryk === 'rack_switch') {
        joolzStroller.position.set(4.25, 0.0, 1.52);
        joolzStroller.rotation.y = -0.35;
      } else {
        joolzStroller.position.set(6.02, 0.0, 2.17);
        joolzStroller.rotation.y = 0;
      }
    }

    const summary = {
      ...scenario,
      labels: {
        franio: FAMILY_SCENARIO_LABELS.franio[scenario.franio],
        martyna: FAMILY_SCENARIO_LABELS.martyna[scenario.martyna],
        patryk: FAMILY_SCENARIO_LABELS.patryk[scenario.patryk],
        babcia: FAMILY_SCENARIO_LABELS.babcia[scenario.babcia],
        dziadek: FAMILY_SCENARIO_LABELS.dziadek[scenario.dziadek],
      },
    };
    window.__familyScenario = summary;
    console.info(
      `[Sąsiedzka] Rodzinka dziś: Franio ${summary.labels.franio} | Martyna ${summary.labels.martyna} | Patryk ${summary.labels.patryk}` +
        (scenario.babcia !== 'none' ? ` | Babcia ${summary.labels.babcia}` : '') +
        (scenario.dziadek !== 'none' ? ` | Dziadek ${summary.labels.dziadek}` : '')
    );
  });

  function ensurePlotEnvironment() {
    if (plotEnvInstance) return Promise.resolve(plotEnvInstance);
    if (!plotEnvPromise) {
      plotEnvPromise = import('./scene/plotEnvironment.js').then(({ buildPlotEnvironment }) => {
        plotEnvInstance = buildPlotEnvironment({ mats });
        // Register local plot PBR/CanvasTexture materials (woodlandFloor, birchBark, cobble, clinker) for reversible ⚡ Lekki mode!
        plotEnvInstance.group.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          const mList = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mList) {
            if (!m || !m.isMaterial || matSnapshots.has(m.uuid)) continue;
            if (m.map || m.bumpMap || m.roughnessMap) {
              const nm = (obj.name || m.name || '').toLowerCase();
              const fb = nm.includes('birch')
                ? 0xdad5cc
                : nm.includes('cobble') || nm.includes('driveway_west')
                  ? 0x8c8a84
                  : nm.includes('clinker')
                    ? 0x824638
                    : nm.includes('woodland') || nm.includes('forest')
                      ? 0x6a6750
                      : undefined;
              snapshotMaterial(m.uuid, m, fb);
              if (activeLowQuality) {
                applyQualityToSnapshot(matSnapshots.get(m.uuid), true);
              }
            }
          }
        });
        cullSmallShadows(plotEnvInstance.group);
        const plotReplaced = new Set();
        const plotBatch = batchStaticScope(plotEnvInstance.group, { replacedGeos: plotReplaced });
        scene.add(plotEnvInstance.group);
        const plotDisposed = disposeUnreferencedGeometries(scene, plotReplaced);
        batchStats.removed += plotBatch.removed;
        batchStats.created += plotBatch.created;
        batchStats.disposedGeos += plotDisposed;
        mountFamilyBucket('plot', plotEnvInstance.group);
        const showPlot = Boolean(store.get().showPlot);
        plotEnvInstance.setVisible(showPlot);
        if (shell.fallbackLawn) shell.fallbackLawn.visible = !showPlot;
        renderer.shadowMap.needsUpdate = true;
        requestRender(3);

        gardenConfigPromise
          .then((cfg) => {
            if (!cfg || cfg.gardenExtras !== true) return;
            return import('./scene/gardenExtras.js').then(({ buildGardenExtras }) => {
              const extras = buildGardenExtras({ mats });
              cullSmallShadows(extras.group);
              const extrasReplaced = new Set();
              const extrasBatch = batchStaticScope(extras.group, { replacedGeos: extrasReplaced });
              plotEnvInstance.group.add(extras.group);
              const extrasDisposed = disposeUnreferencedGeometries(scene, extrasReplaced);
              batchStats.removed += extrasBatch.removed;
              batchStats.created += extrasBatch.created;
              batchStats.disposedGeos += extrasDisposed;
              gardenExtrasGroupRef = extras.group;
              mountFamilyBucket('gardenExtras', gardenExtrasGroupRef);
              renderer.shadowMap.needsUpdate = true;
              requestRender(3);
            });
          })
          .catch(() => {});

        return plotEnvInstance;
      });
    }
    return plotEnvPromise;
  }

  // 5. Camera Rig (Orbit + Walkable FPS)
  const cameraRig = new CameraRig({
    camera,
    domElement: canvas,
    scene,
    interactives,
    store,
    onActivity: (frames = 2) => requestRender(frames),
  });
  cameraRig.setNavigationData({
    colliders: shell.colliders || [],
    stairZone: {
      minX: STAIRCASE.x0,
      maxX: STAIRCASE.x1,
      midX: STAIRCASE.midX,
      minZ: STAIRCASE.z0 - 0.1,
      maxZ: STAIRCASE.z1 + 0.15,
      z1: STAIRCASE.z1,
      getY: STAIRCASE.getY,
    },
    atticZone: {
      openableId: 'pietro_ws_attic_hatch',
      minX: 5.65,
      maxX: 7.25,
      minZ: 2.90,
      maxZ: 3.66,
      getY: (px) => {
        const t = Math.max(0, Math.min(1, (7.05 - px) / (7.05 - 5.85)));
        return 3.15 + t * (5.95 - 3.15);
      },
    },
  });
  cameraRig.jumpToPreset(CAMERA_PRESETS[0], true);

  // 6. Lazy-loaded 2D Interactive SVG Plan & Minimalist HUD
  // (floorPlan2D chunk is NEVER fetched on 3D startup until user opens 2D / Split view!)
  let floorPlan2DInstance = null;
  let floorPlan2DPromise = null;
  let plan2DDirty = true;
  function ensureFloorPlan2D() {
    if (floorPlan2DInstance) return Promise.resolve(floorPlan2DInstance);
    if (!floorPlan2DPromise) {
      floorPlan2DPromise = import('./components/floorPlan2D.js').then(({ createFloorPlan2D }) => {
        floorPlan2DInstance = createFloorPlan2D({ svgEl: svgPlan, store, sockets: ELECTRICAL_SOCKETS });
        const cur = store.get();
        if (cur.viewMode !== '3d') {
          floorPlan2DInstance.render(cur);
          plan2DDirty = false;
        }
        requestRender(2);
        return floorPlan2DInstance;
      });
    }
    return floorPlan2DPromise;
  }
  const floorPlan2D = {
    render(state) {
      if (floorPlan2DInstance) {
        floorPlan2DInstance.render(state);
        plan2DDirty = false;
      } else {
        ensureFloorPlan2D();
      }
    },
    clearRuler() {
      if (floorPlan2DInstance) floorPlan2DInstance.clearRuler();
      else ensureFloorPlan2D().then((fp) => fp.clearRuler());
    },
    exportSVG() {
      if (floorPlan2DInstance) floorPlan2DInstance.exportSVG();
      else ensureFloorPlan2D().then((fp) => fp.exportSVG());
    },
  };
  const hud = initHUD({ store, cameraRig, interactives, floorPlan2D });

  // 7. Floating 3D HTML Room Labels (compact names to prevent top-down overlap)
  const SHORT_LABELS = {
    'Łazienka Parter': 'Łaz. Parter',
    'Garderoba Parter': 'Garderoba',
    'Warsztat i Ogród': 'Warsztat',
    'Gościnny / Craftroom': 'Craftroom',
    'Łazienka Dzieci': 'Łaz. Dzieci',
    'Łazienka Master': 'Łaz. Master',
    'Garderoba Master': 'Gard. Master',
    'Antresola / Korytarz': 'Antresola',
    'Pokój Dziecka 1': 'Dziecko 1',
    'Pokój Dziecka 2': 'Dziecko 2',
    'Pokój Chłopca 1 (5 l.)': 'Chłopiec 5 l.',
    'Pokój Chłopca 2 (2 l.)': 'Chłopiec 2 l.',
  };
  const labelNodes = [];
  const addRoomLabels = (rooms, yPos, floorKey) => {
    for (const r of rooms) {
      if (!r.name || !r.inScope) continue;
      const el = document.createElement('div');
      el.className = 'room-label-3d hidden';
      el.textContent = SHORT_LABELS[r.name] || r.name;
      viewport3d.appendChild(el);
      labelNodes.push({
        el,
        floor: floorKey,
        pos: new THREE.Vector3((r.x0 + r.x1) * 0.5, yPos, (r.z0 + r.z1) * 0.5),
      });
    }
  };
  addRoomLabels(ROOMS.parter, 1.55, 'parter');
  addRoomLabels(ROOMS.pietro, 4.55, 'pietro');
  // Dedicated 3D floating zone label for the NE Salon Kids' Play Corner ("Kącik Zabaw")
  {
    const kcEl = document.createElement('div');
    kcEl.className = 'room-label-3d hidden';
    kcEl.textContent = 'Kącik Zabaw';
    viewport3d.appendChild(kcEl);
    labelNodes.push({
      el: kcEl,
      floor: 'parter',
      pos: new THREE.Vector3(14.52, 1.35, 0.94),
    });
  }

  // 8. State Sync Handler
  let lastViewMode = null;
  function applyState(state, changed = null) {
    // O(1) fast path for hover tooltip updates (never rebuild 2D SVG, relight scene, or wake GPU on mouseover)
    if (changed && changed.size === 1 && changed.has('hoverText')) {
      hud.updateHover(state.hoverText);
      return;
    }

    const showParter = state.floorFilter === 'all' || state.floorFilter === 'parter';
    const showPietro = state.floorFilter === 'all' || state.floorFilter === 'pietro';

    parterRoot.visible = showParter;
    pietroRoot.visible = showPietro;

    // Ceilings, Attic & Roof visibility
    const showCeils = state.showCeilings || state.fpsMode;
    const inAttic = state.fpsMode && state.fpsFloor === 'strych';
    shell.ceilingParterGroup.visible = showCeils && showParter;
    shell.ceilingPietroGroup.visible = showCeils && showPietro;
    if (shell.atticGroup) {
      shell.atticGroup.visible = (showCeils && showPietro) || inAttic;
    }
    shell.roofGroup.visible = (state.showCeilings && state.floorFilter === 'all' && !state.fpsMode) || inAttic;

    // Environment intensity & tone mapping calibrated to warm editorial renders
    if (state.timeOfDay === 'day') {
      scene.environmentIntensity = 0.25;
      renderer.toneMappingExposure = 1.04;
    } else if (state.timeOfDay === 'dusk') {
      scene.environmentIntensity = 0.13;
      renderer.toneMappingExposure = 0.98;
    } else {
      scene.environmentIntensity = 0.04;
      renderer.toneMappingExposure = 0.92;
    }

    // Full 2001 m² plot toggle: load lazily on demand; hide simple fallback lawn once plot is ready (zero Z-fighting!)
    const showPlot = Boolean(state.showPlot);
    if (showPlot) {
      if (plotEnvInstance) {
        plotEnvInstance.setVisible(true);
        if (shell.fallbackLawn) shell.fallbackLawn.visible = false;
      } else {
        if (shell.fallbackLawn) shell.fallbackLawn.visible = true;
        ensurePlotEnvironment();
      }
    } else {
      if (plotEnvInstance) plotEnvInstance.setVisible(false);
      if (shell.fallbackLawn) shell.fallbackLawn.visible = true;
    }

    // Toggle pe es studio custom <-> IKEA PAX/METOD/BOAXEL closets (Spiżarnia, Garderoba Parter, Garderoba Master)
    const useIkea = Boolean(state.ikeaClosets);
    for (const grp of customClosetGroups) grp.visible = !useIkea;
    for (const grp of ikeaClosetFloorGroups) grp.visible = useIkea;

    // Apply Low Quality ("⚡ Lekki") mode toggle (strips maps/bumps/shadows/DPR=0.8; 100% reversible!)
    applyQualityMode(Boolean(state.lowQuality));

    sockets.setVisible(Boolean(state.showSockets3D));
    interactives.syncState(state);
    batchStats.syncClosedOpenables?.();
    lighting.update(state, camera.position);
    hud.update(state);

    // Refresh directional shadow map only when geometry/visibility/sun state changes
    if (
      !changed ||
      changed.has('floorFilter') ||
      changed.has('showCeilings') ||
      changed.has('showPlot') ||
      changed.has('fpsMode') ||
      changed.has('timeOfDay') ||
      changed.has('autoCutaway') ||
      changed.has('openables') ||
      changed.has('ikeaClosets')
    ) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Lazily load & render 2D SVG only when 2D/split view is active
    plan2DDirty = true;
    if (state.viewMode !== '3d') {
      floorPlan2D.render(state);
    }

    if (state.viewMode !== lastViewMode) {
      lastViewMode = state.viewMode;
      resize();
      if (state.viewMode !== '3d' && plan2DDirty) {
        floorPlan2D.render(state);
      }
    }

    requestRender(1);
  }

  store.subscribe(applyState);

  // 9. Smart Auto-Cutaway for Perimeter Walls in Orbit Mode
  // Keep all exterior walls visible when camera is inside the house footprint so wall sconces/shelves never float!
  const houseCenter = new THREE.Vector3(7.575, 2.5, 4.075);
  const camDir = new THREE.Vector3();
  function updateCutaway(state) {
    const walls = shell.cutawayWalls || [];
    const p = camera.position;
    const isInsideFootprint = (
      p.x > -0.35 && p.x < 15.50 &&
      p.z > -0.35 && p.z < 8.50 &&
      p.y < 6.1
    );
    let changed = false;
    if (!state.autoCutaway || state.fpsMode || state.showCeilings || isInsideFootprint) {
      for (const w of walls) {
        if (!w.group.visible) {
          w.group.visible = true;
          changed = true;
        }
      }
      return changed;
    }
    camDir.subVectors(p, houseCenter);
    const camDist = camDir.length();
    if (camDist < 0.01) return false;
    camDir.normalize();

    for (const w of walls) {
      // Dot product between outward wall normal and vector toward camera
      const dot = w.nx * camDir.x + w.nz * camDir.z;
      const nextVis = dot < 0.28;
      if (w.group.visible !== nextVis) {
        w.group.visible = nextVis;
        changed = true;
      }
    }
    return changed;
  }

  // 10. Project 3D Room Labels
  const projVec = new THREE.Vector3();
  let labelsWereShown = false;
  function updateLabels(state) {
    const show = state.showLabels && state.viewMode !== '2d';
    if (!show) {
      if (labelsWereShown) {
        for (const item of labelNodes) item.el.classList.add('hidden');
        labelsWereShown = false;
      }
      return;
    }
    labelsWereShown = true;
    const w = viewport3d.clientWidth;
    const h = viewport3d.clientHeight;
    for (const item of labelNodes) {
      const floorOk = state.floorFilter === 'all' || state.floorFilter === item.floor;
      if (!floorOk) {
        item.el.classList.add('hidden');
        continue;
      }
      projVec.copy(item.pos).project(camera);
      if (projVec.z > 1 || projVec.z < -1) {
        item.el.classList.add('hidden');
        continue;
      }
      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;
      item.el.style.left = `${sx}px`;
      item.el.style.top = `${sy}px`;
      item.el.classList.remove('hidden');
    }
  }

  // 11. Resize Handling
  function resize() {
    const w = viewport3d.clientWidth || window.innerWidth;
    const h = viewport3d.clientHeight || (window.innerHeight - 50);
    if (w > 0 && h > 0) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender(2);
    }
  }
  window.addEventListener('resize', resize);

  // Initial sync & hide loader
  applyState(store.get());
  requestAnimationFrame(() => {
    resize();
    requestRender(1);
    loadingOverlay?.classList.add('fade-out');
    setTimeout(() => loadingOverlay?.remove(), 400);
  });

  // 12. Main On-Demand Render Loop (0% GPU while idle)
  const bootMs = Math.round(performance.now() - bootStartMs);
  window.__perfStats = () => ({
    bootMs,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    pixelRatio: renderer.getPixelRatio(),
    shadowAutoUpdate: renderer.shadowMap.autoUpdate,
    culledShadowMeshes,
    keptShadowMeshes,
    batchedRemoved: batchStats.removed,
    batchedCreated: batchStats.created,
    batchedDisposedGeos: batchStats.disposedGeos,
    renderedFrames,
    idle: isIdle,
    lowQuality: Boolean(store.get().lowQuality),
    ikeaClosets: Boolean(store.get().ikeaClosets),
    plotLoaded: Boolean(plotEnvInstance),
    plan2DLoaded: Boolean(floorPlan2DInstance),
  });

  const clock = new THREE.Clock();
  const lastLightCamPos = new THREE.Vector3(999, 999, 999);
  let settleDprTimer = null;
  let pendingCutawayShadow = false;
  function setAdaptiveDpr(targetDpr) {
    if (Math.abs(currentDpr - targetDpr) < 0.01) return;
    currentDpr = targetDpr;
    renderer.setPixelRatio(currentDpr);
    const w = viewport3d.clientWidth || window.innerWidth;
    const h = viewport3d.clientHeight || (window.innerHeight - 50);
    if (w > 0 && h > 0) renderer.setSize(w, h, false);
  }
  function scheduleCrispSettle(isLow) {
    if (settleDprTimer) clearTimeout(settleDprTimer);
    settleDprTimer = setTimeout(() => {
      settleDprTimer = null;
      setAdaptiveDpr(getRestPixelRatio(Boolean(store.get().lowQuality)));
      if (pendingCutawayShadow) {
        pendingCutawayShadow = false;
        if (!store.get().lowQuality) renderer.shadowMap.needsUpdate = true;
      }
      requestRender(1);
    }, 150);
  }
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const state = store.get();

    if (state.viewMode === '2d') {
      isIdle = true;
      return;
    }

    const rigActive = cameraRig.isAnimating();
    const shouldCheck = pendingRenderFrames > 0 || rigActive || state.fpsMode || !isIdle;
    if (!shouldCheck) {
      return;
    }

    const camMoved = cameraRig.update(dt);
    const anyMoved = interactives.update(dt);
    const proxyChanged = batchStats.syncClosedOpenables?.() || false;
    const cutawayChanged = updateCutaway(state);
    if (anyMoved || proxyChanged) {
      renderer.shadowMap.needsUpdate = true;
    } else if (cutawayChanged) {
      // Defer shadow-map re-rasterization until orbit settles so panning never stutters!
      pendingCutawayShadow = true;
    }

    const mustRender = pendingRenderFrames > 0 || camMoved || rigActive || anyMoved || proxyChanged || cutawayChanged;
    if (!mustRender) {
      isIdle = true;
      return;
    }

    // Dynamic Resolution Scaling: render smoothly at 0.82x DPR while moving, snap to crisp full DPR 150 ms after stopping!
    if (camMoved || rigActive) {
      setAdaptiveDpr(getMovePixelRatio(Boolean(state.lowQuality)));
      scheduleCrispSettle(Boolean(state.lowQuality));
    }

    if (pendingRenderFrames > 0) pendingRenderFrames--;
    isIdle = false;

    // Zero atmospheric fog inside house footprint or FPS mode; crisp subtle fog exterior-only
    const cp = camera.position;
    const isInteriorFog = state.fpsMode || (
      cp.x >= -0.5 && cp.x <= 15.7 &&
      cp.z >= -0.5 && cp.z <= 8.7 &&
      cp.y < 8.5
    );
    if (scene.fog) {
      // Zero fog indoors; crisp light haze at drone altitude (>16 m) so full 2001 m² plot stays clear
      scene.fog.density = isInteriorFog ? 0 : (cp.y > 16 ? 0.0018 : 0.005);
    }
    // Dynamically re-prioritize the 12-light pool when camera moves across rooms
    if (camera.position.distanceToSquared(lastLightCamPos) > 0.64) {
      lastLightCamPos.copy(camera.position);
      lighting.update(state, camera.position);
    }
    renderer.render(scene, camera);
    renderedFrames++;
    updateLabels(state);
  }
  animate();
}

boot();

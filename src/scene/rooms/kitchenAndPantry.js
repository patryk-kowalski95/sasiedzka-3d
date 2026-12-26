import * as THREE from 'three';

/**
 * Builds the Kitchen (Kuchnia) and Pantry (Spiżarnia) rooms on Parter (Y = 0..2.80).
 *
 * World coordinates (from blueprint.js & STOLARKA sheets 39–42, 44–45):
 * - Kuchnia:   X = 9.49..15.15, Z = 5.35..8.15, Y = 0..2.80
 * - Spiżarnia: X = 7.87..9.37,  Z = 5.47..8.15, Y = 0..2.80
 *   (Partition wall X = 9.37..9.49 with doorway Z = 6.47..7.35, H = 2.20)
 */
export function buildKitchenAndPantry({ mats, interactives }) {
  const root = new THREE.Group();
  root.name = 'KitchenAndPantry';

  // Procedural horizontal brushed-steel canvas maps for Side-by-Side Fridge (guarded for Node tests)
  function createBrushedSteelMaps() {
    if (typeof document === 'undefined') return null;
    const size = 256;
    const colC = document.createElement('canvas');
    const bmpC = document.createElement('canvas');
    const rghC = document.createElement('canvas');
    colC.width = bmpC.width = rghC.width = size;
    colC.height = bmpC.height = rghC.height = size;
    const cCtx = colC.getContext('2d');
    const bCtx = bmpC.getContext('2d');
    const rCtx = rghC.getContext('2d');

    cCtx.fillStyle = '#8b8882';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#484848'; // ~0.28 roughness
    rCtx.fillRect(0, 0, size, size);

    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let y = 0; y < size; y++) {
      const band = (rand() - 0.5) * 14;
      const baseV = Math.round(136 + band);
      const rV = Math.max(0, Math.min(255, baseV + 3));
      const gV = Math.max(0, Math.min(255, baseV));
      const bV = Math.max(0, Math.min(255, baseV - 5));
      cCtx.fillStyle = `rgb(${rV},${gV},${bV})`;
      cCtx.fillRect(0, y, size, 1);

      const bmpV = Math.max(0, Math.min(255, Math.round(128 + band * 2.2)));
      bCtx.fillStyle = `rgb(${bmpV},${bmpV},${bmpV})`;
      bCtx.fillRect(0, y, size, 1);

      const rghV = Math.max(60, Math.min(96, Math.round(74 - band * 0.9)));
      rCtx.fillStyle = `rgb(${rghV},${rghV},${rghV})`;
      rCtx.fillRect(0, y, size, 1);
    }

    // Fine horizontal brush micro-streaks
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = Math.floor(rand() * size);
      const w = 18 + rand() * 90;
      const bright = rand() > 0.5;
      cCtx.fillStyle = bright ? 'rgba(220,218,212,0.12)' : 'rgba(62,60,56,0.12)';
      cCtx.fillRect(x, y, w, 1);
      bCtx.fillStyle = bright ? 'rgba(215,215,215,0.18)' : 'rgba(45,45,45,0.18)';
      bCtx.fillRect(x, y, w, 1);
    }

    const mkTex = (canvas, isColor) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    return {
      map: mkTex(colC, true),
      bumpMap: mkTex(bmpC, false),
      roughnessMap: mkTex(rghC, false),
    };
  }

  const brushedSteelMaps = createBrushedSteelMaps();

  // Local subtle emissive & accent materials (lightweight, shared inside module)
  const localMats = {
    ledWarm: new THREE.MeshStandardMaterial({
      color: 0xfff4dc,
      emissive: 0xffd79a,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    }),
    ledCool: new THREE.MeshStandardMaterial({
      color: 0xf0f8ff,
      emissive: 0xd8ecff,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
    ledAccent: new THREE.MeshStandardMaterial({
      color: 0x6cd4ff,
      emissive: 0x3eb8ff,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),
    cooktopRing: new THREE.MeshStandardMaterial({
      color: 0x626770,
      roughness: 0.35,
      metalness: 0.4,
    }),
    darkInterior: new THREE.MeshStandardMaterial({
      color: 0x2c2f34,
      roughness: 0.72,
      metalness: 0.15,
    }),
    warmInterior: new THREE.MeshStandardMaterial({
      color: 0xd6cfc3,
      roughness: 0.76,
      metalness: 0.02,
    }),
    seamShadow: new THREE.MeshStandardMaterial({
      color: 0x5c564e,
      roughness: 0.92,
      metalness: 0.0,
    }),
    oliveLeaf: new THREE.MeshStandardMaterial({
      color: 0x5c724d,
      roughness: 0.75,
      metalness: 0.02,
    }),
    grainOat: new THREE.MeshStandardMaterial({
      color: 0xd9c29c,
      roughness: 0.9,
      metalness: 0,
    }),
    coffeeBean: new THREE.MeshStandardMaterial({
      color: 0x4a3121,
      roughness: 0.85,
      metalness: 0.02,
    }),
    pastaAmber: new THREE.MeshStandardMaterial({
      color: 0xdcb464,
      roughness: 0.65,
      metalness: 0.02,
    }),
    binGrey: new THREE.MeshStandardMaterial({
      color: 0x45494e,
      roughness: 0.6,
      metalness: 0.05,
    }),
    binOlive: new THREE.MeshStandardMaterial({
      color: 0x5e6e53,
      roughness: 0.6,
      metalness: 0.05,
    }),
    binSand: new THREE.MeshStandardMaterial({
      color: 0xbcae97,
      roughness: 0.62,
      metalness: 0.04,
    }),
    blackCordBase: new THREE.MeshStandardMaterial({
      color: 0x17191d,
      roughness: 0.92,
      metalness: 0.02,
    }),
    blackCordRib: new THREE.MeshStandardMaterial({
      color: 0x25282e,
      roughness: 0.96,
      metalness: 0.0,
    }),
    warmStainless: brushedSteelMaps
      ? new THREE.MeshStandardMaterial({
          color: 0xeae8e3,
          map: brushedSteelMaps.map,
          bumpMap: brushedSteelMaps.bumpMap,
          bumpScale: 0.004,
          roughnessMap: brushedSteelMaps.roughnessMap,
          roughness: 1.0,
          metalness: 0.84,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x7d7a74,
          roughness: 0.28,
          metalness: 0.84,
        }),
    brightStainless: new THREE.MeshStandardMaterial({
      color: 0xdce0e5,
      roughness: 0.22,
      metalness: 0.86,
    }),
    dysonCopper: new THREE.MeshStandardMaterial({
      color: 0xd46a1c,
      roughness: 0.30,
      metalness: 0.72,
    }),
    dysonBlue: new THREE.MeshStandardMaterial({
      color: 0x2258ad,
      roughness: 0.42,
      metalness: 0.18,
    }),
    smegCream: new THREE.MeshPhysicalMaterial({
      color: 0xf7f3ea,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.10,
    }),
    vaseSwirlBrown: new THREE.MeshStandardMaterial({
      color: 0x3d2a1e,
      roughness: 0.30,
      metalness: 0.04,
    }),
    creamBobble: new THREE.MeshStandardMaterial({
      color: 0xeee8dc,
      roughness: 0.52,
      metalness: 0.02,
    }),
    bobbleBrown: new THREE.MeshPhysicalMaterial({
      color: 0x684226,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.45,
      clearcoatRoughness: 0.20,
    }),
    magnoliaPetal: new THREE.MeshStandardMaterial({
      color: 0xfaf7f1,
      roughness: 0.42,
      metalness: 0.0,
    }),
    pantryLinen: new THREE.MeshStandardMaterial({
      color: 0xdad2c4,
      roughness: 0.88,
      metalness: 0.0,
    }),
    pantrySandLinen: new THREE.MeshStandardMaterial({
      color: 0xc8bfb0,
      roughness: 0.86,
      metalness: 0.0,
    }),
    pantryWire: new THREE.MeshStandardMaterial({
      color: 0x3d4044,
      roughness: 0.40,
      metalness: 0.68,
    }),
    darkGlass: new THREE.MeshPhysicalMaterial({
      color: 0x2b3426,
      roughness: 0.12,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
    }),
  };

  // =========================================================================
  // Shared Geometry & Component Helpers
  // =========================================================================

  function makeBox(w, h, d, mat, cast = true, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }

  function makeTiledPanel(w, h, d, mat, uScale = 0.7, vScale = 0.67) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      // Front/back faces dominate UVs; scale proportionally to real meters
      uv.setXY(i, uv.getX(i) * w * uScale, uv.getY(i) * h * vScale);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Builds a recessed rounded-corner shaker cabinet front (facing +Z in local space).
   * Exact STOLARKA DETAL 1: 18 mm thick, uniform 50 mm rail border & R40 inner corner
   * across all cabinet and drawer heights (including shallow 20 cm top drawers).
   * Front surface lies at local z = +t/2, back at z = -t/2.
   */
  function createShakerFront(w, h, t = 0.018, mat, handle = null, opts = {}) {
    const grp = new THREE.Group();

    // Recessed center slab (10 mm of 18 mm total depth)
    const coreDepth = t * (10 / 18);
    const frameDepth = t - coreDepth; // 8 mm raised rail step per DETAL 1
    const core = makeBox(w, h, coreDepth, mat, true, true);
    core.position.z = -t / 2 + coreDepth / 2;
    grp.add(core);

    // Uniform 50 mm shaker rail & R40 inner corner radius across ALL drawer heights
    const border = opts.border ?? Math.min(0.050, w * 0.24, h * 0.32);
    const innerW = Math.max(0.02, w - border * 2);
    const innerH = Math.max(0.02, h - border * 2);
    const targetR = opts.cornerRadius ?? 0.040;
    const r = Math.min(targetR, innerW * 0.46, innerH * 0.46);

    const frameShape = new THREE.Shape();
    frameShape.moveTo(-w / 2, -h / 2);
    frameShape.lineTo(w / 2, -h / 2);
    frameShape.lineTo(w / 2, h / 2);
    frameShape.lineTo(-w / 2, h / 2);
    frameShape.closePath();

    const hole = new THREE.Path();
    const ix = innerW / 2;
    const iy = innerH / 2;
    hole.moveTo(-ix + r, -iy);
    hole.lineTo(ix - r, -iy);
    hole.absarc(ix - r, -iy + r, r, -Math.PI / 2, 0, false);
    hole.lineTo(ix, iy - r);
    hole.absarc(ix - r, iy - r, r, 0, Math.PI / 2, false);
    hole.lineTo(-ix + r, iy);
    hole.absarc(-ix + r, iy - r, r, Math.PI / 2, Math.PI, false);
    hole.lineTo(-ix, -iy + r);
    hole.absarc(-ix + r, -iy + r, r, Math.PI, Math.PI * 1.5, false);
    frameShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: frameDepth,
      bevelEnabled: true,
      bevelThickness: 0.0012,
      bevelSize: 0.0012,
      bevelSegments: 2,
      curveSegments: 14,
    });
    const frameMesh = new THREE.Mesh(frameGeo, mat);
    frameMesh.position.z = -t / 2 + coreDepth;
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    grp.add(frameMesh);

    if (handle) {
      const pull = createBarPull(
        handle.length || 0.16,
        handle.vertical || false,
        mats.brushedNickel,
        handle.rosettes !== false
      );
      pull.position.set(handle.x || 0, handle.y || 0, t * 0.5 + 0.001);
      grp.add(pull);
    }

    return grp;
  }

  /**
   * Sleek anodized brushed-nickel top-edge finger pull (L-profile lip projecting along +Z).
   */
  function createEdgePull(length = 0.22, mat = mats.brushedNickel) {
    const g = new THREE.Group();
    const backLip = makeBox(length, 0.018, 0.003, mat, false, false);
    backLip.position.set(0, -0.009, 0.0015);
    g.add(backLip);
    const topFlange = makeBox(length, 0.003, 0.022, mat, false, false);
    topFlange.position.set(0, 0.0015, 0.011);
    g.add(topFlange);
    const frontLip = makeBox(length, 0.014, 0.003, mat, false, false);
    frontLip.position.set(0, -0.0055, 0.0205);
    g.add(frontLip);
    return g;
  }

  /**
   * Vintage brushed-nickel bar pull projecting along +Z in local space,
   * optionally with decorative round end rosettes flush against the cabinet rail.
   */
  function createBarPull(length = 0.16, vertical = false, mat = mats.brushedNickel, rosettes = true) {
    const g = new THREE.Group();
    const radius = 0.0052;
    const standoff = 0.024;

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 10),
      mat
    );
    if (!vertical) bar.rotation.z = Math.PI / 2;
    bar.position.z = standoff;
    bar.castShadow = false;
    g.add(bar);

    const postOffset = rosettes ? length * 0.43 : length * 0.38;
    const postGeo = new THREE.CylinderGeometry(radius * 0.78, radius * 1.02, standoff, 10);
    postGeo.rotateX(Math.PI / 2);

    const rosetteGeo = rosettes
      ? (() => {
          const rg = new THREE.CylinderGeometry(0.0105, 0.0115, 0.0045, 14);
          rg.rotateX(Math.PI / 2);
          return rg;
        })()
      : null;

    const ferruleGeo = rosettes
      ? (() => {
          const fg = new THREE.SphereGeometry(radius * 1.25, 10, 8);
          return fg;
        })()
      : null;

    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, mat);
      if (vertical) {
        post.position.set(0, s * postOffset, standoff * 0.5);
      } else {
        post.position.set(s * postOffset, 0, standoff * 0.5);
      }
      g.add(post);

      if (rosettes) {
        const ros = new THREE.Mesh(rosetteGeo, mat);
        if (vertical) {
          ros.position.set(0, s * postOffset, 0.0022);
        } else {
          ros.position.set(s * postOffset, 0, 0.0022);
        }
        g.add(ros);

        const cap = new THREE.Mesh(ferruleGeo, mat);
        if (vertical) {
          cap.position.set(0, s * (length * 0.5), standoff);
        } else {
          cap.position.set(s * (length * 0.5), 0, standoff);
        }
        g.add(cap);
      }
    }
    return g;
  }

  /**
   * Extruded rounded rectangle lying horizontally:
   * Shape (x, y) maps to (worldX, worldZ) with top face at local y = 0, extending down to -thickness.
   */
  function makeRoundedSlab(w, d, thickness, radii, mat, bevel = false) {
    const [rNW, rNE, rSE, rSW] = Array.isArray(radii) ? radii : [radii, radii, radii, radii];
    const hw = w / 2;
    const hd = d / 2;
    const s = new THREE.Shape();
    // Corners in (x, y) where y = +Z (South), -y = -Z (North)
    s.moveTo(-hw + rNW, -hd);
    s.lineTo(hw - rNE, -hd);
    if (rNE > 0) s.absarc(hw - rNE, -hd + rNE, rNE, -Math.PI / 2, 0, false);
    s.lineTo(hw, hd - rSE);
    if (rSE > 0) s.absarc(hw - rSE, hd - rSE, rSE, 0, Math.PI / 2, false);
    s.lineTo(-hw + rSW, hd);
    if (rSW > 0) s.absarc(-hw + rSW, hd - rSW, rSW, Math.PI / 2, Math.PI, false);
    s.lineTo(-hw, -hd + rNW);
    if (rNW > 0) s.absarc(-hw + rNW, -hd + rNW, rNW, Math.PI, Math.PI * 1.5, false);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: thickness,
      bevelEnabled: bevel,
      bevelThickness: bevel ? 0.004 : 0,
      bevelSize: bevel ? 0.004 : 0,
      bevelSegments: bevel ? 2 : 0,
      curveSegments: 20,
    });
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Builds a hollow drawer box (bottom + 4 low sides) extending backward along -Z from front face at z = 0.
   */
  function createDrawerBox(w, h, d, mat = mats.naturalOak) {
    const g = new THREE.Group();
    const wall = 0.014;
    const bot = makeBox(w - wall * 2, wall, d, mat, false, true);
    bot.position.set(0, -h / 2 + wall / 2, -d / 2);
    g.add(bot);

    const sideL = makeBox(wall, h, d, mat, false, true);
    sideL.position.set(-w / 2 + wall / 2, 0, -d / 2);
    g.add(sideL);

    const sideR = makeBox(wall, h, d, mat, false, true);
    sideR.position.set(w / 2 - wall / 2, 0, -d / 2);
    g.add(sideR);

    const back = makeBox(w - wall * 2, h, wall, mat, false, true);
    back.position.set(0, 0, -d + wall / 2);
    g.add(back);
    return g;
  }

  // Stylized prop helpers
  function createBottle(r, h, bodyMat, capMat = mats.matteBlack) {
    const g = new THREE.Group();
    const bodyH = h * 0.68;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, bodyH, 12), bodyMat);
    body.position.y = bodyH / 2;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.38, r * 0.72, h * 0.22, 10), bodyMat);
    neck.position.y = bodyH + h * 0.11;
    g.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.42, h * 0.1, 10), capMat);
    cap.position.y = h - h * 0.05;
    g.add(cap);
    return g;
  }

  function createCanister(r, h, bodyMat, lidMat = mats.naturalOak) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, h, 16), bodyMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.016, 16), lidMat);
    lid.position.y = h + 0.008;
    lid.castShadow = true;
    g.add(lid);
    return g;
  }

  function createPlateStack(r, count, mat = mats.ceramicWhite) {
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, 0.014, 18), mat);
      p.position.y = 0.007 + i * 0.018;
      p.receiveShadow = true;
      g.add(p);
    }
    return g;
  }

  // =========================================================================
  // 1. SOUTH KITCHEN MAIN WALL (X = 11.29..15.15, Z = 7.55..8.15, L = 386 cm)
  // =========================================================================
  function buildSouthKitchenWall() {
    const g = new THREE.Group();
    g.name = 'SouthKitchenWall';

    const xStart = 11.29;
    const xEnd = 15.15;
    const totalLen = xEnd - xStart; // 3.86 m
    const zBack = 8.15;
    const zFront = 7.55; // depth 60 cm

    // --- 1a. Recessed Toe-Kick Plinth (H = 10 cm, inset 5 cm, unified naturalOak) ---
    const plinth = makeBox(totalLen, 0.10, 0.55, mats.naturalOak, true, true);
    plinth.position.set((xStart + xEnd) / 2, 0.05, zFront + 0.05 + 0.55 / 2);
    g.add(plinth);

    // --- 1b. Lower Cabinet Carcass Shell & Dividers (Y = 0.10..0.88) ---
    // Oak-tone carcass back panel & bottom deck across all lower modules (STOLARKA Note 3)
    const carcassBack = makeBox(totalLen, 0.78, 0.02, mats.naturalOak, false, true);
    carcassBack.position.set((xStart + xEnd) / 2, 0.49, zBack - 0.01);
    g.add(carcassBack);

    const carcassBot = makeBox(totalLen, 0.018, 0.56, mats.naturalOak, false, true);
    carcassBot.position.set((xStart + xEnd) / 2, 0.109, zFront + 0.02 + 0.28);
    g.add(carcassBot);

    // Symmetric 2 cm West & East blendas (STOLARKA Sheets 39–40):
    // X = 11.29 | 11.31 (2cm W blenda) | 11.685 (37.5 cargo) | 12.485 (80 sink) | 13.085 (60 DW) | 13.885 (80 mid) | 14.685 (80 cooktop) | 15.13 (44.5 cargo) | 15.15 (2cm E blenda)
    const interiorDivX = [11.685, 12.485, 13.085, 13.885, 14.685];
    for (const bx of interiorDivX) {
      const divider = makeBox(0.018, 0.78, 0.56, mats.naturalOak, true, true);
      divider.position.set(bx, 0.49, zFront + 0.02 + 0.28);
      g.add(divider);
    }

    // Symmetric 2 cm West exposed blenda / cheek panel (flush with fronts at Z = 7.55)
    const westBlenda = makeBox(0.02, 0.78, 0.60, mats.naturalOak, true, true);
    westBlenda.position.set(xStart + 0.01, 0.49, zFront + 0.30);
    g.add(westBlenda);

    // Symmetric 2 cm East blenda strip cleanly meeting East wall (flush with fronts at Z = 7.55)
    const eastBlenda = makeBox(0.02, 0.78, 0.60, mats.naturalOak, true, true);
    eastBlenda.position.set(xEnd - 0.01, 0.49, zFront + 0.30);
    g.add(eastBlenda);

    // Helper: create a North-facing (-Z) sliding lower drawer/cargo inside a fixed container
    function addSouthSlidingModule({ id, label, cx, y0, y1, w, slideDist = 0.42, frontHandle, buildContents }) {
      const h = y1 - y0;
      const cy = (y0 + y1) / 2;
      const container = new THREE.Group();
      container.position.set(cx, cy, zFront + 0.009);
      g.add(container);

      const mover = new THREE.Group();
      container.add(mover);

      // Front faces -Z, so rotate createShakerFront (which faces +Z, 18 mm thick, 50 mm rail / R40) by Math.PI around Y
      const front = createShakerFront(w - 0.005, h - 0.005, 0.018, mats.naturalOak, frontHandle);
      front.rotation.y = Math.PI;
      mover.add(front);

      if (buildContents) buildContents(mover, w - 0.05, h - 0.04);

      interactives?.registerOpenable({
        id,
        label,
        type: 'slideZ',
        object: mover,
        closedVal: 0,
        openVal: -slideDist,
      });
    }

    // Module 1: 38 cm West Cargo Pull-Out (X = 11.31..11.685) — horizontal pull centered on 50 mm top shaker rail
    addSouthSlidingModule({
      id: 'kitchen_cargo_left',
      label: 'Cargo zachodnie (38 cm)',
      cx: 11.4975,
      y0: 0.10,
      y1: 0.88,
      w: 0.375,
      slideDist: 0.42,
      frontHandle: { length: 0.18, vertical: false, x: 0, y: 0.362 },
      buildContents(mover, iw) {
        // Two chrome wire cargo baskets extending into +Z (inside cabinet)
        for (const by of [-0.24, 0.08]) {
          const basket = makeBox(iw, 0.07, 0.46, mats.brushedNickel, false, true);
          basket.position.set(0, by, 0.24);
          mover.add(basket);
          const b1 = createBottle(0.032, 0.20, mats.ceramicWhite, mats.brushedNickel);
          b1.position.set(-0.03, by + 0.035, 0.18);
          mover.add(b1);
          const b2 = createBottle(0.03, 0.18, mats.ceramicSage, mats.matteBlack);
          b2.position.set(0.04, by + 0.035, 0.33);
          mover.add(b2);
        }
      },
    });

    // Module 2: 80 cm Sink & Trash Pull-Out Drawer (X = 11.685..12.485)
    addSouthSlidingModule({
      id: 'kitchen_sink_drawer',
      label: 'Szuflada pod zlewem / kosze (80 cm)',
      cx: 12.085,
      y0: 0.10,
      y1: 0.88,
      w: 0.80,
      slideDist: 0.42,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.362 },
      buildContents(mover, iw) {
        // Low pull-out carriage base + 3 sorting waste bins clearing the sink basin above
        const tray = makeBox(iw, 0.02, 0.46, mats.darkOak, false, true);
        tray.position.set(0, -0.35, 0.24);
        mover.add(tray);

        const binMats = [localMats.binGrey, localMats.binOlive, localMats.binSand];
        for (let i = 0; i < 3; i++) {
          const bin = makeBox(0.21, 0.36, 0.32, binMats[i], true, true);
          bin.position.set(-0.23 + i * 0.23, -0.16, 0.22);
          mover.add(bin);
          const rim = makeBox(0.22, 0.018, 0.33, mats.matteBlack, false, false);
          rim.position.set(-0.23 + i * 0.23, 0.025, 0.22);
          mover.add(rim);
        }
      },
    });

    // Module 3: 60 cm Integrated Dishwasher (X = 12.485..13.085, hingeX tilt-down door!)
    {
      const dwCx = 12.785;
      const dwW = 0.595;
      const dwH = 0.775;

      // Stainless steel interior tub
      const tubW = 0.54;
      const tubH = 0.72;
      const tubD = 0.52;
      const tubZ = zFront + 0.03 + tubD / 2;

      const tubBack = makeBox(tubW, tubH, 0.012, mats.stainlessDark, false, true);
      tubBack.position.set(dwCx, 0.49, zFront + 0.03 + tubD);
      g.add(tubBack);

      for (const sx of [-1, 1]) {
        const tubSide = makeBox(0.012, tubH, tubD, mats.stainlessDark, false, true);
        tubSide.position.set(dwCx + sx * (tubW / 2 - 0.006), 0.49, tubZ);
        g.add(tubSide);
      }
      const tubBot = makeBox(tubW, 0.012, tubD, mats.stainlessDark, false, true);
      tubBot.position.set(dwCx, 0.135, tubZ);
      g.add(tubBot);
      const tubTop = makeBox(tubW, 0.012, tubD, mats.stainlessDark, false, true);
      tubTop.position.set(dwCx, 0.85, tubZ);
      g.add(tubTop);

      // Upper & lower dark steel wire racks inside the dishwasher
      for (const ry of [0.26, 0.54]) {
        const rackFrame = makeBox(tubW - 0.05, 0.06, tubD - 0.06, localMats.darkInterior, false, true);
        rackFrame.position.set(dwCx, ry, tubZ - 0.01);
        g.add(rackFrame);
        // Thin wire tine bars
        for (let t = -3; t <= 3; t++) {
          const bar = makeBox(0.005, 0.08, tubD - 0.08, mats.brushedNickel, false, false);
          bar.position.set(dwCx + t * 0.065, ry + 0.04, tubZ - 0.01);
          g.add(bar);
        }
      }
      // Vertical ceramic plates standing in the lower rack
      for (let p = 0; p < 5; p++) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.008, 18), mats.ceramicWhite);
        plate.rotation.z = Math.PI / 2;
        plate.position.set(dwCx - 0.14 + p * 0.05, 0.36, tubZ + 0.04);
        g.add(plate);
      }

      // Tilt-down dishwasher door pivoting around bottom front edge (hingeX)
      const dwPivot = new THREE.Group();
      dwPivot.position.set(dwCx, 0.102, zFront + 0.009);
      g.add(dwPivot);

      const dwFront = createShakerFront(dwW, dwH, 0.018, mats.naturalOak, {
        length: 0.22,
        vertical: false,
        x: 0,
        y: dwH / 2 - 0.025,
      });
      dwFront.rotation.y = Math.PI;
      dwFront.position.y = dwH / 2;
      dwPivot.add(dwFront);

      // Stainless inner door skin + detergent pod + top touch strip
      const innerSkin = makeBox(dwW - 0.03, dwH - 0.02, 0.016, mats.stainlessDark, false, true);
      innerSkin.position.set(0, dwH / 2, 0.017);
      dwPivot.add(innerSkin);

      const pod = makeBox(0.11, 0.08, 0.018, mats.matteBlack, false, false);
      pod.position.set(-0.10, dwH * 0.62, 0.028);
      dwPivot.add(pod);

      const ctrlStrip = makeBox(dwW - 0.04, 0.024, 0.032, mats.matteBlack, false, false);
      ctrlStrip.position.set(0, dwH - 0.008, 0.012);
      dwPivot.add(ctrlStrip);

      // Negative rotation.x tilts +Y toward -Z (North into kitchen walkway)
      interactives?.registerOpenable({
        id: 'kitchen_dishwasher',
        label: 'Zmywarka (60 cm)',
        type: 'hingeX',
        object: dwPivot,
        closedVal: 0,
        openVal: -Math.PI * 0.47,
      });
    }

    // Module 4: 80 cm Middle 3-Drawer Bank (X = 13.085..13.885) — 20 cm top cutlery + 2×29 cm deep lower (uniform 50 mm / R40!)
    addSouthSlidingModule({
      id: 'kitchen_mid_drawer_top',
      label: 'Szuflada środkowa (górna — sztućce)',
      cx: 13.485,
      y0: 0.68,
      y1: 0.88,
      w: 0.80,
      slideDist: 0.40,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.072 },
      buildContents(mover, iw) {
        const box = createDrawerBox(iw, 0.11, 0.46, mats.naturalOak);
        box.rotation.y = Math.PI;
        box.position.set(0, -0.022, 0.01);
        mover.add(box);
        // Oak cutlery organizer dividers + metallic utensils
        for (let i = -2; i <= 2; i++) {
          const div = makeBox(0.01, 0.045, 0.42, mats.darkOak, false, false);
          div.position.set(i * 0.12, -0.044, 0.24);
          mover.add(div);
        }
        for (let i = 0; i < 6; i++) {
          const ut = makeBox(0.014, 0.008, 0.22, mats.brushedNickel, false, false);
          ut.position.set(-0.24 + i * 0.095, -0.060, 0.24);
          mover.add(ut);
        }
      },
    });

    addSouthSlidingModule({
      id: 'kitchen_mid_drawer_mid',
      label: 'Szuflada środkowa (środkowa)',
      cx: 13.485,
      y0: 0.39,
      y1: 0.68,
      w: 0.80,
      slideDist: 0.41,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.117 },
      buildContents(mover, iw) {
        const box = createDrawerBox(iw, 0.17, 0.46, mats.naturalOak);
        box.rotation.y = Math.PI;
        box.position.set(0, -0.040, 0.01);
        mover.add(box);
        // Ceramic sage spice & prep jars
        for (let i = 0; i < 4; i++) {
          const jar = createCanister(0.04, 0.095, mats.ceramicSage);
          jar.position.set(-0.22 + i * 0.145, -0.110, 0.24);
          mover.add(jar);
        }
      },
    });

    addSouthSlidingModule({
      id: 'kitchen_mid_drawer_bot',
      label: 'Szuflada środkowa (dolna)',
      cx: 13.485,
      y0: 0.10,
      y1: 0.39,
      w: 0.80,
      slideDist: 0.42,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.117 },
      buildContents(mover, iw) {
        const box = createDrawerBox(iw, 0.17, 0.46, mats.naturalOak);
        box.rotation.y = Math.PI;
        box.position.set(0, -0.040, 0.01);
        mover.add(box);
        const stack1 = createPlateStack(0.13, 6, mats.ceramicWhite);
        stack1.position.set(-0.16, -0.110, 0.24);
        mover.add(stack1);
        const stack2 = createPlateStack(0.10, 5, mats.ceramicWhite);
        stack2.position.set(0.16, -0.110, 0.24);
        mover.add(stack2);
      },
    });

    // Module 5: 80 cm Cooktop 3-Drawer Bank (X = 13.885..14.685) — 20 cm top utensils + 2×29 cm deep cookware
    addSouthSlidingModule({
      id: 'kitchen_cooktop_drawer_top',
      label: 'Szuflada pod płytą (górna — przybory)',
      cx: 14.285,
      y0: 0.68,
      y1: 0.88,
      w: 0.80,
      slideDist: 0.40,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.072 },
      buildContents(mover, iw) {
        const box = createDrawerBox(iw, 0.11, 0.46, mats.naturalOak);
        box.rotation.y = Math.PI;
        box.position.set(0, -0.022, 0.01);
        mover.add(box);
        // Oak utensil tray dividers + cooking spatulas/spoons
        for (let i = -1; i <= 1; i++) {
          const div = makeBox(0.01, 0.045, 0.42, mats.darkOak, false, false);
          div.position.set(i * 0.18, -0.044, 0.24);
          mover.add(div);
        }
        for (let i = 0; i < 4; i++) {
          const spoon = makeBox(0.022, 0.008, 0.28, mats.darkOak, false, false);
          spoon.position.set(-0.24 + i * 0.16, -0.060, 0.24);
          mover.add(spoon);
        }
      },
    });

    addSouthSlidingModule({
      id: 'kitchen_cooktop_drawer_mid',
      label: 'Szuflada pod płytą (środkowa)',
      cx: 14.285,
      y0: 0.39,
      y1: 0.68,
      w: 0.80,
      slideDist: 0.41,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.117 },
      buildContents(mover, iw) {
        const box = createDrawerBox(iw, 0.17, 0.46, mats.naturalOak);
        box.rotation.y = Math.PI;
        box.position.set(0, -0.040, 0.01);
        mover.add(box);
        // Stainless skillet & saucepan
        const skillet = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.055, 20), mats.stainlessDark);
        skillet.position.set(-0.15, -0.083, 0.25);
        mover.add(skillet);
        const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.085, 20), mats.brushedNickel);
        sauce.position.set(0.16, -0.067, 0.24);
        mover.add(sauce);
      },
    });

    addSouthSlidingModule({
      id: 'kitchen_cooktop_drawer_bot',
      label: 'Szuflada pod płytą (dolna)',
      cx: 14.285,
      y0: 0.10,
      y1: 0.39,
      w: 0.80,
      slideDist: 0.42,
      frontHandle: { length: 0.22, vertical: false, x: 0, y: 0.117 },
      buildContents(mover, iw) {
        const box = createDrawerBox(iw, 0.17, 0.46, mats.naturalOak);
        box.rotation.y = Math.PI;
        box.position.set(0, -0.040, 0.01);
        mover.add(box);
        // Matte-black Dutch oven pot & stainless stockpot
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.115, 0.12, 20), mats.matteBlack);
        pot.position.set(-0.15, -0.050, 0.24);
        mover.add(pot);
        const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), mats.brushedNickel);
        lidKnob.position.set(-0.15, 0.020, 0.24);
        mover.add(lidKnob);

        const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.09, 20), mats.stainlessDark);
        pan.position.set(0.16, -0.065, 0.25);
        mover.add(pan);
      },
    });

    // Module 6: 45 cm East Cargo Pull-Out (X = 14.685..15.13) — horizontal pull centered on 50 mm top shaker rail
    addSouthSlidingModule({
      id: 'kitchen_cargo_right',
      label: 'Cargo wschodnie (45 cm)',
      cx: 14.9075,
      y0: 0.10,
      y1: 0.88,
      w: 0.445,
      slideDist: 0.44,
      frontHandle: { length: 0.20, vertical: false, x: 0, y: 0.362 },
      buildContents(mover, iw) {
        for (const by of [-0.24, 0.08]) {
          const basket = makeBox(iw, 0.07, 0.46, mats.brushedNickel, false, true);
          basket.position.set(0, by, 0.24);
          mover.add(basket);
          // Glass oil & spice bottles next to cooktop
          const b1 = createBottle(0.032, 0.22, localMats.oliveLeaf);
          b1.position.set(-0.07, by + 0.035, 0.16);
          mover.add(b1);
          const b2 = createBottle(0.028, 0.19, localMats.pastaAmber);
          b2.position.set(0.05, by + 0.035, 0.22);
          mover.add(b2);
          const b3 = createCanister(0.036, 0.14, mats.ceramicWhite);
          b3.position.set(-0.02, by + 0.035, 0.34);
          mover.add(b3);
        }
      },
    });

    // --- 1c. Light Cream Quartz Countertop with Real Sink Cutout (Y = 0.88..0.90) ---
    const ctY = 0.89;
    const ctH = 0.02;
    const ctZ0 = 7.54;
    const ctZ1 = 8.15;
    const sinkX0 = 11.735;
    const sinkX1 = 12.435;
    const sinkZ0 = 7.64;
    const sinkZ1 = 8.04;

    // West countertop slab (left of sink)
    const ctWest = makeBox(sinkX0 - xStart, ctH, ctZ1 - ctZ0, mats.countertopCream);
    ctWest.position.set((xStart + sinkX0) / 2, ctY, (ctZ0 + ctZ1) / 2);
    g.add(ctWest);

    // East countertop slab (right of sink)
    const ctEast = makeBox(xEnd - sinkX1, ctH, ctZ1 - ctZ0, mats.countertopCream);
    ctEast.position.set((sinkX1 + xEnd) / 2, ctY, (ctZ0 + ctZ1) / 2);
    g.add(ctEast);

    // Front strip in front of sink
    const ctSinkFront = makeBox(sinkX1 - sinkX0, ctH, sinkZ0 - ctZ0, mats.countertopCream);
    ctSinkFront.position.set((sinkX0 + sinkX1) / 2, ctY, (ctZ0 + sinkZ0) / 2);
    g.add(ctSinkFront);

    // Back strip behind sink (supports faucet)
    const ctSinkBack = makeBox(sinkX1 - sinkX0, ctH, ctZ1 - sinkZ1, mats.countertopCream);
    ctSinkBack.position.set((sinkX0 + sinkX1) / 2, ctY, (sinkZ1 + ctZ1) / 2);
    g.add(ctSinkBack);

    // --- 1d. Undermount Sink Basin (X = 11.72..12.42, centered at 12.07) + Tall Pull-Out Stainless Faucet ---
    const sinkW = sinkX1 - sinkX0; // 0.70 m
    const sinkD = sinkZ1 - sinkZ0; // 0.40 m
    const sinkH = 0.19;
    const sinkCx = (sinkX0 + sinkX1) / 2; // 12.07
    const sinkCz = (sinkZ0 + sinkZ1) / 2; // 7.84
    const sinkWall = 0.016;

    const sBot = makeBox(sinkW, sinkWall, sinkD, mats.ceramicWhite, false, true);
    sBot.position.set(sinkCx, 0.88 - sinkH, sinkCz);
    g.add(sBot);
    const sFront = makeBox(sinkW, sinkH, sinkWall, mats.ceramicWhite, false, true);
    sFront.position.set(sinkCx, 0.88 - sinkH / 2, sinkZ0 - sinkWall / 2);
    g.add(sFront);
    const sBack = makeBox(sinkW, sinkH, sinkWall, mats.ceramicWhite, false, true);
    sBack.position.set(sinkCx, 0.88 - sinkH / 2, sinkZ1 + sinkWall / 2);
    g.add(sBack);
    for (const sx of [-1, 1]) {
      const sSide = makeBox(sinkWall, sinkH, sinkD + sinkWall * 2, mats.ceramicWhite, false, true);
      sSide.position.set(sinkCx + sx * (sinkW / 2 + sinkWall / 2), 0.88 - sinkH / 2, sinkCz);
      g.add(sSide);
    }
    // Stainless drain strainer
    const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.005, 18), mats.brushedNickel);
    drain.position.set(sinkCx, 0.88 - sinkH + 0.01, sinkCz);
    g.add(drain);

    // Tall curved pull-out stainless faucet (centered at X = 12.07)
    {
      const faucet = new THREE.Group();
      faucet.position.set(sinkCx, 0.90, 8.095);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.07, 16), mats.brushedNickel);
      base.position.y = 0.035;
      base.castShadow = true;
      faucet.add(base);

      // Single-lever side mixer
      const leverHub = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.032, 12), mats.brushedNickel);
      leverHub.rotation.z = Math.PI / 2;
      leverHub.position.set(0.032, 0.055, 0);
      faucet.add(leverHub);
      const leverPin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.085, 8), mats.brushedNickel);
      leverPin.position.set(0.048, 0.09, -0.015);
      leverPin.rotation.x = -0.3;
      faucet.add(leverPin);

      // Swan-neck curved spout reaching North (-Z) over the sink center
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.06, 0),
        new THREE.Vector3(0, 0.28, 0),
        new THREE.Vector3(0, 0.39, -0.05),
        new THREE.Vector3(0, 0.40, -0.15),
        new THREE.Vector3(0, 0.33, -0.22),
        new THREE.Vector3(0, 0.26, -0.225),
      ]);
      const spout = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 12, false), mats.brushedNickel);
      spout.castShadow = true;
      faucet.add(spout);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.042, 14), mats.brushedNickel);
      nozzle.position.set(0, 0.245, -0.225);
      faucet.add(nozzle);
      g.add(faucet);
    }

    // --- 1e. Flush Black Induction Cooktop (X = 13.885..14.685, centered at 14.285) + Pot-Filler Faucet ---
    {
      const ckX = 14.285;
      const ckZ = 7.845;
      const cooktop = makeBox(0.79, 0.006, 0.52, mats.inductionGlass, false, true);
      cooktop.position.set(ckX, 0.903, ckZ);
      g.add(cooktop);

      // 4 subtle concentric burner rings
      const burners = [
        [-0.20, -0.11, 0.095],
        [-0.20, 0.11, 0.075],
        [0.19, -0.11, 0.085],
        [0.19, 0.11, 0.105],
      ];
      for (const [bx, bz, br] of burners) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(br - 0.004, br, 28),
          localMats.cooktopRing
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(ckX + bx, 0.9068, ckZ + bz);
        g.add(ring);
      }
      // Front touch-control strip indicator
      const ctrl = makeBox(0.28, 0.001, 0.012, localMats.cooktopRing, false, false);
      ctrl.position.set(ckX, 0.9068, ckZ - 0.22);
      g.add(ctrl);
    }

    // Wall-mounted brushed-nickel articulated pot-filler faucet mirrored to East side of cooktop (X = 14.55, arm folding West -X per Sheet 40)
    {
      const pf = new THREE.Group();
      pf.position.set(14.55, 1.30, 8.13);

      // Wall flange escutcheon
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.018, 18), mats.brushedNickel);
      flange.rotation.x = Math.PI / 2;
      flange.position.z = 0.004;
      pf.add(flange);

      // Wall shut-off valve & small cross handle
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.056, 12), mats.brushedNickel);
      valve.rotation.x = Math.PI / 2;
      valve.position.z = -0.028;
      pf.add(valve);

      const handle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.055, 8), mats.brushedNickel);
      handle1.position.set(-0.018, 0.022, -0.032);
      handle1.rotation.z = 0.5;
      pf.add(handle1);

      // First articulated arm folded flat along backsplash extending West (-X)
      const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.20, 10), mats.brushedNickel);
      arm1.rotation.z = Math.PI / 2;
      arm1.rotation.y = -0.06;
      arm1.position.set(-0.10, 0, -0.060);
      pf.add(arm1);

      // Mid knuckle joint
      const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.036, 12), mats.brushedNickel);
      knuckle.position.set(-0.20, 0, -0.066);
      pf.add(knuckle);

      // Second articulated arm continuing flat West (-X) over cooktop center
      const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 10), mats.brushedNickel);
      arm2.rotation.z = Math.PI / 2;
      arm2.rotation.y = -0.10;
      arm2.position.set(-0.285, 0, -0.078);
      pf.add(arm2);

      // Spout tip with downward aerator & front lever
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.052, 12), mats.brushedNickel);
      tip.position.set(-0.37, -0.020, -0.086);
      pf.add(tip);

      const handle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.045, 8), mats.brushedNickel);
      handle2.position.set(-0.37, 0.018, -0.086);
      handle2.rotation.z = 0.5;
      pf.add(handle2);

      g.add(pf);
    }

    // --- 1f. Vertical Cream Glazed Tile Backsplash (Y = 0.90..1.50, 60 cm, 5x15 cm modules; tucked cleanly behind scalloped arches to carcass bottom Y=1.71) ---
    const backsplash = makeTiledPanel(totalLen, 0.60, 0.014, mats.tileCocoWhite, 0.96, 0.667); // 5x15 cm modules
    backsplash.position.set((xStart + xEnd) / 2, 1.20, 8.142);
    g.add(backsplash);

    // 60 cm Twin Parallel Stainless Rail Knife Bar + 5 Stylized Knives over prep zone (X = 13.485, Y = 1.25, Z = 8.13)
    {
      const kb = new THREE.Group();
      kb.position.set(13.485, 1.25, 8.13);

      // Twin parallel horizontal brushed-stainless rails + wall standoffs
      for (const ry of [-0.022, 0.022]) {
        const rail = makeBox(0.60, 0.012, 0.012, mats.brushedNickel, false, true);
        rail.position.set(0, ry, -0.004);
        kb.add(rail);
        for (const sx of [-0.27, 0.27]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 10), mats.brushedNickel);
          post.rotation.x = Math.PI / 2;
          post.position.set(sx, ry, 0.006);
          kb.add(post);
        }
      }

      const knives = [
        { x: -0.22, bladeH: 0.19, bladeW: 0.042, handleH: 0.11 },
        { x: -0.11, bladeH: 0.20, bladeW: 0.028, handleH: 0.11 },
        { x: 0.00,  bladeH: 0.16, bladeW: 0.040, handleH: 0.10 },
        { x: 0.11,  bladeH: 0.13, bladeW: 0.024, handleH: 0.095 },
        { x: 0.21,  bladeH: 0.10, bladeW: 0.019, handleH: 0.085 },
      ];
      for (const k of knives) {
        const blade = makeBox(k.bladeW, k.bladeH, 0.003, mats.brushedNickel, false, false);
        blade.position.set(k.x, k.bladeH * 0.32, -0.013);
        kb.add(blade);
        const handle = makeBox(0.022, k.handleH, 0.016, mats.darkOak, false, false);
        handle.position.set(k.x, -k.bladeH * 0.18 - k.handleH * 0.5, -0.013);
        kb.add(handle);
      }
      g.add(kb);

      // Subtle countertop styling: oak cutting board shifted to X = 12.80 (clear of P_SKT_16) + ceramic utensil crock
      const board = makeBox(0.28, 0.36, 0.018, mats.naturalOak, true, true);
      board.position.set(12.80, 1.08, 8.09);
      board.rotation.x = 0.14;
      g.add(board);

      const crock = createCanister(0.055, 0.15, mats.ceramicWhite, mats.ceramicWhite);
      crock.position.set(14.90, 0.90, 7.98);
      g.add(crock);
    }

    // --- 1g. Signature Arched Upper Cabinets (STOLARKA Sheets 39–40: 9 doors, 5 carcasses, 35 cm deep) ---
    // East -> West: 2 cm East blenda + 42 cm single carcass (38 clear, hinge E) + 4 × 85 cm double carcasses (81 clear, NO center divider) + 2 cm West cheek = 386 cm
    // Carcass Y = 1.71..2.70 (99 cm, 2 shelves -> 3×30 cm bays); arched fronts Y = 1.50..2.70 (120 cm, archH = 21 cm); top flush blenda Y = 2.70..2.80!
    {
      const upZBack = 8.15;
      const upDepth = 0.35;
      const upZFront = upZBack - upDepth; // 7.80
      const upYBot = 1.71;
      const upYTop = 2.70;
      const upH = upYTop - upYBot; // 0.99 m
      const upCy = (upYBot + upYTop) / 2; // 2.205
      const doorT = 0.018;
      const carcassD = upDepth - doorT; // 0.332 m
      const carcassCz = upZFront + doorT + carcassD / 2;

      // Flush 10 cm top ceiling blenda (Y = 2.70..2.80, flush with door fronts at Z = 7.80)
      const fascia = makeBox(totalLen, 0.096, upDepth, mats.greigeMdf, true, true);
      fascia.position.set((xStart + xEnd) / 2, 2.750, upZFront + upDepth / 2);
      g.add(fascia);

      const topReveal = makeBox(totalLen, 0.004, 0.016, localMats.seamShadow, false, false);
      topReveal.position.set((xStart + xEnd) / 2, 2.700, upZFront + 0.008);
      g.add(topReveal);

      const ceilShadow = makeBox(totalLen, 0.004, 0.014, localMats.seamShadow, false, false);
      ceilShadow.position.set((xStart + xEnd) / 2, 2.798, upZFront + 0.007);
      g.add(ceilShadow);

      // Symmetric 2 cm West end cheek (X = 11.29..11.31) & 2 cm East blenda (X = 15.13..15.15)
      for (const ex of [xStart + 0.01, xEnd - 0.01]) {
        const cheek = makeBox(0.02, upH, upDepth, mats.greigeMdf, true, true);
        cheek.position.set(ex, upCy, upZFront + upDepth / 2);
        g.add(cheek);
      }

      // 5 Carcass definitions (West -> East): 4 × 85 cm doubles + 1 × 42 cm East single
      // Carcass 2 from East (index 3: X = 13.86..14.71) houses the under-cabinet carbon-filter range hood directly over the 80 cm cooktop!
      const carcasses = [
        { x0: 11.31, x1: 12.16, isHood: false, single: false }, // C5 Westmost double (85 cm, 81 clear)
        { x0: 12.16, x1: 13.01, isHood: false, single: false }, // C4 double (85 cm, 81 clear)
        { x0: 13.01, x1: 13.86, isHood: false, single: false }, // C3 double (85 cm, 81 clear)
        { x0: 13.86, x1: 14.71, isHood: true,  single: false }, // C2 Hood double (85 cm, 81 clear — directly above cooktop!)
        { x0: 14.71, x1: 15.13, isHood: false, single: true  }, // C1 Eastmost single (42 cm, 38 clear)
      ];

      // Shared back panel across all 5 carcasses
      const upBack = makeBox(totalLen - 0.04, upH, 0.016, localMats.warmInterior, false, true);
      upBack.position.set((xStart + xEnd) / 2, upCy, upZBack - 0.008);
      g.add(upBack);

      for (const c of carcasses) {
        const cw = c.x1 - c.x0;
        const ccx = (c.x0 + c.x1) / 2;
        const clearW = cw - 0.04; // 2 cm side walls -> 81 cm or 38 cm clear interior

        // Left & right 2 cm carcass side walls (NO center divider inside double carcasses!)
        for (const sx of [c.x0 + 0.01, c.x1 - 0.01]) {
          const sideWall = makeBox(0.02, upH, carcassD, localMats.warmInterior, false, true);
          sideWall.position.set(sx, upCy, carcassCz);
          g.add(sideWall);
        }

        // Top carcass panel (Y = 2.68..2.70)
        const cTop = makeBox(clearW, 0.02, carcassD, mats.greigeMdf, true, true);
        cTop.position.set(ccx, 2.69, carcassCz);
        g.add(cTop);

        if (!c.isHood) {
          // Standard bottom panel (Y = 1.71..1.73)
          const cBot = makeBox(clearW, 0.02, carcassD, mats.greigeMdf, true, true);
          cBot.position.set(ccx, 1.72, carcassCz);
          g.add(cBot);

          // 2 interior shelves creating 3 × 30 cm clear bays (1.73..2.03, 2.05..2.35, 2.37..2.68)
          for (const sy of [2.04, 2.36]) {
            const sh = makeBox(clearW, 0.02, carcassD - 0.03, localMats.warmInterior, false, true);
            sh.position.set(ccx, sy, carcassCz + 0.015);
            g.add(sh);
          }

          // Dish stacks, mugs & glassware inside openable cabinets
          if (c.single) {
            const mug1 = createCanister(0.038, 0.095, mats.ceramicSage, mats.ceramicSage);
            mug1.position.set(ccx - 0.06, 1.73, 7.98);
            g.add(mug1);
            const mug2 = createCanister(0.038, 0.095, mats.ceramicWhite, mats.ceramicWhite);
            mug2.position.set(ccx + 0.06, 1.73, 7.98);
            g.add(mug2);
            const spice = createCanister(0.042, 0.13, localMats.creamBobble, mats.naturalOak);
            spice.position.set(ccx, 2.05, 7.98);
            g.add(spice);
          } else {
            const stack1 = createPlateStack(0.115, 5, mats.ceramicWhite);
            stack1.position.set(ccx - 0.19, 1.73, 7.98);
            g.add(stack1);
            const stack2 = createPlateStack(0.095, 4, mats.ceramicWhite);
            stack2.position.set(ccx + 0.18, 1.73, 7.98);
            g.add(stack2);
            for (let m = 0; m < 3; m++) {
              const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.11, 12), mats.clearGlass);
              glass.position.set(ccx - 0.20 + m * 0.11, 2.105, 7.97);
              g.add(glass);
            }
            const bowl = createCanister(0.055, 0.11, mats.ceramicSage, mats.ceramicSage);
            bowl.position.set(ccx + 0.20, 2.05, 7.98);
            g.add(bowl);
          }
        } else {
          // --- Under-Cabinet Carbon-Filter Range Hood inside 2nd Carcass from East (X = 13.86..14.71) ---
          // Side bottom strips framing the recessed 72 cm stainless intake cutout at Y = 1.71
          for (const sx of [-1, 1]) {
            const botRim = makeBox(0.045, 0.02, carcassD, mats.greigeMdf, false, true);
            botRim.position.set(ccx + sx * (clearW / 2 - 0.0225), 1.72, carcassCz);
            g.add(botRim);
          }
          // Underside stainless hood intake frame + dual mesh grease filters + 2 warm LED spots + push buttons (visible at Y = 1.71!)
          const hoodBase = makeBox(0.72, 0.022, 0.29, localMats.brightStainless, false, true);
          hoodBase.position.set(ccx, 1.721, 7.97);
          g.add(hoodBase);

          for (const gx of [-0.165, 0.165]) {
            const filterGrille = makeBox(0.30, 0.006, 0.21, mats.stainlessDark, false, false);
            filterGrille.position.set(ccx + gx, 1.709, 7.975);
            g.add(filterGrille);
          }
          for (const lx of [-0.25, 0.25]) {
            const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.004, 12), localMats.ledWarm);
            spot.position.set(ccx + lx, 1.708, 7.855);
            g.add(spot);
          }
          const hoodBtns = makeBox(0.11, 0.005, 0.018, mats.matteBlack, false, false);
          hoodBtns.position.set(ccx, 1.708, 7.855);
          g.add(hoodBtns);

          // Interior stainless range-hood motor housing (Y = 1.73..2.03) + central carbon-filter recirculation duct (Y = 2.03..2.35)
          const hoodBody = makeBox(0.68, 0.29, 0.27, localMats.brightStainless, false, true);
          hoodBody.position.set(ccx, 1.875, 7.98);
          g.add(hoodBody);

          const carbonDuct = makeBox(0.26, 0.33, 0.22, mats.stainlessDark, false, true);
          carbonDuct.position.set(ccx, 2.185, 8.00);
          g.add(carbonDuct);

          const carbonFilterDrum = new THREE.Mesh(
            new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16),
            mats.matteBlack
          );
          carbonFilterDrum.position.set(ccx, 2.06, 7.99);
          g.add(carbonFilterDrum);

          // Top shelf above hood housing at Y = 2.36 (per WIDOK A-A KORPUS)
          const hoodTopShelf = makeBox(clearW, 0.02, carcassD - 0.03, localMats.warmInterior, false, true);
          hoodTopShelf.position.set(ccx, 2.36, carcassCz + 0.015);
          g.add(hoodTopShelf);

          // Spice jars flanking the top shelf above the hood
          for (const sx of [-0.24, 0.24]) {
            const jar = createCanister(0.042, 0.12, mats.ceramicWhite, mats.naturalOak);
            jar.position.set(ccx + sx, 2.37, 7.98);
            g.add(jar);
          }
        }
      }

      // Flush recessed LED aluminum channel at Y = 1.71 (bottom flush at Y = 1.708 matching P_6C!)
      const ledChannel = makeBox(totalLen - 0.08, 0.006, 0.020, mats.stainlessDark, false, false);
      ledChannel.position.set((xStart + xEnd) / 2, 1.711, 7.895);
      g.add(ledChannel);

      // Helper: ExtrudeGeometry for arched upper door (Y = 1.50..2.70, H = 120 cm, archH = 21 cm extending below carcass Y = 1.71)
      const doorY0 = 1.50;
      const dh = upYTop - doorY0; // 1.20 m
      const archH = 0.21;
      function makeArchedDoorGeo(dw) {
        const s = new THREE.Shape();
        s.moveTo(0, dh);
        s.lineTo(dw, dh);
        s.lineTo(dw, archH);
        s.absellipse(dw / 2, archH, dw / 2, archH, 0, -Math.PI, true, 0);
        s.lineTo(0, dh);
        return new THREE.ExtrudeGeometry(s, {
          depth: doorT,
          bevelEnabled: true,
          bevelThickness: 0.0015,
          bevelSize: 0.0015,
          bevelSegments: 2,
          curveSegments: 24,
        });
      }

      const doubleDoorGeo = makeArchedDoorGeo(0.425 - 0.004); // 42.1 cm
      const singleDoorGeo = makeArchedDoorGeo(0.420 - 0.004); // 41.6 cm

      // 9 Interactive Arched Doors (West -> East): 4 double pairs (8 × 42.5 cm) + 1 East single (42.0 cm, hinge East)
      const upperDoors = [
        { x0: 11.310, w: 0.425, side: 'left',  id: 'kitchen_upper_1_left',  label: 'Szafka górna 1L (łuk)' },
        { x0: 11.735, w: 0.425, side: 'right', id: 'kitchen_upper_1_right', label: 'Szafka górna 1P (łuk)' },
        { x0: 12.160, w: 0.425, side: 'left',  id: 'kitchen_upper_2_left',  label: 'Szafka górna 2L (łuk)' },
        { x0: 12.585, w: 0.425, side: 'right', id: 'kitchen_upper_2_right', label: 'Szafka górna 2P (łuk)' },
        { x0: 13.010, w: 0.425, side: 'left',  id: 'kitchen_upper_3_left',  label: 'Szafka górna 3L (łuk)' },
        { x0: 13.435, w: 0.425, side: 'right', id: 'kitchen_upper_3_right', label: 'Szafka górna 3P (łuk)' },
        { x0: 13.860, w: 0.425, side: 'left',  id: 'kitchen_upper_4_left',  label: 'Szafka górna — okap L (łuk)' },
        { x0: 14.285, w: 0.425, side: 'right', id: 'kitchen_upper_4_right', label: 'Szafka górna — okap P (łuk)' },
        { x0: 14.710, w: 0.420, side: 'right', id: 'kitchen_upper_5_east',  label: 'Szafka górna wschodnia (łuk)', isSingle: true },
      ];

      // Subtle dark vertical shadow seams behind the 9 arched door joints
      for (const ud of upperDoors) {
        const seam = makeBox(0.003, upH - 0.004, 0.012, localMats.seamShadow, false, false);
        seam.position.set(ud.x0, upCy, upZFront + 0.012);
        g.add(seam);
      }

      for (const ud of upperDoors) {
        const dw = ud.w - 0.004;
        const mx0 = ud.x0 + 0.002;
        const doorMesh = new THREE.Mesh(ud.isSingle ? singleDoorGeo : doubleDoorGeo, mats.greigeMdf);
        doorMesh.castShadow = true;
        doorMesh.receiveShadow = true;

        const pivot = new THREE.Group();
        if (ud.side === 'left') {
          pivot.position.set(mx0, doorY0, upZFront);
          doorMesh.position.set(0, 0, 0);
        } else {
          pivot.position.set(mx0 + dw, doorY0, upZFront);
          doorMesh.position.set(-dw, 0, 0);
        }
        pivot.add(doorMesh);
        g.add(pivot);

        interactives?.registerOpenable({
          id: ud.id,
          label: ud.label,
          type: 'hingeY',
          object: pivot,
          closedVal: 0,
          openVal: ud.side === 'left' ? 1.46 : (ud.isSingle ? -1.40 : -1.46),
        });
      }
    }

    // --- 1h. Black Horizontal Venetian Blind Raised to Upper 28% (X = 10.19..11.29, Z = 8.12, Y = 1.78..2.50) ---
    {
      const blindW = 1.08;
      const blindCx = (10.19 + 11.29) / 2; // 10.74
      const blindZ = 8.12;
      const blindBotY = 2.01;
      const blindTopY = 2.80;

      // 10 cm white ceiling molding (Y = 2.70..2.80, X = 10.19..11.29, Z = 8.05..8.07)
      const blindMolding = makeBox(1.10, 0.10, 0.02, mats.wallWhite, true, true);
      blindMolding.position.set(blindCx, 2.75, 8.06);
      g.add(blindMolding);

      // Headrail & raised bottom weighting bar
      const headrail = makeBox(blindW, 0.042, 0.04, mats.matteBlack, true, true);
      headrail.position.set(blindCx, blindTopY - 0.021, blindZ);
      g.add(headrail);

      const botBar = makeBox(blindW, 0.020, 0.030, mats.matteBlack, true, true);
      botBar.position.set(blindCx, blindBotY, blindZ);
      g.add(botBar);

      // 24 horizontal matte-black slats gathered cleanly in upper 28% (Y = 1.81..2.44)
      const slatCount = 24;
      const slatGeo = new THREE.BoxGeometry(blindW - 0.01, 0.0028, 0.026);
      const slats = new THREE.InstancedMesh(slatGeo, mats.matteBlack, slatCount);
      slats.castShadow = true;
      slats.receiveShadow = true;
      const dummy = new THREE.Object3D();
      for (let i = 0; i < slatCount; i++) {
        const y = 1.815 + (i / (slatCount - 1)) * (2.44 - 1.815);
        dummy.position.set(blindCx, y, blindZ);
        dummy.rotation.set(0.32, 0, 0);
        dummy.updateMatrix();
        slats.setMatrixAt(i, dummy.matrix);
      }
      slats.instanceMatrix.needsUpdate = true;
      g.add(slats);

      // Two 2 cm wide vertical black cloth ladder tapes + right tilt wand
      const tapeH = blindTopY - blindBotY;
      for (const sx of [-0.36, 0.36]) {
        const tapeFront = makeBox(0.020, tapeH, 0.003, localMats.blackCordBase, false, false);
        tapeFront.position.set(blindCx + sx, (blindTopY + blindBotY) / 2, blindZ - 0.015);
        g.add(tapeFront);
      }
      const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.90, 8), mats.matteBlack);
      wand.position.set(blindCx + 0.49, 2.30, blindZ - 0.025);
      g.add(wand);
    }

    return g;
  }

  // =========================================================================
  // 2. TALL APPLIANCE & PANTRY WALL (X = 9.49..10.19, Z = 5.35..8.15, 280 × 70 × 280 cm)
  //    STOLARKA Sheets 39 & 41 (South -> North):
  //    10 cm S blenda | 60 cm Oven Tower | 98 cm Hawa Pantry (78 clear) | 100 cm Fridge | 12 cm N wall cladding
  //    + 10 cm flush top blenda (Y = 2.70..2.80) across Z = 5.47..8.15
  // =========================================================================
  function buildTallApplianceWall() {
    const g = new THREE.Group();
    g.name = 'TallApplianceWall';

    const xBack = 9.49;
    const xFront = 10.19; // depth 70 cm, faces East (+X)
    const depth = xFront - xBack; // 0.70 m
    const doorT = 0.018;
    const carcassD = depth - doorT; // 0.682 m (recessed behind 18 mm fronts -> ZERO front-visible module dividers!)
    const carcassCx = xBack + carcassD / 2;
    const tallOakMat = mats.mediumSmokedOak || mats.darkOak;

    // 1. Continuous 10 cm flush top blenda (Y = 2.70..2.80, Z = 5.47..8.15)
    {
      const blendaLen = 8.15 - 5.47; // 2.68 m
      const blendaZc = (5.47 + 8.15) / 2; // 6.81
      const topBlenda = makeBox(depth, 0.096, blendaLen, tallOakMat, true, true);
      topBlenda.position.set((xBack + xFront) / 2, 2.750, blendaZc);
      g.add(topBlenda);

      const topSeam = makeBox(0.014, 0.004, blendaLen, localMats.seamShadow, false, false);
      topSeam.position.set(xFront - 0.007, 2.700, blendaZc);
      g.add(topSeam);
    }

    // 2. 10 cm South Blenda (Z = 8.05..8.15, Y = 0..2.70, flush with fronts at X = 10.19)
    {
      const southBlenda = makeBox(depth, 2.70, 0.10, tallOakMat, true, true);
      southBlenda.position.set((xBack + xFront) / 2, 1.35, 8.10);
      g.add(southBlenda);
    }

    // 3. 12 cm North Wall Cladding ("Okładzina na ścianie", Z = 5.35..5.47, full Y = 0..2.80, wrapping 12 cm masonry stub!)
    {
      // Slim 6 mm oak cladding skin wrapping the 12 cm masonry stub (X = 9.49..10.19, Z = 5.35..5.47) cleanly with zero Z-fighting
      // (North face oak veneer removed: Hol wallpaper runs there)

      const eastFace = makeBox(0.006, 2.80, 0.128, tallOakMat, true, true);
      eastFace.position.set(xFront + 0.002, 1.40, 5.408);
      g.add(eastFace);

      const southFace = makeBox(depth, 2.80, 0.006, tallOakMat, false, true);
      southFace.position.set((xBack + xFront) / 2, 1.40, 5.473);
      g.add(southFace);
    }

    // Helper: hollow upper 50 cm tip-on cabinet carcass (Y = 2.20..2.70, 46 cm clear interior)
    function buildUpperTipOnCarcass(z0, z1, hasShelfProps = true) {
      const bw = z1 - z0;
      const bzc = (z0 + z1) / 2;
      const clearW = bw - 0.04;
      const y0 = 2.20;
      const y1 = 2.70;
      const bh = y1 - y0; // 0.50 m
      const bcy = (y0 + y1) / 2; // 2.45

      const back = makeBox(0.018, bh, bw, tallOakMat, false, true);
      back.position.set(xBack + 0.009, bcy, bzc);
      g.add(back);

      for (const sy of [y0 + 0.01, y1 - 0.01]) {
        const horiz = makeBox(carcassD, 0.02, clearW, tallOakMat, false, true);
        horiz.position.set(carcassCx, sy, bzc);
        g.add(horiz);
      }
      for (const sz of [z0 + 0.01, z1 - 0.01]) {
        const side = makeBox(carcassD, bh, 0.02, tallOakMat, false, true);
        side.position.set(carcassCx, bcy, sz);
        g.add(side);
      }

      if (hasShelfProps) {
        const stack = createPlateStack(0.11, 3, mats.ceramicWhite);
        stack.position.set(xBack + 0.34, y0 + 0.02, bzc - clearW * 0.18);
        g.add(stack);
        const pot = createCanister(0.065, 0.12, mats.ceramicSage, mats.naturalOak);
        pot.position.set(xBack + 0.34, y0 + 0.02, bzc + clearW * 0.18);
        g.add(pot);
      }
    }

    // --- 2a. 100 cm Side-by-Side Fridge Bay (Z = 5.47..6.47, Y = 0..2.20) + 2×50×50 cm Tip-On Doors (Y = 2.20..2.70) ---
    {
      const bayZ0 = 5.47;
      const bayZ1 = 6.47;
      const bayZc = (bayZ0 + bayZ1) / 2; // 5.97
      const bayW = bayZ1 - bayZ0; // 1.00 m

      // Recessed dark surround framing fridge (Z = 5.49..6.45, width 0.96 m -> 2 cm side air shadow)
      const z0 = 5.49;
      const z1 = 6.45;
      const zc = (z0 + z1) / 2; // 5.97
      const fw = z1 - z0; // 0.96 m
      const fh = 2.04;
      const fDepth = 0.64; // body x = 9.53..10.17
      const fBackX = xFront - 0.02 - fDepth; // 9.53
      const splitZ = 6.03; // North wide fridge (0.54 m) | South narrow freezer (0.42 m)
      const fridgeMat = localMats.warmStainless;

      // Flush top valance above fridge (Y = 2.04..2.20, Z = 5.47..6.47) with crisp ventilation slots (Sheet 41!)
      const ventBack = makeBox(0.04, 0.16, bayW, localMats.darkInterior, false, false);
      ventBack.position.set(xFront - 0.032, 2.12, bayZc);
      g.add(ventBack);

      const topOakValance = makeBox(doorT, 0.156, bayW - 0.004, tallOakMat, true, true);
      topOakValance.position.set(xFront - doorT / 2, 2.12, bayZc);
      g.add(topOakValance);

      // 18 crisp milled vertical ventilation slots across the valance face (Y = 2.085..2.155)
      for (let s = 0; s < 18; s++) {
        const sz = bayZ0 + 0.09 + s * ((bayW - 0.18) / 17);
        const slot = makeBox(0.005, 0.064, 0.012, localMats.darkInterior, false, false);
        slot.position.set(xFront - 0.001, 2.12, sz);
        g.add(slot);
      }

      // Outer warm brushed-stainless shell
      const fBack = makeBox(0.025, fh, fw, fridgeMat, true, true);
      fBack.position.set(fBackX + 0.0125, fh / 2 + 0.01, zc);
      g.add(fBack);

      const fTop = makeBox(fDepth, 0.03, fw, fridgeMat, true, true);
      fTop.position.set(fBackX + fDepth / 2, fh - 0.005, zc);
      g.add(fTop);

      const fBot = makeBox(fDepth, 0.05, fw, fridgeMat, true, true);
      fBot.position.set(fBackX + fDepth / 2, 0.035, zc);
      g.add(fBot);

      for (const sz of [-1, 1]) {
        const fSide = makeBox(fDepth, fh, 0.03, fridgeMat, true, true);
        fSide.position.set(fBackX + fDepth / 2, fh / 2 + 0.01, zc + sz * (fw / 2 - 0.015));
        g.add(fSide);
      }

      // White illuminated interior liner + central vertical mullion at Z = 6.03
      const linerBack = makeBox(0.01, fh - 0.09, fw - 0.06, mats.whiteMdf, false, true);
      linerBack.position.set(fBackX + 0.035, fh / 2 + 0.01, zc);
      g.add(linerBack);

      const mullion = makeBox(fDepth - 0.06, fh - 0.08, 0.028, mats.whiteMdf, false, true);
      mullion.position.set(fBackX + fDepth / 2 - 0.01, fh / 2 + 0.01, splitZ);
      g.add(mullion);

      // Cool-white interior LED strips
      for (const lz of [z0 + 0.25, z1 - 0.20]) {
        const led = makeBox(0.02, fh - 0.35, 0.022, localMats.ledCool, false, false);
        led.position.set(fBackX + 0.045, fh / 2 + 0.06, lz);
        g.add(led);
      }

      // Glass interior shelves + crisper drawers + food props
      const shelfYs = [0.55, 0.92, 1.28, 1.64];
      for (const sy of shelfYs) {
        const shR = makeBox(fDepth - 0.14, 0.01, 0.46, mats.clearGlass, false, false);
        shR.position.set(fBackX + fDepth / 2 - 0.02, sy, z0 + 0.26);
        g.add(shR);
        const shF = makeBox(fDepth - 0.14, 0.01, 0.36, mats.clearGlass, false, false);
        shF.position.set(fBackX + fDepth / 2 - 0.02, sy, splitZ + 0.20);
        g.add(shF);
      }

      const crisper1 = makeBox(0.42, 0.24, 0.44, mats.clearGlass, false, false);
      crisper1.position.set(fBackX + 0.27, 0.20, z0 + 0.26);
      g.add(crisper1);
      const crisper2 = makeBox(0.42, 0.24, 0.34, mats.clearGlass, false, false);
      crisper2.position.set(fBackX + 0.27, 0.20, splitZ + 0.20);
      g.add(crisper2);

      const milk = makeBox(0.08, 0.20, 0.08, mats.ceramicWhite, false, false);
      milk.position.set(fBackX + 0.34, 1.03, z0 + 0.16);
      g.add(milk);
      const juice = createBottle(0.036, 0.22, localMats.pastaAmber, mats.ceramicWhite);
      juice.position.set(fBackX + 0.30, 0.93, z0 + 0.36);
      g.add(juice);
      const bowl = createCanister(0.08, 0.09, mats.ceramicSage, mats.clearGlass);
      bowl.position.set(fBackX + 0.28, 1.29, z0 + 0.26);
      g.add(bowl);

      // Interactive North (Wide Fridge) Door (Z = 5.49..6.03)
      const wideDoorW = splitZ - z0 - 0.004;
      const fridgeNPivot = new THREE.Group();
      fridgeNPivot.position.set(xFront + 0.018, 0.02, z0);
      g.add(fridgeNPivot);

      const fNorthBody = makeBox(0.056, fh - 0.02, wideDoorW, fridgeMat, true, true);
      fNorthBody.position.set(-0.028, (fh - 0.02) / 2, wideDoorW / 2);
      fridgeNPivot.add(fNorthBody);

      for (const by of [0.55, 0.95, 1.35]) {
        const bin = makeBox(0.08, 0.07, wideDoorW - 0.08, mats.clearGlass, false, false);
        bin.position.set(-0.093, by, wideDoorW / 2);
        fridgeNPivot.add(bin);
      }

      const handleN = createBarPull(0.92, true, mats.brushedNickel, false);
      handleN.rotation.y = Math.PI / 2;
      handleN.position.set(0.0, 1.15, wideDoorW - 0.045);
      fridgeNPivot.add(handleN);

      interactives?.registerOpenable({
        id: 'kitchen_fridge_right',
        label: 'Lodówka Side-by-Side (płn. — chłodziarka)',
        type: 'hingeY',
        object: fridgeNPivot,
        closedVal: 0,
        openVal: Math.PI * 0.48,
      });

      // Interactive South (Narrow Freezer + Ice/Water Dispenser) Door (Z = 6.03..6.45)
      const narrowDoorW = z1 - splitZ - 0.004;
      const fridgeSPivot = new THREE.Group();
      fridgeSPivot.position.set(xFront + 0.018, 0.02, z1);
      g.add(fridgeSPivot);

      const fSouthBody = makeBox(0.056, fh - 0.02, narrowDoorW, fridgeMat, true, true);
      fSouthBody.position.set(-0.028, (fh - 0.02) / 2, -narrowDoorW / 2);
      fridgeSPivot.add(fSouthBody);

      const dispRecess = makeBox(0.022, 0.28, 0.18, mats.matteBlack, false, true);
      dispRecess.position.set(-0.004, 1.18, -narrowDoorW * 0.52);
      fridgeSPivot.add(dispRecess);

      const dispPaddle = makeBox(0.008, 0.11, 0.07, mats.brushedNickel, false, false);
      dispPaddle.position.set(0.006, 1.13, -narrowDoorW * 0.52);
      fridgeSPivot.add(dispPaddle);

      const dispDisplay = makeBox(0.006, 0.024, 0.11, localMats.ledAccent, false, false);
      dispDisplay.position.set(0.006, 1.28, -narrowDoorW * 0.52);
      fridgeSPivot.add(dispDisplay);

      const handleS = createBarPull(0.92, true, mats.brushedNickel, false);
      handleS.rotation.y = Math.PI / 2;
      handleS.position.set(0.0, 1.15, -narrowDoorW + 0.045);
      fridgeSPivot.add(handleS);

      interactives?.registerOpenable({
        id: 'kitchen_fridge_left',
        label: 'Zamrażarka Side-by-Side (płd. — kostkarka)',
        type: 'hingeY',
        object: fridgeSPivot,
        closedVal: 0,
        openVal: -Math.PI * 0.48,
      });

      // Hollow Upper Cabinet over Fridge (Y = 2.20..2.70) + 2 Interactive 50 × 50 cm tip-on doors!
      buildUpperTipOnCarcass(bayZ0, bayZ1, true);

      const fTopW = 0.50 - 0.004;
      const fTopH = 0.50 - 0.004;
      const fTopSpecs = [
        { id: 'kitchen_fridge_top_left',  label: 'Szafka nad lodówką L (tip-on)', hingeZ: bayZ0 + 0.002, dir: 1,  openVal: Math.PI * 0.48 },
        { id: 'kitchen_fridge_top_right', label: 'Szafka nad lodówką P (tip-on)', hingeZ: bayZ1 - 0.002, dir: -1, openVal: -Math.PI * 0.48 },
      ];
      for (const s of fTopSpecs) {
        const piv = new THREE.Group();
        piv.position.set(xFront - doorT / 2, 2.45, s.hingeZ);
        g.add(piv);
        const front = createShakerFront(fTopW, fTopH, doorT, tallOakMat);
        front.rotation.y = Math.PI / 2;
        front.position.set(0, 0, s.dir * (fTopW / 2));
        piv.add(front);
        interactives?.registerOpenable({
          id: s.id, label: s.label, type: 'hingeY', object: piv, closedVal: 0, openVal: s.openVal,
        });
      }
    }

    // --- 2b. 98 cm Hawa Pantry Doorway (Z = 6.47..7.45): Internal 10 cm (2+6+2) Pockets -> Exact 78 cm Clear Passage (Z = 6.57..7.35)! ---
    {
      const z0 = 6.47;
      const z1 = 7.45;
      const zc = (z0 + z1) / 2; // 6.96
      const bayW = z1 - z0; // 0.98 m
      const leafW = 0.49 - 0.004; // 0.486 m

      // Portal soffit / header at Y = 2.19..2.21 spanning full 98 cm bay
      const header = makeBox(carcassD, 0.02, bayW, tallOakMat, true, true);
      header.position.set(carcassCx, 2.20, zc);
      g.add(header);

      // Internal 10 cm Hawa side pockets (2 cm outer wall + 6 cm hollow retraction slot + 2 cm inner jamb) on BOTH sides!
      // North pocket Z = 6.47..6.57 | Clear passage Z = 6.57..7.35 (78 cm!) | South pocket Z = 7.35..7.45
      for (const [outerZ, slotZ, innerZ] of [
        [6.48, 6.52, 6.56], // North 2+6+2 cm pocket
        [7.44, 7.40, 7.36], // South 2+6+2 cm pocket
      ]) {
        const outerWall = makeBox(carcassD, 2.20, 0.02, tallOakMat, true, true);
        outerWall.position.set(carcassCx, 1.10, outerZ);
        g.add(outerWall);

        const innerJamb = makeBox(carcassD, 2.20, 0.02, tallOakMat, true, true);
        innerJamb.position.set(carcassCx, 1.10, innerZ);
        g.add(innerJamb);

        // Dark pocket interior back + upper Hawa track rail inside the 6 cm hollow slot
        const pocketBack = makeBox(0.015, 2.20, 0.06, localMats.darkInterior, false, false);
        pocketBack.position.set(xBack + 0.008, 1.10, slotZ);
        g.add(pocketBack);

        const hawaTrack = makeBox(carcassD - 0.02, 0.028, 0.04, mats.stainlessDark, false, false);
        hawaTrack.position.set(carcassCx, 2.175, slotZ);
        g.add(hawaTrack);
      }

      // Helper: build a joined 49 cm Hawa door leaf (10 cm flat lower plinth band Y=0.004..0.100 + 210 cm shaker upper Y=0.100..2.198)
      function buildHawaLeaf(isNorth) {
        const leaf = new THREE.Group();
        // 10 cm flat lower plinth band aligned with tall wall plinth
        const plinthBand = makeBox(leafW, 0.096, doorT, tallOakMat, true, true);
        plinthBand.position.set(0, 0.052, 0);
        leaf.add(plinthBand);

        // Crisp 2 mm horizontal shadow reveal between plinth band & 210 cm shaker upper
        const seam = makeBox(leafW, 0.002, doorT + 0.001, localMats.seamShadow, false, false);
        seam.position.set(0, 0.100, 0);
        leaf.add(seam);

        // 210 cm shaker upper front (Y = 0.101..2.197, h = 2.096 m)
        const upperH = 2.096;
        const upperFront = createShakerFront(leafW, upperH, doorT, tallOakMat, {
          length: 0.26,
          vertical: true,
          x: isNorth ? (-leafW / 2 + 0.025) : (leafW / 2 - 0.025), // centered on 50 mm meeting stile
          y: 1.10 - (0.101 + upperH / 2), // waist height Y = 1.10
        });
        upperFront.position.set(0, 0.101 + upperH / 2, 0);
        leaf.add(upperFront);

        return leaf;
      }

      // Left (North) Hawa Leaf (Z = 6.47..6.96)
      const leftPivot = new THREE.Group();
      leftPivot.position.set(xFront - doorT / 2, 0, z0 + 0.002);
      g.add(leftPivot);

      const leftLeaf = buildHawaLeaf(true);
      leftLeaf.rotation.y = Math.PI / 2;
      leftLeaf.position.set(0, 0, leafW / 2);
      leftPivot.add(leftLeaf);

      interactives?.registerOpenable({
        id: 'kitchen_pantry_door_left',
        label: 'Drzwi do spiżarni (lewe Hawa)',
        type: 'hingeY',
        object: leftPivot,
        closedVal: 0,
        openVal: Math.PI * 0.48,
      });

      // Right (South) Hawa Leaf (Z = 6.96..7.45)
      const rightPivot = new THREE.Group();
      rightPivot.position.set(xFront - doorT / 2, 0, z1 - 0.002);
      g.add(rightPivot);

      const rightLeaf = buildHawaLeaf(false);
      rightLeaf.rotation.y = Math.PI / 2;
      rightLeaf.position.set(0, 0, -leafW / 2);
      rightPivot.add(rightLeaf);

      interactives?.registerOpenable({
        id: 'kitchen_pantry_door_right',
        label: 'Drzwi do spiżarni (prawe Hawa)',
        type: 'hingeY',
        object: rightPivot,
        closedVal: 0,
        openVal: -Math.PI * 0.48,
      });

      // Hollow Upper Cabinet over Hawa Portal (Y = 2.20..2.70) + 2 Interactive 49 × 50 cm tip-on doors!
      buildUpperTipOnCarcass(z0, z1, true);

      const pTopW = 0.49 - 0.004;
      const pTopH = 0.50 - 0.004;
      const pTopSpecs = [
        { id: 'kitchen_pantry_top_left',  label: 'Szafka nad spiżarnią L (tip-on)', hingeZ: z0 + 0.002, dir: 1,  openVal: Math.PI * 0.48 },
        { id: 'kitchen_pantry_top_right', label: 'Szafka nad spiżarnią P (tip-on)', hingeZ: z1 - 0.002, dir: -1, openVal: -Math.PI * 0.48 },
      ];
      for (const s of pTopSpecs) {
        const piv = new THREE.Group();
        piv.position.set(xFront - doorT / 2, 2.45, s.hingeZ);
        g.add(piv);
        const front = createShakerFront(pTopW, pTopH, doorT, tallOakMat);
        front.rotation.y = Math.PI / 2;
        front.position.set(0, 0, s.dir * (pTopW / 2));
        piv.add(front);
        interactives?.registerOpenable({
          id: s.id, label: s.label, type: 'hingeY', object: piv, closedVal: 0, openVal: s.openVal,
        });
      }
    }

    // --- 2c. 60 cm Oven Tower (Z = 7.45..8.05, NO artificial side fillers!) ---
    // Flush 10 cm plinth | 60×80 lower door + 2 inner drawers (40+36 cm) | 60×60 Oven | 60×70 mid cabinet (1 shelf) | 60×50 top tip-on
    {
      const z0 = 7.45;
      const z1 = 8.05;
      const zc = (z0 + z1) / 2; // 7.75
      const mw = z1 - z0; // 0.60 m
      const clearW = mw - 0.04; // 0.56 m interior

      // Flush 10 cm plinth (X = 9.49..10.19, flush with fronts per STOLARKA Note 5!)
      const plinth = makeBox(depth, 0.10, mw, tallOakMat, true, true);
      plinth.position.set((xBack + xFront) / 2, 0.05, zc);
      g.add(plinth);

      // Continuous recessed side walls for Oven Tower (Y = 0.10..2.20)
      for (const sz of [z0 + 0.01, z1 - 0.01]) {
        const side = makeBox(carcassD, 2.10, 0.02, tallOakMat, false, true);
        side.position.set(carcassCx, 1.15, sz);
        g.add(side);
      }

      // Hollow Lower Carcass (Y = 0.10..0.90) with 2 INNER DRAWERS (40 cm bottom + 36 cm upper per WIDOK B-B KORPUS!)
      const lowerBack = makeBox(0.018, 0.80, clearW, tallOakMat, false, true);
      lowerBack.position.set(xBack + 0.009, 0.50, zc);
      g.add(lowerBack);

      for (const sy of [0.11, 0.89]) {
        const horiz = makeBox(carcassD, 0.02, clearW, tallOakMat, false, true);
        horiz.position.set(carcassCx, sy, zc);
        g.add(horiz);
      }

      // 2 Inner Drawers recessed cleanly behind the hinged 60×80 lower door (40 cm bot: Y=0.13..0.51, 36 cm upper: Y=0.52..0.86)
      const innerDrawers = [
        { y0: 0.14, frontH: 0.22, boxH: 0.18, isUpper: false }, // 40 cm bay
        { y0: 0.53, frontH: 0.18, boxH: 0.15, isUpper: true },  // 36 cm bay
      ];
      for (const idr of innerDrawers) {
        const idW = clearW - 0.03; // 0.53 m
        const idD = 0.54;
        const idFrontX = xFront - 0.045;
        const idFront = makeBox(0.018, idr.frontH, idW, tallOakMat, false, true);
        idFront.position.set(idFrontX, idr.y0 + idr.frontH / 2, zc);
        g.add(idFront);

        // Recessed chrome inner-drawer grab rail
        const grabBar = makeBox(0.008, 0.014, idW - 0.06, mats.brushedNickel, false, false);
        grabBar.position.set(idFrontX + 0.008, idr.y0 + idr.frontH - 0.012, zc);
        g.add(grabBar);

        const idBox = createDrawerBox(idW, idr.boxH, idD, mats.naturalOak);
        idBox.rotation.y = Math.PI / 2;
        idBox.position.set(idFrontX - 0.009, idr.y0 + idr.boxH / 2, zc);
        g.add(idBox);

        // Baking trays / pot inside inner drawers
        if (idr.isUpper) {
          for (let t = 0; t < 2; t++) {
            const tray = makeBox(0.42, 0.012, 0.40, mats.stainlessDark, false, true);
            tray.position.set(idFrontX - 0.28, idr.y0 + 0.025 + t * 0.022, zc);
            g.add(tray);
          }
        } else {
          const dutchOven = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.115, 0.13, 18), mats.matteBlack);
          dutchOven.position.set(idFrontX - 0.28, idr.y0 + 0.08, zc);
          g.add(dutchOven);
        }
      }

      // Interactive 60 × 80 cm Lower Door (Y = 0.10..0.90, hinge South Z = 8.05, horizontal pull on top rail)
      const lowDoorW = mw - 0.004;
      const lowDoorH = 0.80 - 0.004;
      const lowDoorPivot = new THREE.Group();
      lowDoorPivot.position.set(xFront - doorT / 2, 0.102, z1 - 0.002);
      g.add(lowDoorPivot);

      const lowDoorFront = createShakerFront(lowDoorW, lowDoorH, doorT, tallOakMat, {
        length: 0.22,
        vertical: false,
        x: 0,
        y: lowDoorH / 2 - 0.025,
      });
      lowDoorFront.rotation.y = Math.PI / 2;
      lowDoorFront.position.set(0, lowDoorH / 2, -lowDoorW / 2);
      lowDoorPivot.add(lowDoorFront);

      interactives?.registerOpenable({
        id: 'kitchen_oven_drawer',
        label: 'Szafka pod piekarnikiem (60×80 cm)',
        type: 'hingeY',
        object: lowDoorPivot,
        closedVal: 0,
        openVal: -Math.PI * 0.50,
      });

      // Built-in 60 × 60 cm Bosch Oven (Y = 0.90..1.50, fits 60 cm bay directly — ZERO side fillers!)
      const ovY0 = 0.90;
      const ovH = 0.60;
      const ovW = 0.60;
      const cavD = 0.58;
      const cavW = ovW - 0.05;

      const cavBack = makeBox(0.016, ovH - 0.04, cavW, localMats.darkInterior, false, true);
      cavBack.position.set(xFront - cavD, ovY0 + ovH / 2, zc);
      g.add(cavBack);

      const cavTop = makeBox(cavD, 0.02, cavW, localMats.darkInterior, false, true);
      cavTop.position.set(xFront - cavD / 2, ovY0 + ovH - 0.02, zc);
      g.add(cavTop);

      const cavBot = makeBox(cavD, 0.02, cavW, localMats.darkInterior, false, true);
      cavBot.position.set(xFront - cavD / 2, ovY0 + 0.015, zc);
      g.add(cavBot);

      for (const sz of [-1, 1]) {
        const cavSide = makeBox(cavD, ovH - 0.04, 0.016, localMats.darkInterior, false, true);
        cavSide.position.set(xFront - cavD / 2, ovY0 + ovH / 2, zc + sz * (cavW / 2 - 0.008));
        g.add(cavSide);
      }

      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 18), mats.stainlessDark);
      fan.rotation.z = Math.PI / 2;
      fan.position.set(xFront - cavD + 0.016, ovY0 + 0.28, zc);
      g.add(fan);

      const ovLight = makeBox(0.06, 0.012, 0.14, localMats.ledWarm, false, false);
      ovLight.position.set(xFront - 0.22, ovY0 + ovH - 0.036, zc);
      g.add(ovLight);

      for (const ry of [ovY0 + 0.15, ovY0 + 0.30]) {
        const rack = makeBox(cavD - 0.08, 0.008, cavW - 0.05, mats.brushedNickel, false, false);
        rack.position.set(xFront - cavD / 2, ry, zc);
        g.add(rack);
      }

      const ctrlPanel = makeBox(0.026, 0.092, ovW - 0.004, localMats.brightStainless, true, true);
      ctrlPanel.position.set(xFront - 0.013, 1.454, zc);
      g.add(ctrlPanel);

      const displayInset = makeBox(0.006, 0.050, 0.22, mats.inductionGlass, false, false);
      displayInset.position.set(xFront + 0.001, 1.454, zc);
      g.add(displayInset);

      const boschRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0042, 10, 28), mats.ceramicWhite);
      boschRingOuter.rotation.y = Math.PI / 2;
      boschRingOuter.position.set(xFront + 0.005, 1.454, zc);
      g.add(boschRingOuter);

      const boschRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0022, 8, 24), localMats.brightStainless);
      boschRingInner.rotation.y = Math.PI / 2;
      boschRingInner.position.set(xFront + 0.006, 1.454, zc);
      g.add(boschRingInner);

      for (const tz of [-0.075, -0.052, 0.052, 0.075]) {
        const dot = makeBox(0.003, 0.006, 0.012, mats.ceramicWhite, false, false);
        dot.position.set(xFront + 0.0045, 1.454, zc + tz);
        g.add(dot);
      }

      for (const kz of [-0.20, 0.20]) {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.016, 16), localMats.brightStainless);
        knob.rotation.z = Math.PI / 2;
        knob.position.set(xFront + 0.006, 1.454, zc + kz);
        g.add(knob);
      }

      const botTrim = makeBox(0.026, 0.024, ovW - 0.004, localMats.brightStainless, true, true);
      botTrim.position.set(xFront - 0.013, ovY0 + 0.012, zc);
      g.add(botTrim);

      // Interactive hingeX Oven Door (Y = 0.924..1.408)
      const ovenMount = new THREE.Group();
      ovenMount.position.set(xFront - 0.012, ovY0 + 0.024, zc);
      ovenMount.rotation.y = Math.PI / 2;
      g.add(ovenMount);

      const ovenDoorPivot = new THREE.Group();
      ovenMount.add(ovenDoorPivot);

      const doorH = 0.484;
      const doorW = ovW - 0.008;
      const doorFrameTop = makeBox(doorW, 0.072, 0.024, mats.inductionGlass, true, true);
      doorFrameTop.position.set(0, doorH - 0.036, 0);
      ovenDoorPivot.add(doorFrameTop);

      const doorFrameBot = makeBox(doorW, 0.062, 0.024, mats.inductionGlass, true, true);
      doorFrameBot.position.set(0, 0.031, 0);
      ovenDoorPivot.add(doorFrameBot);

      for (const sx of [-1, 1]) {
        const stile = makeBox(0.065, doorH - 0.134, 0.024, mats.inductionGlass, true, true);
        stile.position.set(sx * (doorW / 2 - 0.0325), doorH / 2 + 0.005, 0);
        ovenDoorPivot.add(stile);
      }

      const ovenGlass = makeBox(doorW - 0.13, doorH - 0.134, 0.012, mats.clearGlass, false, false);
      ovenGlass.position.set(0, doorH / 2 + 0.005, 0);
      ovenDoorPivot.add(ovenGlass);

      const ovHandle = createBarPull(doorW - 0.06, false, localMats.brightStainless, false);
      ovHandle.position.set(0, doorH - 0.036, 0.013);
      ovenDoorPivot.add(ovHandle);

      interactives?.registerOpenable({
        id: 'kitchen_oven_door',
        label: 'Piekarnik (Bosch)',
        type: 'hingeX',
        object: ovenDoorPivot,
        closedVal: 0,
        openVal: Math.PI * 0.47,
      });

      // Hollow Interactive 60 × 70 cm Mid Cabinet above Oven (Y = 1.50..2.20, 1 shelf at Y = 1.85, hinge South, horizontal handle!)
      {
        const midBack = makeBox(0.018, 0.70, clearW, tallOakMat, false, true);
        midBack.position.set(xBack + 0.009, 1.85, zc);
        g.add(midBack);

        for (const sy of [1.51, 2.19]) {
          const horiz = makeBox(carcassD, 0.02, clearW, tallOakMat, false, true);
          horiz.position.set(carcassCx, sy, zc);
          g.add(horiz);
        }
        // 1 Interior shelf at Y = 1.85 (per WIDOK B-B KORPUS)
        const midShelf = makeBox(carcassD - 0.04, 0.02, clearW, tallOakMat, false, true);
        midShelf.position.set(carcassCx - 0.01, 1.85, zc);
        g.add(midShelf);

        // Interior bowls & baking dishes visible when mid cabinet opens
        const midPlates = createPlateStack(0.12, 4, mats.ceramicWhite);
        midPlates.position.set(xBack + 0.36, 1.52, zc);
        g.add(midPlates);
        const midJar = createCanister(0.065, 0.14, mats.ceramicSage, mats.naturalOak);
        midJar.position.set(xBack + 0.36, 1.86, zc);
        g.add(midJar);

        const midDoorW = mw - 0.004;
        const midDoorH = 0.70 - 0.004;
        const midPivot = new THREE.Group();
        midPivot.position.set(xFront - doorT / 2, 1.85, z1 - 0.002);
        g.add(midPivot);

        const midDoor = createShakerFront(midDoorW, midDoorH, doorT, tallOakMat, {
          length: 0.22,
          vertical: false,
          x: 0,
          y: -midDoorH / 2 + 0.025, // horizontal pull centered on lower 50 mm shaker rail (Sheet 41)
        });
        midDoor.rotation.y = Math.PI / 2;
        midDoor.position.set(0, 0, -midDoorW / 2);
        midPivot.add(midDoor);

        interactives?.registerOpenable({
          id: 'kitchen_oven_mid_cabinet',
          label: 'Szafka nad piekarnikiem (60×70 cm)',
          type: 'hingeY',
          object: midPivot,
          closedVal: 0,
          openVal: -Math.PI * 0.50,
        });
      }

      // Hollow Interactive 60 × 50 cm Top tip-on Cabinet above Oven (Y = 2.20..2.70, hinge South)
      {
        buildUpperTipOnCarcass(z0, z1, true);

        const topDoorW = mw - 0.004;
        const topDoorH = 0.50 - 0.004;
        const topPivot = new THREE.Group();
        topPivot.position.set(xFront - doorT / 2, 2.45, z1 - 0.002);
        g.add(topPivot);

        const topDoor = createShakerFront(topDoorW, topDoorH, doorT, tallOakMat);
        topDoor.rotation.y = Math.PI / 2;
        topDoor.position.set(0, 0, -topDoorW / 2);
        topPivot.add(topDoor);

        interactives?.registerOpenable({
          id: 'kitchen_oven_top_cabinet',
          label: 'Szafka górna nad piekarnikiem (tip-on)',
          type: 'hingeY',
          object: topPivot,
          closedVal: 0,
          openVal: -Math.PI * 0.50,
        });
      }
    }

    return g;
  }

  // =========================================================================
  // 3. FLUTED OLIVE-GREEN ROUNDED KITCHEN ISLAND (282 × 110 × 90 cm — STOLARKA Sheets 39 & 42)
  //    X = 11.26..14.08, Z = 5.35..6.45, H = 0.90
  //    Tiers: 10 cm plinth | 28 cm lower (DETAL 3: 10 mm flutes, R15) | 50 cm upper (DETAL 2: 20 mm flutes, R20) | 2 cm top (R20)
  //    Plan: 28 cm North bar overhang (upper 276×82, lower 260×72); 12 interactive drawers (4×63 × 29/29/20, 55 cm carcass)
  //    Footrest (DETAL 4): North bar side ONLY, top 13 cm (railY=0.12), leg spacing 40–28–124–28–40 cm; 4 barstools!
  // =========================================================================
  function buildKitchenIsland() {
    const g = new THREE.Group();
    g.name = 'KitchenIsland';

    const x0 = 11.26;
    const x1 = 14.08;
    const z0 = 5.35; // North (Salon/Bar side)
    const z1 = 6.45; // South (Kitchen work side)
    const cx = (x0 + x1) / 2; // 12.67
    const cz = (z0 + z1) / 2; // 5.90
    const islandW = x1 - x0; // 2.82 m
    const islandD = z1 - z0; // 1.10 m

    // --- 3a. Cream Quartz Countertop Slab (Y = 0.88..0.90, 2 cm thick, R20 NW/NE corners, crisp square South) ---
    const topSlab = makeRoundedSlab(islandW, islandD, 0.020, [0.20, 0.20, 0.005, 0.005], mats.countertopCream, false);
    topSlab.position.set(cx, 0.90, cz);
    g.add(topSlab);

    // Pistachio-moss olive lacquer dedicated to Kitchen Island
    const islandOlive = mats.islandOliveMdf || mats.oliveMdf;

    // --- 3b. Upper Fluted Olive Tier (Y = 0.38..0.88, H = 50 cm, 276 × 82 cm, 28 cm North bar overhang, R20 NW/NE) ---
    // Hollow behind the 55 cm deep South drawer carcass (X = 11.39..13.95, Z = 5.90..6.45)!
    const upperW = 2.76; // X = 11.29..14.05 (3 cm countertop overhang each side)
    const upperZ0 = 5.63; // 28 cm North bar overhang (5.63 - 5.35 = 0.28 m)
    const upperZ1 = z1;   // 6.45 (flush on Kitchen side)
    const rUp = 0.20;
    const drawerBackZ = 5.90; // 55 cm drawer carcass depth (Z = 5.90..6.45)

    // Solid North core of upper tier (Z = 5.63..5.90, depth = 0.27 m > R20)
    const upperNorthD = drawerBackZ - upperZ0; // 0.27 m
    const upperTierNorth = makeRoundedSlab(upperW, upperNorthD, 0.50, [rUp, rUp, 0.002, 0.002], islandOlive, false);
    upperTierNorth.position.set(cx, 0.88, (upperZ0 + drawerBackZ) / 2);
    g.add(upperTierNorth);

    // West & East 10 cm flat green side returns (X = 11.29..11.39 & 13.95..14.05, Z = 5.90..6.45, Y = 0.38..0.88)
    // Their South faces at Z = 6.45 form the exact 10 cm flat green cheeks flanking the 2 cm oak cheeks & drawers!
    const upperReturnD = upperZ1 - drawerBackZ; // 0.55 m
    for (const sideX of [11.29 + 0.05, 14.05 - 0.05]) {
      const upperReturn = makeBox(0.10, 0.50, upperReturnD, islandOlive, true, true);
      upperReturn.position.set(sideX, 0.63, (drawerBackZ + upperZ1) / 2);
      g.add(upperReturn);
    }

    // --- 3c. Lower Fluted Olive Tier (Y = 0.10..0.38, H = 28 cm, 260 × 72 cm, R15 NW/NE) ---
    // Recessed 10 cm from North (Z = 5.73) & 8 cm from East/West (X = 11.37..13.97); flush on South!
    const lowerW = 2.60; // X = 11.37..13.97
    const lowerZ0 = 5.73; // 10 cm setback from upperZ0 = 5.63
    const lowerZ1 = z1;   // 6.45
    const rLow = 0.15;

    // Solid North core of lower tier (Z = 5.73..5.90, depth = 0.17 m > R15) — hollow behind bottom drawers!
    const lowerNorthD = drawerBackZ - lowerZ0; // 0.17 m
    const lowerTierNorth = makeRoundedSlab(lowerW, lowerNorthD, 0.28, [rLow, rLow, 0.002, 0.002], islandOlive, false);
    lowerTierNorth.position.set(cx, 0.38, (lowerZ0 + drawerBackZ) / 2);
    g.add(lowerTierNorth);

    // West & East 2 cm lower green side returns (X = 11.37..11.39 & 13.95..13.97, Z = 5.90..6.45, Y = 0.10..0.38)
    for (const sideX of [11.37 + 0.01, 13.97 - 0.01]) {
      const lowerReturn = makeBox(0.02, 0.28, upperReturnD, islandOlive, true, true);
      lowerReturn.position.set(sideX, 0.24, (drawerBackZ + lowerZ1) / 2);
      g.add(lowerReturn);
    }

    // --- 3d. 10 cm Plinth (Y = 0.00..0.10): Olive on Salon/Sides (recessed 5 cm), Oak on Kitchen side (recessed 5 cm) ---
    // Olive plinth: 250 × 62 cm (X = 11.42..13.92, Z = 5.78..6.40, R10)
    const islandPlinth = makeRoundedSlab(2.50, 0.62, 0.10, [0.10, 0.10, 0.002, 0.002], islandOlive, false);
    islandPlinth.position.set(cx, 0.10, 6.09);
    g.add(islandPlinth);

    // Oak plinth fascia on Kitchen side (X = 11.39..13.95, Z = 6.385..6.405, Y = 0.00..0.10, 5 cm inset behind Z=6.45 fronts)
    const kitchenPlinth = makeBox(2.56, 0.10, 0.02, mats.naturalOak, true, true);
    kitchenPlinth.position.set(cx, 0.05, 6.395);
    g.add(kitchenPlinth);

    // --- 3e. Dual-Pitch Vertical Fluted Olive Reeds (DETAL 2 = 20 mm upper, DETAL 3 = 10 mm lower, castShadow = false) ---
    {
      function collectPerimeterPts(xMin, xMax, zMin, zMax, rad, pitch) {
        const pts = [];
        for (let z = zMax - pitch * 0.7; z >= zMin + rad; z -= pitch) pts.push([xMin, z]);
        const arcSteps = Math.max(8, Math.round((Math.PI * 0.5 * rad) / pitch));
        for (let i = 1; i < arcSteps; i++) {
          const a = Math.PI + (i / arcSteps) * (Math.PI * 0.5);
          pts.push([xMin + rad + Math.cos(a) * rad, zMin + rad + Math.sin(a) * rad]);
        }
        for (let x = xMin + rad; x <= xMax - rad; x += pitch) pts.push([x, zMin]);
        for (let i = 1; i < arcSteps; i++) {
          const a = Math.PI * 1.5 + (i / arcSteps) * (Math.PI * 0.5);
          pts.push([xMax - rad + Math.cos(a) * rad, zMin + rad + Math.sin(a) * rad]);
        }
        for (let z = zMin + rad; z <= zMax - pitch * 0.7; z += pitch) pts.push([xMax, z]);
        return pts;
      }

      const dummy = new THREE.Object3D();

      // Upper Tier: DETAL 2 — 20 mm pitch half-round reeds (Y = 0.38..0.88, H = 50 cm)
      const upPts = collectPerimeterPts(cx - upperW / 2, cx + upperW / 2, upperZ0, upperZ1, rUp, 0.020);
      const upFluteGeo = new THREE.CylinderGeometry(0.0096, 0.0096, 0.50, 8);
      const upFlutes = new THREE.InstancedMesh(upFluteGeo, islandOlive, upPts.length);
      upFlutes.castShadow = false;
      upFlutes.receiveShadow = true;
      for (let i = 0; i < upPts.length; i++) {
        dummy.position.set(upPts[i][0], 0.38 + 0.25, upPts[i][1]);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        upFlutes.setMatrixAt(i, dummy.matrix);
      }
      upFlutes.instanceMatrix.needsUpdate = true;
      g.add(upFlutes);

      // Lower Tier: DETAL 3 — 10 mm fine pitch reeds (2× denser! Y = 0.10..0.38, H = 28 cm)
      const lowPts = collectPerimeterPts(cx - lowerW / 2, cx + lowerW / 2, lowerZ0, lowerZ1, rLow, 0.010);
      const lowFluteGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.28, 6);
      const lowFlutes = new THREE.InstancedMesh(lowFluteGeo, islandOlive, lowPts.length);
      lowFlutes.castShadow = false;
      lowFlutes.receiveShadow = true;
      for (let i = 0; i < lowPts.length; i++) {
        dummy.position.set(lowPts[i][0], 0.10 + 0.14, lowPts[i][1]);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lowFlutes.setMatrixAt(i, dummy.matrix);
      }
      lowFlutes.instanceMatrix.needsUpdate = true;
      g.add(lowFlutes);
    }

    // --- 3f. Steel Footrest (DETAL 4 — NORTH Bar Side ONLY, top at 13 cm -> railY = 0.12, leg spacing 40–28–124–28–40 cm!) ---
    // Wraps R20 NW/NE corners and terminates cleanly behind the curve (ZERO East & West side runs or side legs!)
    {
      const railY = 0.12; // Ø2 cm tube (r = 0.010) -> top at exact 13 cm (0.13 m)
      const railZ = 5.65; // tucked cleanly under 28 cm North overhang (8 cm in front of lower tier Z = 5.73)
      const lx0 = cx - lowerW / 2; // 11.37
      const lx1 = cx + lowerW / 2; // 13.97
      const nwCx = lx0 + rLow; // 11.52
      const nwCz = lowerZ0 + rLow; // 5.88
      const neCx = lx1 - rLow; // 13.82
      const neCz = lowerZ0 + rLow; // 5.88
      const rArc = nwCz - railZ; // 0.23 m concentric with NW/NE R20/R15 corners

      const pathPts = [];
      // West end: rises from under plinth right behind NW curve (Z = 5.88), zero run along West side!
      pathPts.push(new THREE.Vector3(lx0 + 0.06, 0.012, nwCz));
      pathPts.push(new THREE.Vector3(nwCx - rArc + 0.025, 0.014, nwCz));
      pathPts.push(new THREE.Vector3(nwCx - rArc, 0.045, nwCz));
      pathPts.push(new THREE.Vector3(nwCx - rArc, railY, nwCz));
      // NW quarter circle wrapping R20 corner
      for (let i = 1; i <= 10; i++) {
        const a = Math.PI + (i / 10) * (Math.PI * 0.5);
        pathPts.push(new THREE.Vector3(nwCx + Math.cos(a) * rArc, railY, nwCz + Math.sin(a) * rArc));
      }
      // Straight North bar run
      pathPts.push(new THREE.Vector3(cx, railY, railZ));
      // NE quarter circle wrapping R20 corner
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 1.5 + (i / 10) * (Math.PI * 0.5);
        pathPts.push(new THREE.Vector3(neCx + Math.cos(a) * rArc, railY, neCz + Math.sin(a) * rArc));
      }
      // East end: drops down right behind NE curve (Z = 5.88) and tucks under plinth — zero East side run!
      pathPts.push(new THREE.Vector3(neCx + rArc, railY, neCz));
      pathPts.push(new THREE.Vector3(neCx + rArc, 0.045, neCz));
      pathPts.push(new THREE.Vector3(neCx + rArc - 0.025, 0.014, neCz));
      pathPts.push(new THREE.Vector3(lx1 - 0.06, 0.012, neCz));

      const railCurve = new THREE.CatmullRomCurve3(pathPts, false, 'centripetal', 0.2);
      const railMesh = new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 84, 0.010, 10, false), // Ø2 cm brushed nickel tube
        mats.brushedNickel
      );
      railMesh.castShadow = false;
      g.add(railMesh);

      // 4 North intermediate downward U-legs at exact 40 – 28 – 124 – 28 – 40 cm spacing (centers 11.74, 12.04, 13.30, 13.60)
      for (const bx of [11.74, 12.04, 13.30, 13.60]) {
        const legCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, railY, railZ),
          new THREE.Vector3(bx, 0.045, railZ),
          new THREE.Vector3(bx, 0.014, railZ + 0.028),
          new THREE.Vector3(bx, 0.012, lowerZ0 + 0.06),
        ], false, 'centripetal', 0.25);
        const legMesh = new THREE.Mesh(
          new THREE.TubeGeometry(legCurve, 14, 0.009, 8, false),
          mats.brushedNickel
        );
        legMesh.castShadow = false;
        g.add(legMesh);
      }
    }

    // --- 3g. Kitchen / South Side: 12 Interactive Veneered Oak Drawers (4 × 63 cm × 3 rows: 29 / 29 / 20 cm, 55 cm carcass!) ---
    {
      const colW = 0.63;
      const colsStart = cx - colW * 2; // 11.41..13.93 (2.52 m)
      const doorT = 0.018;
      const carcassZ0 = drawerBackZ; // 5.90
      const carcassZ1 = z1 - doorT;  // 6.432
      const carcassD = carcassZ1 - carcassZ0; // 0.532 m (+ 0.018 front = 55 cm!)
      const carcassCz = (carcassZ0 + carcassZ1) / 2;

      // 2 cm Oak cheeks flanking the 4 drawer columns (X = 11.39..11.41 & 13.93..13.95, flush with drawer fronts at Z = 6.45!)
      for (const ox of [colsStart - 0.01, colsStart + colW * 4 + 0.01]) {
        const oakCheek = makeBox(0.02, 0.78, 0.55, mats.naturalOak, true, true);
        oakCheek.position.set(ox, 0.49, (carcassZ0 + z1) / 2);
        g.add(oakCheek);
      }

      // Full-height hollow 55 cm deep oak carcass behind all 12 interactive drawers (Y = 0.10..0.88)
      const southBack = makeBox(colW * 4, 0.78, 0.018, mats.naturalOak, false, true);
      southBack.position.set(cx, 0.49, carcassZ0 + 0.009);
      g.add(southBack);

      const bayFloor = makeBox(colW * 4, 0.018, carcassD, mats.naturalOak, false, true);
      bayFloor.position.set(cx, 0.109, carcassCz);
      g.add(bayFloor);

      // 3 interior column dividers separating the 4 × 63 cm drawer banks
      for (let c = 1; c < 4; c++) {
        const divX = colsStart + c * colW;
        const bayDiv = makeBox(0.02, 0.78, carcassD, mats.naturalOak, false, true);
        bayDiv.position.set(divX, 0.49, carcassCz);
        g.add(bayDiv);
      }

      const rowSpecs = [
        { key: 'bot', label: 'dolna',    y0: 0.10, y1: 0.39, boxH: 0.17, boxYOff: -0.042 }, // 29 cm
        { key: 'mid', label: 'środkowa', y0: 0.39, y1: 0.68, boxH: 0.17, boxYOff: -0.042 }, // 29 cm
        { key: 'top', label: 'górna',    y0: 0.68, y1: 0.88, boxH: 0.10, boxYOff: -0.022 }, // 20 cm
      ];

      for (let c = 0; c < 4; c++) {
        const colCx = colsStart + (c + 0.5) * colW;

        for (const r of rowSpecs) {
          const rh = r.y1 - r.y0;
          const dh = rh - 0.005;
          const rcy = (r.y0 + r.y1) / 2;

          const cont = new THREE.Group();
          cont.position.set(colCx, rcy, z1 - doorT / 2);
          g.add(cont);

          const mover = new THREE.Group();
          cont.add(mover);

          const front = createShakerFront(colW - 0.005, dh, doorT, mats.naturalOak, {
            length: 0.22,
            vertical: false,
            x: 0,
            y: dh / 2 - 0.025, // centered on uniform 50 mm top shaker rail!
          });
          mover.add(front);

          const dBox = createDrawerBox(colW - 0.06, r.boxH, 0.47, mats.naturalOak);
          dBox.position.set(0, r.boxYOff, -doorT / 2);
          mover.add(dBox);

          // Varied realistic contents across the 12 drawers
          if (r.key === 'top') {
            for (let k = -1; k <= 1; k++) {
              const div = makeBox(0.01, 0.042, 0.43, mats.darkOak, false, false);
              div.position.set(k * 0.14, -0.042, -0.24);
              mover.add(div);
            }
          } else if (r.key === 'mid') {
            if (c % 2 === 0) {
              const stack = createPlateStack(0.11, 4, mats.ceramicWhite);
              stack.position.set(0, -0.115, -0.24);
              mover.add(stack);
            } else {
              for (let k = -1; k <= 1; k++) {
                const linen = makeBox(0.13, 0.04, 0.24, mats.creamBoucle, false, true);
                linen.position.set(k * 0.15, -0.095, -0.24);
                mover.add(linen);
              }
            }
          } else {
            const bowl = createCanister(0.09, 0.11, c % 2 === 0 ? mats.ceramicSage : mats.ceramicWhite, mats.naturalOak);
            bowl.position.set(-0.12, -0.115, -0.24);
            mover.add(bowl);
            const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.095, 0.10, 16), mats.stainlessDark);
            pot.position.set(0.12, -0.065, -0.24);
            mover.add(pot);
          }

          interactives?.registerOpenable({
            id: `kitchen_island_drawer_${c + 1}_${r.key}`,
            label: `Szuflada wyspy #${c + 1} (${r.label})`,
            type: 'slideZ',
            object: mover,
            closedVal: 0,
            openVal: 0.40, // slides South (+Z) into kitchen aisle
          });
        }
      }
    }

    // --- 3h. Four Sleek Dark-Ash & Woven Black Paper-Cord Counter Stools along 282 cm North Bar (Sheet 39!) ---
    function createCounterStool() {
      const stool = new THREE.Group();
      const seatY = 0.65;
      const seatW = 0.41;
      const seatD = 0.36;
      const cordMat = mats.paperCordBlack || localMats.blackCordBase;

      // 4 slender splayed tapered dark-ash legs
      const legOffsets = [
        [-0.165, -0.145, -0.195, -0.175],
        [ 0.165, -0.145,  0.195, -0.175],
        [-0.165,  0.145, -0.195,  0.175],
        [ 0.165,  0.145,  0.195,  0.175],
      ];
      for (const [tx, tz, bx, bz] of legOffsets) {
        const pTop = new THREE.Vector3(tx, seatY - 0.012, tz);
        const pBot = new THREE.Vector3(bx, 0, bz);
        const dir = new THREE.Vector3().subVectors(pTop, pBot);
        const len = dir.length();
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0085, len, 10), mats.matteBlack);
        leg.position.copy(pBot).addScaledVector(dir, 0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        leg.castShadow = true;
        stool.add(leg);
      }

      // Slim H-stretcher footrest rungs at Y = 0.22
      const rungF = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.37, 8), mats.matteBlack);
      rungF.rotation.z = Math.PI / 2;
      rungF.position.set(0, 0.22, 0.165);
      stool.add(rungF);

      const rungB = rungF.clone();
      rungB.position.set(0, 0.22, -0.165);
      stool.add(rungB);

      for (const sx of [-0.185, 0.185]) {
        const rungS = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.33, 8), mats.matteBlack);
        rungS.rotation.x = Math.PI / 2;
        rungS.position.set(sx, 0.22, 0);
        stool.add(rungS);
      }

      // Slim rounded dark-ash perimeter seat rails framing a sleek woven paper-cord pad
      const railR = 0.0105;
      for (const sz of [-seatD / 2 + railR, seatD / 2 - railR]) {
        const railX = new THREE.Mesh(new THREE.CylinderGeometry(railR, railR, seatW - 0.02, 10), mats.matteBlack);
        railX.rotation.z = Math.PI / 2;
        railX.position.set(0, seatY - 0.008, sz);
        railX.castShadow = true;
        stool.add(railX);
      }
      for (const sx of [-seatW / 2 + railR, seatW / 2 - railR]) {
        const railZ = new THREE.Mesh(new THREE.CylinderGeometry(railR, railR, seatD - 0.02, 10), mats.matteBlack);
        railZ.rotation.x = Math.PI / 2;
        railZ.position.set(sx, seatY - 0.008, 0);
        railZ.castShadow = true;
        stool.add(railZ);
      }

      // Sleek Danish woven black paper-cord seat pad
      const cordPad = makeRoundedSlab(seatW - 0.024, seatD - 0.024, 0.016, 0.025, cordMat, true);
      cordPad.position.set(0, seatY + 0.006, 0);
      stool.add(cordPad);

      // Slender rear backrest stiles + delicate angled side armrest spindles
      for (const sx of [-0.15, 0.15]) {
        const stile = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.24, 10), mats.matteBlack);
        stile.position.set(sx, seatY + 0.115, -0.155);
        stile.rotation.x = -0.16;
        stile.castShadow = true;
        stool.add(stile);
      }
      for (const sx of [-0.188, 0.188]) {
        const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0085, 0.20, 8), mats.matteBlack);
        armPost.position.set(sx, seatY + 0.10, -0.02);
        armPost.rotation.z = sx < 0 ? 0.12 : -0.12;
        armPost.castShadow = true;
        stool.add(armPost);
      }

      // Sleek curved bentwood backrest ribbon tapering gently forward into short armrests
      const backCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.212, -0.022,  0.045),
        new THREE.Vector3(-0.208, -0.008, -0.055),
        new THREE.Vector3(-0.188,  0.005, -0.155),
        new THREE.Vector3( 0.000,  0.010, -0.198),
        new THREE.Vector3( 0.188,  0.005, -0.155),
        new THREE.Vector3( 0.208, -0.008, -0.055),
        new THREE.Vector3( 0.212, -0.022,  0.045),
      ]);
      const backRail = new THREE.Mesh(
        new THREE.TubeGeometry(backCurve, 32, 0.0125, 10, false),
        mats.matteBlack
      );
      backRail.scale.set(1, 1.38, 0.78);
      backRail.position.y = seatY + 0.228;
      backRail.castShadow = true;
      stool.add(backRail);

      return stool;
    }

    for (const sx of [11.74, 12.36, 12.98, 13.60]) {
      const stool = createCounterStool();
      stool.position.set(sx, 0, 5.20);
      g.add(stool);
    }

    // --- 3h. Signature Island Centerpiece Styling (East-Center X = 13.0..13.5, Y = 0.90) ---
    {
      // 1. Sculptural white ceramic vase with brown/black swirl + organic curved magnolia branches (X = 13.12, Z = 5.86)
      const vaseGrp = new THREE.Group();
      vaseGrp.position.set(13.12, 0.90, 5.86);

      const lathePts = [
        new THREE.Vector2(0.00, 0.00),
        new THREE.Vector2(0.058, 0.00),
        new THREE.Vector2(0.088, 0.055),
        new THREE.Vector2(0.098, 0.125),
        new THREE.Vector2(0.076, 0.195),
        new THREE.Vector2(0.036, 0.235),
        new THREE.Vector2(0.044, 0.265),
        new THREE.Vector2(0.034, 0.265),
      ];
      const vaseBody = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 24), mats.ceramicWhite);
      vaseBody.castShadow = true;
      vaseBody.receiveShadow = true;
      vaseGrp.add(vaseBody);

      // Organic brown/black swirl bands wrapping the white ceramic belly
      for (const [sy, rSwirl, tiltX, tiltZ, mat] of [
        [0.095, 0.094, 0.32, 0.18, localMats.vaseSwirlBrown],
        [0.148, 0.093, -0.28, 0.26, mats.matteBlack],
        [0.185, 0.078, 0.22, -0.20, localMats.vaseSwirlBrown],
      ]) {
        const swirl = new THREE.Mesh(new THREE.TorusGeometry(rSwirl, 0.0065, 8, 28), mat);
        swirl.rotation.set(Math.PI / 2 + tiltX, 0, tiltZ);
        swirl.position.y = sy;
        vaseGrp.add(swirl);
      }

      // Helper: delicate cupped open magnolia blossom + optional closed bud
      function createMagnoliaBlossom(scale = 1.0) {
        const flower = new THREE.Group();
        const r = 0.022 * scale;
        // 6 overlapping slender white petals opening gracefully upward
        for (let p = 0; p < 6; p++) {
          const ang = (p / 6) * Math.PI * 2 + (p % 2) * 0.15;
          const isOuter = p % 2 === 0;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), localMats.magnoliaPetal);
          petal.scale.set(0.46, 1.25, 0.18);
          const tilt = isOuter ? 0.82 : 0.50;
          const dist = r * (isOuter ? 0.85 : 0.56);
          petal.position.set(Math.cos(ang) * dist, r * (isOuter ? 0.32 : 0.52), Math.sin(ang) * dist);
          petal.rotation.order = 'YXZ';
          petal.rotation.y = -ang + Math.PI / 2;
          petal.rotation.x = tilt;
          flower.add(petal);
        }
        const stamen = new THREE.Mesh(new THREE.CylinderGeometry(0.0025 * scale, 0.0038 * scale, 0.012 * scale, 6), localMats.grainOat);
        stamen.position.y = 0.006 * scale;
        flower.add(stamen);
        return flower;
      }

      // Organic curved brown woody magnolia twigs arching naturally out of the vase
      const curvedTwigs = [
        {
          pts: [
            new THREE.Vector3(-0.006, 0.22, 0.002),
            new THREE.Vector3(-0.045, 0.34, -0.025),
            new THREE.Vector3(-0.115, 0.45, -0.055),
            new THREE.Vector3(-0.165, 0.52, -0.030),
          ],
          blossoms: [
            { t: 0.52, scale: 0.92, rot: [0.3, 0.4, 0.45] },
            { t: 0.82, scale: 1.08, rot: [0.2, 1.1, 0.35] },
            { t: 1.00, scale: 0.85, rot: [-0.1, 0.2, 0.55] },
          ],
        },
        {
          pts: [
            new THREE.Vector3(0.004, 0.22, -0.004),
            new THREE.Vector3(0.020, 0.36, 0.032),
            new THREE.Vector3(0.065, 0.50, 0.055),
            new THREE.Vector3(0.045, 0.60, 0.028),
          ],
          blossoms: [
            { t: 0.58, scale: 1.05, rot: [-0.25, 0.6, -0.2] },
            { t: 0.86, scale: 1.15, rot: [0.15, 2.0, -0.15] },
            { t: 1.00, scale: 0.78, rot: [0.2, 0.0, 0.2] },
          ],
        },
        {
          pts: [
            new THREE.Vector3(0.008, 0.22, 0.006),
            new THREE.Vector3(0.075, 0.33, -0.020),
            new THREE.Vector3(0.145, 0.43, -0.048),
            new THREE.Vector3(0.195, 0.47, -0.015),
          ],
          blossoms: [
            { t: 0.60, scale: 0.96, rot: [0.35, -0.5, -0.45] },
            { t: 0.95, scale: 1.05, rot: [0.1, -1.2, -0.5] },
          ],
        },
        {
          pts: [
            new THREE.Vector3(-0.005, 0.22, 0.008),
            new THREE.Vector3(-0.055, 0.32, 0.058),
            new THREE.Vector3(-0.095, 0.42, 0.092),
          ],
          blossoms: [
            { t: 0.68, scale: 0.88, rot: [-0.45, 0.9, 0.3] },
            { t: 1.00, scale: 0.95, rot: [-0.35, 1.5, 0.25] },
          ],
        },
      ];

      for (const tw of curvedTwigs) {
        const curve = new THREE.CatmullRomCurve3(tw.pts);
        const twigMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 16, 0.0032, 6, false),
          localMats.vaseSwirlBrown
        );
        twigMesh.castShadow = true;
        vaseGrp.add(twigMesh);

        for (const bl of tw.blossoms) {
          const p = curve.getPoint(bl.t);
          const fl = createMagnoliaBlossom(bl.scale);
          fl.position.copy(p);
          fl.rotation.set(bl.rot[0], bl.rot[1], bl.rot[2]);
          vaseGrp.add(fl);
        }
      }
      g.add(vaseGrp);

      // 2. Cream cylindrical vase studded with glossy warm chestnut-brown bobbles (Kopia_KUCHNIA_1, X = 13.38, Z = 5.76)
      const bobbleGrp = new THREE.Group();
      bobbleGrp.position.set(13.38, 0.90, 5.76);
      const bR = 0.050;
      const bH = 0.165;
      const bCyl = new THREE.Mesh(new THREE.CylinderGeometry(bR, bR * 0.96, bH, 20), localMats.creamBobble);
      bCyl.position.y = bH / 2;
      bCyl.castShadow = true;
      bCyl.receiveShadow = true;
      bobbleGrp.add(bCyl);

      const bobbleGeo = new THREE.SphereGeometry(0.0105, 8, 6);
      for (let row = 0; row < 4; row++) {
        const by = 0.026 + row * 0.036;
        const rowShift = (row % 2) * (Math.PI / 10);
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + rowShift;
          const bob = new THREE.Mesh(bobbleGeo, localMats.bobbleBrown);
          bob.position.set(Math.cos(a) * (bR + 0.004), by, Math.sin(a) * (bR + 0.004));
          bobbleGrp.add(bob);
        }
      }
      g.add(bobbleGrp);

      // 3. Brown ceramic mug on white beaded ring saucer (X = 13.44, Z = 6.02)
      const mugGrp = new THREE.Group();
      mugGrp.position.set(13.44, 0.90, 6.02);

      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.008, 22), mats.ceramicWhite);
      saucer.position.y = 0.004;
      saucer.castShadow = true;
      saucer.receiveShadow = true;
      mugGrp.add(saucer);

      const beadGeo = new THREE.SphereGeometry(0.0075, 8, 6);
      for (let b = 0; b < 16; b++) {
        const a = (b / 16) * Math.PI * 2;
        const bead = new THREE.Mesh(beadGeo, mats.ceramicWhite);
        bead.position.set(Math.cos(a) * 0.062, 0.008, Math.sin(a) * 0.062);
        mugGrp.add(bead);
      }

      const mugBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.041, 0.036, 0.088, 18),
        localMats.vaseSwirlBrown
      );
      mugBody.position.y = 0.008 + 0.044;
      mugBody.castShadow = true;
      mugGrp.add(mugBody);

      const mugHandle = new THREE.Mesh(
        new THREE.TorusGeometry(0.024, 0.0055, 8, 16, Math.PI),
        localMats.vaseSwirlBrown
      );
      mugHandle.rotation.z = -Math.PI / 2;
      mugHandle.position.set(0.039, 0.054, 0);
      mugGrp.add(mugHandle);

      g.add(mugGrp);
    }

    return g;
  }

  // =========================================================================
  // 4. PANTRY (SPIŻARNIA: X = 7.87..9.37, Z = 5.47..8.15, Y = 0..2.80 — STOLARKA Sheets 44–45)
  //    South (100 cm: 2+47+47+4 + hollow blind SW corner) + West (50 cm deep × 144 cm long: 60+4+80 cm 3 drawers 29/29/20)
  //    SE 19×17 cm plumbing shaft (X=9.18..9.37, Z=7.98..8.15, Y=0.88..2.80), 3×4 cm oak shelves trimmed to Z=6.71..8.15
  //    North & NW Tall Storage (Z=5.47..6.71): KEEPING open Robot Vacuum & Dyson nooks + West tall return (64×50 cm, flush 10 cm plinth)!
  // =========================================================================
  function buildPantry() {
    const g = new THREE.Group();
    g.name = 'PantrySpizarnia';

    const x0 = 7.87;
    const x1 = 9.37; // width 1.50 m
    const z0 = 5.47; // North wall
    const z1 = 8.15; // South wall (depth 2.68 m)
    const westFrontX = x0 + 0.50; // 8.37 (50 cm West run depth per Sheets 44–45!)
    const westRunZ0 = 6.71; // 144 cm West lower run (6.71..8.15 = 1.44 m!)

    // --- 4a. SOUTH (Z=7.55..8.15) + WEST (X=7.87..8.37, Z=6.71..7.55) L-Shaped Base Cabinetry ---
    // Recessed greige toe-kick plinths (H = 10 cm, inset 5 cm from cabinet fronts)
    const plinthS = makeBox(1.50, 0.10, 0.55, mats.greigeMdf, true, true);
    plinthS.position.set((x0 + x1) / 2, 0.05, z1 - 0.55 / 2); // Z = 7.60..8.15
    g.add(plinthS);

    const plinthW = makeBox(0.45, 0.10, 7.60 - westRunZ0, mats.greigeMdf, true, true);
    plinthW.position.set(x0 + 0.45 / 2, 0.05, (westRunZ0 + 7.60) / 2); // X = 7.87..8.32, Z = 6.71..7.60
    g.add(plinthW);

    // South Lower Cabinet (100 cm visible: X = 8.37..9.37) + HOLLOW Blind SW Corner (X = 7.87..8.37, NO solid cornerBox!)
    // Front split East -> West: 2 cm East blenda (9.35..9.37) + 47 cm East door (8.88..9.35) + 47 cm West door (8.41..8.88) + 4 cm West corner blenda (8.37..8.41)
    {
      // Continuous hollow carcass spanning full 150 cm width (X = 7.87..9.37, Z = 7.57..8.15, Y = 0.10..0.88)
      const sBack = makeBox(1.50, 0.78, 0.02, localMats.warmInterior, false, true);
      sBack.position.set((x0 + x1) / 2, 0.49, z1 - 0.01);
      g.add(sBack);

      const sBot = makeBox(1.50, 0.02, 0.58, localMats.warmInterior, false, true);
      sBot.position.set((x0 + x1) / 2, 0.11, z1 - 0.29);
      g.add(sBot);

      // West end wall (X = 7.87..7.89) & East end wall (X = 9.35..9.37)
      for (const sx of [x0 + 0.01, x1 - 0.01]) {
        const sSide = makeBox(0.02, 0.78, 0.58, localMats.warmInterior, false, true);
        sSide.position.set(sx, 0.49, z1 - 0.29);
        g.add(sSide);
      }

      // 2 cm Center vertical divider at X = 8.88 (dividing East 45 cm bay & hollow blind SW corner bay)
      const centerDiv = makeBox(0.02, 0.76, 0.56, localMats.warmInterior, false, true);
      centerDiv.position.set(8.88, 0.50, z1 - 0.29);
      g.add(centerDiv);

      // Continuous mid shelf (Y = 0.49, 2 cm thick) extending cleanly into the hollow blind SW corner!
      const shelfBlindSW = makeBox(0.98, 0.02, 0.54, localMats.warmInterior, false, true);
      shelfBlindSW.position.set((7.89 + 8.87) / 2, 0.49, z1 - 0.30);
      g.add(shelfBlindSW);

      const shelfEast = makeBox(0.46, 0.02, 0.54, localMats.warmInterior, false, true);
      shelfEast.position.set((8.89 + 9.35) / 2, 0.49, z1 - 0.30);
      g.add(shelfEast);

      // 2 cm East blenda (X = 9.35..9.37) & 4 cm West corner blenda (X = 8.37..8.41) flush with South fronts at Z = 7.55
      const eastBlendaS = makeBox(0.02, 0.78, 0.04, mats.greigeMdf, true, true);
      eastBlendaS.position.set(9.36, 0.49, 7.57);
      g.add(eastBlendaS);

      const westCornerBlendaS = makeBox(0.04, 0.78, 0.04, mats.greigeMdf, true, true);
      westCornerBlendaS.position.set(8.39, 0.49, 7.57);
      g.add(westCornerBlendaS);

      // Interior stocked pantry bottles & canisters visible when South doors open (including inside blind SW corner!)
      for (const jx of [8.22, 8.58, 9.10]) {
        const jar = createCanister(0.048, 0.14, mats.ceramicWhite, mats.naturalOak);
        jar.position.set(jx, 0.50, 7.88);
        g.add(jar);
        const bot = createBottle(0.036, 0.22, localMats.oliveLeaf);
        bot.position.set(jx, 0.12, 7.86);
        g.add(bot);
      }

      // 2 Interactive 47 cm Full-Height Hinged Greige Doors on South run (Z = 7.55, facing -Z) with sleek top-edge pulls
      const doorH = 0.774;
      const doorW = 0.466;
      const southDoors = [
        {
          id: 'pantry_south_door_west',
          label: 'Spiżarnia — szafka płd. (lewe 47 cm)',
          hingeX: 8.412,
          dir: 1, // door extends +X to 8.878
          openVal: 1.34,
        },
        {
          id: 'pantry_south_door_east',
          label: 'Spiżarnia — szafka płd. (prawe 47 cm)',
          hingeX: 9.348,
          dir: -1, // door extends -X to 8.882
          openVal: -1.34,
        },
      ];
      for (const sd of southDoors) {
        const pivot = new THREE.Group();
        pivot.position.set(sd.hingeX, 0.49, 7.55);
        g.add(pivot);

        const slab = makeBox(doorW, doorH, 0.018, mats.greigeMdf, true, true);
        slab.position.set(sd.dir * (doorW / 2), 0, 0.009);
        pivot.add(slab);

        const pull = createEdgePull(0.18, mats.brushedNickel);
        pull.rotation.y = Math.PI; // lip projects North (-Z)
        pull.position.set(sd.dir * (doorW / 2), doorH / 2, 0.0);
        pivot.add(pull);

        interactives?.registerOpenable({
          id: sd.id,
          label: sd.label,
          type: 'hingeY',
          object: pivot,
          closedVal: 0,
          openVal: sd.openVal,
        });
      }
    }

    // West Lower Run (50 cm deep X = 7.87..8.37, 144 cm total Z = 6.71..8.15: 60 cm South + 4 cm blenda + 80 cm 3-drawer stack!)
    {
      const bankZ0 = westRunZ0; // 6.71
      const bankZ1 = 7.51; // 80 cm drawer stack (6.71..7.51)
      const bankW = bankZ1 - bankZ0; // 0.80 m
      const bankCz = (bankZ0 + bankZ1) / 2; // 7.11

      // Hollow recessed laminate carcass behind ALL 3 interactive West drawers (X = 7.87..8.35, Z = 6.71..7.55)
      const wBack = makeBox(0.02, 0.78, 7.55 - bankZ0, localMats.warmInterior, false, true);
      wBack.position.set(x0 + 0.01, 0.49, (bankZ0 + 7.55) / 2);
      g.add(wBack);

      const wBot = makeBox(0.48, 0.02, 7.55 - bankZ0, localMats.warmInterior, false, true);
      wBot.position.set(x0 + 0.24, 0.11, (bankZ0 + 7.55) / 2);
      g.add(wBot);

      // 2 cm North carcass side wall (Z = 6.71..6.73) & 2 cm South carcass wall (Z = 7.49..7.51)
      for (const wz of [bankZ0 + 0.01, bankZ1 - 0.01]) {
        const wSide = makeBox(0.48, 0.78, 0.02, localMats.warmInterior, false, true);
        wSide.position.set(x0 + 0.24, 0.49, wz);
        g.add(wSide);
      }

      // 4 cm West corner blenda (Z = 7.51..7.55) clearing South door handles cleanly!
      const wCornerBlenda = makeBox(0.02, 0.78, 0.04, mats.greigeMdf, true, true);
      wCornerBlenda.position.set(westFrontX - 0.01, 0.49, 7.53);
      g.add(wCornerBlenda);

      // 3 Interactive West Drawers (29 / 29 / 20 cm from bottom, laminate boxes, sleek top-edge pulls!)
      const drawerSpecs = [
        {
          id: 'pantry_west_drawer_top',
          label: 'Spiżarnia — szuflada zach. 80 cm (górna 20 cm)',
          y0: 0.68,
          y1: 0.88,
          boxH: 0.10,
          boxYOff: -0.022,
          kind: 'cutlery',
        },
        {
          id: 'pantry_west_drawer_mid',
          label: 'Spiżarnia — szuflada zach. 80 cm (środkowa 29 cm)',
          y0: 0.39,
          y1: 0.68,
          boxH: 0.165,
          boxYOff: -0.042,
          kind: 'jars',
        },
        {
          id: 'pantry_west_drawer_bot',
          label: 'Spiżarnia — szuflada zach. 80 cm (dolna 29 cm)',
          y0: 0.10,
          y1: 0.39,
          boxH: 0.165,
          boxYOff: -0.042,
          kind: 'bins',
        },
      ];

      for (const ds of drawerSpecs) {
        const dh = ds.y1 - ds.y0 - 0.005;
        const dcy = (ds.y0 + ds.y1) / 2;

        const cont = new THREE.Group();
        cont.position.set(westFrontX - 0.009, dcy, bankCz);
        g.add(cont);

        const mover = new THREE.Group();
        cont.add(mover);

        const front = makeBox(0.018, dh, bankW - 0.005, mats.greigeMdf, true, true);
        mover.add(front);

        // Sleek brushed-nickel top-edge pull (Sheet 45 WIDOK A-A)
        const pull = createEdgePull(0.22, mats.brushedNickel);
        pull.rotation.y = Math.PI / 2; // lip projects East (+X)
        pull.position.set(0.009, dh / 2, 0);
        mover.add(pull);

        // Laminate drawer box (40 cm deep, fits 50 cm West cabinet cleanly!)
        const dBox = createDrawerBox(bankW - 0.07, ds.boxH, 0.40, localMats.warmInterior);
        dBox.rotation.y = Math.PI / 2;
        dBox.position.set(-0.009, ds.boxYOff, 0);
        mover.add(dBox);

        if (ds.kind === 'cutlery') {
          for (let i = -2; i <= 2; i++) {
            const div = makeBox(0.36, 0.042, 0.01, mats.greigeMdf, false, false);
            div.position.set(-0.21, -0.042, i * 0.13);
            mover.add(div);
          }
        } else if (ds.kind === 'jars') {
          for (let j = -1; j <= 1; j++) {
            const jar = createCanister(0.045, 0.12, j === 0 ? mats.ceramicSage : mats.ceramicWhite, mats.naturalOak);
            jar.position.set(-0.20, -0.115, j * 0.21);
            mover.add(jar);
          }
        } else {
          for (const bz of [-0.18, 0.18]) {
            const bin = makeBox(0.32, 0.13, 0.28, mats.caramelWoven, false, true);
            bin.position.set(-0.21, -0.055, bz);
            mover.add(bin);
          }
        }

        interactives?.registerOpenable({
          id: ds.id,
          label: ds.label,
          type: 'slideX',
          object: mover,
          closedVal: 0,
          openVal: 0.34,
        });
      }
    }

    // --- 4b. SE Plumbing Shaft (19 × 17 cm: X = 9.18..9.37, Z = 7.98..8.15, Y = 0.88..2.80) + Cutout Countertop & Backsplash ---
    const shaftX0 = 9.18;
    const shaftZ0 = 7.98;
    const plumbingShaft = makeBox(x1 - shaftX0, 2.80 - 0.88, z1 - shaftZ0, mats.wallWhite, true, true);
    plumbingShaft.position.set((shaftX0 + x1) / 2, (0.88 + 2.80) / 2, (shaftZ0 + z1) / 2);
    g.add(plumbingShaft);

    // L-shaped Cream Countertop (Y = 0.88..0.90) cut cleanly around 19 × 17 cm SE shaft & trimmed to 50 cm × 144 cm West!
    const ctSMain = makeBox(shaftX0 - x0, 0.02, 0.61, mats.countertopCream);
    ctSMain.position.set((x0 + shaftX0) / 2, 0.89, z1 - 0.305); // X = 7.87..9.18, Z = 7.54..8.15
    g.add(ctSMain);

    const ctSFrontShaft = makeBox(x1 - shaftX0, 0.02, shaftZ0 - 7.54, mats.countertopCream);
    ctSFrontShaft.position.set((shaftX0 + x1) / 2, 0.89, (7.54 + shaftZ0) / 2); // X = 9.18..9.37, Z = 7.54..7.98
    g.add(ctSFrontShaft);

    const ctW = makeBox(0.51, 0.02, 7.54 - westRunZ0, mats.countertopCream);
    ctW.position.set(x0 + 0.51 / 2, 0.89, (westRunZ0 + 7.54) / 2); // X = 7.87..8.38, Z = 6.71..7.54
    g.add(ctW);

    // Vertical Cream Backsplash Tiles (Y = 0.90..1.50) trimmed around SE shaft & to Z = 6.71..8.15
    const bsS = makeTiledPanel(shaftX0 - x0, 0.60, 0.014, mats.tileCocoWhite, 0.96, 0.667);
    bsS.position.set((x0 + shaftX0) / 2, 1.20, z1 - 0.008);
    g.add(bsS);

    const bsW = makeTiledPanel(z1 - westRunZ0, 0.60, 0.014, mats.tileCocoWhite, 0.96, 0.667);
    bsW.rotation.y = Math.PI / 2;
    bsW.position.set(x0 + 0.008, 1.20, (westRunZ0 + z1) / 2);
    g.add(bsW);

    // 10 cm white baseboards on East partition (X=9.37 face) + 12 cm doorway reveal returns
    for (const [za, zb] of [[6.07, 6.57], [7.35, 7.60]]) {
      const bb = makeBox(0.012, 0.10, zb - za, mats.whiteMdf, false, true);
      bb.position.set(x1 - 0.006, 0.05, (za + zb) / 2);
      g.add(bb);
    }
    for (const zr of [6.576, 7.344]) {
      const ret = makeBox(0.12, 0.10, 0.012, mats.whiteMdf, false, true);
      ret.position.set(x1 + 0.06, 0.05, zr);
      g.add(ret);
    }

    // --- 4c. Three Open Oak Floating Shelves (4 cm thick, 30 cm deep, Y = 1.50..1.54, 1.94..1.98, 2.38..2.42) ---
    // South arm cut cleanly around 19 × 17 cm SE shaft; West arm trimmed to Z = 6.71..7.85 (114 cm clear of South shelf!)
    const shelfT = 0.04;
    const shelfD = 0.30;
    const shelfYs = [1.52, 1.96, 2.40];
    for (const sy of shelfYs) {
      // Main South arm West of SE shaft (X = 7.87..9.18, Z = 7.85..8.15)
      const sSMain = makeBox(shaftX0 - x0, shelfT, shelfD, mats.naturalOak, true, true);
      sSMain.position.set((x0 + shaftX0) / 2, sy, z1 - shelfD / 2);
      g.add(sSMain);

      // Notched South arm return in front of SE shaft (X = 9.18..9.37, Z = 7.85..7.98)
      const sSNotch = makeBox(x1 - shaftX0, shelfT, shaftZ0 - (z1 - shelfD), mats.naturalOak, true, true);
      sSNotch.position.set((shaftX0 + x1) / 2, sy, ((z1 - shelfD) + shaftZ0) / 2);
      g.add(sSNotch);

      // West oak shelf trimmed to Z = 6.71..7.85 (exact 114 cm clear of South shelf!)
      const wLen = (z1 - shelfD) - westRunZ0; // 1.14 m
      const sW = makeBox(shelfD, shelfT, wLen, mats.naturalOak, true, true);
      sW.position.set(x0 + shelfD / 2, sy, westRunZ0 + wLen / 2);
      g.add(sW);
    }

    // --- 4d. Countertop White SMEG Appliances, Leaning Cutting Board & Oak Shelf Styling ---
    // 1. White SMEG Stand Mixer (South-East counter clear of SE shaft, X = 9.00, Z = 7.79, Y = 0.90)
    {
      const mixer = new THREE.Group();
      mixer.position.set(9.00, 0.90, 7.79);
      mixer.rotation.y = Math.PI * 0.88;

      const base = makeBox(0.18, 0.026, 0.30, localMats.smegCream, true, true);
      base.position.set(0, 0.013, 0);
      mixer.add(base);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.24, 16), localMats.smegCream);
      pillar.position.set(0, 0.14, -0.095);
      pillar.castShadow = true;
      mixer.add(pillar);

      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.17, 10, 16), localMats.smegCream);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 0.275, -0.01);
      head.castShadow = true;
      mixer.add(head);

      const band = makeBox(0.128, 0.016, 0.24, mats.brushedNickel, false, false);
      band.position.set(0, 0.275, -0.01);
      mixer.add(band);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.068, 0.15, 20), mats.brushedNickel);
      bowl.position.set(0, 0.10, 0.055);
      bowl.castShadow = true;
      mixer.add(bowl);

      g.add(mixer);
    }

    // 2. Leaning Natural-Oak Cutting Board (South backsplash clear of SE shaft, X = 8.68, Y = 1.07, Z = 8.09)
    {
      const pantryBoard = makeBox(0.26, 0.34, 0.018, mats.naturalOak, true, true);
      pantryBoard.position.set(8.68, 1.07, 8.09);
      pantryBoard.rotation.x = 0.14;
      g.add(pantryBoard);
    }

    // 3. White SMEG Espresso / Coffee Maker (South center-West, X = 8.42, Z = 7.84, Y = 0.90, facing -Z)
    {
      const cm = new THREE.Group();
      cm.position.set(8.42, 0.90, 7.84);
      cm.rotation.y = Math.PI;

      const body = makeBox(0.21, 0.29, 0.24, localMats.smegCream, true, true);
      body.position.set(0, 0.148, -0.02);
      cm.add(body);

      const chromeTop = makeBox(0.216, 0.014, 0.246, localMats.brightStainless, false, true);
      chromeTop.position.set(0, 0.298, -0.02);
      cm.add(chromeTop);

      const frontHead = makeBox(0.175, 0.085, 0.095, localMats.smegCream, true, true);
      frontHead.position.set(0, 0.242, 0.108);
      cm.add(frontHead);

      const gaugeRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16),
        localMats.brightStainless
      );
      gaugeRing.rotation.x = Math.PI / 2;
      gaugeRing.position.set(0, 0.244, 0.157);
      cm.add(gaugeRing);

      const dripTray = makeBox(0.195, 0.030, 0.125, localMats.brightStainless, false, true);
      dripTray.position.set(0, 0.015, 0.115);
      cm.add(dripTray);

      const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.0085, 0.115, 10), mats.matteBlack);
      pf.rotation.x = Math.PI / 2;
      pf.position.set(-0.02, 0.178, 0.175);
      cm.add(pf);

      for (const cxOff of [-0.038, 0.042]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.017, 0.046, 12), mats.ceramicWhite);
        cup.position.set(cxOff, 0.053, 0.118);
        cm.add(cup);
      }
      g.add(cm);
    }

    // 4. Rounded Glossy Enameled Cream SMEG 2-Slice Toaster (50 cm West counter, X = 8.12, Z = 7.12, Y = 0.90)
    {
      const toaster = new THREE.Group();
      toaster.position.set(8.12, 0.90, 7.12);

      const tw = 0.145;
      const th = 0.148;
      const td = 0.235;
      const rTop = 0.046;
      const rBot = 0.018;
      const tShape = new THREE.Shape();
      tShape.moveTo(-tw / 2 + rBot, 0);
      tShape.lineTo(tw / 2 - rBot, 0);
      tShape.absarc(tw / 2 - rBot, rBot, rBot, -Math.PI / 2, 0, false);
      tShape.lineTo(tw / 2, th - rTop);
      tShape.absarc(tw / 2 - rTop, th - rTop, rTop, 0, Math.PI / 2, false);
      tShape.lineTo(-tw / 2 + rTop, th);
      tShape.absarc(-tw / 2 + rTop, th - rTop, rTop, Math.PI / 2, Math.PI, false);
      tShape.lineTo(-tw / 2, rBot);
      tShape.absarc(-tw / 2 + rBot, rBot, rBot, Math.PI, Math.PI * 1.5, false);

      const tGeo = new THREE.ExtrudeGeometry(tShape, {
        depth: td - 0.036,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 6,
        curveSegments: 16,
      });
      tGeo.translate(0, 0.022, -(td - 0.036) / 2);
      const tBody = new THREE.Mesh(tGeo, localMats.smegCream);
      tBody.castShadow = true;
      tBody.receiveShadow = true;
      toaster.add(tBody);

      const tBase = makeRoundedSlab(tw + 0.036, td + 0.014, 0.016, 0.032, localMats.brightStainless, true);
      tBase.position.set(0, 0.020, 0);
      toaster.add(tBase);

      const topTrim = makeRoundedSlab(0.112, 0.210, 0.008, 0.026, localMats.brightStainless, false);
      topTrim.position.set(0, 0.190, 0);
      toaster.add(topTrim);
      for (const sx of [-0.028, 0.028]) {
        const slot = makeBox(0.022, 0.004, 0.168, mats.matteBlack, false, false);
        slot.position.set(sx, 0.191, 0);
        toaster.add(slot);
      }

      const slotTrack = makeBox(0.010, 0.072, 0.006, mats.matteBlack, false, false);
      slotTrack.position.set(0, 0.115, -td / 2 - 0.002);
      toaster.add(slotTrack);

      const leverStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 8),
        localMats.brightStainless
      );
      leverStem.rotation.x = Math.PI / 2;
      leverStem.position.set(0, 0.136, -td / 2 - 0.010);
      toaster.add(leverStem);

      const leverBall = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), localMats.brightStainless);
      leverBall.position.set(0, 0.136, -td / 2 - 0.020);
      toaster.add(leverBall);

      const dialBezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.020, 0.012, 16),
        localMats.brightStainless
      );
      dialBezel.rotation.x = Math.PI / 2;
      dialBezel.position.set(0, 0.062, -td / 2 - 0.006);
      toaster.add(dialBezel);

      const badge = makeBox(0.003, 0.018, 0.068, localMats.brightStainless, false, false);
      badge.position.set(tw / 2 + 0.017, 0.115, 0);
      toaster.add(badge);

      g.add(toaster);
    }

    // Helper: calm editorial warm-linen storage box with recessed lid rim & oak pull tab
    function createLinenBox(w, h, d, mat = localMats.pantryLinen) {
      const grp = new THREE.Group();
      const body = makeBox(w, h - 0.022, d, mat, true, true);
      body.position.y = (h - 0.022) / 2;
      grp.add(body);
      const lid = makeBox(w + 0.008, 0.024, d + 0.008, mat, true, true);
      lid.position.y = h - 0.012;
      grp.add(lid);
      const tab = makeBox(Math.min(0.07, w * 0.24), 0.014, 0.008, mats.naturalOak, false, false);
      tab.position.set(0, h * 0.56, d / 2 + 0.004);
      grp.add(tab);
      return grp;
    }

    // Helper: slim open dark-wire mesh pantry basket with light linen liner
    function createWireBasket(w, h, d) {
      const grp = new THREE.Group();
      const r = 0.0032;
      const base = makeBox(w, 0.008, d, localMats.pantryWire, false, true);
      base.position.y = 0.004;
      grp.add(base);
      const liner = makeBox(w - 0.02, h * 0.45, d - 0.02, localMats.pantryLinen, false, true);
      liner.position.y = 0.008 + (h * 0.45) / 2;
      grp.add(liner);
      for (const ry of [h * 0.52, h]) {
        for (const sz of [-d / 2, d / 2]) {
          const barX = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 6), localMats.pantryWire);
          barX.rotation.z = Math.PI / 2;
          barX.position.set(0, ry, sz);
          grp.add(barX);
        }
        for (const sx of [-w / 2, w / 2]) {
          const barZ = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 6), localMats.pantryWire);
          barZ.rotation.x = Math.PI / 2;
          barZ.position.set(sx, ry, 0);
          grp.add(barZ);
        }
      }
      for (const sx of [-w / 2, 0, w / 2]) {
        for (const sz of [-d / 2, d / 2]) {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), localMats.pantryWire);
          rib.position.set(sx, h / 2, sz);
          grp.add(rib);
        }
      }
      return grp;
    }

    // Helper: nested stack of calm stoneware ceramic bowls
    function createBowlStack(r, count, mat = mats.ceramicWhite) {
      const grp = new THREE.Group();
      for (let i = 0; i < count; i++) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.58, 0.048, 18), mat);
        b.position.y = 0.024 + i * 0.032;
        b.castShadow = false;
        b.receiveShadow = true;
        grp.add(b);
      }
      return grp;
    }

    // 5. Ceramic Canisters, Glass Grain Jars, Linen Boxes & Wire Baskets on the 3 L-Shaped 4 cm Oak Shelves
    // Tier 1 (top surface Y = 1.54, clear of SE plumbing shaft X < 9.18 & West arm Z = 6.71..7.85)
    const cSpecsS1 = [
      [8.36, 0.052, 0.16, mats.ceramicWhite],
      [8.52, 0.046, 0.13, localMats.creamBobble],
      [8.68, 0.050, 0.18, mats.ceramicWhite],
      [8.86, 0.048, 0.15, localMats.darkGlass],
      [9.04, 0.052, 0.19, localMats.pantrySandLinen],
    ];
    for (const [cx, r, h, mat] of cSpecsS1) {
      const can = createCanister(r, h, mat, mats.naturalOak);
      can.position.set(cx, 1.54, z1 - 0.15);
      g.add(can);
    }

    const glassFills = [localMats.pastaAmber, localMats.grainOat, localMats.coffeeBean];
    for (let i = 0; i < 3; i++) {
      const jz = 6.86 + i * 0.22;
      const jar = createCanister(0.048, 0.20, mats.clearGlass, mats.naturalOak);
      jar.position.set(x0 + 0.15, 1.54, jz);
      g.add(jar);
      const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.14, 12), glassFills[i]);
      fill.position.set(x0 + 0.15, 1.54 + 0.075, jz);
      g.add(fill);
    }
    const stackW1 = createPlateStack(0.11, 5, mats.ceramicWhite);
    stackW1.position.set(x0 + 0.15, 1.54, 7.62);
    g.add(stackW1);

    // Tier 2 (top surface Y = 1.98)
    for (const bx of [8.38, 8.90]) {
      const wb = createWireBasket(0.32, 0.16, 0.23);
      wb.position.set(bx, 1.98, z1 - 0.15);
      g.add(wb);
    }
    const wBox2a = createLinenBox(0.22, 0.18, 0.28, localMats.pantryLinen);
    wBox2a.rotation.y = Math.PI / 2;
    wBox2a.position.set(x0 + 0.15, 1.98, 6.90);
    g.add(wBox2a);
    const wBowls2 = createBowlStack(0.085, 3, localMats.creamBobble);
    wBowls2.position.set(x0 + 0.15, 1.98, 7.28);
    g.add(wBowls2);
    const wBasket2 = createWireBasket(0.22, 0.15, 0.28);
    wBasket2.position.set(x0 + 0.15, 1.98, 7.62);
    g.add(wBasket2);

    // Tier 3 (top surface Y = 2.42)
    for (const [bx, mat] of [[8.36, localMats.pantryLinen], [8.90, localMats.pantrySandLinen]]) {
      const box = createLinenBox(0.36, 0.21, 0.24, mat);
      box.rotation.y = Math.PI;
      box.position.set(bx, 2.42, z1 - 0.15);
      g.add(box);
    }
    for (const [bz, mat] of [[6.94, localMats.pantrySandLinen], [7.46, localMats.pantryLinen]]) {
      const box = createLinenBox(0.36, 0.21, 0.23, mat);
      box.rotation.y = Math.PI / 2;
      box.position.set(x0 + 0.15, 2.42, bz);
      g.add(box);
    }

    // --- 4e. NORTH (Z=5.47..6.07) + WEST TALL RETURN (X=7.87..8.37, Z=6.07..6.71, 64 × 50 cm, flush 10 cm plinth!) ---
    // KEEPING USER'S PREFERRED OPEN ROBOT-VACUUM & DYSON NOOKS ON NORTH TALL WALL (NO DOORS!)
    {
      const nz0 = z0; // 5.47
      const nz1 = 6.07;
      const nDepth = nz1 - nz0; // 0.60 m
      const nCz = (nz0 + nz1) / 2; // 5.77
      const nwReturnZ1 = westRunZ0; // 6.71 (64 cm long West tall return: 6.07..6.71!)
      const nwReturnDepth = 0.50;   // 50 cm deep (X = 7.87..8.37, flush with West lower counter/drawers!)

      // Full-height greige back panels (North wall & NW West-return wall Z = 5.47..6.71)
      const nBack = makeBox(1.50, 2.80, 0.018, mats.greigeMdf, false, true);
      nBack.position.set((x0 + x1) / 2, 1.40, nz0 + 0.009);
      g.add(nBack);

      const nwBack = makeBox(0.018, 2.80, nwReturnZ1 - nz0, mats.greigeMdf, false, true);
      nwBack.position.set(x0 + 0.009, 1.40, (nz0 + nwReturnZ1) / 2);
      g.add(nwBack);

      // Vertical greige uprights dividing North wall:
      //  - NW corner + 64×50 cm West return (X = 7.87..8.25 / 8.37, Z = 5.47..6.71)
      //  - Center Robot Vacuum floor-flush cubby + 5 open shelves above (X = 8.25..8.85, Z = 5.47..6.07)
      //  - East-North tall open Dyson bay + flush 10 cm plinth + 2 upper shelves (X = 8.85..9.37, Z = 5.47..6.07)
      for (const ux of [8.25, 8.85, 9.358]) {
        const upright = makeBox(0.024, 2.80, nDepth, mats.greigeMdf, true, true);
        upright.position.set(ux, 1.40, nCz);
        g.add(upright);
      }

      // South end cheek of 64 × 50 cm West tall return cleanly separating tall storage from SW counter/shelves at Z = 6.71
      const nwEndCheek = makeBox(nwReturnDepth, 2.80, 0.024, mats.greigeMdf, true, true);
      nwEndCheek.position.set(x0 + nwReturnDepth / 2, 1.40, nwReturnZ1 - 0.012);
      g.add(nwEndCheek);

      // Top cap across North + 64 × 50 cm West tall return at Y = 2.788
      const nTop = makeBox(1.50, 0.024, nDepth, mats.greigeMdf, true, true);
      nTop.position.set((x0 + x1) / 2, 2.788, nCz);
      g.add(nTop);

      const nwTop = makeBox(nwReturnDepth, 0.024, nwReturnZ1 - nz1, mats.greigeMdf, true, true);
      nwTop.position.set(x0 + nwReturnDepth / 2, 2.788, (nz1 + nwReturnZ1) / 2);
      g.add(nwTop);

      // --- NW Corner & 64 × 50 cm West Tall Return Open Shelving with FLUSH 10 cm Plinth (Y = 0..0.10, NOT under Robot!) ---
      const nwPlinthN = makeBox(0.38, 0.10, nDepth, mats.greigeMdf, true, true);
      nwPlinthN.position.set(x0 + 0.19, 0.05, nCz);
      g.add(nwPlinthN);

      const nwPlinthW = makeBox(nwReturnDepth, 0.10, nwReturnZ1 - nz1, mats.greigeMdf, true, true);
      nwPlinthW.position.set(x0 + nwReturnDepth / 2, 0.05, (nz1 + nwReturnZ1) / 2);
      g.add(nwPlinthW);

      const openShelfYs = [0.10, 0.44, 0.90, 1.36, 1.82, 2.28];
      for (const sy of openShelfYs) {
        // NW corner North segment (X = 7.88..8.24, Z = 5.49..6.06)
        const shNW1 = makeBox(0.36, 0.024, 0.57, mats.greigeMdf, true, true);
        shNW1.position.set(8.06, sy, nz0 + 0.305);
        g.add(shNW1);
        // 64 × 50 cm West tall return shelves (X = 7.88..8.37, Z = 6.06..6.70)
        const shNW2 = makeBox(nwReturnDepth - 0.015, 0.024, nwReturnZ1 - nz1 - 0.015, mats.greigeMdf, true, true);
        shNW2.position.set(x0 + nwReturnDepth / 2 + 0.005, sy, (nz1 + nwReturnZ1) / 2 - 0.005);
        g.add(shNW2);
      }

      // Calm editorial items on NW & 64 × 50 cm West return shelves
      {
        const nwWire = createWireBasket(0.32, 0.16, 0.38);
        nwWire.position.set(x0 + 0.25, 0.452, 6.38);
        g.add(nwWire);

        const nwBowls = createBowlStack(0.095, 4, localMats.creamBobble);
        nwBowls.position.set(x0 + 0.25, 0.912, 6.38);
        g.add(nwBowls);

        const nwBox1 = createLinenBox(0.36, 0.19, 0.34, localMats.pantryLinen);
        nwBox1.rotation.y = Math.PI / 2;
        nwBox1.position.set(x0 + 0.25, 1.372, 6.38);
        g.add(nwBox1);

        const nwBox2 = createLinenBox(0.36, 0.19, 0.34, localMats.pantrySandLinen);
        nwBox2.rotation.y = Math.PI / 2;
        nwBox2.position.set(x0 + 0.25, 1.832, 6.38);
        g.add(nwBox2);
      }
      for (const sy of [0.452, 0.912, 1.372]) {
        const b1 = createBottle(0.036, 0.25, localMats.darkGlass, mats.naturalOak);
        b1.position.set(8.02, sy, 5.74);
        g.add(b1);
        const b2 = createBottle(0.032, 0.21, localMats.darkGlass, mats.brushedNickel);
        b2.position.set(8.11, sy, 5.82);
        g.add(b2);
      }

      // --- Center North Section (X = 8.25..8.85): Floor-Flush Open Robot Vacuum Cubby (Y=0..0.44) + 5 Open Shelves Above ---
      const midCx = 8.55;
      for (const sy of [0.44, 0.90, 1.36, 1.82, 2.28]) {
        const sh = makeBox(0.576, 0.024, nDepth - 0.02, mats.greigeMdf, true, true);
        sh.position.set(midCx, sy, nCz + 0.01);
        g.add(sh);
      }

      const wireMid1 = createWireBasket(0.44, 0.18, 0.34);
      wireMid1.position.set(midCx, 0.452, nCz + 0.02);
      g.add(wireMid1);

      const bowlMid = createBowlStack(0.095, 4, mats.ceramicWhite);
      bowlMid.position.set(8.42, 0.912, nCz + 0.02);
      g.add(bowlMid);
      const oil1 = createBottle(0.036, 0.26, localMats.darkGlass, mats.naturalOak);
      oil1.position.set(8.62, 0.912, nCz + 0.02);
      g.add(oil1);
      const oil2 = createBottle(0.032, 0.22, localMats.darkGlass, mats.brushedNickel);
      oil2.position.set(8.72, 0.912, nCz + 0.06);
      g.add(oil2);

      const midBox1 = createLinenBox(0.46, 0.21, 0.36, localMats.pantryLinen);
      midBox1.position.set(midCx, 1.372, nCz + 0.02);
      g.add(midBox1);

      const midBox2 = createLinenBox(0.44, 0.20, 0.34, localMats.pantrySandLinen);
      midBox2.position.set(midCx, 1.832, nCz + 0.02);
      g.add(midBox2);

      const midBox3 = createLinenBox(0.46, 0.22, 0.36, localMats.pantryLinen);
      midBox3.position.set(midCx, 2.292, nCz + 0.02);
      g.add(midBox3);

      // Floor-Flush Robot Vacuum Docking Cubby (X = 8.26..8.84, Y = 0..0.44, NO plinth!)
      {
        const dockTower = makeBox(0.26, 0.32, 0.14, mats.matteBlack, true, true);
        dockTower.position.set(midCx, 0.16, nz0 + 0.10);
        g.add(dockTower);

        const dockBase = makeBox(0.32, 0.018, 0.24, mats.matteBlack, false, true);
        dockBase.position.set(midCx, 0.009, nz0 + 0.19);
        g.add(dockBase);

        const robo = new THREE.Group();
        robo.position.set(midCx, 0.016, nz0 + 0.33);

        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.172, 0.075, 28), mats.matteBlack);
        body.position.y = 0.038;
        body.castShadow = true;
        body.receiveShadow = true;
        robo.add(body);

        const topAccent = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.004, 8, 28), mats.brushedNickel);
        topAccent.rotation.x = Math.PI / 2;
        topAccent.position.y = 0.076;
        robo.add(topAccent);

        const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.024, 18), mats.stainlessDark);
        lidar.position.set(0, 0.088, -0.02);
        robo.add(lidar);

        const ledDot = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.005, 10), localMats.ledAccent);
        ledDot.position.set(0, 0.078, 0.09);
        robo.add(ledDot);

        g.add(robo);
      }

      // --- East-North Open Tall Dyson Bay (X = 8.85..9.37, Z = 5.47..6.07, flush 10 cm plinth, 2 open shelves above) ---
      {
        const bayCx = 9.104;
        const bayW = 0.484;

        // Flush 10 cm greige plinth (Y = 0..0.10) matching tall-storage plinth line
        const dysonPlinth = makeBox(bayW, 0.10, nDepth, mats.greigeMdf, true, true);
        dysonPlinth.position.set(bayCx, 0.05, nCz);
        g.add(dysonPlinth);

        // 2 Upper shelves above Dyson bay at Y = 1.78 and Y = 2.25
        for (const sy of [1.78, 2.25]) {
          const sh = makeBox(bayW, 0.024, 0.56, mats.greigeMdf, true, true);
          sh.position.set(bayCx, sy, nz0 + 0.29);
          g.add(sh);
        }

        const topBox = createLinenBox(0.36, 0.22, 0.32, localMats.pantryLinen);
        topBox.position.set(bayCx, 1.792, nz0 + 0.30);
        g.add(topBox);
        const topBot1 = createBottle(0.038, 0.25, localMats.darkGlass, mats.naturalOak);
        topBot1.position.set(bayCx - 0.08, 2.262, nz0 + 0.28);
        g.add(topBot1);
        const topBot2 = createBottle(0.036, 0.23, mats.ceramicWhite, mats.brushedNickel);
        topBot2.position.set(bayCx + 0.08, 2.262, nz0 + 0.32);
        g.add(topBot2);

        const wallDock = makeBox(0.12, 0.24, 0.06, mats.matteBlack, true, true);
        wallDock.position.set(bayCx, 1.40, nz0 + 0.05);
        g.add(wallDock);

        // Dyson Cordless Stick Vacuum seated flush on 10 cm plinth (floorHead bottom = 0.100)
        const dyson = new THREE.Group();
        dyson.position.set(bayCx, 0.0775, nz0 + 0.17);

        const floorHead = makeBox(0.24, 0.055, 0.11, mats.stainlessDark, true, true);
        floorHead.position.set(0, 0.05, 0);
        dyson.add(floorHead);

        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12), localMats.dysonBlue);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(0, 0.045, 0.032);
        dyson.add(roller);

        const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.86, 14), localMats.dysonCopper);
        wand.position.set(0, 0.50, -0.01);
        wand.castShadow = false;
        dyson.add(wand);

        const dustBin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.22, 18), mats.clearGlass);
        dustBin.position.set(0, 1.04, -0.01);
        dyson.add(dustBin);

        const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 14), localMats.dysonCopper);
        shroud.position.set(0, 1.04, -0.01);
        dyson.add(shroud);

        const cyclone = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.14, 16), mats.brushedNickel);
        cyclone.position.set(0, 1.22, -0.01);
        cyclone.castShadow = false;
        dyson.add(cyclone);

        const filterCap = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.048, 0.075, 16), localMats.dysonBlue);
        filterCap.position.set(0, 1.325, -0.01);
        filterCap.castShadow = false;
        dyson.add(filterCap);

        const handle = makeBox(0.034, 0.14, 0.09, mats.matteBlack, false, true);
        handle.position.set(0, 1.28, -0.05);
        dyson.add(handle);

        const battery = makeBox(0.068, 0.05, 0.10, mats.matteBlack, false, true);
        battery.position.set(0, 1.38, -0.04);
        dyson.add(battery);

        const chargeLed = makeBox(0.008, 0.022, 0.008, localMats.ledAccent, false, false);
        chargeLed.position.set(0.045, 1.30, -0.08);
        dyson.add(chargeLed);

        g.add(dyson);
      }
    }

    return g;
  }

  root.add(buildSouthKitchenWall());
  root.add(buildTallApplianceWall());
  root.add(buildKitchenIsland());

  const pantryCustomGroup = buildPantry();
  pantryCustomGroup.name = 'PantryCustomGroup';
  root.add(pantryCustomGroup);
  root.pantryCustomGroup = pantryCustomGroup;
  root.userData.pantryCustomGroup = pantryCustomGroup;

  return root;
}

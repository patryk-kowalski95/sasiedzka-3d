import * as THREE from 'three';
import { LEVELS, HOUSE, ROOMS, EXTERIOR_OPENINGS, STAIRCASE } from '../data/blueprint.js';

// World-space UV scales calibrated to procedural texture repeat factors in materials.js
const FLOOR_UV_SCALE = {
  oakHerringbone: 1 / 1.72,
  tileKasbah: 1 / 2.4,
  terrazzoGround: 1 / 1.2,
  terrazzoKids: 1 / 1.2,
  terrazzoMaster: 1 / 1.5,
  tileTesseraeFloor: 1 / 1.68,
  outOfScopeFloor: 1,
};

const BRICK_UV_SCALE = 1 / 3.4;

// Undivided single-pane fixed picture windows (ext_f_e3 has vertical winchesterOak mullion per nowy4.jpg!)
const FIXED_PICTURE_WINDOWS = new Set(['ext_p_n2', 'ext_f_n2', 'ext_f_n3', 'ext_f_e1']);
// Kids' Bath South windows (ext_f_s2/s3: flush white reveal sill instead of protruding oak sill; ext_f_s5 uses Master Bath green MDF countertop)
const KIDS_BATH_WINDOWS = new Set(['ext_f_s2', 'ext_f_s3']);

/**
 * Remaps BoxGeometry UVs to consistent world-space coordinates so textures
 * never stretch across different room or wall segment dimensions.
 */
function applyWorldBoxUVs(geo, x0, y0, z0, w, h, d, scaleU, scaleV = scaleU) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const cx = x0 + w * 0.5;
  const cy = y0 + h * 0.5;
  const cz = z0 + d * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wy = cy + pos.getY(i);
    const wz = cz + pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (ny >= nx && ny >= nz) {
      uv.setXY(i, wx * scaleU, wz * scaleV);
    } else if (nx >= nz) {
      uv.setXY(i, wz * scaleU, wy * scaleV);
    } else {
      uv.setXY(i, wx * scaleU, wy * scaleV);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Creates a world-positioned box spanning [x0..x1], [y0..y1], [z0..z1].
 */
function makeBox(x0, x1, y0, y1, z0, z1, material, opts = {}) {
  const w = Math.max(0.001, x1 - x0);
  const h = Math.max(0.001, y1 - y0);
  const d = Math.max(0.001, z1 - z0);
  const geo = new THREE.BoxGeometry(w, h, d);
  if (opts.uvScale) {
    applyWorldBoxUVs(geo, x0, y0, z0, w, h, d, opts.uvScale, opts.uvScaleV ?? opts.uvScale);
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  if (opts.name) mesh.name = opts.name;
  return mesh;
}

function addCollider(colliders, minX, maxX, minZ, maxZ, yMin, yMax, floor) {
  if (maxX <= minX || maxZ <= minZ || yMax <= yMin) return;
  colliders.push({ minX, maxX, minZ, maxZ, yMin, yMax, floor });
}

/**
 * Builds a single-wall or partitioned wall segment with optional rectangular openings
 * along its horizontal axis (X or Z) and populates FPS colliders for solid portions.
 *
 * openings: [{ a0, a1, y0, y1, passable?: true }]
 */
function buildSegmentedWall({
  parent,
  colliders,
  axis,         // 'X' (runs along X, fixed Z) or 'Z' (runs along Z, fixed X)
  fixed0,
  fixed1,
  span0,
  span1,
  yBase,
  yTop,
  openings = [],
  material,
  uvScale = 0,
  floor = 'parter',
  namePrefix = 'wall',
}) {
  const sorted = [...openings].sort((a, b) => a.a0 - b.a0);
  let cursor = span0;

  const placeSegment = (a0, a1, yb, yt, isPassableHole = false, tag = '') => {
    if (a1 - a0 < 0.004 || yt - yb < 0.004) return;
    let mesh;
    if (axis === 'X') {
      mesh = makeBox(a0, a1, yb, yt, fixed0, fixed1, material, {
        uvScale,
        name: `${namePrefix}_${tag}`,
      });
      if (!isPassableHole) {
        addCollider(colliders, a0, a1, fixed0, fixed1, yb, yt, floor);
      }
    } else {
      mesh = makeBox(fixed0, fixed1, yb, yt, a0, a1, material, {
        uvScale,
        name: `${namePrefix}_${tag}`,
      });
      if (!isPassableHole) {
        addCollider(colliders, fixed0, fixed1, a0, a1, yb, yt, floor);
      }
    }
    parent.add(mesh);
  };

  for (let i = 0; i < sorted.length; i++) {
    const op = sorted[i];
    const oa0 = Math.max(span0, op.a0);
    const oa1 = Math.min(span1, op.a1);
    if (oa1 <= oa0) continue;

    // Solid pier before opening
    if (oa0 > cursor + 0.004) {
      placeSegment(cursor, oa0, yBase, yTop, false, `pier_${i}`);
    }

    // Spandrel below opening (e.g., hp=85 window or laundry chute cutout)
    if (op.y0 > yBase + 0.004) {
      placeSegment(oa0, oa1, yBase, op.y0, false, `spandrel_${i}`);
    }

    // Lintel above opening (does not block FPS walking beneath it if opening is tall)
    if (op.y1 < yTop - 0.004) {
      placeSegment(oa0, oa1, op.y1, yTop, true, `lintel_${i}`);
    }

    // Non-passable openings (closed windows, etc.) still block FPS movement
    if (!op.passable) {
      if (axis === 'X') {
        addCollider(colliders, oa0, oa1, fixed0, fixed1, yBase, yTop, floor);
      } else {
        addCollider(colliders, fixed0, fixed1, oa0, oa1, yBase, yTop, floor);
      }
    }

    cursor = Math.max(cursor, oa1);
  }

  // Final solid pier after last opening
  if (span1 > cursor + 0.004) {
    placeSegment(cursor, span1, yBase, yTop, false, 'pier_end');
  }
}

/**
 * Builds Winchester oak window frames, mullions (operable casements only), reflective
 * exterior glazing, properly oriented brushed-nickel handles, clean solid oak OOS doors, and sills.
 */
function buildStandardWindow({ parent, id = '', wall, a0, a1, y0, y1, mats, kind = 'window' }) {
  const winY0 = id === 'ext_f_s5' ? 4.02 : y0; // Master Bath ext_f_s5 sits cleanly atop 87 cm green MDF Geberit countertop (Y=4.02)
  const width = a1 - a0;
  const height = y1 - winY0;
  const frameT = 0.06;
  const frameD = 0.085;
  const isXWall = wall === 'N' || wall === 'S';
  const midFixed =
    wall === 'N' ? -0.22 :
    wall === 'S' ? HOUSE.D + 0.22 :
    wall === 'W' ? -0.22 :
    HOUSE.W + 0.22;

  const group = new THREE.Group();
  group.name = `win_${wall}_${a0.toFixed(2)}`;

  // Always sort dOff0/dOff1 so f0 < f1 on EVERY wall (fixes collapsed 1 mm sliver bug on S/E walls!)
  const addLocalBox = (la0, la1, ly0, ly1, dOff0, dOff1, mat, castShadow = true) => {
    const f0 = midFixed + Math.min(dOff0, dOff1);
    const f1 = midFixed + Math.max(dOff0, dOff1);
    const mesh = isXWall
      ? makeBox(Math.min(la0, la1), Math.max(la0, la1), Math.min(ly0, ly1), Math.max(ly0, ly1), f0, f1, mat, { castShadow, receiveShadow: castShadow })
      : makeBox(f0, f1, Math.min(ly0, ly1), Math.max(ly0, ly1), Math.min(la0, la1), Math.max(la0, la1), mat, { castShadow, receiveShadow: castShadow });
    group.add(mesh);
    return mesh;
  };

  const glassMat = mats.exteriorWindowGlass || mats.clearGlass;
  const isSolidDoor = kind === 'door' || kind === 'door-double';
  const isFixedPicture = FIXED_PICTURE_WINDOWS.has(id);
  const hasMullion = !isFixedPicture && !isSolidDoor && width >= 1.38;
  const inSign = (wall === 'N' || wall === 'W') ? 1 : -1;
  const outSign = -inSign;
  const frameMat = isSolidDoor ? mats.naturalOak : mats.winchesterOak;

  // Perimeter frame
  addLocalBox(a0, a1, y1 - frameT, y1, -frameD * 0.5, frameD * 0.5, frameMat); // top
  addLocalBox(a0, a1, winY0, winY0 + frameT, -frameD * 0.5, frameD * 0.5, frameMat); // bottom
  addLocalBox(a0, a0 + frameT, winY0 + frameT, y1 - frameT, -frameD * 0.5, frameD * 0.5, frameMat); // left
  addLocalBox(a1 - frameT, a1, winY0 + frameT, y1 - frameT, -frameD * 0.5, frameD * 0.5, frameMat); // right

  if (isSolidDoor) {
    // Clean smooth solid naturalOak exterior OOS door (ext_p_n1 double / ext_p_w3 side — zero harsh black bars!)
    addLocalBox(a0 + frameT, a1 - frameT, winY0 + 0.02, y1 - frameT, -0.032, 0.032, mats.naturalOak);
    if (kind === 'door-double') {
      const midA = (a0 + a1) * 0.5;
      addLocalBox(midA - 0.004, midA + 0.004, winY0 + 0.02, y1 - frameT, -0.034, 0.034, mats.winchesterOak);
    }
    const pullA = kind === 'door-double' ? (a0 + a1) * 0.5 + 0.12 : a1 - frameT - 0.12;
    addLocalBox(pullA - 0.010, pullA + 0.010, winY0 + 0.78, winY0 + 1.56, outSign * 0.034, outSign * 0.058, mats.brushedNickel);
    addLocalBox(pullA - 0.008, pullA + 0.008, winY0 + 0.86, winY0 + 0.88, outSign * 0.032, outSign * 0.054, mats.brushedNickel);
    addLocalBox(pullA - 0.008, pullA + 0.008, winY0 + 1.46, winY0 + 1.48, outSign * 0.032, outSign * 0.054, mats.brushedNickel);
  } else if (hasMullion) {
    const midA = (a0 + a1) * 0.5;
    addLocalBox(midA - 0.032, midA + 0.032, winY0 + frameT, y1 - frameT, -frameD * 0.45, frameD * 0.45, mats.winchesterOak);
    addLocalBox(a0 + frameT, midA - 0.032, winY0 + frameT, y1 - frameT, -0.008, 0.008, glassMat, false);
    addLocalBox(midA + 0.032, a1 - frameT, winY0 + frameT, y1 - frameT, -0.008, 0.008, glassMat, false);
  } else {
    // Single-pane fixed picture window or single casement
    addLocalBox(a0 + frameT, a1 - frameT, winY0 + frameT, y1 - frameT, -0.008, 0.008, glassMat, false);
  }

  // Slim brushed-nickel interior handle on operable casements & solid doors ONLY (zero handles on fixed picture windows!)
  if (!isFixedPicture) {
    const handleY = Math.min(winY0 + height * 0.48, winY0 + 1.15);
    const handleA = (hasMullion || kind === 'door-double') ? (a0 + a1) * 0.5 - 0.018 : a1 - frameT * 0.5;
    const dBase = frameD * 0.5;
    // Vertical oval rosette base plate
    addLocalBox(handleA - 0.013, handleA + 0.013, handleY - 0.032, handleY + 0.032, inSign * dBase, inSign * (dBase + 0.010), mats.brushedNickel);
    // Horizontal standoff stem
    addLocalBox(handleA - 0.007, handleA + 0.007, handleY - 0.007, handleY + 0.007, inSign * (dBase + 0.010), inSign * (dBase + 0.032), mats.brushedNickel);
    // Downward slim L-lever
    addLocalBox(handleA - 0.007, handleA + 0.007, handleY - 0.115, handleY + 0.008, inSign * (dBase + 0.024), inSign * (dBase + 0.038), mats.brushedNickel);
  }

  // Exterior light-grey metal drip sill & interior sill for hp=85 elevated windows
  const extEdge =
    wall === 'N' ? -HOUSE.EXT_WALL :
    wall === 'S' ? HOUSE.D + HOUSE.EXT_WALL :
    wall === 'W' ? -HOUSE.EXT_WALL :
    HOUSE.W + HOUSE.EXT_WALL;
  const intEdge =
    wall === 'N' ? 0 :
    wall === 'S' ? HOUSE.D :
    wall === 'W' ? 0 :
    HOUSE.W;

  if (y0 > LEVELS.PARTER_FFL + 0.1 && Math.abs(y0 - LEVELS.PIETRO_FFL) > 0.1) {
    // Elevated window sill (hp=85) — light-grey sheet metal exterior sill per Modern Barn specs
    const extSill0 = Math.min(midFixed, extEdge + outSign * 0.03);
    const extSill1 = Math.max(midFixed, extEdge + outSign * 0.03);
    const sillExt = isXWall
      ? makeBox(a0 - 0.01, a1 + 0.01, y0 - 0.025, winY0 + 0.005, extSill0, extSill1, mats.exteriorPlaster)
      : makeBox(extSill0, extSill1, y0 - 0.025, winY0 + 0.005, a0 - 0.01, a1 + 0.01, mats.exteriorPlaster);
    group.add(sillExt);

    // Master Bath ext_f_s5: NO separate interior sill (green MDF Geberit countertop slides directly under frame at Y=4.02 into reveal Z=8.15..8.37)
    if (id !== 'ext_f_s5') {
      // Kids' Bath South windows (ext_f_s2, ext_f_s3): flush white reveal sill; ext_f_s6 trimmed cleanly between partition 11.112 & headboard 11.995
      const isKidsBath = KIDS_BATH_WINDOWS.has(id);
      const intSillPad = isKidsBath ? 0.0 : 0.03;
      const intSill0 = Math.min(midFixed, intEdge + inSign * intSillPad);
      const intSill1 = Math.max(midFixed, intEdge + inSign * intSillPad);
      const intSillMat = isKidsBath ? mats.terrazzoKids : mats.naturalOak;
      const intSillThick = isKidsBath ? 0.018 : 0.030;
      const sA0 = id === 'ext_f_s6' ? 11.112 : a0 - (isKidsBath ? 0 : 0.01);
      const sA1 = id === 'ext_f_s6' ? 11.995 : a1 + (isKidsBath ? 0 : 0.01);
      const sillInt = isXWall
        ? makeBox(sA0, sA1, winY0 - intSillThick, winY0 + 0.004, intSill0, intSill1, intSillMat)
        : makeBox(intSill0, intSill1, winY0 - intSillThick, winY0 + 0.004, a0 - 0.01, a1 + 0.01, intSillMat);
      group.add(sillInt);
    }
  } else {
    // Floor-level threshold plate
    const thr0 = Math.min(midFixed - 0.05, extEdge);
    const thr1 = Math.max(midFixed + 0.05, extEdge);
    const thr = isXWall
      ? makeBox(a0, a1, y0 - 0.005, y0 + 0.015, thr0, thr1, mats.stainlessDark)
      : makeBox(thr0, thr1, y0 - 0.005, y0 + 0.015, a0, a1, mats.stainlessDark);
    group.add(thr);
  }

  parent.add(group);
}

/**
 * Builds interactive single ('door', e.g. Kotłownia ext_p_w3 — solid naturalOak) or
 * glazed double balcony doors ('door-double', e.g. Warsztat / Hobby Room ext_p_n1 — winchesterOak
 * sash frames + large exteriorWindowGlass panes) with outward-swinging pivots, hardware, and thresholds.
 */
function buildExteriorUtilityDoor({ parent, opening, mats, interactives }) {
  const { id, wall, a0, a1, y0, y1, kind } = opening;
  const isGlazedBalcony = kind === 'door-double';
  const isXWall = wall === 'N' || wall === 'S';
  const midFixed =
    wall === 'N' ? -0.22 :
    wall === 'S' ? HOUSE.D + 0.22 :
    wall === 'W' ? -0.22 :
    HOUSE.W + 0.22;
  const inSign = (wall === 'N' || wall === 'W') ? 1 : -1;
  const outSign = -inSign;

  const frameT = 0.06;
  const frameD = 0.085;
  const leafT = 0.064;
  const clearBottom = 0.018;
  const leafH = (y1 - y0) - frameT - clearBottom;
  const extEdge =
    wall === 'N' ? -HOUSE.EXT_WALL :
    wall === 'S' ? HOUSE.D + HOUSE.EXT_WALL :
    wall === 'W' ? -HOUSE.EXT_WALL :
    HOUSE.W + HOUSE.EXT_WALL;

  const group = new THREE.Group();
  group.name = `ext_door_${id}`;

  const addLocalBox = (la0, la1, ly0, ly1, dOff0, dOff1, mat, castShadow = true) => {
    const f0 = midFixed + Math.min(dOff0, dOff1);
    const f1 = midFixed + Math.max(dOff0, dOff1);
    const mesh = isXWall
      ? makeBox(Math.min(la0, la1), Math.max(la0, la1), Math.min(ly0, ly1), Math.max(ly0, ly1), f0, f1, mat, { castShadow, receiveShadow: castShadow })
      : makeBox(f0, f1, Math.min(ly0, ly1), Math.max(ly0, ly1), Math.min(la0, la1), Math.max(la0, la1), mat, { castShadow, receiveShadow: castShadow });
    group.add(mesh);
    return mesh;
  };

  // Perimeter oak frame (winchesterOak for glazed balcony doors, naturalOak for Kotłownia utility door)
  const frameMat = isGlazedBalcony ? mats.winchesterOak : mats.naturalOak;
  addLocalBox(a0, a1, y1 - frameT, y1, -frameD * 0.5, frameD * 0.5, frameMat);
  addLocalBox(a0, a0 + frameT, y0, y1 - frameT, -frameD * 0.5, frameD * 0.5, frameMat);
  addLocalBox(a1 - frameT, a1, y0, y1 - frameT, -frameD * 0.5, frameD * 0.5, frameMat);

  // Flush dark-stainless threshold plate
  const thr0 = Math.min(midFixed - 0.05, extEdge);
  const thr1 = Math.max(midFixed + 0.05, extEdge);
  group.add(isXWall
    ? makeBox(a0, a1, y0 - 0.005, y0 + 0.015, thr0, thr1, mats.stainlessDark)
    : makeBox(thr0, thr1, y0 - 0.005, y0 + 0.015, a0, a1, mats.stainlessDark));

  // Helper to construct one outward-swinging leaf (glazed balcony sash OR solid oak leaf)
  const addSwingLeaf = ({ openId, label, hingeA, dirA, leafW, openVal }) => {
    const pivot = new THREE.Group();
    pivot.name = `door_pivot_${openId}`;
    const hingePerp = midFixed + outSign * (leafT * 0.5);
    if (isXWall) {
      pivot.position.set(hingeA, y0 + clearBottom, hingePerp);
    } else {
      pivot.position.set(hingePerp, y0 + clearBottom, hingeA);
    }

    const aMin = dirA > 0 ? 0 : -leafW;
    const aMax = dirA > 0 ? leafW : 0;
    const pMin = inSign > 0 ? 0 : -leafT;
    const pMax = inSign > 0 ? leafT : 0;
    const pMid = (pMin + pMax) * 0.5;

    const addLeafBox = (la0, la1, ly0, ly1, lp0, lp1, mat, castShadow = true) => {
      const m = isXWall
        ? makeBox(Math.min(la0, la1), Math.max(la0, la1), Math.min(ly0, ly1), Math.max(ly0, ly1), Math.min(lp0, lp1), Math.max(lp0, lp1), mat, { castShadow, receiveShadow: castShadow })
        : makeBox(Math.min(lp0, lp1), Math.max(lp0, lp1), Math.min(ly0, ly1), Math.max(ly0, ly1), Math.min(la0, la1), Math.max(la0, la1), mat, { castShadow, receiveShadow: castShadow });
      pivot.add(m);
    };

    const inFace = inSign * leafT;

    if (isGlazedBalcony) {
      // Glazed balcony door sash: 7.5 cm winchesterOak stiles & top rail + 9.5 cm bottom kick rail + full glass pane
      const st = 0.075;
      const botRail = 0.095;
      addLeafBox(aMin, aMax, leafH - st, leafH, pMin, pMax, mats.winchesterOak);         // top rail
      addLeafBox(aMin, aMax, 0, botRail, pMin, pMax, mats.winchesterOak);                // bottom rail
      addLeafBox(aMin, aMin + st, botRail, leafH - st, pMin, pMax, mats.winchesterOak);  // left stile
      addLeafBox(aMax - st, aMax, botRail, leafH - st, pMin, pMax, mats.winchesterOak);  // right stile
      // Large double-glazed patio pane matching Modern Barn windows & East HST slider
      const glassMat = mats.exteriorWindowGlass || mats.clearGlass;
      addLeafBox(aMin + st, aMax - st, botRail, leafH - st, pMid - 0.008, pMid + 0.008, glassMat, false);

      // Exterior slim balcony grab handle on meeting lock stile
      const pullA = dirA * (leafW - st * 0.5);
      addLeafBox(pullA - 0.008, pullA + 0.008, 0.94, 1.12, outSign * 0.016, outSign * 0.028, mats.brushedNickel, false);
      addLeafBox(pullA - 0.006, pullA + 0.006, 0.95, 0.965, 0, outSign * 0.020, mats.brushedNickel, false);
      addLeafBox(pullA - 0.006, pullA + 0.006, 1.105, 1.12, 0, outSign * 0.020, mats.brushedNickel, false);

      // Interior slim brushed-nickel balcony lever on meeting lock stile
      const hA = dirA * (leafW - st * 0.5);
      const hY = 1.04;
      addLeafBox(hA - 0.014, hA + 0.014, hY - 0.034, hY + 0.034, inFace, inFace + inSign * 0.010, mats.brushedNickel, false);
      addLeafBox(hA - 0.007, hA + 0.007, hY - 0.007, hY + 0.007, inFace + inSign * 0.010, inFace + inSign * 0.034, mats.brushedNickel, false);
      addLeafBox(hA - 0.007, hA + 0.007, hY - 0.120, hY + 0.008, inFace + inSign * 0.026, inFace + inSign * 0.040, mats.brushedNickel, false);
    } else {
      // Solid natural-oak exterior door leaf (Kotłownia ext_p_w3)
      addLeafBox(aMin, aMax, 0, leafH, pMin, pMax, mats.naturalOak);

      // Exterior brushed-nickel pull bar (on outer face at p = 0 going toward outSign)
      const pullA = dirA * (leafW - 0.12);
      addLeafBox(pullA - 0.010, pullA + 0.010, 0.76, 1.54, outSign * 0.004, outSign * 0.036, mats.brushedNickel);
      addLeafBox(pullA - 0.008, pullA + 0.008, 0.84, 0.86, 0, outSign * 0.032, mats.brushedNickel, false);
      addLeafBox(pullA - 0.008, pullA + 0.008, 1.44, 1.46, 0, outSign * 0.032, mats.brushedNickel, false);

      // Interior brushed-nickel rosette + cylindrical lever (on inner face at p = inSign * leafT)
      const hA = dirA * (leafW - 0.09);
      const hY = 1.03;
      addLeafBox(hA - 0.024, hA + 0.024, hY - 0.024, hY + 0.024, inFace, inFace + inSign * 0.008, mats.brushedNickel, false);
      addLeafBox(hA - 0.008, hA + 0.008, hY - 0.008, hY + 0.008, inFace + inSign * 0.008, inFace + inSign * 0.042, mats.brushedNickel, false);
      const leverA0 = hA;
      const leverA1 = hA - dirA * 0.12;
      addLeafBox(leverA0, leverA1, hY - 0.008, hY + 0.008, inFace + inSign * 0.034, inFace + inSign * 0.050, mats.brushedNickel, false);
    }

    // Exterior barrel hinges
    for (const hy of [0.34, leafH - 0.34]) {
      addLeafBox(-0.009, 0.009, hy - 0.045, hy + 0.045, outSign * 0.014, 0.002, mats.brushedNickel, false);
    }

    group.add(pivot);
    interactives.registerOpenable({
      id: openId,
      label,
      type: 'hingeY',
      object: pivot,
      closedVal: 0,
      openVal,
    });
  };

  if (kind === 'door-double') {
    const clearW = (a1 - a0) - frameT * 2;
    const leafW = clearW * 0.5 - 0.004;
    const baseId = id === 'ext_p_n1' ? 'door_ext_warsztat' : `door_${id}`;
    const baseLabel = id === 'ext_p_n1' ? 'Drzwi balkonowe Warsztat' : 'Drzwi balkonowe';
    // Outward swing for North wall (-Z): left leaf (+X) -> +0.48*PI, right leaf (-X) -> -0.48*PI
    const signL = isXWall ? (outSign < 0 ? 1 : -1) : (outSign < 0 ? -1 : 1);
    addSwingLeaf({
      openId: `${baseId}_l`,
      label: `${baseLabel} L`,
      hingeA: a0 + frameT,
      dirA: 1,
      leafW,
      openVal: signL * Math.PI * 0.48,
    });
    addSwingLeaf({
      openId: `${baseId}_r`,
      label: `${baseLabel} P`,
      hingeA: a1 - frameT,
      dirA: -1,
      leafW,
      openVal: -signL * Math.PI * 0.48,
    });
  } else {
    const leafW = (a1 - a0) - frameT * 2;
    const openId = id === 'ext_p_w3' ? 'door_ext_kotlownia' : `door_${id}`;
    const label = id === 'ext_p_w3' ? 'Drzwi Kotłownia (zewnętrzne)' : 'Drzwi boczne';
    // West wall ext_p_w3: hinge North (a0+frameT, dirA=+1 along +Z), swings outward West (-X) -> openVal = -0.48*PI
    const signSingle = isXWall ? (outSign < 0 ? 1 : -1) : (outSign < 0 ? -1 : 1);
    addSwingLeaf({
      openId,
      label,
      hingeA: a0 + frameT,
      dirA: 1,
      leafW,
      openVal: signSingle * Math.PI * 0.48,
    });
  }

  parent.add(group);
}

/**
 * Interactive 400×250 East HST Patio Slider (ext_p_e1, Z=3.55..7.55).
 * Fixed South leaf + clickable sliding North leaf (slideZ).
 */
function buildHstPatioSlider({ parent, opening, mats, interactives }) {
  const { id, a0, a1, y0, y1, label } = opening;
  const midZ = (a0 + a1) * 0.5;
  const xBase = HOUSE.W + 0.22;
  const group = new THREE.Group();
  group.name = 'hst_patio_slider';

  // Outer perimeter frame & recessed floor track
  group.add(makeBox(xBase - 0.09, xBase + 0.09, y1 - 0.07, y1, a0, a1, mats.winchesterOak));
  group.add(makeBox(xBase - 0.09, xBase + 0.09, y0, y1, a0, a0 + 0.06, mats.winchesterOak));
  group.add(makeBox(xBase - 0.09, xBase + 0.09, y0, y1, a1 - 0.06, a1, mats.winchesterOak));
  group.add(makeBox(xBase - 0.11, xBase + 0.11, y0, y0 + 0.025, a0, a1, mats.stainlessDark));

  const buildSash = (zStart, zEnd, xCenter, addHandle) => {
    const sash = new THREE.Group();
    const st = 0.075;
    const sd = 0.065;
    // Frame rails & stiles
    sash.add(makeBox(xCenter - sd * 0.5, xCenter + sd * 0.5, y1 - 0.07 - st, y1 - 0.07, zStart, zEnd, mats.winchesterOak));
    sash.add(makeBox(xCenter - sd * 0.5, xCenter + sd * 0.5, y0 + 0.025, y0 + 0.025 + st, zStart, zEnd, mats.winchesterOak));
    sash.add(makeBox(xCenter - sd * 0.5, xCenter + sd * 0.5, y0 + 0.025 + st, y1 - 0.07 - st, zStart, zStart + st, mats.winchesterOak));
    sash.add(makeBox(xCenter - sd * 0.5, xCenter + sd * 0.5, y0 + 0.025 + st, y1 - 0.07 - st, zEnd - st, zEnd, mats.winchesterOak));
    // Reflective exterior glazing
    sash.add(makeBox(
      xCenter - 0.01, xCenter + 0.01,
      y0 + 0.025 + st, y1 - 0.07 - st,
      zStart + st, zEnd - st,
      mats.exteriorWindowGlass || mats.clearGlass,
      { castShadow: false, receiveShadow: false }
    ));

    if (addHandle) {
      // Sculpted brushed-nickel HST lift-slide lever (vertical escutcheon + standoff neck + cylindrical lever)
      const hz = zStart + st * 0.55;
      const inFace = xCenter - sd * 0.5;
      const outFace = xCenter + sd * 0.5;
      // Interior escutcheon plate
      sash.add(makeBox(inFace - 0.008, inFace, y0 + 0.96, y0 + 1.20, hz - 0.016, hz + 0.016, mats.brushedNickel));
      // Standoff neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.036, 12), mats.brushedNickel);
      neck.rotation.z = Math.PI / 2;
      neck.position.set(inFace - 0.024, y0 + 1.15, hz);
      // Vertical sculpted cylindrical lift-slide lever extending down
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, 0.22, 12), mats.brushedNickel);
      lever.position.set(inFace - 0.040, y0 + 1.05, hz);
      const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), mats.brushedNickel);
      capTop.position.set(inFace - 0.040, y0 + 1.16, hz);
      const capBot = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 8), mats.brushedNickel);
      capBot.position.set(inFace - 0.040, y0 + 0.94, hz);
      sash.add(neck, lever, capTop, capBot);
      // Slim exterior recessed pull shell
      sash.add(makeBox(outFace, outFace + 0.012, y0 + 0.99, y0 + 1.17, hz - 0.014, hz + 0.014, mats.brushedNickel));
    }
    return sash;
  };

  // Fixed South leaf (outer track)
  const fixedSouth = buildSash(midZ - 0.03, a1 - 0.05, xBase + 0.045, false);
  group.add(fixedSouth);

  // Interactive sliding North leaf (inner track)
  const slidingNorth = buildSash(a0 + 0.05, midZ + 0.04, xBase - 0.045, true);
  slidingNorth.name = 'hst_sliding_leaf';
  group.add(slidingNorth);

  interactives.registerOpenable({
    id,
    label: label || 'Okno HST Taras (przesuwne)',
    type: 'slideZ',
    object: slidingNorth,
    closedVal: 0,
    openVal: 1.85,
  });

  parent.add(group);
}

/**
 * Interactive Front Entry Door (ext_p_s3, South X=5.55..7.50).
 * Left glass sidelight + clickable swinging oak entrance door (hingeY).
 */
function buildFrontEntryDoor({ parent, opening, mats, interactives }) {
  const { id, a0, a1, y0, y1, label } = opening;
  const splitX = a0 + 0.88; // 88 cm glass sidelight on West, 107 cm oak door on East
  const zMid = HOUSE.D + 0.20;
  const group = new THREE.Group();
  group.name = 'front_entry_door_assembly';

  // Outer Winchester oak frame & mullion between sidelight and door
  group.add(makeBox(a0, a1, y1 - 0.07, y1, zMid - 0.06, zMid + 0.06, mats.winchesterOak));
  group.add(makeBox(a0, a0 + 0.06, y0, y1, zMid - 0.06, zMid + 0.06, mats.winchesterOak));
  group.add(makeBox(a1 - 0.06, a1, y0, y1, zMid - 0.06, zMid + 0.06, mats.winchesterOak));
  group.add(makeBox(splitX - 0.035, splitX + 0.035, y0, y1 - 0.07, zMid - 0.06, zMid + 0.06, mats.winchesterOak));
  // Aluminum threshold
  group.add(makeBox(a0, a1, y0, y0 + 0.02, zMid - 0.08, zMid + 0.08, mats.stainlessDark));

  // Left glass sidelight (West)
  group.add(makeBox(a0 + 0.06, splitX - 0.035, y0 + 0.02, y0 + 0.08, zMid - 0.05, zMid + 0.05, mats.winchesterOak));
  group.add(makeBox(
    a0 + 0.06, splitX - 0.035,
    y0 + 0.08, y1 - 0.07,
    zMid - 0.01, zMid + 0.01,
    mats.exteriorWindowGlass || mats.clearGlass,
    { castShadow: false, receiveShadow: false }
  ));

  // Right swinging oak entrance door (hinged on East jamb, swings OUTWARD to the South per architect drawings)
  const hingeX = a1 - 0.065;
  const hingeZ = zMid - 0.04;
  const leafW = hingeX - (splitX + 0.04);
  const leafH = y1 - 0.075 - (y0 + 0.02);
  const leafT = 0.068;

  const pivot = new THREE.Group();
  pivot.position.set(hingeX, y0 + 0.02, hingeZ);
  pivot.name = 'front_entry_door_pivot';

  // Multi-material oak door slab: naturalOak on -Z interior (Wiatrołap), winchesterOak on +Z exterior
  const entrySlabMats = [
    mats.winchesterOak, mats.winchesterOak,
    mats.winchesterOak, mats.winchesterOak,
    mats.winchesterOak, mats.naturalOak,
  ];
  const slab = makeBox(-leafW, 0, 0, leafH, 0, leafT, entrySlabMats);
  pivot.add(slab);

  // Architectural horizontal groove accent strips on exterior (+Z) face only
  for (let i = 1; i <= 4; i++) {
    const gy = (leafH / 5) * i;
    pivot.add(makeBox(-leafW + 0.04, -0.04, gy - 0.008, gy + 0.008, leafT - 0.002, leafT + 0.006, mats.darkOak));
  }

  // Two brushed-nickel barrel hinges on East interior hinge edge (per WIATROLAP_1.jpg)
  const hingeGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.095, 12);
  for (const hy of [0.34, leafH - 0.34]) {
    const barrel = new THREE.Mesh(hingeGeo, mats.brushedNickel);
    barrel.position.set(-0.008, hy, -0.008);
    pivot.add(barrel);
  }

  // Tall matte-black exterior pull bar & interior brushed-nickel round rosette + slim cylindrical lever
  const pullX = -leafW + 0.14;
  pivot.add(makeBox(pullX - 0.015, pullX + 0.015, 0.55, 1.95, leafT + 0.035, leafT + 0.06, mats.matteBlack));
  pivot.add(makeBox(pullX - 0.012, pullX + 0.012, 0.65, 0.68, leafT, leafT + 0.04, mats.matteBlack));
  pivot.add(makeBox(pullX - 0.012, pullX + 0.012, 1.82, 1.85, leafT, leafT + 0.04, mats.matteBlack));

  // Interior brushed-nickel round rosette (Ø52 mm) + stem + slim cylindrical lever
  const intRos = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 20), mats.brushedNickel);
  intRos.rotation.x = Math.PI / 2;
  intRos.position.set(pullX, 1.03, -0.004);
  const intStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.042, 12), mats.brushedNickel);
  intStem.rotation.x = Math.PI / 2;
  intStem.position.set(pullX, 1.03, -0.024);
  const intLever = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.12, 12), mats.brushedNickel);
  intLever.rotation.z = Math.PI / 2;
  intLever.position.set(pullX + 0.055, 1.03, -0.045);
  pivot.add(intRos, intStem, intLever);

  group.add(pivot);

  interactives.registerOpenable({
    id,
    label: label || 'Drzwi wejściowe',
    type: 'hingeY',
    object: pivot,
    closedVal: 0,
    openVal: Math.PI * 0.48, // Swings OUTWARD (South, under the carport roof) per PEES.STUDIO sheets 01/03/05/07
  });

  parent.add(group);
}

/**
 * Helper to build a framed swinging interior door registered as interactive.
 */
function buildSwingInteriorDoor({
  parent,
  interactives,
  id,
  label,
  axis,        // 'X' (wall runs along X) or 'Z' (wall runs along Z)
  wall0,
  wall1,
  open0,
  open1,
  yBase,
  height = 2.10,
  hingeAtEnd = false, // false -> hinge at open0, true -> hinge at open1
  swingDir = -1,      // -1 -> swings toward negative perpendicular axis (N or W), +1 -> (S or E)
  leafMat,
  frameMat,
  handleMat,
  secretFlush = false,
  backMat = null,
}) {
  const group = new THREE.Group();
  group.name = `door_assembly_${id}`;
  const frameT = 0.04;
  const leafT = 0.044;
  const span = open1 - open0;
  const leafW = span - (secretFlush ? 0.012 : frameT * 2);
  const leafH = height - (secretFlush ? 0.01 : frameT + 0.006);

  // Door frame/jamb + proud 7 cm x 1.4 cm white architrave casings (PORTA GRANDE A.0) or 4 mm dark shadow-gap (secretFlush)
  if (!secretFlush) {
    const fPad = 0.008;
    const archW = 0.070; // 7 cm opaska width
    const archD = 0.014; // 1.4 cm proud of wall face
    const archOut = archW - frameT; // 3.0 cm beyond rough opening
    if (axis === 'X') {
      // Inner jamb lining
      group.add(makeBox(open0, open0 + frameT, yBase, yBase + height, wall0 - fPad, wall1 + fPad, frameMat));
      group.add(makeBox(open1 - frameT, open1, yBase, yBase + height, wall0 - fPad, wall1 + fPad, frameMat));
      group.add(makeBox(open0 + frameT, open1 - frameT, yBase + height - frameT, yBase + height, wall0 - fPad, wall1 + fPad, frameMat));
      // Proud 7 cm white architraves on BOTH wall faces
      for (const [z0c, z1c] of [[wall0 - archD, wall0], [wall1, wall1 + archD]]) {
        group.add(makeBox(open0 - archOut, open0 + frameT, yBase, yBase + height, z0c, z1c, frameMat));
        group.add(makeBox(open1 - frameT, open1 + archOut, yBase, yBase + height, z0c, z1c, frameMat));
        group.add(makeBox(open0 - archOut, open1 + archOut, yBase + height - frameT, yBase + height + archOut, z0c, z1c, frameMat));
      }
    } else {
      group.add(makeBox(wall0 - fPad, wall1 + fPad, yBase, yBase + height, open0, open0 + frameT, frameMat));
      group.add(makeBox(wall0 - fPad, wall1 + fPad, yBase, yBase + height, open1 - frameT, open1, frameMat));
      group.add(makeBox(wall0 - fPad, wall1 + fPad, yBase + height - frameT, yBase + height, open0 + frameT, open1 - frameT, frameMat));
      for (const [x0c, x1c] of [[wall0 - archD, wall0], [wall1, wall1 + archD]]) {
        group.add(makeBox(x0c, x1c, yBase, yBase + height, open0 - archOut, open0 + frameT, frameMat));
        group.add(makeBox(x0c, x1c, yBase, yBase + height, open1 - frameT, open1 + archOut, frameMat));
        group.add(makeBox(x0c, x1c, yBase + height - frameT, yBase + height + archOut, open0 - archOut, open1 + archOut, frameMat));
      }
    }
  } else {
    // Secret flush door (door_laz_master): crisp 4 mm dark recessed perimeter shadow-gap frame on top & vertical sides
    const gapT = 0.004;
    const shadowMat = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.88, metalness: 0.05 });
    if (axis === 'Z') {
      group.add(makeBox(wall0 - 0.002, wall1 + 0.002, yBase + height - gapT, yBase + height, open0, open1, shadowMat, { castShadow: false }));
      group.add(makeBox(wall0 - 0.002, wall1 + 0.002, yBase, yBase + height - gapT, open0, open0 + gapT, shadowMat, { castShadow: false }));
      group.add(makeBox(wall0 - 0.002, wall1 + 0.002, yBase, yBase + height - gapT, open1 - gapT, open1, shadowMat, { castShadow: false }));
    } else {
      group.add(makeBox(open0, open1, yBase + height - gapT, yBase + height, wall0 - 0.002, wall1 + 0.002, shadowMat, { castShadow: false }));
      group.add(makeBox(open0, open0 + gapT, yBase, yBase + height - gapT, wall0 - 0.002, wall1 + 0.002, shadowMat, { castShadow: false }));
      group.add(makeBox(open1 - gapT, open1, yBase, yBase + height - gapT, wall0 - 0.002, wall1 + 0.002, shadowMat, { castShadow: false }));
    }
  }

  // Hinge placement on the side the door swings toward
  const hingePerp = swingDir < 0 ? wall0 + 0.015 : wall1 - 0.015;
  const hingeAxis = hingeAtEnd
    ? open1 - (secretFlush ? 0.006 : frameT)
    : open0 + (secretFlush ? 0.006 : frameT);

  const pivot = new THREE.Group();
  if (axis === 'X') {
    pivot.position.set(hingeAxis, yBase + 0.005, hingePerp);
  } else {
    pivot.position.set(hingePerp, yBase + 0.005, hingeAxis);
  }
  pivot.name = `door_pivot_${id}`;

  // Leaf local extent along wall axis
  const dirSign = hingeAtEnd ? -1 : 1;
  const perp0 = swingDir < 0 ? 0 : -leafT;
  const perp1 = swingDir < 0 ? leafT : 0;

  // Helper to mount Ø52 mm round rosette (optional) + slim cylindrical brushed-nickel lever (r=0.0085, L=0.12 m)
  const addCylLever = (hCoord, perpFace, outDir, withRosette) => {
    const leverDir = -dirSign;
    const hY = 1.03;
    const stemLen = 0.042;
    const leverLen = 0.120;
    const stemGeo = new THREE.CylinderGeometry(0.0085, 0.0085, stemLen, 10);
    const leverGeo = new THREE.CylinderGeometry(0.0085, 0.0085, leverLen, 12);
    const rosGeo = withRosette ? new THREE.CylinderGeometry(0.026, 0.026, 0.008, 18) : null;

    if (axis === 'X') {
      stemGeo.rotateX(Math.PI / 2);
      leverGeo.rotateZ(Math.PI / 2);
      const stem = new THREE.Mesh(stemGeo, handleMat);
      stem.position.set(hCoord, hY, perpFace + outDir * (stemLen * 0.5));
      const lever = new THREE.Mesh(leverGeo, handleMat);
      lever.position.set(hCoord + leverDir * (leverLen * 0.45), hY, perpFace + outDir * stemLen);
      pivot.add(stem, lever);
      if (rosGeo) {
        rosGeo.rotateX(Math.PI / 2);
        const ros = new THREE.Mesh(rosGeo, handleMat);
        ros.position.set(hCoord, hY, perpFace + outDir * 0.004);
        pivot.add(ros);
      }
    } else {
      stemGeo.rotateZ(Math.PI / 2);
      leverGeo.rotateX(Math.PI / 2);
      const stem = new THREE.Mesh(stemGeo, handleMat);
      stem.position.set(perpFace + outDir * (stemLen * 0.5), hY, hCoord);
      const lever = new THREE.Mesh(leverGeo, handleMat);
      lever.position.set(perpFace + outDir * stemLen, hY, hCoord + leverDir * (leverLen * 0.45));
      pivot.add(stem, lever);
      if (rosGeo) {
        rosGeo.rotateZ(Math.PI / 2);
        const ros = new THREE.Mesh(rosGeo, handleMat);
        ros.position.set(perpFace + outDir * 0.004, hY, hCoord);
        pivot.add(ros);
      }
    }
  };

  if (axis === 'X') {
    const lx0 = dirSign > 0 ? 0 : -leafW;
    const lx1 = dirSign > 0 ? leafW : 0;
    const matsArr = backMat
      ? [frameMat, frameMat, frameMat, frameMat, swingDir > 0 ? leafMat : backMat, swingDir > 0 ? backMat : leafMat]
      : leafMat;

    if (!secretFlush) {
      // PORTA GRANDE A.0 single recessed shaker panel (płycina): 10 cm stiles/top rail, 14 cm bottom rail
      const stW = 0.10;
      const topR = 0.10;
      const botR = 0.14;
      const recess = 0.007;
      // Recessed inner panel core
      pivot.add(makeBox(lx0 + stW, lx1 - stW, botR, leafH - topR, perp0 + recess, perp1 - recess, matsArr));
      // Full-depth perimeter stiles & rails framing the recessed panel
      pivot.add(makeBox(lx0, lx0 + stW, 0, leafH, perp0, perp1, matsArr));
      pivot.add(makeBox(lx1 - stW, lx1, 0, leafH, perp0, perp1, matsArr));
      pivot.add(makeBox(lx0 + stW, lx1 - stW, leafH - topR, leafH, perp0, perp1, matsArr));
      pivot.add(makeBox(lx0 + stW, lx1 - stW, 0, botR, perp0, perp1, matsArr));
    } else {
      pivot.add(makeBox(lx0, lx1, 0, leafH, perp0, perp1, matsArr));
    }

    const hx = dirSign * (leafW - 0.085);
    addCylLever(hx, perp0, -1, !secretFlush || swingDir > 0);
    addCylLever(hx, perp1, 1, !secretFlush || swingDir < 0);
  } else {
    const lz0 = dirSign > 0 ? 0 : -leafW;
    const lz1 = dirSign > 0 ? leafW : 0;
    const matsArr = backMat
      ? [swingDir > 0 ? leafMat : backMat, swingDir > 0 ? backMat : leafMat, frameMat, frameMat, frameMat, frameMat]
      : leafMat;

    if (!secretFlush) {
      // PORTA GRANDE A.0 single recessed shaker panel (płycina)
      const stW = 0.10;
      const topR = 0.10;
      const botR = 0.14;
      const recess = 0.007;
      pivot.add(makeBox(perp0 + recess, perp1 - recess, botR, leafH - topR, lz0 + stW, lz1 - stW, matsArr));
      pivot.add(makeBox(perp0, perp1, 0, leafH, lz0, lz0 + stW, matsArr));
      pivot.add(makeBox(perp0, perp1, 0, leafH, lz1 - stW, lz1, matsArr));
      pivot.add(makeBox(perp0, perp1, leafH - topR, leafH, lz0 + stW, lz1 - stW, matsArr));
      pivot.add(makeBox(perp0, perp1, 0, botR, lz0 + stW, lz1 - stW, matsArr));
    } else {
      pivot.add(makeBox(perp0, perp1, 0, leafH, lz0, lz1, matsArr, { uvScale: 0.45 }));
    }

    // For secretFlush (door_laz_master, swingDir=+1 into Bedroom): rosetteless lever on Bedroom (+X / perp1) side, round rosette on Bath (-X / perp0) side!
    const hz = dirSign * (leafW - 0.085);
    addCylLever(hz, perp0, -1, !secretFlush || swingDir > 0);
    addCylLever(hz, perp1, 1, !secretFlush || swingDir < 0);
  }

  // Exact right-hand Y rotation sign:
  // For axis='X', local (dirSign*L, 0, 0) -> dz = -dirSign*L*sin(theta). Want sign(dz)=swingDir => sign(theta) = -dirSign*swingDir
  // For axis='Z', local (0, 0, dirSign*L) -> dx = +dirSign*L*sin(theta). Want sign(dx)=swingDir => sign(theta) = +dirSign*swingDir
  const angleSign = axis === 'X' ? (-dirSign * swingDir) : (dirSign * swingDir);
  const openAngle = angleSign * Math.PI * 0.48;

  group.add(pivot);
  parent.add(group);

  interactives.registerOpenable({
    id,
    label,
    type: 'hingeY',
    object: pivot,
    closedVal: 0,
    openVal: openAngle,
  });
}

/**
 * Builds Wiatrołap R20 Rounded Open Portal (X=5.90..7.40, Z=5.35..5.60, H=2.48)
 * with smooth white plaster reveal (oak cladding sits on South face in livingAndHall.js).
 */
function buildWiatrolapRoundedPortal({ parent, colliders, mats }) {
  const x0 = 5.55;
  const x1 = 7.75;
  const ox0 = 5.90;
  const ox1 = 7.40;
  const z0 = 5.35;
  const z1 = 5.60;
  const hOpen = 2.48;
  const hTop = LEVELS.PARTER_CEIL; // 2.80
  const r = 0.20; // R20 rounded upper corners
  const depth = z1 - z0; // 0.25

  // Smooth white plastered wall plate with R20 rounded portal opening
  const wallShape = new THREE.Shape();
  wallShape.moveTo(x0, 0);
  wallShape.lineTo(ox0, 0);
  wallShape.lineTo(ox0, hOpen - r);
  wallShape.absarc(ox0 + r, hOpen - r, r, Math.PI, Math.PI * 0.5, true);
  wallShape.lineTo(ox1 - r, hOpen);
  wallShape.absarc(ox1 - r, hOpen - r, r, Math.PI * 0.5, 0, true);
  wallShape.lineTo(ox1, 0);
  wallShape.lineTo(x1, 0);
  wallShape.lineTo(x1, hTop);
  wallShape.lineTo(x0, hTop);
  wallShape.closePath();

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth, bevelEnabled: false, curveSegments: 24 });
  const wallMesh = new THREE.Mesh(wallGeo, mats.wallWhite);
  wallMesh.position.set(0, 0, z0);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallMesh.name = 'wiatrolap_portal_wall';
  parent.add(wallMesh);

  // FPS colliders for left & right piers only (portal center X=5.90..7.40 stays passable!)
  addCollider(colliders, x0, ox0, z0, z1, 0, hTop, 'parter');
  addCollider(colliders, ox1, x1, z0, z1, 0, hTop, 'parter');
}

/**
 * Builds Hol <-> Korytarz White Plastered Rounded-Corner Arch Portal
 * (X=5.30..5.55, Z=3.95..5.35, Y=0..2.80, hOpen=2.48, R=0.22)
 * plus a subtle concave R=0.25 white plaster corner fillet at (5.55, 2.80).
 */
function buildHolCorridorRoundedPortal({ parent, mats }) {
  const z0 = 3.95;
  const z1 = 5.35;
  const hOpen = 2.48;
  const hTop = LEVELS.PARTER_CEIL; // 2.80
  const r = 0.20;
  const depth = 0.25; // X = 5.30..5.55

  const archShape = new THREE.Shape();
  archShape.moveTo(z0, hOpen - r);
  archShape.absarc(z0 + r, hOpen - r, r, Math.PI, Math.PI * 0.5, true);
  archShape.lineTo(z1 - r, hOpen);
  archShape.absarc(z1 - r, hOpen - r, r, Math.PI * 0.5, 0, true);
  archShape.lineTo(z1, hTop);
  archShape.lineTo(z0, hTop);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, { depth, bevelEnabled: false, curveSegments: 24 });
  archGeo.rotateY(-Math.PI / 2); // shape X -> +Z, extrude depth -> -X
  const archMesh = new THREE.Mesh(archGeo, mats.wallWhite);
  archMesh.position.set(5.55, 0, 0);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  archMesh.name = 'hol_corridor_arch_portal';
  parent.add(archMesh);

  // Subtle concave R=0.25 white plaster corner fillet behind burgundy console at (5.55, 2.80)
  const fr = 0.15;
  const filletShape = new THREE.Shape();
  filletShape.moveTo(5.55, -2.80);
  filletShape.lineTo(5.55, -(2.80 + fr));
  filletShape.absarc(5.55 + fr, -(2.80 + fr), fr, Math.PI, Math.PI * 0.5, true);
  filletShape.closePath();

  const filletGeo = new THREE.ExtrudeGeometry(filletShape, { depth: hTop, bevelEnabled: false, curveSegments: 20 });
  filletGeo.rotateX(-Math.PI / 2);
  const filletMesh = new THREE.Mesh(filletGeo, mats.wallWhite);
  filletMesh.castShadow = true;
  filletMesh.receiveShadow = true;
  filletMesh.name = 'hol_stair_corner_fillet';
  parent.add(filletMesh);
}

/**
 * Builds Master Bedroom -> Master Closet R45 Semicircular Arch
 * (X=14.10..15.00, Z=4.47..4.59, Y=3.15..5.25) framed in matte dark charcoal.
 */
function buildMasterClosetArch({ parent, colliders, mats }) {
  const x0 = 12.40;
  const x1 = 15.15;
  const ox0 = 14.10;
  const ox1 = 15.00;
  const z0 = 4.47;
  const z1 = 4.59;
  const yBase = LEVELS.PIETRO_FFL; // 3.15
  const hWall = LEVELS.PIETRO_CLEAR_H; // 2.60
  const r = 0.45; // R45 semicircle
  const hSpring = 2.10 - r; // 1.65 m vertical jamb -> peaks at 2.10 m (Y=5.25)
  const depth = z1 - z0; // 0.12

  const wallShape = new THREE.Shape();
  wallShape.moveTo(x0, 0);
  wallShape.lineTo(ox0, 0);
  wallShape.lineTo(ox0, hSpring);
  wallShape.absarc((ox0 + ox1) * 0.5, hSpring, r, Math.PI, 0, true);
  wallShape.lineTo(ox1, 0);
  wallShape.lineTo(x1, 0);
  wallShape.lineTo(x1, hWall);
  wallShape.lineTo(x0, hWall);
  wallShape.closePath();

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth, bevelEnabled: false, curveSegments: 28 });
  const wallMesh = new THREE.Mesh(wallGeo, mats.wallWhite);
  wallMesh.position.set(0, yBase, z0);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallMesh.name = 'master_closet_arch_wall';
  parent.add(wallMesh);

  // Matte dark charcoal semicircular arch frame + proud casing trim
  const tFrame = 0.028;
  const frameDepth = depth + 0.016;
  const frameShape = new THREE.Shape();
  frameShape.moveTo(ox0 - 0.005, 0);
  frameShape.lineTo(ox0 - 0.005, hSpring);
  frameShape.absarc((ox0 + ox1) * 0.5, hSpring, r + 0.005, Math.PI, 0, true);
  frameShape.lineTo(ox1 + 0.005, 0);
  frameShape.lineTo(ox1 - tFrame, 0);
  frameShape.lineTo(ox1 - tFrame, hSpring);
  frameShape.absarc((ox0 + ox1) * 0.5, hSpring, r - tFrame, 0, Math.PI, false);
  frameShape.lineTo(ox0 + tFrame, 0);
  frameShape.closePath();

  const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: frameDepth, bevelEnabled: false, curveSegments: 28 });
  const frameMesh = new THREE.Mesh(frameGeo, mats.matteBlack);
  frameMesh.position.set(0, yBase, z0 - 0.008);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  frameMesh.name = 'master_closet_arch_frame';
  parent.add(frameMesh);

  // FPS colliders for solid piers only (arch X=14.10..15.00 stays passable!)
  addCollider(colliders, x0, ox0, z0, z1, yBase, yBase + hWall, 'pietro');
  addCollider(colliders, ox1, x1, z0, z1, yBase, yBase + hWall, 'pietro');
}

/**
 * Builds the 10 cm Garderoba pocket wall (X=5.45..5.55, Z=5.47..8.15)
 * with interactive sliding oak pocket door (door_gard_pocket, Z=6.55..7.35, H=2.50).
 */
function buildGarderobaPocketWall({ parent, colliders, mats, interactives }) {
  const x0 = 5.45;
  const x1 = 5.55;
  const zStart = 5.47;
  const zOpen0 = 6.55;
  const zOpen1 = 7.35;
  const zNiche0 = 7.40;
  const zEnd = 8.15;
  const hOpen = 2.50;
  const hTop = LEVELS.PARTER_CEIL;

  // Hollow pocket wall North of doorway (two thin skins stopping at hOpen below lintel to prevent z-fighting)
  parent.add(makeBox(x0, x0 + 0.025, 0, hOpen, zStart, zOpen0, mats.wallWhite));
  parent.add(makeBox(x1 - 0.025, x1, 0, hOpen, zStart, zOpen0, mats.wallWhite));
  parent.add(makeBox(x0, x1, hOpen, hTop, zStart, zEnd, mats.wallWhite));     // continuous lintel (Y=2.50..2.80)
  parent.add(makeBox(x0, x1, 0, hOpen, zOpen1, zNiche0, mats.wallWhite));      // slim 5 cm south door jamb (Z=7.40..8.15 open below Y=2.50 for recessed 40 cm Wiatrołap bench)

  // Slim oak jamb trim around opening (non-overlapping top head + south vertical jamb)
  parent.add(makeBox(x0 - 0.005, x1 + 0.005, hOpen - 0.025, hOpen + 0.005, zOpen0, zOpen1 + 0.005, mats.naturalOak));
  parent.add(makeBox(x0 - 0.005, x1 + 0.005, 0, hOpen - 0.025, zOpen1 - 0.02, zOpen1 + 0.005, mats.naturalOak));

  // Interactive sliding oak pocket door leaf
  const leafGroup = new THREE.Group();
  leafGroup.name = 'door_gard_pocket_leaf';
  leafGroup.add(makeBox(x0 + 0.032, x1 - 0.032, 0.008, hOpen - 0.028, zOpen0 - 0.02, zOpen1 - 0.02, mats.naturalOak));
  // MARBELO nr 10 Chrom pocket pull: two Ø28 mm brushed-nickel spheres at y=1.01, 1.106
  // on short standoffs linked vertically by a thin r=0.0028 rod on both faces (per WIATROLAP_2/3.jpg)
  const marbSphereGeo = new THREE.SphereGeometry(0.014, 16, 12);
  const marbStandoffGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.012, 10);
  marbStandoffGeo.rotateZ(Math.PI / 2);
  const marbRodGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.096, 10);
  const pullZ = zOpen1 - 0.085;
  for (const [leafFaceX, dirX] of [[x0 + 0.032, -1], [x1 - 0.032, 1]]) {
    const sphereX = leafFaceX + dirX * 0.012;
    const rod = new THREE.Mesh(marbRodGeo, mats.brushedNickel);
    rod.position.set(sphereX, 1.058, pullZ);
    leafGroup.add(rod);
    for (const by of [1.01, 1.106]) {
      const stem = new THREE.Mesh(marbStandoffGeo, mats.brushedNickel);
      stem.position.set(leafFaceX + dirX * 0.006, by, pullZ);
      const ball = new THREE.Mesh(marbSphereGeo, mats.brushedNickel);
      ball.position.set(sphereX, by, pullZ);
      leafGroup.add(stem, ball);
    }
  }
  parent.add(leafGroup);

  interactives.registerOpenable({
    id: 'door_gard_pocket',
    label: 'Drzwi przesuwne Garderoba (chowane)',
    type: 'slideZ',
    object: leafGroup,
    closedVal: 0,
    openVal: -0.68, // Slides North into pocket cavity leaving MARBELO pull cleanly proud at jamb
  });

  // Colliders only on solid segments (leaving doorway Z=6.55..7.35 passable; Z=7.40..8.15 occupied by recessed 40 cm Wiatrołap bench X=5.15..5.55)
  addCollider(colliders, x0, x1, zStart, zOpen0, 0, hTop, 'parter');
  addCollider(colliders, x0, x1, zOpen1, zNiche0, 0, hTop, 'parter');
  addCollider(colliders, 5.15, x1, zNiche0, zEnd, 0, hTop, 'parter');
}

/**
 * Builds Piętro Corridor full-height (2.60 m) double burgundy & textured-glass sliding doors
 * at X=5.42, Z=2.80..4.05 with R=0.18 4-corner rounded glass cutouts, pinched burgundy handle
 * medallion across the center seam, and twin round brushed-nickel knobs (per KORYTARZ PIĘTRO 2.jpg).
 */
function buildPietroCorridorSlidingDoors({ parent, mats, interactives }) {
  const yBase = LEVELS.PIETRO_FFL;     // 3.15
  const hOpen = LEVELS.PIETRO_CLEAR_H; // 2.60 (full ceiling height Y=3.15..5.75)
  const z0 = 2.80;
  const z1 = 4.05;
  const zMid = (z0 + z1) * 0.5;
  const xTrack = 5.252; // Surface-mounted on West side of 25 cm stair wall (f_hol_w side, clears 5.295 jamb when open)

  const group = new THREE.Group();
  group.name = 'pietro_corridor_sliding_doors';

  // Slim full-height burgundy portal lining inside the 25 cm opening (X=5.295..5.555)
  group.add(makeBox(5.295, 5.555, yBase + hOpen - 0.024, yBase + hOpen, z0, z1, mats.burgundyLacquer));
  group.add(makeBox(5.295, 5.555, yBase, yBase + hOpen - 0.024, z0, z0 + 0.026, mats.burgundyLacquer));
  group.add(makeBox(5.295, 5.555, yBase, yBase + hOpen - 0.024, z1 - 0.026, z1, mats.burgundyLacquer));

  // Concealed ceiling-flush sliding track rail (recessed cleanly at ceiling Y=5.72..5.75)
  group.add(makeBox(xTrack - 0.020, 5.30, yBase + hOpen - 0.028, yBase + hOpen, 2.18, 4.72, mats.burgundyMetal));

  const addRoundedRectPath = (path, u0, v0, u1, v1, r) => {
    path.moveTo(u0 + r, v0);
    path.lineTo(u1 - r, v0);
    path.absarc(u1 - r, v0 + r, r, -Math.PI * 0.5, 0, false);
    path.lineTo(u1, v1 - r);
    path.absarc(u1 - r, v1 - r, r, 0, Math.PI * 0.5, false);
    path.lineTo(u0 + r, v1);
    path.absarc(u0 + r, v1 - r, r, Math.PI * 0.5, Math.PI, false);
    path.lineTo(u0, v0 + r);
    path.absarc(u0 + r, v0 + r, r, Math.PI, Math.PI * 1.5, false);
    path.closePath();
  };

  const buildGlazedLeaf = (lz0, lz1, isSouth) => {
    const leaf = new THREE.Group();
    const st = 0.068;
    const leafT = 0.036;
    const y0 = yBase + 0.008;
    const y1 = yBase + hOpen - 0.024;
    const iz0 = lz0 + st;
    const iz1 = lz1 - st;
    const iy0 = y0 + st * 1.35;
    const iy1 = y1 - st;
    const rCorner = 0.18;

    // 1. Burgundy lacquered door frame with R=0.18 4-corner rounded inner glass cutout (zero muntins!)
    const frameShape = new THREE.Shape();
    frameShape.moveTo(lz0, y0);
    frameShape.lineTo(lz1, y0);
    frameShape.lineTo(lz1, y1);
    frameShape.lineTo(lz0, y1);
    frameShape.closePath();
    const hole = new THREE.Path();
    addRoundedRectPath(hole, iz0, iy0, iz1, iy1, rCorner);
    frameShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: leafT, bevelEnabled: false, curveSegments: 22 });
    frameGeo.rotateY(-Math.PI / 2); // shape X -> +Z, extrude depth -> -X
    const frameMesh = new THREE.Mesh(frameGeo, mats.burgundyLacquer);
    frameMesh.position.set(xTrack + leafT * 0.5, 0, 0);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    leaf.add(frameMesh);

    // 2. Single continuous hammered water-glass pane matching R=0.18 rounded inner corners
    const glassShape = new THREE.Shape();
    addRoundedRectPath(glassShape, iz0 - 0.004, iy0 - 0.004, iz1 + 0.004, iy1 + 0.004, rCorner);
    const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 0.008, bevelEnabled: false, curveSegments: 22 });
    glassGeo.rotateY(-Math.PI / 2);
    const glassMesh = new THREE.Mesh(glassGeo, mats.pebbledGlass || mats.flutedGlass);
    glassMesh.position.set(xTrack + 0.004, 0, 0);
    glassMesh.castShadow = false;
    glassMesh.receiveShadow = false;
    leaf.add(glassMesh);

    // 3. Semicircular burgundy handle boss lobe protruding inward on the meeting stile at Y_rel = 1.15 m
    // Together across zMid the two lobes form the signature pinched burgundy bowtie/medallion!
    const yKnob = yBase + 1.15;
    const rLobe = 0.105;
    const lobeEdgeZ = isSouth ? iz0 - 0.008 : iz1 + 0.008;
    const lobeShape = new THREE.Shape();
    if (isSouth) {
      lobeShape.moveTo(lobeEdgeZ, yKnob - rLobe);
      lobeShape.absarc(lobeEdgeZ, yKnob, rLobe, -Math.PI * 0.5, Math.PI * 0.5, false);
    } else {
      lobeShape.moveTo(lobeEdgeZ, yKnob + rLobe);
      lobeShape.absarc(lobeEdgeZ, yKnob, rLobe, Math.PI * 0.5, Math.PI * 1.5, false);
    }
    lobeShape.closePath();
    const lobeGeo = new THREE.ExtrudeGeometry(lobeShape, { depth: leafT + 0.002, bevelEnabled: false, curveSegments: 22 });
    lobeGeo.rotateY(-Math.PI / 2);
    const lobeMesh = new THREE.Mesh(lobeGeo, mats.burgundyLacquer);
    lobeMesh.position.set(xTrack + (leafT + 0.002) * 0.5, 0, 0);
    lobeMesh.castShadow = true;
    leaf.add(lobeMesh);

    // 4. Twin domed polished-nickel mushroom hemisphere knobs (r=0.028 scaled 0.62 along X, roughness 0.14)
    const knobZ = isSouth ? lz0 + 0.088 : lz1 - 0.088;
    const polishedNickelMat = new THREE.MeshStandardMaterial({ color: 0xe2e4e6, metalness: 0.90, roughness: 0.14 });
    const knobGeo = new THREE.SphereGeometry(0.028, 20, 14);
    const stemGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 12);
    stemGeo.rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      const stem = new THREE.Mesh(stemGeo, polishedNickelMat);
      stem.position.set(xTrack + side * (leafT * 0.5 + 0.005), yKnob, knobZ);
      const knob = new THREE.Mesh(knobGeo, polishedNickelMat);
      knob.scale.set(0.62, 1, 1);
      knob.position.set(xTrack + side * (leafT * 0.5 + 0.006), yKnob, knobZ);
      knob.castShadow = true;
      leaf.add(stem, knob);
    }

    return leaf;
  };

  const southLeaf = buildGlazedLeaf(zMid, z1 + 0.02, true);
  const northLeaf = buildGlazedLeaf(z0 - 0.02, zMid, false);
  group.add(southLeaf, northLeaf);
  parent.add(group);

  interactives.registerOpenable({
    id: 'door_hol_pietro_slide',
    label: 'Drzwi przesuwne korytarza Piętro (skrzydło płd.)',
    type: 'slideZ',
    object: southLeaf,
    closedVal: 0,
    openVal: 0.62,
  });

  interactives.registerOpenable({
    id: 'door_hol_pietro_slide_n',
    label: 'Drzwi przesuwne korytarza Piętro (skrzydło płn.)',
    type: 'slideZ',
    object: northLeaf,
    closedVal: 0,
    openVal: -0.60,
  });
}

/**
 * Helper: single custom burgundy metal spindle with crisp slim r=0.0058 shaft + cylindrical
 * mid-barrel thickening (r=0.0110, h=0.32) with short stepped shoulders.
 */
function buildBurgundySpindle(x, yBase, yTop, mat) {
  const g = new THREE.Group();
  const h = yTop - yBase;
  if (h < 0.08) return g;

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, h, 8), mat);
  rod.position.set(x, yBase + h * 0.5, 0);
  rod.castShadow = true;
  g.add(rod);

  // Crisp mid-barrel thickening (r=0.0110, h=0.32 m) with short stepped shoulders
  const barrelH = Math.min(0.32, h * 0.34);
  const barrelY = yBase + h * 0.52;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0110, 0.0110, barrelH, 10), mat);
  barrel.position.set(x, barrelY, 0);
  barrel.castShadow = true;
  g.add(barrel);

  const collarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0110, 0.012, 10), mat);
  collarTop.position.set(x, barrelY + barrelH * 0.5 + 0.006, 0);
  const collarBot = new THREE.Mesh(new THREE.CylinderGeometry(0.0110, 0.0062, 0.012, 10), mat);
  collarBot.position.set(x, barrelY - barrelH * 0.5 - 0.006, 0);
  g.add(collarTop, collarBot);

  return g;
}

/**
 * Builds a straight horizontal or sloped burgundy metal spindle balustrade run.
 * Supports side-mounted spindles extending ~12 cm below step/slab edge into round
 * burgundy wall-mount rosettes (Ø3.8 cm, d=1.0 cm) with zero bottom rail.
 */
function buildBalustradeRun({
  parent,
  p0,
  p1,
  height,
  mat,
  spacing = 0.125,
  includeBottomRail = false,
  sideMount = null, // { drop: 0.12, axis: 'X'|'Z', sign: 1|-1, minY?: 0.04 }
  skipFirst = false,
}) {
  const group = new THREE.Group();
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const dz = p1.z - p0.z;
  const horizLen = Math.hypot(dx, dz);
  const totalLen = Math.hypot(dx, dy, dz);
  if (totalLen < 0.05) return group;

  let rosetteGeo = null;
  let pinGeo = null;
  if (sideMount) {
    rosetteGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.010, 14);
    pinGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.014, 8);
    if (sideMount.axis === 'X') {
      rosetteGeo.rotateZ(Math.PI / 2);
      pinGeo.rotateZ(Math.PI / 2);
    } else {
      rosetteGeo.rotateX(Math.PI / 2);
      pinGeo.rotateX(Math.PI / 2);
    }
  }

  const count = Math.max(2, Math.floor(horizLen / spacing));
  const startIdx = skipFirst ? 1 : 0;
  for (let i = startIdx; i <= count; i++) {
    const t = i / count;
    const sx = p0.x + dx * t;
    const sy = p0.y + dy * t;
    const sz = p0.z + dz * t;
    const spBase = sideMount
      ? Math.max(sideMount.minY ?? 0.04, sy - (sideMount.drop ?? 0.12))
      : sy + 0.02;
    const sp = buildBurgundySpindle(0, spBase, sy + height - 0.014, mat);
    sp.position.set(sx, 0, sz);
    group.add(sp);

    if (sideMount) {
      // Round burgundy side-mount rosette disc (Ø3.8 cm, d=1.0 cm) flush on white wall/fascia
      const wallShift = -sideMount.sign * 0.009;
      const pinShift = -sideMount.sign * 0.006;
      const ros = new THREE.Mesh(rosetteGeo, mat);
      const pin = new THREE.Mesh(pinGeo, mat);
      if (sideMount.axis === 'X') {
        ros.position.set(sx + wallShift, spBase, sz);
        pin.position.set(sx + pinShift, spBase, sz);
      } else {
        ros.position.set(sx, spBase, sz + wallShift);
        pin.position.set(sx, spBase, sz + pinShift);
      }
      ros.castShadow = true;
      group.add(ros, pin);
    }
  }

  // Sloped/horizontal rectangular top handrail (+ optional bottom rail if requested)
  const makeRail = (yOffset, thickY, thickW) => {
    const railGeo = new THREE.BoxGeometry(thickW, thickY, totalLen + 0.03);
    const rail = new THREE.Mesh(railGeo, mat);
    const midX = (p0.x + p1.x) * 0.5;
    const midY = (p0.y + p1.y) * 0.5 + yOffset;
    const midZ = (p0.z + p1.z) * 0.5;
    rail.position.set(midX, midY, midZ);
    const target = new THREE.Vector3(p1.x, p1.y + yOffset, p1.z);
    rail.lookAt(target);
    rail.castShadow = true;
    rail.receiveShadow = true;
    return rail;
  };

  group.add(makeRail(height, 0.026, 0.034));
  if (includeBottomRail) {
    group.add(makeRail(0.022, 0.022, 0.032));
  }

  parent.add(group);
  return group;
}

/**
 * Exact 18-step U-turn folded-plate oak carpet staircase ("schody dywanowe",
 * X=5.55..7.75, Z=0..2.80, Y=0..3.15, 7.2 cm solid natural-oak Z-ribbon)
 * + Parter spine wall + Burgundy spindle balustrade along stairs & Piętro gallery.
 */
function buildStaircaseAndBalustrades({ parterGroup, pietroGroup, colliders, mats, interactives }) {
  const { x0, x1, midX, z0, z1, turnZ, riserH, treadD } = STAIRCASE;
  const stairGroup = new THREE.Group();
  stairGroup.name = 'oak_winder_staircase';

  const plateT = 0.050; // 5.0 cm crisp folded-plate solid natural-oak carpet stair slab ("schody dywanowe")
  const scaleGeoUVs = (geo, s) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s);
    }
    uv.needsUpdate = true;
    return geo;
  };

  // 1. East Flight: 6 folded-plate oak steps ascending North (steps 1..6, Y = 0..1.05)
  // Crisp 5 cm oak tread top + 1.8 cm front oak riser lip resting atop the clean white stepped drywall cheek (SALON_KUCHNIA_HOL_14.jpg)
  const riserLipT = 0.018;
  for (let k = 1; k <= 6; k++) {
    const yTop = k * riserH;
    const yPrev = (k - 1) * riserH;
    const zFront = z1 - (k - 1) * treadD;
    const zBack = z1 - k * treadD;

    // Horizontal oak tread plate
    stairGroup.add(makeBox(
      midX, x1,
      yTop - plateT, yTop,
      zBack, zFront,
      mats.naturalOak,
      { uvScale: 0.45 }
    ));
    // Flush front oak riser lip (full width midX..x1 on front face, 1.8 cm thick so white stepped cheek stays crisp along X=7.75!)
    stairGroup.add(makeBox(
      midX, x1,
      Math.max(0, yPrev - plateT), yTop - plateT,
      zFront - riserLipT, zFront,
      mats.naturalOak,
      { uvScale: 0.45 }
    ));
  }

  // 2. North Radial Winder Zone: 6 folded-plate radial oak steps (steps 7..12, Y = 1.05..2.10)
  // Turning 180 deg CCW around newel (midX=6.65, turnZ=1.18) clipped cleanly to [x0..x1] x [z0..turnZ]
  const rayToRect = (angle) => {
    const dx = Math.cos(angle);
    const dz = -Math.sin(angle);
    let bestT = Infinity;
    if (dx > 1e-6) bestT = Math.min(bestT, (x1 - midX) / dx);
    if (dx < -1e-6) bestT = Math.min(bestT, (x0 - midX) / dx);
    if (dz < -1e-6) bestT = Math.min(bestT, (z0 - turnZ) / dz);
    return [midX + dx * bestT, turnZ + dz * bestT];
  };

  const clampRect = (x, z) => [
    Math.max(x0, Math.min(x1, x)),
    Math.max(z0, Math.min(turnZ, z)),
  ];

  // Outer endpoint of the inward-offset riser back line (flush with East/North/West stair boundary)
  const outerOffsetOnBoundary = (p1, a0, nx, nz) => {
    const eps = 1e-4;
    if (Math.abs(p1[0] - x1) < eps && Math.abs(nz) > eps) {
      return clampRect(x1, p1[1] + plateT / nz);
    }
    if (Math.abs(p1[0] - x0) < eps && Math.abs(nz) > eps) {
      return clampRect(x0, p1[1] + plateT / nz);
    }
    if (Math.abs(p1[1] - z0) < eps && Math.abs(nx) > eps) {
      return clampRect(p1[0] + plateT / nx, z0);
    }
    return clampRect(p1[0] + nx * plateT, p1[1] + nz * plateT);
  };

  const neAngle = Math.atan2(turnZ - z0, x1 - midX); // ~47.0 deg
  const nwAngle = Math.PI - neAngle;                 // ~133.0 deg

  for (let m = 0; m < 6; m++) {
    const stepIdx = 7 + m;
    const yTop = stepIdx * riserH;
    const yPrev = (stepIdx - 1) * riserH;
    const a0 = (m / 6) * Math.PI;
    const a1 = ((m + 1) / 6) * Math.PI;

    const p0 = [midX, turnZ];
    const p1 = rayToRect(a0);
    const pts = [p0, p1];
    if (neAngle > a0 + 1e-4 && neAngle < a1 - 1e-4) pts.push([x1, z0]);
    if (nwAngle > a0 + 1e-4 && nwAngle < a1 - 1e-4) pts.push([x0, z0]);
    pts.push(rayToRect(a1));

    // Shape in (x, -z) plane so rotateX(-PI/2) maps shape (x, y) -> world (x, 0, -y) = (x, 0, z)
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0], -pts[i][1]);
    }
    shape.closePath();

    // Horizontal folded-plate oak winder tread (7.2 cm thick, UVs scaled 0.45 to match straight treads)
    const treadGeo = scaleGeoUVs(
      new THREE.ExtrudeGeometry(shape, { depth: plateT, bevelEnabled: false }),
      0.45
    );
    treadGeo.rotateX(-Math.PI / 2);
    const treadMesh = new THREE.Mesh(treadGeo, mats.naturalOak);
    treadMesh.position.y = yTop - plateT;
    treadMesh.castShadow = true;
    treadMesh.receiveShadow = true;
    stairGroup.add(treadMesh);

    // Flush mitered vertical oak riser along leading edge p0 -> p1 offset inward by plateT along n = (-sin(a0), -cos(a0))
    const nx = -Math.sin(a0);
    const nz = -Math.cos(a0);
    const q1 = outerOffsetOnBoundary(p1, a0, nx, nz);
    const innerT = plateT / Math.sin(a1 - a0);
    const q0 = clampRect(midX + Math.cos(a1) * innerT, turnZ - Math.sin(a1) * innerT);

    const riserShape = new THREE.Shape();
    riserShape.moveTo(p0[0], -p0[1]);
    riserShape.lineTo(p1[0], -p1[1]);
    riserShape.lineTo(q1[0], -q1[1]);
    riserShape.lineTo(q0[0], -q0[1]);
    riserShape.closePath();

    const riserHGeo = (yTop - plateT) - (yPrev - plateT);
    const riserGeo = scaleGeoUVs(
      new THREE.ExtrudeGeometry(riserShape, { depth: riserHGeo, bevelEnabled: false }),
      0.45
    );
    riserGeo.rotateX(-Math.PI / 2);
    const riserMesh = new THREE.Mesh(riserGeo, mats.naturalOak);
    riserMesh.position.y = yPrev - plateT;
    riserMesh.castShadow = true;
    riserMesh.receiveShadow = true;
    stairGroup.add(riserMesh);
  }

  // 3. West Flight: 6 folded-plate oak steps ascending South (steps 13..18, Y = 2.10..3.15)
  for (let k = 1; k <= 6; k++) {
    const stepIdx = 12 + k;
    const yTop = stepIdx * riserH;
    const yPrev = (stepIdx - 1) * riserH;
    const zFront = turnZ + (k - 1) * treadD;
    const zBack = turnZ + k * treadD;

    // Horizontal oak tread plate
    stairGroup.add(makeBox(
      x0, midX,
      yTop - plateT, yTop,
      zFront, zBack,
      mats.naturalOak,
      { uvScale: 0.45 }
    ));
    // Flush mitered vertical oak riser plate
    stairGroup.add(makeBox(
      x0, midX,
      yPrev - plateT, yTop - plateT,
      zFront, zFront + plateT,
      mats.naturalOak,
      { uvScale: 0.45 }
    ));
  }

  // 4. Stepped White Under-Stair Wall / Drywall Stringer Cheek strictly UNDERNEATH East flight (Steps 1..6) & East winder (Steps 7..8)
  // Flush along X=7.75 right behind each 1.8 cm oak riser lip & directly beneath each 5 cm oak tread (per SALON_KUCHNIA_HOL_14.jpg)
  const underEastShape = new THREE.Shape();
  underEastShape.moveTo(z0, 0);
  underEastShape.lineTo(z1 - riserLipT, 0);
  // Step 1..6 undersides (k = 1..6, walking North from z1 to turnZ)
  for (let k = 1; k <= 6; k++) {
    const yTreadBot = k * riserH - plateT;
    const yRiserBot = Math.max(0, (k - 1) * riserH - plateT);
    const zFront = z1 - (k - 1) * treadD;
    const zBack = z1 - k * treadD;
    if (k > 1) {
      underEastShape.lineTo(zFront, yRiserBot);
      underEastShape.lineTo(zFront - riserLipT, yRiserBot);
    }
    underEastShape.lineTo(zFront - riserLipT, yTreadBot);
    underEastShape.lineTo(zBack, yTreadBot);
  }
  // East winder Step 7 (Z=0.487..1.18, yTreadBot=1.175) & Step 8 (Z=0.00..0.487, yTreadBot=1.350) undersides
  const zStep7RiserIn = turnZ - plateT; // 1.13
  const zStep8RiserIn = (turnZ - (x1 - midX) * Math.tan(Math.PI / 6)) - (plateT / Math.cos(Math.PI / 6)); // ~0.487
  underEastShape.lineTo(zStep7RiserIn, 6 * riserH - plateT);
  underEastShape.lineTo(zStep7RiserIn, 7 * riserH - plateT);
  underEastShape.lineTo(zStep8RiserIn, 7 * riserH - plateT);
  underEastShape.lineTo(zStep8RiserIn, 8 * riserH - plateT);
  underEastShape.lineTo(z0, 8 * riserH - plateT);
  underEastShape.closePath();

  const underEastGeo = new THREE.ExtrudeGeometry(underEastShape, { depth: 0.12, bevelEnabled: false });
  underEastGeo.rotateY(-Math.PI / 2); // shape X -> +Z, extrude depth -> -X
  const underEastMesh = new THREE.Mesh(underEastGeo, mats.wallWhite);
  underEastMesh.position.set(x1, 0, 0); // X = 7.63..7.75
  underEastMesh.castShadow = true;
  underEastMesh.receiveShadow = true;
  underEastMesh.name = 'stair_east_under_wall';
  stairGroup.add(underEastMesh);

  // 8 cm white baseboard along Jadalnia-facing East face of stepped under-stair wall
  stairGroup.add(makeBox(x1, x1 + 0.012, 0, 0.08, z0, z1 - riserLipT, mats.whiteMdf, {
    castShadow: false, name: 'stair_east_under_baseboard',
  }));

  // Parter Spine Wall (X=6.53..6.65, Z=1.18..2.80) under the upper West flight ONLY (leaves Z=0.00..1.18 open under winder for full hobby-room under-stair storage!)
  // Stepped top profile hugs oak underside of Steps 13..18 with 0 cm gap
  const spineShape = new THREE.Shape();
  spineShape.moveTo(turnZ, 0);
  spineShape.lineTo(z1, 0);
  for (let k = 6; k >= 1; k--) {
    const stepIdx = 12 + k;
    const yTreadBot = stepIdx * riserH - plateT;
    const yRiserBot = (stepIdx - 1) * riserH - plateT;
    const zFront = turnZ + (k - 1) * treadD;
    const zBack = turnZ + k * treadD;
    spineShape.lineTo(zBack, yTreadBot);
    spineShape.lineTo(zFront + plateT, yTreadBot);
    spineShape.lineTo(zFront + plateT, yRiserBot);
    spineShape.lineTo(zFront, yRiserBot);
  }
  spineShape.closePath();

  const spineGeo = new THREE.ExtrudeGeometry(spineShape, { depth: 0.12, bevelEnabled: false });
  // Extrude is in (Z, Y) -> rotateY(-PI/2) maps +X_shape -> +Z, +Z_extrude -> -X
  spineGeo.rotateY(-Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, mats.wallWhite);
  spineMesh.position.set(midX, 0, 0); // covers X = 6.53..6.65 (flush with SHARED_9A step lights at 6.650)
  spineMesh.castShadow = true;
  spineMesh.receiveShadow = true;
  spineMesh.name = 'stair_spine_wall';
  stairGroup.add(spineMesh);

  // Under-stair South enclosure wall under West flight (X=5.55..6.53, Z=2.68..2.80, flush with Step 18 underside)
  stairGroup.add(makeBox(x0, midX - 0.12, 0, LEVELS.PIETRO_FFL - plateT, z1 - 0.12, z1, mats.wallWhite, { name: 'under_stair_closure' }));

  // 5. Side-Mounted Burgundy Metal Balustrade with Round Rosettes & ZERO Bottom Rail
  // East flight outer face (X=7.762): slopes up Steps 1..6 -> levels across East winder (Z=1.18..0.35) -> angles to North wall (Z=0)
  // drop=0.22 ensures all 22 rosettes anchor cleanly onto white stair_east_under_wall
  const eastSideMount = { drop: 0.22, axis: 'X', sign: 1, minY: 0.05 };
  buildBalustradeRun({
    parent: stairGroup,
    p0: new THREE.Vector3(x1 + 0.012, riserH, z1 - 0.04),
    p1: new THREE.Vector3(x1 + 0.012, 7 * riserH, turnZ),
    height: 0.96,
    mat: mats.burgundyMetal,
    spacing: 0.12,
    includeBottomRail: false,
    sideMount: eastSideMount,
  });
  buildBalustradeRun({
    parent: stairGroup,
    p0: new THREE.Vector3(x1 + 0.012, 7 * riserH, turnZ),
    p1: new THREE.Vector3(x1 + 0.012, 7 * riserH, 0.35),
    height: 0.96,
    mat: mats.burgundyMetal,
    spacing: 0.12,
    includeBottomRail: false,
    sideMount: eastSideMount,
    skipFirst: true,
  });
  buildBalustradeRun({
    parent: stairGroup,
    p0: new THREE.Vector3(x1 + 0.012, 7 * riserH, 0.35),
    p1: new THREE.Vector3(x1 + 0.012, 8 * riserH, z0 + 0.03),
    height: 0.96,
    mat: mats.burgundyMetal,
    spacing: 0.12,
    includeBottomRail: false,
    sideMount: eastSideMount,
    skipFirst: true,
  });

  // West flight side-mounted on upper spine wall outer face (X=6.662), H=1.08 m joining gallery at Y=4.23
  // drop=0.24 & p0.z=1.21 ensures all 11 rosettes sit squarely on white stair_spine_wall
  const westSideMount = { drop: 0.24, axis: 'X', sign: 1, minY: 1.90 };
  buildBalustradeRun({
    parent: stairGroup,
    p0: new THREE.Vector3(midX + 0.012, 13 * riserH, 1.21),
    p1: new THREE.Vector3(midX + 0.012, LEVELS.PIETRO_FFL, z1 - treadD),
    height: 1.08,
    mat: mats.burgundyMetal,
    spacing: 0.125,
    includeBottomRail: false,
    sideMount: westSideMount,
  });
  buildBalustradeRun({
    parent: stairGroup,
    p0: new THREE.Vector3(midX + 0.012, LEVELS.PIETRO_FFL, z1 - treadD),
    p1: new THREE.Vector3(midX + 0.012, LEVELS.PIETRO_FFL, z1 - 0.012),
    height: 1.08,
    mat: mats.burgundyMetal,
    spacing: 0.125,
    includeBottomRail: false,
    sideMount: westSideMount,
    skipFirst: true,
  });

  parterGroup.add(stairGroup);

  // 6. Continuous Piętro Stairwell Landing & 440 cm Mezzanine Side-Mounted Burgundy Spindle Balustrade
  // Spindles stop at X=12.34 (clearing f_gard_w wall at X=12.40), while ONLY the top handrail continues flush to X=12.40!
  buildBalustradeRun({
    parent: pietroGroup,
    p0: new THREE.Vector3(midX + 0.012, LEVELS.PIETRO_FFL, z1 - 0.012),
    p1: new THREE.Vector3(12.34, LEVELS.PIETRO_FFL, z1 - 0.012),
    height: 1.08,
    mat: mats.burgundyMetal,
    spacing: 0.12,
    includeBottomRail: false,
    sideMount: { drop: 0.12, axis: 'Z', sign: -1, minY: LEVELS.PARTER_CEIL + 0.05 },
    skipFirst: true,
  });
  pietroGroup.add(makeBox(
    12.34, 12.40,
    LEVELS.PIETRO_FFL + 1.08 - 0.013, LEVELS.PIETRO_FFL + 1.08 + 0.013,
    z1 - 0.012 - 0.017, z1 - 0.012 + 0.017,
    mats.burgundyMetal,
    { name: 'mezzanine_handrail_wall_return' }
  ));

  // FPS Colliders for staircase spine (Z=1.18..2.80 only; Z=0..1.18 stays open for hobby-room under-stair storage!), stepped East under-stair wall, balustrade, & upper-floor drop guards
  addCollider(colliders, midX - 0.12, midX, turnZ, z1, 0, 4.15, 'parter');
  // Low-headroom guard at Z=1.18 under East flight (yMax=0.85 blocks walking South from under-winder into step undersides, never blocks walking up/down steps 6..7 at Y>=1.05!)
  addCollider(colliders, midX, x1 - 0.12, turnZ, turnZ + 0.12, 0, 0.85, 'parter');
  // Stepped white under-stair wall collider (X=7.63..7.75, Z=0..2.80, Y=0..1.40)
  addCollider(colliders, x1 - 0.12, x1, z0, z1, 0, 1.40, 'parter');
  // Open East stair balustrade rail collider (keeps FPS safely on stair treads)
  addCollider(colliders, x1 - 0.01, x1 + 0.05, z0, z1, 0, LEVELS.PIETRO_CEIL, 'parter');
  // Under-stair closure only blocks Parter walking (yMax=2.0 so upper West flight at Y>=2.10 passes right over it!)
  addCollider(colliders, x0, midX - 0.12, z1 - 0.12, z1, 0, 2.00, 'parter');
  // Continuous Piętro stairwell guard & mezzanine balustrade prevent walking off into void/stairs
  addCollider(colliders, midX - 0.04, 12.40, z1 - 0.05, z1 + 0.05, LEVELS.PIETRO_FFL, LEVELS.PIETRO_CEIL, 'pietro');

  // 7. Interactive Scandinavian Child Safety Gates ("Bramki dziecięce na schody", EN 1930, 78 cm height)
  //    - Bottom (Parter, X=6.65..7.75, Z=2.825): matte-white pressure-mount frame + natural oak spindles, swings South into Hol
  //    - Top (Piętro, X=5.55..6.65, Z=2.825): trip-free (NO bottom threshold bar!) wall-mount gate, swings South onto Gallery
  const buildBabySafetyGate = ({ parent, id, label, gx0, gx1, yFloor, gz, hasBottomBar }) => {
    const gateRoot = new THREE.Group();
    gateRoot.name = id;
    const h = 0.78;
    const postW = 0.032;
    const postD = 0.032;
    const padMat = mats.greigeMdf || mats.matteBlack;
    const frameMat = mats.whiteMdf;
    const spindleMat = mats.naturalOak;
    const latchMat = mats.matteBlack;

    // Left (West) & Right (East) mounting posts + soft silicone wall/balustrade pressure pads
    const xPostL = gx0 + 0.022;
    const xPostR = gx1 - 0.022;
    gateRoot.add(makeBox(xPostL - postW * 0.5, xPostL + postW * 0.5, yFloor + 0.02, yFloor + h, gz - postD * 0.5, gz + postD * 0.5, frameMat, { castShadow: false }));
    gateRoot.add(makeBox(xPostR - postW * 0.5, xPostR + postW * 0.5, yFloor + 0.02, yFloor + h, gz - postD * 0.5, gz + postD * 0.5, frameMat, { castShadow: false }));

    // 4 subtle wall/balustrade mounting spindles + silicone contact cups
    for (const py of [yFloor + 0.11, yFloor + h - 0.09]) {
      gateRoot.add(makeBox(gx0, xPostL - postW * 0.5, py - 0.014, py + 0.014, gz - 0.014, gz + 0.014, padMat, { castShadow: false }));
      gateRoot.add(makeBox(xPostR + postW * 0.5, gx1, py - 0.014, py + 0.014, gz - 0.014, gz + 0.014, padMat, { castShadow: false }));
    }

    // Bottom pressure-mount U-frame bar ONLY on ground floor (top-of-stairs gate is strictly trip-free!)
    if (hasBottomBar) {
      gateRoot.add(makeBox(xPostL, xPostR, yFloor + 0.004, yFloor + 0.024, gz - 0.014, gz + 0.014, frameMat, { castShadow: false }));
    }

    // Interactive hinged gate leaf (pivots on West post, swings SOUTH +Z into Hol/Gallery — NEVER over steps!)
    const xPivot = xPostL + postW * 0.5 + 0.008;
    const xLatch = xPostR - postW * 0.5 - 0.008;
    const leafW = xLatch - xPivot;
    const leafPivot = new THREE.Group();
    leafPivot.name = `${id}_leaf`;
    leafPivot.position.set(xPivot, yFloor, gz);
    gateRoot.add(leafPivot);

    const railBotY = hasBottomBar ? 0.048 : 0.042;
    const railTopY = h - 0.032;
    // Top & bottom matte-white horizontal leaf rails + side stiles
    leafPivot.add(makeBox(0, leafW, railTopY, railTopY + 0.030, -0.014, 0.014, frameMat, { castShadow: false }));
    leafPivot.add(makeBox(0, leafW, railBotY, railBotY + 0.026, -0.014, 0.014, frameMat, { castShadow: false }));
    leafPivot.add(makeBox(0, 0.024, railBotY, railTopY + 0.030, -0.014, 0.014, frameMat, { castShadow: false }));
    leafPivot.add(makeBox(leafW - 0.024, leafW, railBotY, railTopY + 0.030, -0.014, 0.014, frameMat, { castShadow: false }));

    // Slim vertical natural-oak safety spindles (EN 1930 child-safe spacing ~6.4 cm clear!)
    const innerSpan = leafW - 0.048;
    const spindleCount = Math.max(8, Math.round(innerSpan / 0.078));
    const step = innerSpan / (spindleCount + 1);
    const spH = railTopY - (railBotY + 0.026);
    const spY = railBotY + 0.026 + spH * 0.5;
    for (let i = 1; i <= spindleCount; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, spH, 8), spindleMat);
      sp.position.set(0.024 + i * step, spY, 0);
      sp.castShadow = false;
      sp.receiveShadow = true;
      leafPivot.add(sp);
    }

    // Double-action childproof squeeze-latch handle on top East corner + white hinge knuckles on West
    leafPivot.add(makeBox(leafW - 0.055, leafW + 0.012, railTopY - 0.008, railTopY + 0.040, -0.020, 0.020, latchMat, { castShadow: false }));
    leafPivot.add(makeBox(leafW - 0.042, leafW - 0.005, railTopY + 0.036, railTopY + 0.048, -0.012, 0.012, frameMat, { castShadow: false }));
    for (const hy of [railBotY + 0.06, railTopY - 0.04]) {
      leafPivot.add(makeBox(-0.016, 0.006, hy - 0.018, hy + 0.018, -0.014, 0.014, padMat, { castShadow: false }));
    }

    parent.add(gateRoot);
    interactives?.registerOpenable({
      id,
      label,
      type: 'hingeY',
      object: leafPivot,
      closedVal: 0,
      openVal: -Math.PI * 0.48, // Swings cleanly SOUTH (+Z) outward into Hol / Gallery!
    });
  };

  buildBabySafetyGate({
    parent: parterGroup,
    id: 'baby_gate_bottom',
    label: 'Bramka dziecięca — dół schodów (Parter)',
    gx0: midX,
    gx1: x1,
    yFloor: 0,
    gz: z1 + 0.025,
    hasBottomBar: true,
  });

  buildBabySafetyGate({
    parent: pietroGroup,
    id: 'baby_gate_top',
    label: 'Bramka dziecięca — góra schodów (Piętro)',
    gx0: x0,
    gx1: midX,
    yFloor: LEVELS.PIETRO_FFL,
    gz: z1 + 0.025,
    hasBottomBar: false,
  });
}

/**
 * Builds exterior walls (N/S plaster, E/W brick-slip) for a floor, cutting exact
 * openings from EXTERIOR_OPENINGS and pushing each wall group into cutawayWalls.
 */
function buildExteriorWallsForFloor({ floor, yBase, yTop, parentGroup, cutawayWalls, colliders, mats, interactives }) {
  const openings = EXTERIOR_OPENINGS[floor];
  const ext = HOUSE.EXT_WALL;

  // BoxGeometry material order: [+X, -X, +Y, -Y, +Z, -Z]
  const wallSpecs = [
    {
      dir: 'N', axis: 'X', nx: 0, nz: -1,
      fixed0: -ext, fixed1: 0, span0: 0, span1: HOUSE.W,
      material: [mats.wallWhite, mats.wallWhite, mats.exteriorPlaster, mats.wallWhite, mats.wallWhite, mats.exteriorPlaster],
      uvScale: 0,
    },
    {
      dir: 'S', axis: 'X', nx: 0, nz: 1,
      fixed0: HOUSE.D, fixed1: HOUSE.D + ext, span0: 0, span1: HOUSE.W,
      material: [mats.wallWhite, mats.wallWhite, mats.exteriorPlaster, mats.wallWhite, mats.exteriorPlaster, mats.wallWhite],
      uvScale: 0,
    },
    {
      dir: 'W', axis: 'Z', nx: -1, nz: 0,
      fixed0: -ext, fixed1: 0, span0: -ext, span1: HOUSE.D + ext,
      material: [mats.wallWhite, mats.exteriorBrick, mats.exteriorBrick, mats.wallWhite, mats.exteriorBrick, mats.exteriorBrick],
      uvScale: BRICK_UV_SCALE,
    },
    {
      dir: 'E', axis: 'Z', nx: 1, nz: 0,
      fixed0: HOUSE.W, fixed1: HOUSE.W + ext, span0: -ext, span1: HOUSE.D + ext,
      material: [mats.exteriorBrick, mats.wallWhite, mats.exteriorBrick, mats.wallWhite, mats.exteriorBrick, mats.exteriorBrick],
      uvScale: BRICK_UV_SCALE,
    },
  ];

  for (const spec of wallSpecs) {
    const wallGroup = new THREE.Group();
    wallGroup.name = `ext_wall_${floor}_${spec.dir}`;
    const wallOpenings = openings.filter((o) => o.wall === spec.dir);

    // Determine passable exterior openings (HST North leaf, Front Entry door, Kotłownia ext_p_w3 & Warsztat ext_p_n1)
    const segOpenings = wallOpenings.map((o) => {
      if (o.kind === 'hst-slider' || o.kind === 'entry-door' || o.kind === 'door' || o.kind === 'door-double') {
        return { a0: o.a0, a1: o.a1, y0: o.y0, y1: o.y1, passable: true };
      }
      return { a0: o.a0, a1: o.a1, y0: o.y0, y1: o.y1, passable: false };
    });

    buildSegmentedWall({
      parent: wallGroup,
      colliders,
      axis: spec.axis,
      fixed0: spec.fixed0,
      fixed1: spec.fixed1,
      span0: spec.span0,
      span1: spec.span1,
      yBase,
      yTop,
      openings: segOpenings,
      material: spec.material,
      uvScale: spec.uvScale,
      floor,
      namePrefix: `ext_${floor}_${spec.dir}`,
    });

    // Populate window/door joinery for each opening
    for (const op of wallOpenings) {
      if (op.kind === 'hst-slider') {
        buildHstPatioSlider({ parent: wallGroup, opening: op, mats, interactives });
        // Fixed south leaf of HST still collides; North leaf Z=3.55..5.55 stays walk-through!
        addCollider(colliders, HOUSE.W, HOUSE.W + ext, (op.a0 + op.a1) * 0.5, op.a1, yBase, yTop, floor);
      } else if (op.kind === 'entry-door') {
        buildFrontEntryDoor({ parent: wallGroup, opening: op, mats, interactives });
        // Fixed glass sidelight collides; oak entry door X=6.43..7.50 stays walk-through!
        addCollider(colliders, op.a0, op.a0 + 0.88, HOUSE.D, HOUSE.D + ext, yBase, yTop, floor);
      } else if (op.kind === 'door' || op.kind === 'door-double') {
        buildExteriorUtilityDoor({ parent: wallGroup, opening: op, mats, interactives });
      } else {
        buildStandardWindow({
          parent: wallGroup,
          id: op.id,
          wall: spec.dir,
          a0: op.a0,
          a1: op.a1,
          y0: op.y0,
          y1: op.y1,
          mats,
          kind: op.kind,
        });
      }
    }

    // Modern Barn exterior architectural details (attached to wallGroup so Auto-Cutaway hides them cleanly)
    if (spec.dir === 'W' || spec.dir === 'E') {
      // Smooth ~35 cm exteriorPlaster vertical perimeter frames flanking the brick-slip gable facades
      const borderW = 0.35;
      const px0 = spec.dir === 'W' ? (-ext - 0.006) : (HOUSE.W + ext - 0.002);
      const px1 = spec.dir === 'W' ? (-ext + 0.002) : (HOUSE.W + ext + 0.006);
      wallGroup.add(makeBox(px0, px1, yBase, yTop, -ext, -ext + borderW, mats.exteriorPlaster, { castShadow: false }));
      wallGroup.add(makeBox(px0, px1, yBase, yTop, HOUSE.D + ext - borderW, HOUSE.D + ext, mats.exteriorPlaster, { castShadow: false }));
      // Smooth light-grey plaster plinth band behind NE pergola on lower East gable (Z=-0.45..3.40, Y=0..0.95 per nowy4.jpg)
      if (spec.dir === 'E' && floor === 'parter') {
        wallGroup.add(makeBox(HOUSE.W + ext - 0.001, HOUSE.W + ext + 0.008, 0.00, 0.95, -ext, 3.40, mats.exteriorPlaster, { castShadow: false, name: 'east_pergola_plinth' }));
      }
    } else {
      // Crisp dark horizontal architectural reveal grooves (bonie, 1.8 cm tall) per nowy5.jpg, nowy7.jpg & bez_zaluzji2.jpg
      const grooveMat = new THREE.MeshStandardMaterial({ color: 0x525452, roughness: 0.78, metalness: 0.05 });
      const gz0 = spec.dir === 'N' ? (-ext - 0.004) : (HOUSE.D + ext - 0.001);
      const gz1 = spec.dir === 'N' ? (-ext + 0.001) : (HOUSE.D + ext + 0.004);
      const grooveYs = floor === 'parter'
        ? (spec.dir === 'N' ? [0.06, 2.502, 3.135] : [2.502, 3.135])
        : [5.502];
      const grooveXEnd = (floor === 'pietro' && spec.dir === 'S') ? 12.00 : HOUSE.W;
      for (const gy of grooveYs) {
        wallGroup.add(makeBox(0, grooveXEnd, gy, gy + 0.018, gz0, gz1, grooveMat, { castShadow: false }));
      }
      // Brick-slip spandrel aprons directly beneath all 6 South upper windows (per bez_zaluzji2.jpg):
      // West 4 windows above carport roof: Y=3.02..3.975; East 2 windows (ext_f_s5 & s6) drop cleanly to Y=2.55..3.975!
      if (floor === 'pietro' && spec.dir === 'S') {
        for (const op of wallOpenings) {
          if (op.y0 > LEVELS.PIETRO_FFL + 0.1) {
            const dropY0 = (op.id === 'ext_f_s5' || op.id === 'ext_f_s6') ? 2.55 : 3.02;
            wallGroup.add(makeBox(
              op.a0, op.a1,
              dropY0, op.y0 - 0.025,
              HOUSE.D + ext - 0.002, HOUSE.D + ext + 0.009,
              mats.exteriorBrick,
              { uvScale: BRICK_UV_SCALE, castShadow: false, name: `spandrel_brick_${op.id}` }
            ));
          }
        }
      }
    }

    parentGroup.add(wallGroup);
    cutawayWalls.push({ group: wallGroup, nx: spec.nx, nz: spec.nz, floor });
  }
}

/**
 * Builds Parter & Piętro floors and the 35 cm inter-floor slab (automatically
 * leaving open VOID_POLY and the staircase shaft).
 */
function buildFloorsAndSlab({ parterGroup, pietroGroup, mats }) {
  // 1. Parter room floors (Y = -0.02..0.00)
  for (const room of ROOMS.parter) {
    const mat = mats[room.floorMat] || mats.oakHerringbone;
    const uvScale = FLOOR_UV_SCALE[room.floorMat] || 0.25;
    parterGroup.add(makeBox(room.x0, room.x1, -0.02, 0.0, room.z0, room.z1, mat, {
      uvScale,
      castShadow: false,
      receiveShadow: true,
      name: `floor_${room.id}`,
    }));
  }

  // Parter continuous oak herringbone outside stair shaft + seamless terrazzoGround across the full open under-stair storage space (X=5.55..7.63)
  parterGroup.add(makeBox(7.63, 8.00, -0.02, 0.0, 0.0, 2.80, mats.oakHerringbone, {
    uvScale: FLOOR_UV_SCALE.oakHerringbone, castShadow: false, name: 'floor_under_stairs_e',
  }));
  parterGroup.add(makeBox(6.53, 7.63, -0.02, 0.0, 2.40, 2.80, mats.oakHerringbone, {
    uvScale: FLOOR_UV_SCALE.oakHerringbone, castShadow: false, name: 'floor_under_stairs_entry',
  }));
  parterGroup.add(makeBox(5.55, 6.53, -0.02, 0.0, 2.68, 2.80, mats.oakHerringbone, {
    uvScale: FLOOR_UV_SCALE.oakHerringbone, castShadow: false, name: 'floor_under_stairs_s',
  }));
  parterGroup.add(makeBox(5.55, 6.53, -0.02, 0.0, 0.0, 2.68, mats.terrazzoGround, {
    uvScale: FLOOR_UV_SCALE.terrazzoGround, castShadow: false, receiveShadow: true, name: 'floor_under_stairs_alcove',
  }));
  parterGroup.add(makeBox(6.53, 7.63, -0.02, 0.0, 0.0, 2.40, mats.terrazzoGround, {
    uvScale: FLOOR_UV_SCALE.terrazzoGround, castShadow: false, receiveShadow: true, name: 'floor_under_stairs_winder',
  }));
  // In-scope oak herringbone inside recessed Corridor Utility Closet alcove (X=3.69..5.30, Z=3.35..3.95)
  parterGroup.add(makeBox(3.69, 5.30, -0.02, 0.0, 3.35, 3.95, mats.oakHerringbone, {
    uvScale: FLOOR_UV_SCALE.oakHerringbone, castShadow: false, name: 'floor_corridor_closet',
  }));
  // Threshold fills (flush at Y=-0.02..-0.001) so doorways never expose seams
  const parterThresholds = [
    [5.90, 7.40, 5.35, 5.60, 'tileKasbah'], // Wiatrołap R20 portal
    [5.55, 7.50, 8.15, 8.27, 'tileKasbah'],     // Front entry interior reveal to aluminum threshold
    [2.51, 3.41, 5.35, 5.47, 'terrazzoGround'], // Guest Bath door
    [5.45, 5.55, 6.55, 7.35, 'tileKasbah'],     // Garderoba pocket door
    [9.37, 9.49, 6.47, 7.35, 'oakHerringbone'], // Spiżarnia passage (aligned with Kitchen Hawa portal)
    [2.30, 2.42, 4.14, 5.04, 'oakHerringbone'], // OOS utility door
    [2.52, 3.42, 3.83, 3.95, 'oakHerringbone'], // OOS NW guest door
    [5.30, 5.55, 1.72, 2.62, 'terrazzoGround'], // Under-stair storage access from Warsztat
    [2.70, 4.50, -0.17, 0.00, 'terrazzoGround'], // Warsztat ext_p_n1 exterior reveal threshold
    [-0.17, 0.00, 6.85, 7.75, 'terrazzoGround'], // Kotłownia ext_p_w3 exterior reveal threshold
  ];
  for (const [x0, x1, z0, z1, matKey] of parterThresholds) {
    parterGroup.add(makeBox(x0, x1, -0.02, -0.001, z0, z1, mats[matKey], {
      uvScale: FLOOR_UV_SCALE[matKey] || 0.25, castShadow: false,
    }));
  }

  // 2. Inter-floor structural slab (Y = 2.801..3.149) in pietroGroup
  // Exact complement of Staircase shaft (5.55..7.75, 0..2.80) U VOID_POLY
  const slabZones = [
    [0.00, 5.55, 0.00, 8.15],    // West wing
    [5.55, 12.40, 2.80, 8.15],   // Central & South gallery/rooms
    [12.40, 15.15, 2.55, 8.15],  // East wing (Garderoba + Sypialnia Master)
  ];
  for (let i = 0; i < slabZones.length; i++) {
    const [x0, x1, z0, z1] = slabZones[i];
    pietroGroup.add(makeBox(x0, x1, LEVELS.PARTER_CEIL + 0.001, LEVELS.PIETRO_FFL - 0.001, z0, z1, mats.wallWhite, {
      castShadow: true,
      receiveShadow: true,
      name: `interfloor_slab_${i}`,
    }));
  }

  // 3. Piętro room finished floors (Y = 3.142..3.152)
  for (const room of ROOMS.pietro) {
    const mat = mats[room.floorMat] || mats.oakHerringbone;
    const uvScale = FLOOR_UV_SCALE[room.floorMat] || 0.25;
    pietroGroup.add(makeBox(room.x0, room.x1, LEVELS.PIETRO_FFL - 0.008, LEVELS.PIETRO_FFL + 0.002, room.z0, room.z1, mat, {
      uvScale,
      castShadow: false,
      receiveShadow: true,
      name: `floor_${room.id}`,
    }));
  }

  // Piętro doorway threshold fills
  const pietroThresholds = [
    [5.30, 5.55, 2.80, 4.05, 'oakHerringbone'], // Corridor sliding doors
    [4.10, 5.00, 5.35, 5.47, 'terrazzoKids'],   // Kids' Bath door
    [11.30, 12.20, 4.05, 4.17, 'oakHerringbone'], // Master Bedroom door
    [11.041, 11.10, 7.10, 7.90, 'oakHerringbone'], // Master Bath secret door
    [14.10, 15.00, 4.47, 4.59, 'oakHerringbone'], // Master Closet R45 arch
    [3.38, 3.50, 2.28, 3.18, 'oakHerringbone'], // OOS NW door (02.pdf)
    [3.38, 3.50, 4.40, 5.30, 'oakHerringbone'], // OOS SW door (opening Z=4.40..5.30)
    [4.20, 5.10, 2.01, 2.13, 'oakHerringbone'], // Schowek door (02.pdf)
    [6.30, 7.20, 4.05, 4.17, 'oakHerringbone'], // Gabinet door
    [8.98, 9.88, 4.05, 4.17, 'oakHerringbone'], // Pralnia door (02.pdf)
  ];
  for (const [x0, x1, z0, z1, matKey] of pietroThresholds) {
    pietroGroup.add(makeBox(x0, x1, LEVELS.PIETRO_FFL - 0.008, LEVELS.PIETRO_FFL + 0.001, z0, z1, mats[matKey], {
      uvScale: FLOOR_UV_SCALE[matKey] || 0.25, castShadow: false,
    }));
  }
}

/**
 * Builds all Parter interior walls, portals, and interactive doors.
 */
function buildParterInteriorWalls({ parterGroup, colliders, mats, interactives }) {
  const H = LEVELS.PARTER_CEIL; // 2.80

  // 1. Load-bearing 25 cm West stair wall with open plastered 90×210 portal into under-stair RACK alcove (Z=1.72..2.62, NO door per #97)
  // + Hol <-> Korytarz R22 rounded arch portal & (5.55, 2.80) corner fillet
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'Z',
    fixed0: 5.30, fixed1: 5.55, span0: 0.00, span1: 3.95,
    yBase: 0, yTop: H,
    openings: [{ a0: 1.72, a1: 2.62, y0: 0, y1: 2.10, passable: true }],
    material: mats.wallWhite, floor: 'parter', namePrefix: 'p_stair_w',
  });
  buildHolCorridorRoundedPortal({ parent: parterGroup, mats });

  // 2. West OOS partitions
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'X',
    fixed0: 2.20, fixed1: 2.32, span0: 0.00, span1: 2.30,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_oos_n',
  });
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'X',
    fixed0: 5.88, fixed1: 6.00, span0: 0.00, span1: 2.30,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_oos_sw',
  });
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'Z',
    fixed0: 2.30, fixed1: 2.42, span0: 2.20, span1: 8.15,
    yBase: 0, yTop: H,
    openings: [{ a0: 4.14, a1: 5.04, y0: 0, y1: 2.10, passable: true }],
    material: mats.wallWhite, floor: 'parter', namePrefix: 'p_oos_e',
  });
  buildSwingInteriorDoor({
    parent: parterGroup, interactives, id: 'door_oos_p_wm', label: 'Drzwi Gościnny / Craftroom (parter)',
    axis: 'Z', wall0: 2.30, wall1: 2.42, open0: 4.14, open1: 5.04, yBase: 0,
    hingeAtEnd: false, swingDir: -1,
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });

  // North corridor wall West of recessed closet alcove (X=2.42..3.69, Z=3.83..3.95)
  // Leaves X=3.69..5.30, Z=3.35..3.95 completely open for the 161x60 cm Corridor Utility Closet!
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'X',
    fixed0: 3.83, fixed1: 3.95, span0: 2.42, span1: 3.69,
    yBase: 0, yTop: H,
    openings: [{ a0: 2.52, a1: 3.42, y0: 0, y1: 2.10, passable: true }],
    material: mats.wallWhite, floor: 'parter', namePrefix: 'p_hol_w_n',
  });
  buildSwingInteriorDoor({
    parent: parterGroup, interactives, id: 'door_oos_p_nw', label: 'Drzwi Warsztat / Ogród (parter)',
    axis: 'X', wall0: 3.83, wall1: 3.95, open0: 2.52, open1: 3.42, yBase: 0,
    hingeAtEnd: false, swingDir: -1,
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });
  // Recessed Corridor Utility Closet enclosure walls (West side X=3.57..3.69 & North back Z=3.23..3.35)
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'Z',
    fixed0: 3.57, fixed1: 3.69, span0: 3.35, span1: 3.83,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_closet_alcove_w',
  });
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'X',
    fixed0: 3.23, fixed1: 3.35, span0: 3.57, span1: 5.30,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_closet_alcove_n',
  });
  // Keep FPS player from walking inside closet carcass while keeping front doors clickable/openable
  addCollider(colliders, 3.69, 5.30, 3.35, 3.78, 0, H, 'parter');

  // 3. Guest Bath (Łazienka Parter) & Garderoba North wall (Z=5.35..5.47)
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'X',
    fixed0: 5.35, fixed1: 5.47, span0: 2.42, span1: 5.55,
    yBase: 0, yTop: H,
    openings: [{ a0: 2.51, a1: 3.41, y0: 0, y1: 2.10, passable: true }],
    material: mats.wallWhite, floor: 'parter', namePrefix: 'p_laz_gard_n',
  });
  buildSwingInteriorDoor({
    parent: parterGroup, interactives, id: 'door_laz_parter', label: 'Drzwi Łazienka Parter',
    axis: 'X', wall0: 5.35, wall1: 5.47, open0: 2.51, open1: 3.41, yBase: 0,
    hingeAtEnd: false, swingDir: -1, // Swings North into p_hol_w
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });

  // Partition between Guest Bath & Garderoba (X=3.96..4.08)
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'Z',
    fixed0: 3.96, fixed1: 4.08, span0: 5.47, span1: 8.15,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_laz_gard_div',
  });

  // 4. Garderoba 10 cm Pocket Wall + Interactive Sliding Oak Pocket Door
  buildGarderobaPocketWall({ parent: parterGroup, colliders, mats, interactives });

  // 5. Wiatrołap 25 cm North Wall with R20 Rounded Open Portal (X=5.90..7.40, H=2.48)
  buildWiatrolapRoundedPortal({ parent: parterGroup, colliders, mats });

  // 6. Wiatrołap / Spiżarnia dividing wall (X=7.75..7.87)
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'Z',
    fixed0: 7.75, fixed1: 7.87, span0: 5.35, span1: 8.15,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_wiat_spiz',
  });

  // 7. Spiżarnia North wall + 70 cm Kuchnia Side-by-Side stub (Z=5.35..5.47, X=7.87..10.19) & East wall (X=9.37..9.49) with 78 cm Hawa passage
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'X',
    fixed0: 5.35, fixed1: 5.47, span0: 7.87, span1: 10.19,
    yBase: 0, yTop: H, material: mats.wallWhite, floor: 'parter', namePrefix: 'p_spiz_n',
  });
  buildSegmentedWall({
    parent: parterGroup, colliders, axis: 'Z',
    fixed0: 9.37, fixed1: 9.49, span0: 5.47, span1: 8.15,
    yBase: 0, yTop: H,
    openings: [{ a0: 6.47, a1: 7.35, y0: 0, y1: 2.20, passable: true }],
    material: mats.wallWhite, floor: 'parter', namePrefix: 'p_spiz_e',
  });
}

/**
 * Builds all Piętro interior walls, R45 Master Closet arch, Pralnia laundry cutout,
 * and interactive doors.
 */
function buildPietroInteriorWalls({ pietroGroup, colliders, mats, interactives }) {
  const y0 = LEVELS.PIETRO_FFL;   // 3.15
  const y1 = LEVELS.PIETRO_CEIL;  // 5.75

  // 1. West OOS rooms dividing walls (X=3.38..3.50 & Z=3.93..4.05)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'X',
    fixed0: 3.93, fixed1: 4.05, span0: 0.00, span1: 3.38,
    yBase: y0, yTop: y1, material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_oos_w_div',
  });
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'Z',
    fixed0: 3.38, fixed1: 3.50, span0: 0.00, span1: 8.15,
    yBase: y0, yTop: y1,
    openings: [
      { a0: 2.28, a1: 3.18, y0, y1: y0 + 2.10, passable: true },
      { a0: 4.40, a1: 5.30, y0, y1: y0 + 2.10, passable: true },
    ],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_oos_w_e',
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_oos_f_nw', label: 'Drzwi Pokój Chłopca 1 (5 l.)',
    axis: 'Z', wall0: 3.38, wall1: 3.50, open0: 2.28, open1: 3.18, yBase: y0,
    hingeAtEnd: true, swingDir: -1,
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_oos_f_sw', label: 'Drzwi Pokój Chłopca 2 (2 l.)',
    axis: 'Z', wall0: 3.38, wall1: 3.50, open0: 4.40, open1: 5.30, yBase: y0,
    hingeAtEnd: false, swingDir: -1,
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });

  // 2. Schowek South wall (Z=2.01..2.13, 02.pdf: X=4.20..5.10 swinging South outward into Korytarz Dzieci)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'X',
    fixed0: 2.01, fixed1: 2.13, span0: 3.50, span1: 5.30,
    yBase: y0, yTop: y1,
    openings: [{ a0: 4.20, a1: 5.10, y0, y1: y0 + 2.10, passable: true }],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_oos_nm_s',
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_oos_f_nm', label: 'Drzwi Schowek (piętro)',
    axis: 'X', wall0: 2.01, wall1: 2.13, open0: 4.20, open1: 5.10, yBase: y0,
    hingeAtEnd: false, swingDir: 1, // Swings South outward into Korytarz Dzieci per 02.pdf
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });

  // 3. Kids' Bath (Łazienka Dzieci) North wall (Z=5.35..5.47) + door_laz_dzieci
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'X',
    fixed0: 5.35, fixed1: 5.47, span0: 3.50, span1: 5.30,
    yBase: y0, yTop: y1,
    openings: [{ a0: 4.10, a1: 5.00, y0, y1: y0 + 2.10, passable: true }],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_laz_dzieci_n',
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_laz_dzieci', label: 'Drzwi Łazienka Dzieci',
    axis: 'X', wall0: 5.35, wall1: 5.47, open0: 4.10, open1: 5.00, yBase: y0,
    hingeAtEnd: true, swingDir: -1, // Swings North into f_hol_w
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });

  // 4. West 25 cm Load-Bearing Wall (X=5.30..5.55, Z=0..8.15) with full-height (2.60 m) corridor sliding doors
  //    100% solid load-bearing masonry core beside Kids' Bathtub (preserves structure & Gabinet acoustics!)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'Z',
    fixed0: 5.30, fixed1: 5.55, span0: 0.00, span1: 8.15,
    yBase: y0, yTop: y1,
    openings: [{ a0: 2.80, a1: 4.05, y0, y1, passable: true }],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_stair_w',
  });
  buildPietroCorridorSlidingDoors({ parent: pietroGroup, mats, interactives });

  // 5. East side of staircase (X=7.75..8.00, Z=0..2.80) is OPEN to the double-height dining void!

  // 6. Corridor South Wall (Z=4.05..4.17, X=5.55..12.40)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'X',
    fixed0: 4.05, fixed1: 4.17, span0: 5.55, span1: 12.40,
    yBase: y0, yTop: y1,
    openings: [
      { a0: 6.30, a1: 7.20, y0, y1: y0 + 2.10, passable: true },   // Gabinet
      { a0: 8.98, a1: 9.88, y0, y1: y0 + 2.10, passable: true },   // Pralnia (02.pdf)
      { a0: 11.30, a1: 12.20, y0, y1: y0 + 2.10, passable: true }, // Master Bedroom entry
    ],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_corridor_s',
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_oos_f_ms', label: 'Drzwi Gabinet (piętro)',
    axis: 'X', wall0: 4.05, wall1: 4.17, open0: 6.30, open1: 7.20, yBase: y0,
    hingeAtEnd: false, swingDir: 1,
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_oos_f_pralnia', label: 'Drzwi Pralnia',
    axis: 'X', wall0: 4.05, wall1: 4.17, open0: 8.98, open1: 9.88, yBase: y0,
    hingeAtEnd: true, swingDir: -1, // Hinged East (9.88), swings North outward onto Antresola per 02.pdf (frees sw_F19A/B!)
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_syp_master', label: 'Drzwi Sypialnia Master',
    axis: 'X', wall0: 4.05, wall1: 4.17, open0: 11.30, open1: 12.20, yBase: y0,
    hingeAtEnd: false, swingDir: 1, // Hinged West (11.34), swings South into f_syp_neck (frees sw_F13A_d & F_SKT_11!)
    leafMat: mats.whiteMdf, frameMat: mats.whiteMdf, handleMat: mats.brushedNickel,
  });

  // 7. Wall between OOS Mid-South and Pralnia/Master Bath (X=8.00..8.12)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'Z',
    fixed0: 8.00, fixed1: 8.12, span0: 4.17, span1: 8.15,
    yBase: y0, yTop: y1, material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_pral_w',
  });

  // 8. Wall between Pralnia & Master Bath (Z=5.98..6.10) with clean Laundry Drawer Cutout
  // Cutout X=10.62..10.96, Y=3.55..3.93 matches darkOak pass-through sleeve in bathrooms.js with zero gaps
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'X',
    fixed0: 5.98, fixed1: 6.10, span0: 8.12, span1: 10.98,
    yBase: y0, yTop: y1,
    openings: [{ a0: 10.62, a1: 10.96, y0: 3.55, y1: 3.93, passable: false }],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_pral_laz_div',
  });

  // 9. Wall between (Pralnia + Master Bath) and Master Bedroom (X=10.98..11.10)
  // + Secret wallpapered door (door_laz_master, Z=7.10..7.90, swings East)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'Z',
    fixed0: 10.98, fixed1: 11.10, span0: 4.17, span1: 8.15,
    yBase: y0, yTop: y1,
    openings: [{ a0: 7.10, a1: 7.90, y0, y1: y0 + 2.10, passable: true }],
    material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_laz_syp_div',
  });
  buildSwingInteriorDoor({
    parent: pietroGroup, interactives, id: 'door_laz_master', label: 'Ukryte drzwi Łazienka Master',
    axis: 'Z', wall0: 10.98, wall1: 11.10, open0: 7.10, open1: 7.90, yBase: y0,
    hingeAtEnd: false, swingDir: 1, // Swings East into Sypialnia Master; hinge on NORTH side
    leafMat: mats.wallpaperLinen,
    backMat: mats.wallWhite,
    frameMat: mats.wallWhite,
    handleMat: mats.brushedNickel,
    secretFlush: true,
  });

  // 10. Garderoba Master walls (North facing void Z=2.55..2.67, West terminating gallery X=12.40..12.52)
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'X',
    fixed0: 2.55, fixed1: 2.67, span0: 12.40, span1: 15.15,
    yBase: y0, yTop: y1, material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_gard_n',
  });
  buildSegmentedWall({
    parent: pietroGroup, colliders, axis: 'Z',
    fixed0: 12.40, fixed1: 12.52, span0: 2.67, span1: 4.47,
    yBase: y0, yTop: y1, material: mats.wallWhite, floor: 'pietro', namePrefix: 'f_gard_w',
  });

  // 11. Master Bedroom -> Master Closet South wall with R45 Semicircular Arch (X=14.10..15.00, Z=4.47..4.59)
  buildMasterClosetArch({ parent: pietroGroup, colliders, mats });
}

/**
 * Builds Parter ceilings (with olive Wiatrołap ceiling + 30 cm drop band & sage Guest Bath ceiling)
 * and Piętro ceilings (with signature wavy burgundy/green painted corridor strip).
 */
function buildCeilings({ ceilingParterGroup, ceilingPietroGroup, mats, interactives }) {
  const cY0 = LEVELS.PARTER_CEIL - 0.01;
  const cY1 = LEVELS.PARTER_CEIL + 0.002;

  // Parter white ceilings (avoiding Void, Staircase, Wiatrołap, and Łazienka Parter)
  const parterWhiteRects = [
    [0.00, 5.55, 0.00, 5.47],   // NW OOS + Korytarz
    [0.00, 2.42, 5.47, 8.15],   // SW OOS
    [3.96, 5.55, 5.47, 8.15],   // Garderoba
    [5.55, 12.40, 2.80, 5.47],  // Hol + Salon South of void
    [7.75, 15.15, 5.47, 8.15],  // Spiżarnia + Kuchnia
    [12.40, 15.15, 2.55, 5.47], // East Salon South of void
  ];
  for (let i = 0; i < parterWhiteRects.length; i++) {
    const [x0, x1, z0, z1] = parterWhiteRects[i];
    ceilingParterGroup.add(makeBox(x0, x1, cY0, cY1, z0, z1, mats.wallWhite, {
      castShadow: false, receiveShadow: true, name: `ceil_parter_${i}`,
    }));
  }

  // Wiatrołap deep olive green painted ceiling + 30 cm wall drop band (Y=2.50..2.79)
  ceilingParterGroup.add(makeBox(5.55, 7.75, cY0, cY1, 5.47, 8.15, mats.wallOliveVestibule, {
    castShadow: false, receiveShadow: true, name: 'ceil_wiatrolap_olive',
  }));
  const dropY0 = 2.50;
  const dropY1 = cY0;
  const bandT = 0.005;
  // 4 inner wall drop bands inside Wiatrołap (X=5.55..7.75, Z=5.60..8.15)
  ceilingParterGroup.add(makeBox(5.552, 5.552 + bandT, dropY0, dropY1, 5.602, 8.148, mats.wallOliveVestibule, { castShadow: false }));
  ceilingParterGroup.add(makeBox(7.748 - bandT, 7.748, dropY0, dropY1, 5.602, 8.148, mats.wallOliveVestibule, { castShadow: false }));
  ceilingParterGroup.add(makeBox(5.552, 7.748, dropY0, dropY1, 5.602, 5.602 + bandT, mats.wallOliveVestibule, { castShadow: false }));
  ceilingParterGroup.add(makeBox(5.552, 7.748, dropY0, dropY1, 8.148 - bandT, 8.148, mats.wallOliveVestibule, { castShadow: false }));

  // Łazienka Parter sage green painted ceiling
  ceilingParterGroup.add(makeBox(2.42, 3.96, cY0, cY1, 5.47, 8.15, mats.wallGreenCorridor, {
    castShadow: false, receiveShadow: true, name: 'ceil_laz_parter_sage',
  }));

  // Piętro flat ceilings & attic slab (Y=5.75..5.93), split cleanly around BOTH VOID_POLY AND the
  // exact 120×70 cm WS Flush GK Attic Hatch structural opening in 2/10 Korytarz (X=5.75..6.95, Z=2.93..3.63 — 13 cm from stair line per PEES.STUDIO!)
  const wsX0 = 5.75, wsX1 = 6.95;
  const wsZ0 = 2.93, wsZ1 = 3.63;
  const pietroFlatCeilZones = [
    [0.00, wsX0, 0.00, HOUSE.D],    // West wing up to WS hatch West edge
    [wsX1, 8.00, 0.00, HOUSE.D],    // East of WS hatch to void line
    [wsX0, wsX1, 0.00, wsZ0],       // North of WS hatch (above stair shaft)
    [wsX0, wsX1, wsZ1, HOUSE.D],    // South of WS hatch (above Gabinet)
    [8.00, 12.40, 2.80, HOUSE.D],   // Central Piętro South of void (Antresola / Pralnia / Master Bath)
    [12.40, HOUSE.W, 2.55, HOUSE.D], // East Piętro South of void (Garderoba + Sypialnia Master)
  ];
  for (let i = 0; i < pietroFlatCeilZones.length; i++) {
    const [x0, x1, z0, z1] = pietroFlatCeilZones[i];
    ceilingPietroGroup.add(makeBox(x0, x1, LEVELS.PIETRO_CEIL, LEVELS.ATTIC_SLAB_TOP, z0, z1, mats.wallWhite, {
      castShadow: true, receiveShadow: true, name: `ceil_pietro_main_${i}`,
    }));
  }

  // Interactive FAKRO LWK/LTK 70×120 cm Insulated Attic Hatch ("WS — wyłaz strychowy" per 02.pdf) + Folding Pine Ladder
  {
    const wsGroup = new THREE.Group();
    wsGroup.name = 'pietro_ws_attic_hatch';
    ceilingPietroGroup.add(wsGroup);

    const yCeil = LEVELS.PIETRO_CEIL; // 5.75
    const yBoxTop = LEVELS.ATTIC_SLAB_TOP + 0.14; // 6.07 (insulated pine frame rising into attic wool layer)
    const frameT = 0.024;
    const trimW = 0.036;
    const atticDarkMat = new THREE.MeshStandardMaterial({ color: 0x1d1c1a, roughness: 0.96, metalness: 0 });
    const fakroRedMat = new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.42, metalness: 0.35 });

    // 1) Pine-wood interior box lining inside the 20 cm RC slab cutout (open straight up into walkable attic!)
    const yAtticFloor = 5.95;
    wsGroup.add(makeBox(wsX0, wsX0 + frameT, yCeil, yAtticFloor, wsZ0, wsZ1, mats.naturalOak, { castShadow: false }));
    wsGroup.add(makeBox(wsX1 - frameT, wsX1, yCeil, yAtticFloor, wsZ0, wsZ1, mats.naturalOak, { castShadow: false }));
    wsGroup.add(makeBox(wsX0 + frameT, wsX1 - frameT, yCeil, yAtticFloor, wsZ0, wsZ0 + frameT, mats.naturalOak, { castShadow: false }));
    wsGroup.add(makeBox(wsX0 + frameT, wsX1 - frameT, yCeil, yAtticFloor, wsZ1 - frameT, wsZ1, mats.naturalOak, { castShadow: false }));

    // 2) Flush GK-integrated perimeter shadow-gap reveal ("właz zlicowany z płytą G-K", crisp 4 mm recessed reveal at Y=5.749..5.756)
    const gapW = 0.005;
    wsGroup.add(makeBox(wsX0, wsX1, yCeil - 0.001, yCeil + 0.006, wsZ0, wsZ0 + gapW, atticDarkMat, { castShadow: false }));
    wsGroup.add(makeBox(wsX0, wsX1, yCeil - 0.001, yCeil + 0.006, wsZ1 - gapW, wsZ1, atticDarkMat, { castShadow: false }));
    wsGroup.add(makeBox(wsX0, wsX0 + gapW, yCeil - 0.001, yCeil + 0.006, wsZ0 + gapW, wsZ1 - gapW, atticDarkMat, { castShadow: false }));
    wsGroup.add(makeBox(wsX1 - gapW, wsX1, yCeil - 0.001, yCeil + 0.006, wsZ0 + gapW, wsZ1 - gapW, atticDarkMat, { castShadow: false }));

    // 3) Interactive Fakro LWT Super Thermo 70×120 cm (H=280 cm) 3-Section Unfolding Pine Attic Ladder
    //    Hinged on WEST short edge (X = wsX0 + frameT + 0.003 = 5.785, Z = 3.28), extending EAST (+X):
    //    - Closed (t=0): insulated white hatch flush with ceiling; 3 ladder sections stacked in Z-accordion ON TOP (+Y).
    //    - Open (t=1): rotation.z = -65° swings trapdoor DOWN-EAST with the ladder facing UP-EAST toward the climber!
    //      Feet land flush on Antresola floor at X = 7.00, Y = 3.15 — climber ascends straight UP through the 5.75..6.95 opening!
    const leafW = (wsX1 - wsX0) - frameT * 2 - 0.006; // 1.146 m (along +X)
    const leafD = (wsZ1 - wsZ0) - frameT * 2 - 0.006; // 0.646 m (along Z)
    const leafPivot = new THREE.Group();
    leafPivot.name = 'ws_attic_hatch_pivot';
    leafPivot.position.set(wsX0 + frameT + 0.003, yCeil + 0.002, (wsZ0 + wsZ1) * 0.5);
    wsGroup.add(leafPivot);

    // 8 cm super-insulated white trapdoor panel (extends local x = 0..leafW, z = -leafD/2..+leafD/2)
    const panel = makeBox(0, leafW, 0, 0.068, -leafD * 0.5, leafD * 0.5, mats.whiteMdf, { castShadow: false, name: 'ws_hatch_leaf' });
    leafPivot.add(panel);
    // Subtle recessed brushed-nickel push-latch keyhole ring on underside near East edge
    const latch = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.006, 14), mats.brushedNickel);
    latch.position.set(leafW - 0.085, -0.002, 0);
    latch.castShadow = false;
    leafPivot.add(latch);
    const latchPin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.007, 0.004), mats.matteBlack);
    latchPin.position.set(leafW - 0.085, -0.003, 0);
    leafPivot.add(latchPin);

    // Helper: build one pine ladder section extending along local +X from x=0 to x=+secLen (width ladW=0.38 m along Z)
    const secLen = 0.957; // 3 × 0.957 = 2.871 m -> at -65° slope reaches exact Y = 3.150 m at X = 7.00 m!
    const ladW = 0.38;
    const stringerH = 0.072;
    const stringerT = 0.022;
    const buildLadderSection = (parent, len, { addHandrail = false, addFeet = false } = {}) => {
      for (const sz of [-ladW * 0.5, ladW * 0.5]) {
        parent.add(makeBox(0, len, 0, stringerH, sz - stringerT * 0.5, sz + stringerT * 0.5, mats.naturalOak, { castShadow: false }));
      }
      for (let i = 0; i < 4; i++) {
        const tx = len * ((i + 0.5) / 4);
        parent.add(makeBox(tx - 0.042, tx + 0.042, 0.014, 0.042, -ladW * 0.5 + stringerT * 0.5, ladW * 0.5 - stringerT * 0.5, mats.naturalOak, { castShadow: false }));
      }
      for (const sz of [-ladW * 0.5 - 0.014, ladW * 0.5 + 0.014]) {
        parent.add(makeBox(len - 0.045, len + 0.015, 0.01, stringerH - 0.01, sz - 0.004, sz + 0.004, mats.matteBlack, { castShadow: false }));
      }
      if (addHandrail) {
        const railZ = ladW * 0.5 + 0.032;
        parent.add(makeBox(0.06, len - 0.08, stringerH + 0.06, stringerH + 0.086, railZ - 0.012, railZ + 0.012, fakroRedMat, { castShadow: false }));
        parent.add(makeBox(0.06, 0.10, stringerH * 0.5, stringerH + 0.07, railZ - 0.010, railZ + 0.010, fakroRedMat, { castShadow: false }));
        parent.add(makeBox(len - 0.12, len - 0.08, stringerH * 0.5, stringerH + 0.07, railZ - 0.010, railZ + 0.010, fakroRedMat, { castShadow: false }));
      }
      if (addFeet) {
        for (const sz of [-ladW * 0.5, ladW * 0.5]) {
          parent.add(makeBox(len - 0.025, len + 0.016, -0.005, stringerH + 0.005, sz - 0.016, sz + 0.016, fakroRedMat, { castShadow: false }));
        }
      }
    };

    const sec1Group = new THREE.Group();
    sec1Group.position.set(0.04, 0.072, 0);
    leafPivot.add(sec1Group);
    buildLadderSection(sec1Group, secLen, { addHandrail: true });

    const sec2Pivot = new THREE.Group();
    sec2Pivot.position.set(secLen, stringerH, 0);
    sec1Group.add(sec2Pivot);
    const sec2Inner = new THREE.Group();
    sec2Inner.position.set(0, -stringerH, 0);
    sec2Pivot.add(sec2Inner);
    buildLadderSection(sec2Inner, secLen);

    const sec3Pivot = new THREE.Group();
    sec3Pivot.position.set(secLen, 0, 0);
    sec2Inner.add(sec3Pivot);
    buildLadderSection(sec3Pivot, secLen, { addFeet: true });

    const applyAtticLadderPose = (t) => {
      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const smooth = (v) => v * v * (3 - 2 * v);
      const pLeaf = smooth(clamp01(t / 0.42));
      const pSec2 = smooth(clamp01((t - 0.28) / 0.44));
      const pSec3 = smooth(clamp01((t - 0.54) / 0.46));
      leafPivot.rotation.z = -pLeaf * THREE.MathUtils.degToRad(65); // 0° -> -65° (top ladder faces UP-EAST!)
      sec2Pivot.rotation.z = (1 - pSec2) * Math.PI;                 // +180° -> 0°
      sec3Pivot.rotation.z = -(1 - pSec3) * Math.PI;                // -180° -> 0°
    };
    applyAtticLadderPose(0);

    if (interactives) {
      interactives.registerOpenable({
        id: 'pietro_ws_attic_hatch',
        label: 'Schody strychowe Fakro LWT 70×120 (otwórz, aby wejść na strych)',
        type: 'custom',
        object: leafPivot,
        closedVal: 0,
        openVal: 1,
        onUpdate: applyAtticLadderPose,
      });
    }
  }

  // Sloped 32-deg White Cathedral Ceiling over Double-Height Void (VOID_POLY: [8.00..15.15, 0..2.80/2.55])
  // Rises from (Z=0, Y=5.85) to (Z=2.80, Y=7.60); passes through Y=7.20 at Z=2.16 matching P_7A chandelier canopy!
  const catPitch = THREE.MathUtils.degToRad(LEVELS.ROOF_PITCH_DEG); // 32 deg
  const tanCat = Math.tan(catPitch);
  const cosCat = Math.cos(catPitch);
  const sinCat = Math.sin(catPitch);
  const catY0 = 5.85;
  const catYAtZ = (z) => catY0 + z * tanCat;
  const catT = 0.06;

  const addCathedralSlope = (x0, x1, z0, z1, name) => {
    const w = x1 - x0;
    const run = z1 - z0;
    const len = run / cosCat;
    const midZ = (z0 + z1) * 0.5;
    const midY = catYAtZ(midZ);
    const geo = new THREE.BoxGeometry(w, catT, len);
    const mesh = new THREE.Mesh(geo, mats.wallWhite);
    mesh.position.set((x0 + x1) * 0.5, midY + (catT * 0.5) * cosCat, midZ - (catT * 0.5) * sinCat);
    mesh.rotation.x = -catPitch;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    ceilingPietroGroup.add(mesh);
  };
  addCathedralSlope(8.00, 12.40, 0.00, 2.80, 'ceil_void_cathedral_w');
  addCathedralSlope(12.40, HOUSE.W, 0.00, 2.55, 'ceil_void_cathedral_e');

  // Interior white void wall extensions & vertical bulkheads above Y=5.75
  // North interior extension closing Y=5.75..5.86 at Z=0
  ceilingPietroGroup.add(makeBox(8.00, HOUSE.W, LEVELS.PIETRO_CEIL, catY0 + 0.02, -0.04, 0.00, mats.wallWhite, { name: 'void_ext_north' }));
  // South vertical bulkheads closing drop from cathedral slope down to flat Piętro ceiling (Z=2.80 & Z=2.55)
  ceilingPietroGroup.add(makeBox(8.00, 12.40, LEVELS.PIETRO_CEIL, catYAtZ(2.80) + 0.02, 2.80, 2.86, mats.wallWhite, { name: 'void_bulkhead_south_w' }));
  ceilingPietroGroup.add(makeBox(12.40, HOUSE.W, LEVELS.PIETRO_CEIL, catYAtZ(2.55) + 0.02, 2.55, 2.61, mats.wallWhite, { name: 'void_bulkhead_south_e' }));

  const addCathedralTrapezoid = (xMax, depth, z0, z1, name) => {
    const s = new THREE.Shape();
    s.moveTo(z0, LEVELS.PIETRO_CEIL);
    s.lineTo(z1, LEVELS.PIETRO_CEIL);
    s.lineTo(z1, catYAtZ(z1) + 0.02);
    s.lineTo(z0, catYAtZ(z0) + 0.02);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); // shape X -> +Z, extrude depth -> -X
    const m = new THREE.Mesh(g, mats.wallWhite);
    m.position.set(xMax, 0, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    m.name = name;
    ceilingPietroGroup.add(m);
  };
  addCathedralTrapezoid(8.00, 0.06, 0.00, 2.80, 'void_bulkhead_west');
  addCathedralTrapezoid(12.46, 0.06, 2.55, 2.80, 'void_bulkhead_step');
  addCathedralTrapezoid(HOUSE.W + 0.05, 0.05, 0.00, 2.55, 'void_ext_east_gable');

  // Kids' Bathroom (Łazienka Dzieci) signature painted sage-green rounded ceiling accent
  // Narrowed strictly to vanity alcove width (Z=5.92..6.84, extending East to X=4.55, R=0.35 per łazienkadzieci1/4.jpg)
  const kbX0 = 3.502;
  const kbXc = 4.37; // rect to X=4.37 + full half-circle R=0.46 (reach X=4.83)
  const kbZ0 = 5.92;
  const kbZ1 = 6.84;
  const kbR = 0.46;
  const kbZc = 6.38;
  const kbShape = new THREE.Shape();
  kbShape.moveTo(kbX0, kbZ0);
  kbShape.lineTo(kbXc, kbZ0);
  kbShape.absarc(kbXc, kbZc, kbR, -Math.PI / 2, Math.PI / 2, false);
  kbShape.lineTo(kbX0, kbZ1);
  kbShape.closePath();

  const kbGeo = new THREE.ShapeGeometry(kbShape, 24);
  kbGeo.rotateX(Math.PI / 2); // Front normal faces DOWN (-Y) into Łazienka Dzieci
  // Softer pastel putty-sage (0x949b8b) matching łazienkadzieci1.jpg
  const kidsBathCeilingSage = new THREE.MeshStandardMaterial({ color: 0x949b8b, roughness: 0.88, metalness: 0.0 });
  const kbMesh = new THREE.Mesh(kbGeo, kidsBathCeilingSage);
  kbMesh.position.y = 5.748;
  kbMesh.receiveShadow = true;
  kbMesh.name = 'ceil_laz_dzieci_green_accent';
  ceilingPietroGroup.add(kbMesh);

  // Piętro Corridor & Mezzanine ("Antresola") Signature Painted Green + 10 cm Burgundy Ceiling Wave
  // Updated PEES.STUDIO layout (Patrycja's revised proposal): trough glides cleanly SOUTH of the flush white
  // 120×70 cm WS attic hatch (X=5.75..6.95, Z=2.93..3.63), keeping the entire hatch on clean white ceiling
  // while framing the South half of Korytarz Dzieci (Z<=5.35) & Antresola (Z<=4.05) up to Master Bedroom (X=12.40)!
  {
    const waveX0 = 3.502;
    const waveMidX = 5.300; // boundary between Korytarz Dzieci (Z_max=5.35) and Portal/Antresola (Z_max=4.05)
    const waveX1 = 12.398;
    const waveHalfBand = 0.050; // 10 cm wide matte burgundy ribbon
    const waveCenterZ = (x) => 3.65 + 0.28 * Math.cos((2 * Math.PI * (x - 6.35)) / 2.94);

    // 1) Matte sage-green painted field SOUTH of the wave (2 exact polygons so it never bleeds into Gabinet/Łazienka)
    const ceilWaveGreenMat = new THREE.MeshStandardMaterial({ color: 0x6f8b76, roughness: 0.90, metalness: 0.0 });
    const buildGreenZone = (xa, xb, zMax, steps, name) => {
      const sh = new THREE.Shape();
      sh.moveTo(xa, zMax);
      sh.lineTo(xb, zMax);
      for (let i = steps; i >= 0; i--) {
        const x = xa + ((xb - xa) * i) / steps;
        sh.lineTo(x, Math.min(zMax - 0.004, waveCenterZ(x)));
      }
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh);
      geo.rotateX(Math.PI / 2); // face normal DOWN (-Y) into corridor
      const m = new THREE.Mesh(geo, ceilWaveGreenMat);
      m.position.y = 5.748;
      m.castShadow = false;
      m.receiveShadow = true;
      m.name = name;
      ceilingPietroGroup.add(m);
    };
    buildGreenZone(waveX0, waveMidX, 5.348, 40, 'ceil_pietro_wave_green_west');
    buildGreenZone(waveMidX, waveX1, 4.048, 120, 'ceil_pietro_wave_green_east');

    // 2) Continuous 10 cm matte burgundy wave ribbon along the green/white border (with constant normal thickness!)
    const ceilWaveBurgundyMat = new THREE.MeshStandardMaterial({ color: 0x7b4244, roughness: 0.88, metalness: 0.0 });
    const ribSteps = 160;
    const upperPts = [];
    const lowerPts = [];
    for (let i = 0; i <= ribSteps; i++) {
      const x = waveX0 + ((waveX1 - waveX0) * i) / ribSteps;
      const z = waveCenterZ(x);
      const dzdx = -0.28 * ((2 * Math.PI) / 2.94) * Math.sin((2 * Math.PI * (x - 6.35)) / 2.94);
      const invLen = 1 / Math.hypot(dzdx, 1);
      // Normal vector in XZ plane perpendicular to tangent (1, dzdx)
      const nx = -dzdx * invLen;
      const nz = 1 * invLen;
      const clampX = (vx) => Math.max(waveX0, Math.min(waveX1, vx));
      const maxZ = x < waveMidX ? 5.348 : 4.048;
      upperPts.push([clampX(x - nx * waveHalfBand), Math.max(2.805, z - nz * waveHalfBand)]);
      lowerPts.push([clampX(x + nx * waveHalfBand), Math.min(maxZ, z + nz * waveHalfBand)]);
    }
    const ribShape = new THREE.Shape();
    ribShape.moveTo(upperPts[0][0], upperPts[0][1]);
    for (let i = 1; i <= ribSteps; i++) ribShape.lineTo(upperPts[i][0], upperPts[i][1]);
    for (let i = ribSteps; i >= 0; i--) ribShape.lineTo(lowerPts[i][0], lowerPts[i][1]);
    ribShape.closePath();
    const ribGeo = new THREE.ShapeGeometry(ribShape);
    ribGeo.rotateX(Math.PI / 2); // face normal DOWN (-Y)
    const ribMesh = new THREE.Mesh(ribGeo, ceilWaveBurgundyMat);
    ribMesh.position.y = 5.7465; // 1.5 mm below green fill -> zero Z-fighting
    ribMesh.castShadow = false;
    ribMesh.receiveShadow = true;
    ribMesh.name = 'ceil_pietro_wave_burgundy';
    ceilingPietroGroup.add(ribMesh);

    // 3) Piętro Corridor Green Painted Walls + 11 cm Vertical Burgundy Transition Stripe (RZUTY Sheet 20 & WIDOKI Sheet 35)
    //    Matches ceilWaveGreenMat & ceilWaveBurgundyMat seamlessly from ceiling down to FFL (+3.15 m), cleanly cut around doors.
    const cwY0 = 3.15;
    const cwY1 = 5.75;
    const doorTopY = cwY0 + 2.10; // 5.25 m
    const addCorridorPaintSkin = (x0, x1, y0, y1, z0, z1, mat, name) => {
      ceilingPietroGroup.add(makeBox(x0, x1, y0, y1, z0, z1, mat, {
        castShadow: false, receiveShadow: true, name,
      }));
    };

    // 3a) Antresola South wall (Z=4.05 face, X=5.55..12.40) around Gabinet (6.30..7.20), Pralnia (8.98..9.88), Master (11.30..12.20)
    for (const [xa, xb, idx] of [[5.55, 6.30, 1], [7.20, 8.98, 2], [9.88, 11.30, 3], [12.20, 12.40, 4]]) {
      addCorridorPaintSkin(xa, xb, cwY0, cwY1, 4.047, 4.049, ceilWaveGreenMat, `wall_pietro_corr_green_s_${idx}`);
    }
    for (const [xa, xb, idx] of [[6.30, 7.20, 1], [8.98, 9.88, 2], [11.30, 12.20, 3]]) {
      addCorridorPaintSkin(xa, xb, doorTopY, cwY1, 4.047, 4.049, ceilWaveGreenMat, `wall_pietro_corr_green_s_lintel_${idx}`);
    }

    // 3b) Korytarz Dzieci East wall South of sliding doors (X=5.30 face, Z=4.05..5.35)
    addCorridorPaintSkin(5.297, 5.299, cwY0, cwY1, 4.05, 5.35, ceilWaveGreenMat, 'wall_pietro_corr_green_e');

    // 3c) Korytarz Dzieci South wall (Z=5.35 face, X=3.50..5.30) around Łazienka Dzieci door (4.10..5.00)
    addCorridorPaintSkin(3.50, 4.10, cwY0, cwY1, 5.347, 5.349, ceilWaveGreenMat, 'wall_pietro_corr_green_kids_s_w');
    addCorridorPaintSkin(5.00, 5.30, cwY0, cwY1, 5.347, 5.349, ceilWaveGreenMat, 'wall_pietro_corr_green_kids_s_e');
    addCorridorPaintSkin(4.10, 5.00, doorTopY, cwY1, 5.347, 5.349, ceilWaveGreenMat, 'wall_pietro_corr_green_kids_s_lintel');

    // 3d) Korytarz Dzieci West wall (X=3.50 face): 11 cm vertical burgundy transition stripe aligned with ceiling wave
    //     at waveCenterZ(3.502) = 3.925 m (Z=3.870..3.980) + green wall South of stripe (Z=3.980..5.350) around Boy 2 door (4.40..5.30)
    const westWaveZ = waveCenterZ(waveX0); // ~3.925 m
    const stripeZ0 = +(westWaveZ - 0.055).toFixed(3); // 3.870 m
    const stripeZ1 = +(westWaveZ + 0.055).toFixed(3); // 3.980 m
    addCorridorPaintSkin(3.501, 3.503, cwY0, cwY1, stripeZ0, stripeZ1, ceilWaveBurgundyMat, 'wall_pietro_corr_burgundy_stripe_w');
    addCorridorPaintSkin(3.501, 3.503, cwY0, cwY1, stripeZ1, 4.40, ceilWaveGreenMat, 'wall_pietro_corr_green_w_n');
    addCorridorPaintSkin(3.501, 3.503, cwY0, cwY1, 5.30, 5.35, ceilWaveGreenMat, 'wall_pietro_corr_green_w_s');
    addCorridorPaintSkin(3.501, 3.503, doorTopY, cwY1, 4.40, 5.30, ceilWaveGreenMat, 'wall_pietro_corr_green_w_lintel');
  }
}

/**
 * Builds the walkable unheated storage attic ("Strych", Y = 5.95..8.83 m):
 * OSB-3 floor deck with cutout around the 70×120 Fakro hatch, Fakro LXB-U pine guardrail,
 * exposed timber roof structure (rafters, collar ties, ridge beam, purlins), NW chimney + EPP ducts,
 * PE-Flex Ø75 bundles, seasonal storage shelves/bins, warm LED work lights, and FPS colliders.
 */
function buildAttic({ atticGroup, colliders, mats, interactives }) {
  const yFloor = 5.95;
  const ridgeZ = HOUSE.D * 0.5; // 4.075 m
  const ridgeY = 8.80;
  const pitchRad = THREE.MathUtils.degToRad(LEVELS.ROOF_PITCH_DEG); // 32 deg
  const tanP = Math.tan(pitchRad);

  const osbMat = new THREE.MeshStandardMaterial({ color: 0xc5a26d, roughness: 0.88, metalness: 0.0 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0xb78b54, roughness: 0.82, metalness: 0.0 });
  const roofLiningMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });
  const eppMat = new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.90, metalness: 0.02 });
  const peFlexMat = new THREE.MeshStandardMaterial({ color: 0x3b8a6b, roughness: 0.55, metalness: 0.08 });
  const boxCardboardMat = new THREE.MeshStandardMaterial({ color: 0xb89668, roughness: 0.86, metalness: 0.0 });
  const boxBinMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.52, metalness: 0.12 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xfff7e2, emissive: 0xffefc8, emissiveIntensity: 1.4, roughness: 0.3 });

  const registerAtticInfo = (id, label, buildFn) => {
    const grp = new THREE.Group();
    grp.name = id;
    buildFn(grp);
    atticGroup.add(grp);
    interactives?.registerInfo?.({ id, label, object: grp });
    return grp;
  };

  // 1. OSB-3 Walkable Floor Deck (Y = 5.91..5.95) cleanly split around hatch (X=5.75..6.95, Z=2.93..3.63) & Salon void (X>=8.00, Z<2.86)
  atticGroup.add(makeBox(0.02, 5.75, yFloor - 0.04, yFloor, 0.05, 8.10, osbMat, { castShadow: false, name: 'attic_osb_west' }));
  atticGroup.add(makeBox(5.75, 6.95, yFloor - 0.04, yFloor, 0.05, 2.93, osbMat, { castShadow: false, name: 'attic_osb_hatch_n' }));
  atticGroup.add(makeBox(5.75, 6.95, yFloor - 0.04, yFloor, 3.63, 8.10, osbMat, { castShadow: false, name: 'attic_osb_hatch_s' }));
  atticGroup.add(makeBox(6.95, 8.00, yFloor - 0.04, yFloor, 0.05, 8.10, osbMat, { castShadow: false, name: 'attic_osb_mid' }));
  atticGroup.add(makeBox(8.00, 15.13, yFloor - 0.04, yFloor, 2.86, 8.10, osbMat, { castShadow: false, name: 'attic_osb_east' }));

  // 2. Interior warm-grey roof slope lining (underside of 32° roof slopes)
  const eaveZ = 0.02;
  const runZ = ridgeZ - eaveZ;
  const slopeLen = runZ / Math.cos(pitchRad);
  const midY = ridgeY - (runZ * 0.5) * tanP;
  for (const [sign, x0, x1, nm] of [
    [-1, 0.02, 8.00, 'attic_lining_n_w'],
    [1, 0.02, 15.13, 'attic_lining_s'],
  ]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, slopeLen), roofLiningMat);
    plane.position.set((x0 + x1) * 0.5, midY, ridgeZ + sign * runZ * 0.5);
    plane.rotation.x = sign < 0 ? (Math.PI * 0.5 - pitchRad) : (Math.PI * 0.5 + pitchRad);
    plane.receiveShadow = true;
    plane.name = nm;
    atticGroup.add(plane);
  }
  const runNE = ridgeZ - 2.86;
  const lenNE = runNE / Math.cos(pitchRad);
  const planeNE = new THREE.Mesh(new THREE.PlaneGeometry(15.13 - 8.00, lenNE), roofLiningMat);
  planeNE.position.set((8.00 + 15.13) * 0.5, ridgeY - (runNE * 0.5) * tanP, ridgeZ - runNE * 0.5);
  planeNE.rotation.x = Math.PI * 0.5 - pitchRad;
  planeNE.name = 'attic_lining_n_e';
  atticGroup.add(planeNE);

  // 3. Exposed Structural Timber Roof Framing: Ridge beam, Collar ties (jętki at Y=8.20), Purlins & Knee posts
  atticGroup.add(makeBox(0.02, 15.13, ridgeY - 0.16, ridgeY, ridgeZ - 0.07, ridgeZ + 0.07, timberMat, { castShadow: false, name: 'attic_ridge_beam' }));
  for (const pz of [2.12, 6.03]) {
    const py = ridgeY - Math.abs(pz - ridgeZ) * tanP - 0.12;
    const xEnd = pz < 2.86 ? 7.98 : 15.13;
    atticGroup.add(makeBox(0.02, xEnd, py - 0.14, py, pz - 0.06, pz + 0.06, timberMat, { castShadow: false }));
  }
  for (let rx = 0.45; rx <= 14.85; rx += 1.20) {
    const collarHalfSpan = (ridgeY - 8.20) / tanP;
    atticGroup.add(makeBox(rx - 0.035, rx + 0.035, 8.16, 8.28, ridgeZ - collarHalfSpan, ridgeZ + collarHalfSpan, timberMat, { castShadow: false }));
    if (Math.round((rx - 0.45) / 1.20) % 2 === 0) {
      const postTop = ridgeY - Math.abs(6.03 - ridgeZ) * tanP - 0.24;
      atticGroup.add(makeBox(rx - 0.055, rx + 0.055, yFloor, postTop, 5.97, 6.08, timberMat, { castShadow: false }));
      if (rx < 7.80) {
        atticGroup.add(makeBox(rx - 0.055, rx + 0.055, yFloor, postTop, 2.06, 2.17, timberMat, { castShadow: false }));
      }
    }
  }

  // 4. Fakro LXB-U Wooden Safety Guardrail around 3 closed sides of the 70×120 hatch (West X=5.75 open for ladder entry!)
  registerAtticInfo('attic_guardrail', 'Barierka ochronna wyłazu strychowego Fakro LXB-U (wys. 105 cm)', (g) => {
    const rh = 1.05;
    for (const [px, pz] of [[5.73, 2.91], [6.97, 2.91], [6.97, 3.65], [5.73, 3.65]]) {
      g.add(makeBox(px - 0.025, px + 0.025, yFloor, yFloor + rh, pz - 0.025, pz + 0.025, timberMat, { castShadow: false }));
    }
    for (const ry of [yFloor + 0.52, yFloor + rh - 0.04]) {
      g.add(makeBox(5.73, 6.97, ry, ry + 0.045, 2.89, 2.93, timberMat, { castShadow: false }));
      g.add(makeBox(5.73, 6.97, ry, ry + 0.045, 3.63, 3.67, timberMat, { castShadow: false }));
      g.add(makeBox(6.95, 6.99, ry, ry + 0.045, 2.91, 3.65, timberMat, { castShadow: false }));
    }
  });

  // 5. NW Chimney Masonry Stack + 2 Graphite EPP Czerpnia/Wyrzutnia Risers rising cleanly to the roof!
  registerAtticInfo('attic_chimney_epp', 'Komin NW + piony EPP czerpni i wyrzutni rekuperacji wychodzące na dach (z Kotłowni)', (g) => {
    g.add(makeBox(0.02, 0.38, yFloor, 7.30, 6.12, 6.75, mats.wallWhite, { castShadow: false }));
    for (const [ez, roofY] of [[6.28, 7.22], [6.52, 7.06]]) {
      const h = roofY - yFloor;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, h, 14), eppMat);
      pipe.position.set(0.48, yFloor + h * 0.5, ez);
      g.add(pipe);
    }
  });

  // 6. PE-Flex Ø75 Ventilation Distribution Manifold Bundles along South knee-wall
  registerAtticInfo('attic_peflex', 'Wiązki rur PE-Flex Ø75 rekuperacji (rozprowadzenie po strychu do anemostatów Piętra)', (g) => {
    for (let i = 0; i < 4; i++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 12.6, 10), peFlexMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(6.95, yFloor + 0.045 + (i % 2) * 0.08, 5.78 + Math.floor(i / 2) * 0.09);
      g.add(pipe);
    }
  });

  // 7. Seasonal Storage Zones (West & East)
  registerAtticInfo('attic_storage_w', 'Strefa magazynowa Zachód — regały sezonowe (ozdoby świąteczne, walizki, narty)', (g) => {
    for (const sz of [2.58, 3.90, 5.22]) {
      for (const sx of [0.28, 0.82]) {
        g.add(makeBox(sx - 0.02, sx + 0.02, yFloor, yFloor + 1.65, sz - 0.02, sz + 0.02, timberMat, { castShadow: false }));
      }
    }
    for (const sy of [yFloor + 0.45, yFloor + 1.02, yFloor + 1.58]) {
      g.add(makeBox(0.26, 0.84, sy, sy + 0.03, 2.55, 5.25, osbMat, { castShadow: false }));
    }
    g.add(makeBox(0.32, 0.78, yFloor + 0.48, yFloor + 0.82, 2.68, 3.22, boxBinMat, { castShadow: false }));
    g.add(makeBox(0.32, 0.78, yFloor + 0.48, yFloor + 0.86, 3.30, 3.82, boxCardboardMat, { castShadow: false }));
    g.add(makeBox(0.32, 0.78, yFloor + 1.05, yFloor + 1.42, 2.75, 3.35, boxCardboardMat, { castShadow: false }));
    g.add(makeBox(0.32, 0.78, yFloor + 1.05, yFloor + 1.38, 4.05, 4.65, boxBinMat, { castShadow: false }));
    g.add(makeBox(0.34, 0.78, yFloor, yFloor + 0.68, 4.10, 4.44, mats.burgundyLacquer, { castShadow: false }));
    g.add(makeBox(0.34, 0.72, yFloor, yFloor + 0.56, 4.52, 4.82, mats.matteBlack, { castShadow: false }));
  });

  registerAtticInfo('attic_storage_e', 'Strefa magazynowa Wschód — zapasowe materiały budowlane (dachówki, deski, kartony)', (g) => {
    g.add(makeBox(13.65, 14.85, yFloor, yFloor + 0.42, 3.25, 4.15, boxCardboardMat, { castShadow: false }));
    g.add(makeBox(13.80, 14.85, yFloor + 0.42, yFloor + 0.78, 3.32, 3.95, boxCardboardMat, { castShadow: false }));
    g.add(makeBox(13.65, 14.85, yFloor, yFloor + 0.36, 4.35, 5.15, boxBinMat, { castShadow: false }));
    g.add(makeBox(12.20, 13.45, yFloor, yFloor + 0.18, 5.15, 5.58, mats.naturalOak, { castShadow: false }));
  });

  // 8. Two Warm LED Work-Light Bulkheads along the ridge
  for (const lx of [4.20, 10.60]) {
    atticGroup.add(makeBox(lx - 0.32, lx + 0.32, 8.56, 8.62, ridgeZ - 0.06, ridgeZ + 0.06, ledMat, { castShadow: false }));
    const pt = new THREE.PointLight(0xfff1d6, 14, 13, 1.6);
    pt.position.set(lx, 8.38, ridgeZ);
    atticGroup.add(pt);
  }

  // 9. Attic FPS Colliders (strictly Y = 5.90..8.90 so they NEVER affect Parter or Piętro!)
  const addAtticCol = (minX, maxX, minZ, maxZ) => {
    colliders.push({ minX, maxX, minZ, maxZ, yMin: 5.90, yMax: 8.90 });
  };
  addAtticCol(-0.30, 0.25, 0.00, 8.15);   // West gable wall
  addAtticCol(14.85, 15.40, 0.00, 8.15);  // East gable wall
  addAtticCol(0.00, 15.15, 0.00, 2.00);   // North low-eave slope limit
  addAtticCol(0.00, 15.15, 6.10, 8.15);   // South low-eave slope limit
  addAtticCol(7.85, 15.15, 1.95, 2.95);   // Salon double-height void bulkhead
  addAtticCol(5.72, 7.00, 2.86, 2.96);    // North guardrail
  addAtticCol(5.72, 7.00, 3.60, 3.70);    // South guardrail
  addAtticCol(6.92, 7.02, 2.88, 3.68);    // East guardrail
}

/**
 * Builds the eavesless ("bezokapowy") symmetrical 32-deg Modern Barn gable roof,
 * E/W brick-slip gable triangles with smooth 35 cm plaster perimeter borders,
 * light-grey ridge cap & concealed gutters, West/South plastered chimney (+8.60), and 4 South vent pipes.
 */
function buildRoof({ roofGroup, mats }) {
  const ext = HOUSE.EXT_WALL;
  const ridgeZ = HOUSE.D * 0.5; // 4.075 m
  const ridgeY = LEVELS.ROOF_RIDGE; // 9.03 m
  const pitchRad = THREE.MathUtils.degToRad(LEVELS.ROOF_PITCH_DEG); // 32 deg
  const tanP = Math.tan(pitchRad);
  const cosP = Math.cos(pitchRad);

  // Outer wall top height at Z = -0.45 and Z = 8.60 (dz = 4.525 m)
  const wallHalfSpan = HOUSE.D * 0.5 + ext; // 4.525 m
  const wallTopAtOuterZ = ridgeY - wallHalfSpan * tanP; // ~6.2025 m

  // 1. N & S exterior attic plaster fascia bands closing gap between Piętro ceil (5.75) and roof deck
  roofGroup.add(makeBox(0, HOUSE.W, LEVELS.PIETRO_CEIL, wallTopAtOuterZ, -ext, 0, mats.exteriorPlaster, { name: 'attic_fascia_n' }));
  roofGroup.add(makeBox(0, HOUSE.W, LEVELS.PIETRO_CEIL, wallTopAtOuterZ, HOUSE.D, HOUSE.D + ext, mats.exteriorPlaster, { name: 'attic_fascia_s' }));

  // 2. East & West Brick-Slip Gable Triangles + 35 cm Smooth Plaster Perimeter Frames (Z = -0.45..8.60, Y = 5.75..9.03)
  const borderW = 0.35;
  const rakeDropY = borderW / cosP; // vertical projection of 35 cm perpendicular rake border
  const buildGable = (xStart, isEast, name) => {
    const gShape = new THREE.Shape();
    gShape.moveTo(-ext, LEVELS.PIETRO_CEIL);
    gShape.lineTo(HOUSE.D + ext, LEVELS.PIETRO_CEIL);
    gShape.lineTo(HOUSE.D + ext, wallTopAtOuterZ);
    gShape.lineTo(ridgeZ, ridgeY);
    gShape.lineTo(-ext, wallTopAtOuterZ);
    gShape.closePath();

    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: ext, bevelEnabled: false });
    const pos = gGeo.attributes.position;
    const uv = gGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * BRICK_UV_SCALE, pos.getY(i) * BRICK_UV_SCALE);
    }
    uv.needsUpdate = true;

    gGeo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(gGeo, mats.exteriorBrick);
    mesh.position.set(xStart + ext, 0, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    roofGroup.add(mesh);

    // Smooth 35 cm exteriorPlaster gable perimeter frame (vertical sides + 32-deg roof rakes)
    const fShape = new THREE.Shape();
    fShape.moveTo(-ext, LEVELS.PIETRO_CEIL);
    fShape.lineTo(-ext, wallTopAtOuterZ);
    fShape.lineTo(ridgeZ, ridgeY);
    fShape.lineTo(HOUSE.D + ext, wallTopAtOuterZ);
    fShape.lineTo(HOUSE.D + ext, LEVELS.PIETRO_CEIL);
    fShape.lineTo(HOUSE.D + ext - borderW, LEVELS.PIETRO_CEIL);
    fShape.lineTo(HOUSE.D + ext - borderW, wallTopAtOuterZ + borderW * tanP - rakeDropY);
    fShape.lineTo(ridgeZ, ridgeY - rakeDropY);
    fShape.lineTo(-ext + borderW, wallTopAtOuterZ + borderW * tanP - rakeDropY);
    fShape.lineTo(-ext + borderW, LEVELS.PIETRO_CEIL);
    fShape.closePath();

    const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.008, bevelEnabled: false });
    fGeo.rotateY(-Math.PI / 2);
    const fMesh = new THREE.Mesh(fGeo, mats.exteriorPlaster);
    fMesh.position.set(isEast ? (xStart + ext + 0.006) : (xStart + 0.002), 0, 0);
    fMesh.castShadow = false;
    fMesh.receiveShadow = true;
    fMesh.name = `${name}_plaster_frame`;
    roofGroup.add(fMesh);
  };

  buildGable(-ext, false, 'gable_west_brick');
  buildGable(HOUSE.W, true, 'gable_east_brick');

  // 3. Eavesless ("bezokapowy") Symmetrical 32-deg Roof Slopes (North & South, overhangX = 0, runZ = wallHalfSpan)
  const overhangX = 0.0;
  const roofW = HOUSE.W + ext * 2 + overhangX * 2; // 16.05 m (flush with gables!)
  const roofCenterX = HOUSE.W * 0.5;
  const runZ = wallHalfSpan; // 4.525 m (flush with N/S walls!)
  const eaveAtWall = wallTopAtOuterZ;
  const slopeLen = Math.hypot(runZ, ridgeY - eaveAtWall); // ~5.335 m
  const roofT = 0.20;

  // North slope (descends toward -Z) with world-scale flat concrete roof-tile UVs
  const northSlopeGeo = new THREE.BoxGeometry(roofW, roofT, slopeLen);
  applyWorldBoxUVs(northSlopeGeo, 0, 0, 0, roofW, roofT, slopeLen, 1 / 2.0, 1 / 2.6);
  const northSlope = new THREE.Mesh(northSlopeGeo, mats.roofTile);
  northSlope.position.set(roofCenterX, (ridgeY + eaveAtWall) * 0.5 + roofT * 0.45, ridgeZ - runZ * 0.5);
  northSlope.rotation.x = -pitchRad;
  northSlope.castShadow = true;
  northSlope.receiveShadow = true;
  northSlope.name = 'roof_slope_north';
  roofGroup.add(northSlope);

  // South slope (descends toward +Z) with world-scale flat concrete roof-tile UVs
  const southSlopeGeo = new THREE.BoxGeometry(roofW, roofT, slopeLen);
  applyWorldBoxUVs(southSlopeGeo, 0, 0, 0, roofW, roofT, slopeLen, 1 / 2.0, 1 / 2.6);
  const southSlope = new THREE.Mesh(southSlopeGeo, mats.roofTile);
  southSlope.position.set(roofCenterX, (ridgeY + eaveAtWall) * 0.5 + roofT * 0.45, ridgeZ + runZ * 0.5);
  southSlope.rotation.x = pitchRad;
  southSlope.castShadow = true;
  southSlope.receiveShadow = true;
  southSlope.name = 'roof_slope_south';
  roofGroup.add(southSlope);

  // Light-grey ridge cap flashing & concealed light-grey eave gutters (no stark black external downspouts!)
  const ridgeCap = makeBox(
    roofCenterX - roofW * 0.5 - 0.005,
    roofCenterX + roofW * 0.5 + 0.005,
    ridgeY + 0.06,
    ridgeY + 0.19,
    ridgeZ - 0.13,
    ridgeZ + 0.13,
    mats.exteriorPlaster,
    { name: 'roof_ridge_cap' }
  );
  roofGroup.add(ridgeCap);

  for (const gz of [ridgeZ - runZ - 0.015, ridgeZ + runZ + 0.015]) {
    const gutter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, roofW - 0.02, 10), mats.exteriorPlaster);
    gutter.rotation.z = Math.PI / 2;
    gutter.position.set(roofCenterX, eaveAtWall - 0.02, gz);
    gutter.castShadow = true;
    roofGroup.add(gutter);
  }

  // 4. Smooth Light-Grey Plastered Chimney flush near West Gable (X=0.00..0.44, Z=6.05..6.75, Y=5.93..9.52 — protrudes cleanly ABOVE ridge 9.03 per bez_zaluzji2.jpg & 02.pdf!)
  roofGroup.add(makeBox(0.00, 0.44, LEVELS.ATTIC_SLAB_TOP, 9.52, 6.05, 6.75, mats.exteriorPlaster, { name: 'chimney_shaft' }));
  roofGroup.add(makeBox(-0.05, 0.49, 9.52, 9.60, 6.00, 6.80, mats.exteriorPlaster, { name: 'chimney_cap' }));

  // 4 Staggered Light-Grey Roof Vent Pipes along South Slope matching actual sanitary stacks (per bez_zaluzji2.jpg & 02.pdf, castShadow=false!)
  const roofVents = [
    [5.15, 5.35],  // High near ridge — Łazienka Dzieci ks
    [8.25, 6.80],  // Mid-low — Łazienka Master ks
    [12.30, 7.35], // Low — Kuchnia/Sypialnia ks
    [13.75, 7.35], // Low beside #3 — Kuchnia hood duct
  ];
  for (const [vx, vz] of roofVents) {
    const ventRoofY = ridgeY - (vz - ridgeZ) * tanP;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.52, 10), mats.exteriorPlaster);
    pipe.position.set(vx, ventRoofY + 0.18, vz);
    pipe.castShadow = false;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.032, 10), mats.exteriorPlaster);
    cap.position.set(vx, ventRoofY + 0.44, vz);
    cap.castShadow = false;
    roofGroup.add(pipe, cap);
  }
}

/**
 * Builds Modern Barn Exterior: lawn ground, foundation plinth, paved driveway & terrace,
 * flush-aligned South-West flat-roofed carport (wiata, 8.35x6.00 m, 8 brick columns),
 * and widened North-East garden terrace pergola (X=12.60..19.20, 5 brick columns).
 */
function buildExterior({ exteriorGroup, colliders, mats }) {
  const ext = HOUSE.EXT_WALL;
  // Widened straight East dining terrace & pergola (4.20 x 5.20 m: X=15.60..19.80, Z=-1.80..3.40)
  // Extends 1.35 m straight North past North facade (Z=-0.45) WITHOUT ever wrapping behind the house (X >= 15.60)!
  const pgX0 = HOUSE.W + ext; // 15.60 (strictly flush with East wall — NO West wrap!)
  const pgX1 = 19.80;         // 4.20 m wide dining terrace & pergola
  const hstX1 = 18.60;        // 3.00 m straight terrace along East HST balcony (keeps East lawn wide open!)
  const pgZ0 = -1.80;         // Extends 1.35 m straight North beyond house wall (-0.45)
  const pgZ1 = 3.40;          // Clears 400 cm East HST sliding door (Z=3.55..7.55) completely!

  // 1. Lawn ground plane (Y = -0.25)
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(76, 68), mats.grass);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(HOUSE.W * 0.5, LEVELS.TERRAIN, HOUSE.D * 0.5);
  lawn.receiveShadow = true;
  lawn.name = 'exterior_lawn';
  exteriorGroup.add(lawn);

  // 2. Concrete foundation plinth strictly under house footprint (Y = -0.25..-0.026, zero overlap with floor slabs or paving)
  exteriorGroup.add(makeBox(
    -ext, HOUSE.W + ext,
    LEVELS.TERRAIN, -0.026,
    -ext, HOUSE.D + ext,
    mats.stainlessDark,
    { castShadow: false, receiveShadow: true, name: 'foundation_plinth' }
  ));

  // 3. Paved driveway, entry walkway, perimeter apron & North-East terrace deck (cleanly at Y = -0.025)
  // South-West carport driveway & covered entry walkway matching 8.81×6.71 m carport (X=-1.10..8.65, Z=8.60..15.80)
  exteriorGroup.add(makeBox(-ext - 0.65, 8.65, LEVELS.TERRAIN, -0.025, HOUSE.D + ext, 15.80, mats.paving, { castShadow: false, name: 'driveway_paving_sw' }));
  // Entry landing threshold step right outside Front Entry Door (X=5.30..7.90)
  exteriorGroup.add(makeBox(5.30, 7.90, -0.024, -0.012, HOUSE.D + ext + 0.005, 9.65, mats.paving, { castShadow: true, name: 'entry_step' }));
  // Perimeter splash apron (West, full straight North facade, & South-East)
  exteriorGroup.add(makeBox(-ext - 0.65, -ext, LEVELS.TERRAIN, -0.035, -ext - 0.65, HOUSE.D + ext, mats.paving, { castShadow: false }));
  exteriorGroup.add(makeBox(-ext, HOUSE.W + ext, LEVELS.TERRAIN, -0.035, -ext - 0.65, -ext, mats.paving, { castShadow: false }));
  exteriorGroup.add(makeBox(8.65, HOUSE.W + ext + 0.65, LEVELS.TERRAIN, -0.035, HOUSE.D + ext, HOUSE.D + ext + 0.65, mats.paving, { castShadow: false }));
  // Straight East terrace slabs (ZERO North wrap behind house!):
  // 1) Widened dining terrace under pergola (X=15.60..19.80, Z=-1.80..3.40 -> 4.20 x 5.20 m!)
  // 2) Straight East HST terrace (X=15.60..18.60, Z=3.40..8.60 -> 3.00 x 5.20 m!)
  exteriorGroup.add(makeBox(pgX0, pgX1, LEVELS.TERRAIN, -0.025, pgZ0, pgZ1, mats.paving, { castShadow: false, name: 'east_dining_terrace' }));
  exteriorGroup.add(makeBox(pgX0, hstX1, LEVELS.TERRAIN, -0.025, pgZ1, HOUSE.D + ext, mats.paving, { castShadow: false, name: 'east_hst_terrace' }));

  // 4. Flat-Roofed Carport ("Wiata", exact 01.pdf 41+489+41+269+41 = 8.81 m × 6.71 m: X=-0.45..8.36, Z=8.60..15.31)
  const carportGroup = new THREE.Group();
  carportGroup.name = 'exterior_carport_wiata';
  const cwX0 = -ext;          // -0.45 (flush with West gable wall per 01.pdf & bez_zaluzji2.jpg)
  const cwX1 = 8.36;          // 8.81 m total width (4.89 m 2-car bay + 2.69 m covered front entry!)
  const cwZ0 = HOUSE.D + ext; // 8.60 (abuts South entrance facade)
  const cwZ1 = 15.31;         // 6.71 m deep per 01.pdf & PZT

  // Light-grey plastered flat parapet roof (+2.50..+2.95) matching bez_zaluzji2.jpg
  carportGroup.add(makeBox(cwX0, cwX1, 2.50, 2.95, cwZ0, cwZ1, mats.exteriorPlaster, { name: 'wiata_roof' }));
  // Smooth light-grey flat roof coping cap
  carportGroup.add(makeBox(cwX0 - 0.02, cwX1 + 0.02, 2.95, 2.98, cwZ0, cwZ1 + 0.02, mats.exteriorPlaster, { name: 'wiata_cap' }));
  // Exact 6 brick-slip structural square columns (41×41 cm per 01.pdf & bez_zaluzji2.jpg):
  // 3 X axes: X=-0.45..-0.04, X=4.85..5.26, X=7.95..8.36; 2 Z axes: rear portico Z=9.40..9.81 & front Z=14.90..15.31
  const colW = 0.41;
  const wiataCols = [
    [cwX0, cwZ1 - colW],
    [4.85, cwZ1 - colW],
    [cwX1 - colW, cwZ1 - colW],
    [cwX0, 9.40],
    [4.85, 9.40],
    [cwX1 - colW, 9.40],
  ];
  for (const [cx, cz] of wiataCols) {
    carportGroup.add(makeBox(cx, cx + colW, -0.025, 2.50, cz, cz + colW, mats.exteriorBrick, { uvScale: BRICK_UV_SCALE }));
    if (colliders) addCollider(colliders, cx, cx + colW, cz, cz + colW, 0, 2.50, 'parter');
  }
  exteriorGroup.add(carportGroup);

  // 5. Widened Straight East Garden Pergola (X=15.60..19.80, Z=-1.80..3.40 — extends straight North, NO West wrap!)
  const pergolaGroup = new THREE.Group();
  pergolaGroup.name = 'exterior_ne_pergola';

  // Crisp perimeter riser curbs framing outer grass edges of widened dining terrace, HST terrace & SW driveway
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.86, metalness: 0.04 });
  const curbW = 0.08;
  // Dining terrace outer curbs (North, East, straight West edge north of house wall, step-in South edge to HST deck)
  pergolaGroup.add(makeBox(pgX0 - curbW, pgX1 + curbW, LEVELS.TERRAIN, -0.018, pgZ0 - curbW, pgZ0, curbMat, { castShadow: false }));
  pergolaGroup.add(makeBox(pgX1, pgX1 + curbW, LEVELS.TERRAIN, -0.018, pgZ0, pgZ1 + curbW, curbMat, { castShadow: false }));
  pergolaGroup.add(makeBox(pgX0 - curbW, pgX0, LEVELS.TERRAIN, -0.018, pgZ0, -ext, curbMat, { castShadow: false }));
  pergolaGroup.add(makeBox(hstX1, pgX1, LEVELS.TERRAIN, -0.018, pgZ1, pgZ1 + curbW, curbMat, { castShadow: false }));
  // East HST terrace outer curbs (East & South)
  exteriorGroup.add(makeBox(hstX1, hstX1 + curbW, LEVELS.TERRAIN, -0.018, pgZ1, HOUSE.D + ext + curbW, curbMat, { castShadow: false }));
  exteriorGroup.add(makeBox(HOUSE.W + ext + 0.65, hstX1, LEVELS.TERRAIN, -0.018, HOUSE.D + ext, HOUSE.D + ext + curbW, curbMat, { castShadow: false }));
  // SW driveway outer West curb (trimmed North of Z=9.80 so cars roll smoothly onto carport from West cobblestone ramp!)
  exteriorGroup.add(makeBox(-ext - 0.65 - curbW, -ext - 0.65, LEVELS.TERRAIN, -0.018, HOUSE.D + ext, 9.80, curbMat, { castShadow: false }));

  // Rainproof Architectural Terrace Canopy (Dining Pergola X=15.60..19.80, Z=-1.80..3.40 + Salon HST Exit X=15.60..18.60, Z=3.40..8.60)
  // Lets you step straight out of the 400 cm Salon HST door in the rain and walk dry all the way to the dining table!
  const bW = 0.38;
  const hstZ1 = HOUSE.D + ext; // 8.60
  const capPad = 0.015;

  // 1) Light-grey plastered perimeter fascia beams (Y = 2.50..2.95) & coping caps (2.95..2.98) — continuous L-profile!
  pergolaGroup.add(makeBox(pgX0, pgX1, 2.50, 2.95, pgZ0, pgZ0 + bW, mats.exteriorPlaster, { name: 'pergola_beam_n' }));
  pergolaGroup.add(makeBox(pgX0, pgX1, 2.50, 2.95, pgZ1 - bW, pgZ1, mats.exteriorPlaster, { name: 'pergola_beam_s' }));
  pergolaGroup.add(makeBox(pgX1 - bW, pgX1, 2.50, 2.95, pgZ0 + bW, pgZ1 - bW, mats.exteriorPlaster, { name: 'pergola_beam_e' }));
  pergolaGroup.add(makeBox(pgX0, pgX0 + bW, 2.50, 2.95, pgZ0 + bW, -ext, mats.exteriorPlaster, { name: 'pergola_beam_w' }));
  // HST Terrace Canopy fascia beams (East X=18.22..18.60, Z=3.40..8.60 + South return X=15.60..18.22, Z=8.22..8.60)
  pergolaGroup.add(makeBox(hstX1 - bW, hstX1, 2.50, 2.95, pgZ1, hstZ1, mats.exteriorPlaster, { name: 'hst_canopy_beam_e' }));
  pergolaGroup.add(makeBox(pgX0, hstX1 - bW, 2.50, 2.95, hstZ1 - bW, hstZ1, mats.exteriorPlaster, { name: 'hst_canopy_beam_s' }));

  // Matching slim light-grey metal parapet coping caps (Y = 2.95..2.98)
  pergolaGroup.add(makeBox(pgX0 - capPad, pgX1 + capPad, 2.95, 2.98, pgZ0 - capPad, pgZ0 + bW + capPad, mats.exteriorPlaster, { name: 'pergola_cap_n' }));
  pergolaGroup.add(makeBox(pgX0, pgX1 + capPad, 2.95, 2.98, pgZ1 - bW - capPad, pgZ1 + capPad, mats.exteriorPlaster, { name: 'pergola_cap_s' }));
  pergolaGroup.add(makeBox(pgX1 - bW - capPad, pgX1 + capPad, 2.95, 2.98, pgZ0 + bW + capPad, pgZ1 - bW - capPad, mats.exteriorPlaster, { name: 'pergola_cap_e' }));
  pergolaGroup.add(makeBox(pgX0 - capPad, pgX0 + bW + capPad, 2.95, 2.98, pgZ0 + bW + capPad, -ext, mats.exteriorPlaster, { name: 'pergola_cap_w' }));
  pergolaGroup.add(makeBox(hstX1 - bW - capPad, hstX1 + capPad, 2.95, 2.98, pgZ1 + capPad, hstZ1 + capPad, mats.exteriorPlaster, { name: 'hst_canopy_cap_e' }));
  pergolaGroup.add(makeBox(pgX0, hstX1 - bW - capPad, 2.95, 2.98, hstZ1 - bW - capPad, hstZ1 + capPad, mats.exteriorPlaster, { name: 'hst_canopy_cap_s' }));

  // 2) Rainproof Laminated Safety-Glass Roof (VSG skylight) + Anthracite Aluminum Rafters (ZERO transmission, daylight-friendly!)
  const canopyAluMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.42, metalness: 0.55 });
  const canopyGlassMat = new THREE.MeshStandardMaterial({
    color: 0xd9e8ec,
    roughness: 0.14,
    metalness: 0.16,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Dining Pergola waterproof glass glazing (X = 15.60..19.42, Z = -1.42..3.02) + 6 slim anthracite rafters
  pergolaGroup.add(makeBox(pgX0, pgX1 - bW, 2.81, 2.835, pgZ0 + bW, pgZ1 - bW, canopyGlassMat, { castShadow: false, receiveShadow: false, name: 'pergola_glass_roof' }));
  // Subtle perimeter anthracite glazing receiver frame inside dining pergola
  pergolaGroup.add(makeBox(pgX0, pgX1 - bW, 2.75, 2.81, pgZ0 + bW, pgZ0 + bW + 0.05, canopyAluMat, { castShadow: false }));
  pergolaGroup.add(makeBox(pgX0, pgX1 - bW, 2.75, 2.81, pgZ1 - bW - 0.05, pgZ1 - bW, canopyAluMat, { castShadow: false }));
  pergolaGroup.add(makeBox(pgX1 - bW - 0.05, pgX1 - bW, 2.75, 2.81, pgZ0 + bW, pgZ1 - bW, canopyAluMat, { castShadow: false }));
  for (const rz of [-0.72, 0.04, 0.80, 1.56, 2.32]) {
    const rx0 = rz < -ext ? pgX0 + bW : pgX0;
    pergolaGroup.add(makeBox(rx0, pgX1 - bW, 2.72, 2.81, rz - 0.03, rz + 0.03, canopyAluMat, { castShadow: false }));
  }

  // Salon HST Exit waterproof glass glazing (X = 15.60..18.22, Z = 3.40..8.22) + 5 slim anthracite rafters
  pergolaGroup.add(makeBox(pgX0, hstX1 - bW, 2.81, 2.835, pgZ1, hstZ1 - bW, canopyGlassMat, { castShadow: false, receiveShadow: false, name: 'hst_canopy_glass_roof' }));
  pergolaGroup.add(makeBox(hstX1 - bW - 0.05, hstX1 - bW, 2.75, 2.81, pgZ1, hstZ1 - bW, canopyAluMat, { castShadow: false }));
  pergolaGroup.add(makeBox(pgX0, hstX1 - bW, 2.75, 2.81, hstZ1 - bW - 0.05, hstZ1 - bW, canopyAluMat, { castShadow: false }));
  for (const rz of [4.16, 4.98, 5.80, 6.62, 7.44]) {
    pergolaGroup.add(makeBox(pgX0, hstX1 - bW, 2.72, 2.81, rz - 0.03, rz + 0.03, canopyAluMat, { castShadow: false }));
  }
  // Rainwater downpipe tucked cleanly along outer SE brick column (X=18.63, Z=8.58)
  const downPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.90, 10), canopyAluMat);
  downPipe.position.set(hstX1 + 0.04, 1.43, hstZ1 - 0.06);
  downPipe.castShadow = false;
  pergolaGroup.add(downPipe);

  // 5 Brick-slip square columns (38x38 cm): 4 at Dining Pergola corners + 1 at outer SE HST canopy corner (ZERO mid-HST obstruction!)
  const pergCols = [
    [pgX0, pgZ0],
    [pgX1 - bW, pgZ0],
    [pgX1 - bW, pgZ1 - bW],
    [pgX0 + 0.02, pgZ1 - bW],
    [hstX1 - bW, hstZ1 - bW],
  ];
  for (const [cx, cz] of pergCols) {
    pergolaGroup.add(makeBox(cx, cx + bW, -0.025, 2.50, cz, cz + bW, mats.exteriorBrick, { uvScale: BRICK_UV_SCALE }));
    if (colliders) addCollider(colliders, cx, cx + bW, cz, cz + bW, 0, 2.50, 'parter');
  }
  exteriorGroup.add(pergolaGroup);

  // 6. Ornamental Dry Golden Grass Clusters (Miscanthus) along Modern Barn foundations & terrace edges
  const grassGroup = new THREE.Group();
  grassGroup.name = 'exterior_ornamental_grass';
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc5a86b, roughness: 0.90, metalness: 0.0, side: THREE.DoubleSide });
  const plumeMat = new THREE.MeshStandardMaterial({ color: 0xdcc796, roughness: 0.92, metalness: 0.0 });
  const bladeGeo = new THREE.ConeGeometry(0.018, 0.72, 4);
  bladeGeo.translate(0, 0.36, 0);
  const plumeGeo = new THREE.ConeGeometry(0.032, 0.24, 5);
  plumeGeo.translate(0, 0.12, 0);

  const grassClusters = [
    { x: -1.45, z: 0.85, scale: 1.05 },  // West foundation north (nowy7.jpg)
    { x: -1.45, z: 4.40, scale: 1.12 },  // West foundation mid (nowy7.jpg)
    { x: 9.35, z: 14.40, scale: 1.15 },  // East carport lawn border (clear of South carport ramp!)
    { x: 9.35, z: 11.80, scale: 1.10 },  // East carport mid border (clear of South carport ramp!)
    { x: 6.10, z: -1.45, scale: 1.15 },  // North garden edge (nowy5.jpg)
    { x: 11.75, z: -1.45, scale: 1.05 }, // North garden lawn border
    { x: 20.35, z: 0.85, scale: 1.15 },  // East pergola lawn border (clears widened X=19.88 curb!)
    { x: 19.15, z: 7.85, scale: 1.08 },  // SE terrace lawn border (clears X=18.68 curb!)
    { x: 10.65, z: 9.65, scale: 1.12 },  // South-East front facade border (bez_zaluzji2.jpg)
    { x: 14.35, z: 9.65, scale: 1.16 },  // South-East corner miscanthus (bez_zaluzji2.jpg)
  ];
  grassClusters.forEach((cl, ci) => {
    const clump = new THREE.Group();
    clump.position.set(cl.x, LEVELS.TERRAIN, cl.z);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + ci * 0.41;
      const rOff = 0.06 + ((i * 37) % 10) * 0.018;
      const tilt = 0.24 + ((i * 19) % 10) * 0.042;
      const hScale = cl.scale * (0.78 + ((i * 29) % 10) * 0.045);
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(Math.cos(ang) * rOff, 0, Math.sin(ang) * rOff);
      blade.rotation.set(Math.sin(ang) * tilt, ang, -Math.cos(ang) * tilt);
      blade.scale.set(1, hScale, 1);
      blade.castShadow = false;
      clump.add(blade);
    }
    for (let p = 0; p < 4; p++) {
      const ang = (p / 4) * Math.PI * 2 + ci * 0.85;
      const tilt = 0.18 + p * 0.05;
      const hPlume = cl.scale * (0.85 + (p % 2) * 0.14);
      const stalk = new THREE.Mesh(bladeGeo, bladeMat);
      stalk.position.set(Math.cos(ang) * 0.08, 0, Math.sin(ang) * 0.08);
      stalk.rotation.set(Math.sin(ang) * tilt, ang, -Math.cos(ang) * tilt);
      stalk.scale.set(0.7, hPlume * 1.18, 0.7);
      const plume = new THREE.Mesh(plumeGeo, plumeMat);
      plume.position.set(
        Math.cos(ang) * (0.08 + Math.sin(tilt) * 0.82 * hPlume),
        Math.cos(tilt) * 0.82 * hPlume,
        Math.sin(ang) * (0.08 + Math.sin(tilt) * 0.82 * hPlume)
      );
      plume.rotation.copy(stalk.rotation);
      clump.add(stalk, plume);
    }
    grassGroup.add(clump);
  });
  exteriorGroup.add(grassGroup);
}

/**
 * Master entry point building the complete architectural shell, stairs, balustrades,
 * ceilings, gable roof, Modern Barn exterior, Orbit cutaway groups, and FPS colliders.
 */
export function buildShellAndStairs({ mats, interactives }) {
  const parterGroup = new THREE.Group();
  parterGroup.name = 'shell_parter';

  const pietroGroup = new THREE.Group();
  pietroGroup.name = 'shell_pietro';

  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'shell_exterior';

  const ceilingParterGroup = new THREE.Group();
  ceilingParterGroup.name = 'ceiling_parter';

  const ceilingPietroGroup = new THREE.Group();
  ceilingPietroGroup.name = 'ceiling_pietro';

  const atticGroup = new THREE.Group();
  atticGroup.name = 'shell_attic';

  const roofGroup = new THREE.Group();
  roofGroup.name = 'shell_roof';

  const cutawayWalls = [];
  const colliders = [];

  // 1. Floors & inter-floor slab (leaving double-height void & stair shaft open)
  buildFloorsAndSlab({ parterGroup, pietroGroup, mats });

  // 2. Exterior walls & windows/doors (Parter Y=0..3.15, Piętro Y=3.15..5.75)
  buildExteriorWallsForFloor({
    floor: 'parter',
    yBase: LEVELS.PARTER_FFL,
    yTop: LEVELS.PIETRO_FFL,
    parentGroup: parterGroup,
    cutawayWalls,
    colliders,
    mats,
    interactives,
  });
  buildExteriorWallsForFloor({
    floor: 'pietro',
    yBase: LEVELS.PIETRO_FFL,
    yTop: LEVELS.PIETRO_CEIL,
    parentGroup: pietroGroup,
    cutawayWalls,
    colliders,
    mats,
    interactives,
  });

  // 3. Interior walls, portals, arches & interactive interior doors
  buildParterInteriorWalls({ parterGroup, colliders, mats, interactives });
  buildPietroInteriorWalls({ pietroGroup, colliders, mats, interactives });

  // 4. Exact 18-step U-turn oak winder staircase + burgundy spindle balustrades + interactive baby safety gates
  buildStaircaseAndBalustrades({ parterGroup, pietroGroup, colliders, mats, interactives });

  // 5. Ceilings (with interactive unfolding Fakro LWT attic stairs), walkable Attic, 32-deg gable roof & Modern Barn exterior
  buildCeilings({ ceilingParterGroup, ceilingPietroGroup, mats, interactives });
  buildAttic({ atticGroup, colliders, mats, interactives });
  buildRoof({ roofGroup, mats });
  buildExterior({ exteriorGroup, colliders, mats });
  const fallbackLawn = exteriorGroup.getObjectByName('exterior_lawn') || null;

  return {
    parterGroup,
    pietroGroup,
    exteriorGroup,
    fallbackLawn,
    ceilingParterGroup,
    ceilingPietroGroup,
    atticGroup,
    roofGroup,
    cutawayWalls,
    colliders,
  };
}

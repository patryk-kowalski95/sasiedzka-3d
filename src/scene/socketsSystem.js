import * as THREE from 'three';
import { ELECTRICAL_SOCKETS } from '../data/electricalSockets.js';

// Wall orientation matching lightingSystem.js:
// local +Z points away from wall into the room; local +X is horizontal wall tangent.
function getWallRotationY(wall) {
  switch (wall) {
    case 'N': return 0;
    case 'S': return Math.PI;
    case 'W': return Math.PI / 2;
    case 'E': return -Math.PI / 2;
    default: return 0;
  }
}

/**
 * Builds crisp miniature 3D wall sockets, IP44 splash-proof outlets, TV/RJ45 multimedia
 * cluster + kanał teletechniczny (H=32..72 cm), kitchen island joinery outlets, and
 * color-coded technical junction boxes (3-phase, AquaClean, heater, AC, appliances).
 *
 * Returns { parterGroup, pietroGroup, setVisible(vis) }.
 */
export function buildSocketsSystem({ mats = {} } = {}) {
  const parterGroup = new THREE.Group();
  parterGroup.name = 'electrical_sockets_parter';

  const pietroGroup = new THREE.Group();
  pietroGroup.name = 'electrical_sockets_pietro';

  // Shared materials (lightweight, crisp architectural finishes)
  const matFrameWhite = new THREE.MeshStandardMaterial({
    color: 0xf7f6f2,
    roughness: 0.44,
    metalness: 0.02,
  });
  const matFaceWhite = new THREE.MeshStandardMaterial({
    color: 0xfefdf9,
    roughness: 0.36,
    metalness: 0.02,
  });
  const matFrameDark = new THREE.MeshStandardMaterial({
    color: 0x2c2926,
    roughness: 0.46,
    metalness: 0.04,
  });
  const matFaceDark = new THREE.MeshStandardMaterial({
    color: 0x34302c,
    roughness: 0.38,
    metalness: 0.04,
  });
  const matWellRim = new THREE.MeshStandardMaterial({
    color: 0xd6d3cc,
    roughness: 0.62,
    metalness: 0.04,
  });
  const matWellRimDark = new THREE.MeshStandardMaterial({
    color: 0x1f1d1b,
    roughness: 0.68,
    metalness: 0.05,
  });
  const matWellDark = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.78,
    metalness: 0.12,
  });
  const matWellSoft = new THREE.MeshStandardMaterial({
    color: 0xc2bfb8,
    roughness: 0.70,
    metalness: 0.04,
  });
  const matPinHole = new THREE.MeshStandardMaterial({
    color: 0x0c0e12,
    roughness: 0.9,
    metalness: 0.05,
  });
  const matGroundPin = mats.brushedNickel || new THREE.MeshStandardMaterial({
    color: 0xd4c494,
    roughness: 0.26,
    metalness: 0.88,
  });
  const matIslandBody = mats.matteBlack || new THREE.MeshStandardMaterial({
    color: 0x23262b,
    roughness: 0.45,
    metalness: 0.22,
  });
  const matNickel = mats.brushedNickel || new THREE.MeshStandardMaterial({
    color: 0xcbd0d6,
    roughness: 0.28,
    metalness: 0.86,
  });
  const matSplashFlap = new THREE.MeshPhysicalMaterial({
    color: 0xf2f6f8,
    roughness: 0.22,
    metalness: 0.02,
    transparent: true,
    opacity: 0.72,
  });
  const matChaseGrey = new THREE.MeshStandardMaterial({
    color: 0x9fa5ad,
    roughness: 0.48,
    metalness: 0.35,
  });
  const matChaseBrush = new THREE.MeshStandardMaterial({
    color: 0x1c1f24,
    roughness: 0.88,
    metalness: 0.08,
  });
  const matJBoxBody = new THREE.MeshStandardMaterial({
    color: 0xebece9,
    roughness: 0.56,
    metalness: 0.06,
  });
  const matJBoxLid = new THREE.MeshStandardMaterial({
    color: 0xf5f6f3,
    roughness: 0.44,
    metalness: 0.04,
  });

  // Subtle non-emissive technical indicator materials (no neon glowing buttons on walls)
  const makeTechDotMat = (hex) => new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.55,
    metalness: 0.08,
  });

  const techDotMats = {
    '3phase': makeTechDotMat(0xb84a48),    // Muted red — 400V 3-phase cooktop
    aquaclean: makeTechDotMat(0x8c9aa0),   // Subtle architectural grey — concealed Geberit AquaClean WC power
    heater: makeTechDotMat(0x7c9aa0),      // Muted slate — electric towel radiator
    ac: makeTechDotMat(0x6c8ca8),          // Muted blue-grey — AC indoor unit feed
    appliance: makeTechDotMat(0xb89660),   // Muted amber — dedicated appliance feed (fridge/oven/hood)
    rj45: makeTechDotMat(0x3898b8),        // Architectural cyan-blue — Cat6A RJ45 data
    fiber: makeTechDotMat(0x4ea864),       // SC/APC optical green — FTTH fiber entry
    ups: makeTechDotMat(0xc46b42),         // Terracotta-amber — dedicated UPS/RACK power
  };
  const matApBody = new THREE.MeshStandardMaterial({
    color: 0xf6f5f1,
    roughness: 0.34,
    metalness: 0.04,
  });
  const matApRing = new THREE.MeshStandardMaterial({
    color: 0x67d8f0,
    roughness: 0.25,
    metalness: 0.05,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.38,
  });

  // Shared geometries to minimize draw/memory overhead across 40+ outlets
  const geo = {
    // Outer wall frames (width x height x depth)
    frameSingle: new THREE.BoxGeometry(0.085, 0.085, 0.011),
    frameDoubleH: new THREE.BoxGeometry(0.156, 0.085, 0.011),
    frameTripleH: new THREE.BoxGeometry(0.227, 0.085, 0.011),
    frameQuadH: new THREE.BoxGeometry(0.298, 0.085, 0.011),
    frameDoubleV: new THREE.BoxGeometry(0.085, 0.156, 0.011),
    frameMedia6: new THREE.BoxGeometry(0.440, 0.085, 0.011),
    frameMedia7: new THREE.BoxGeometry(0.511, 0.085, 0.011),

    // Minimalist Ceiling PoE Wi-Fi AP puck (Ø16 cm x 2.8 cm), Outdoor IP67 wall AP & PoE Turret Camera (G5 Turret Ultra)
    apBase: new THREE.CylinderGeometry(0.080, 0.072, 0.016, 28),
    apDome: new THREE.CylinderGeometry(0.068, 0.080, 0.012, 28),
    apLedRing: new THREE.TorusGeometry(0.024, 0.0022, 8, 28),
    apExtBody: new THREE.BoxGeometry(0.095, 0.195, 0.042),
    apExtLed: new THREE.BoxGeometry(0.005, 0.042, 0.004),
    camBase: new THREE.CylinderGeometry(0.052, 0.052, 0.018, 22),
    camBall: new THREE.SphereGeometry(0.042, 20, 14),
    camLens: new THREE.CylinderGeometry(0.018, 0.018, 0.010, 16),
    fiberCoupler: new THREE.BoxGeometry(0.014, 0.010, 0.006),

    // Battery X-Sense Link+ Pro Safety Sensors (compact Ø7.8 cm smoke/heat, Ø12.2 cm CO+smoke w/ LCD, Ø6.8 cm leak puck)
    smokeBase: new THREE.CylinderGeometry(0.039, 0.039, 0.016, 22),
    smokeVent: new THREE.CylinderGeometry(0.0375, 0.0375, 0.012, 22),
    smokeCap: new THREE.CylinderGeometry(0.035, 0.039, 0.016, 22),
    smokeLed: new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 10),
    coBody: new THREE.CylinderGeometry(0.061, 0.058, 0.036, 24),
    coLcd: new THREE.BoxGeometry(0.036, 0.018, 0.003),
    leakPuck: new THREE.CylinderGeometry(0.034, 0.034, 0.024, 20),

    // Inner faceplate inserts
    faceSingle: new THREE.BoxGeometry(0.058, 0.058, 0.003),
    dividerV: new THREE.BoxGeometry(0.002, 0.062, 0.003),
    dividerH: new THREE.BoxGeometry(0.062, 0.002, 0.003),

    // Type-E circular recessed socket well + 2 pin holes + earth pin
    wellRim: new THREE.CylinderGeometry(0.0215, 0.0215, 0.003, 20),
    wellInner: new THREE.CylinderGeometry(0.0185, 0.0185, 0.0035, 20),
    pinHole: new THREE.CylinderGeometry(0.0023, 0.0023, 0.0025, 10),
    groundPin: new THREE.CylinderGeometry(0.0022, 0.0024, 0.009, 10),

    // IP44 splashproof cover flap + hinge
    hingeBar: new THREE.CylinderGeometry(0.0032, 0.0032, 0.058, 10),
    splashFlap: new THREE.BoxGeometry(0.060, 0.060, 0.0035),
    splashTab: new THREE.BoxGeometry(0.018, 0.004, 0.005),

    // Island carpentry trim
    islandTrim: new THREE.BoxGeometry(0.160, 0.089, 0.007),
    islandFrame: new THREE.BoxGeometry(0.154, 0.083, 0.010),

    // TV / RJ45 / HDMI & kanał teletechniczny
    rj45Port: new THREE.BoxGeometry(0.015, 0.013, 0.004),
    rj45Led: new THREE.BoxGeometry(0.0035, 0.0025, 0.003),
    coaxCollar: new THREE.CylinderGeometry(0.007, 0.007, 0.008, 14),
    coaxPin: new THREE.CylinderGeometry(0.0018, 0.0018, 0.009, 8),
    hdmiSlot: new THREE.BoxGeometry(0.017, 0.006, 0.004),
    chasePlate: new THREE.BoxGeometry(0.110, 0.400, 0.012),
    chaseBorder: new THREE.BoxGeometry(0.116, 0.406, 0.008),
    chaseGrommet: new THREE.BoxGeometry(0.072, 0.026, 0.006),
    chaseUpperBezel: new THREE.BoxGeometry(0.156, 0.062, 0.010),

    // Technical junction box (puszka przyłączeniowa)
    jBoxBody: new THREE.BoxGeometry(0.085, 0.085, 0.016),
    jBoxLid: new THREE.BoxGeometry(0.079, 0.079, 0.004),
    jBoxScrew: new THREE.CylinderGeometry(0.0024, 0.0024, 0.0025, 8),
    jBoxGland: new THREE.CylinderGeometry(0.011, 0.012, 0.008, 14),
    jBoxGlandHole: new THREE.CylinderGeometry(0.0055, 0.0055, 0.009, 10),
    techDot: new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 14),
    phaseBar: new THREE.BoxGeometry(0.004, 0.016, 0.003),
  };

  // Orient cylinder geometries so their cylinder axis aligns with local +Z (out from wall)
  geo.wellRim.rotateX(Math.PI / 2);
  geo.wellInner.rotateX(Math.PI / 2);
  geo.pinHole.rotateX(Math.PI / 2);
  geo.groundPin.rotateX(Math.PI / 2);
  geo.hingeBar.rotateZ(Math.PI / 2);
  geo.coaxCollar.rotateX(Math.PI / 2);
  geo.coaxPin.rotateX(Math.PI / 2);
  geo.jBoxScrew.rotateX(Math.PI / 2);
  geo.jBoxGland.rotateX(Math.PI / 2);
  geo.jBoxGlandHole.rotateX(Math.PI / 2);
  geo.techDot.rotateX(Math.PI / 2);
  geo.camBase.rotateX(Math.PI / 2);
  geo.camLens.rotateX(Math.PI / 2);

  /**
   * Adds one recessed Polish Type-E socket well (circular recess + 2 pin holes + earth pin)
   * at local (cx, cy) on a faceplate whose front sits near zFace.
   */
  function addTypeEWell(parent, cx, cy, zFace = 0.011, darkFace = false, softWell = false) {
    const faceMat = darkFace === 'charcoal'
      ? matFaceDark
      : (darkFace ? matIslandBody : matFaceWhite);
    const rimMat = darkFace === 'charcoal'
      ? matWellRimDark
      : (darkFace ? matWellDark : matWellRim);
    const innerMat = softWell ? matWellSoft : matWellDark;

    const face = new THREE.Mesh(geo.faceSingle, faceMat);
    face.position.set(cx, cy, zFace - 0.0005);
    parent.add(face);

    const rim = new THREE.Mesh(geo.wellRim, rimMat);
    rim.position.set(cx, cy, zFace + 0.0005);
    parent.add(rim);

    const inner = new THREE.Mesh(geo.wellInner, innerMat);
    inner.position.set(cx, cy, zFace + 0.0008);
    parent.add(inner);

    // Two horizontal contact pin holes (19 mm spacing)
    for (const sx of [-0.0095, 0.0095]) {
      const hole = new THREE.Mesh(geo.pinHole, matPinHole);
      hole.position.set(cx + sx, cy - 0.001, zFace + 0.0022);
      parent.add(hole);
    }

    // Protruding brass/nickel Type-E ground pin above center
    const earthPin = new THREE.Mesh(geo.groundPin, matGroundPin);
    earthPin.position.set(cx, cy + 0.010, zFace + 0.0045);
    parent.add(earthPin);
  }

  /**
   * Builds a single RJ45 ethernet keystone insert at local (cx, cy).
   */
  function addRJ45Module(parent, cx, cy, zFace = 0.011) {
    const face = new THREE.Mesh(geo.faceSingle, matFaceWhite);
    face.position.set(cx, cy, zFace - 0.0005);
    parent.add(face);

    const port = new THREE.Mesh(geo.rj45Port, matPinHole);
    port.position.set(cx, cy - 0.002, zFace + 0.001);
    parent.add(port);

    const led = new THREE.Mesh(geo.rj45Led, techDotMats.ac);
    led.position.set(cx, cy + 0.013, zFace + 0.001);
    parent.add(led);
  }

  /**
   * Builds a coaxial TV / SAT socket insert at local (cx, cy).
   */
  function addCoaxModule(parent, cx, cy, zFace = 0.011) {
    const face = new THREE.Mesh(geo.faceSingle, matFaceWhite);
    face.position.set(cx, cy, zFace - 0.0005);
    parent.add(face);

    const collar = new THREE.Mesh(geo.coaxCollar, matNickel);
    collar.position.set(cx, cy, zFace + 0.003);
    parent.add(collar);

    const pin = new THREE.Mesh(geo.coaxPin, matPinHole);
    pin.position.set(cx, cy, zFace + 0.0032);
    parent.add(pin);
  }

  /**
   * Builds a technical junction box (puszka przyłączeniowa) with corner screws,
   * cable gland, and unmistakable color-coded technical indicator dot.
   */
  function buildTechnicalBox(group, kind) {
    const body = new THREE.Mesh(geo.jBoxBody, matJBoxBody);
    body.position.set(0, 0, 0.008);
    group.add(body);

    const lid = new THREE.Mesh(geo.jBoxLid, matJBoxLid);
    lid.position.set(0, 0, 0.0175);
    group.add(lid);

    // Four tiny recessed stainless corner screws
    for (const sx of [-0.031, 0.031]) {
      for (const sy of [-0.031, 0.031]) {
        const screw = new THREE.Mesh(geo.jBoxScrew, matNickel);
        screw.position.set(sx, sy, 0.0195);
        group.add(screw);
      }
    }

    if (kind === 'appliance') {
      // Dedicated appliance socket (fridge / oven / extractor hood): Type-E well + amber badge
      addTypeEWell(group, 0, -0.004, 0.019, false);
      const dot = new THREE.Mesh(geo.techDot, techDotMats.appliance);
      dot.position.set(0.025, 0.026, 0.020);
      group.add(dot);
      return;
    }

    // Center cable-entry gland / connection collar
    const gland = new THREE.Mesh(geo.jBoxGland, matWellDark);
    gland.position.set(0, -0.004, 0.021);
    group.add(gland);

    const glandHole = new THREE.Mesh(geo.jBoxGlandHole, matPinHole);
    glandHole.position.set(0, -0.004, 0.0215);
    group.add(glandHole);

    // Color-coded technical indicator dot (upper-right corner)
    const dotMat = techDotMats[kind] || techDotMats.aquaclean;
    const dot = new THREE.Mesh(geo.techDot, dotMat);
    dot.position.set(0.023, 0.023, 0.0205);
    group.add(dot);

    // Extra 3-phase L1/L2/L3 red micro-bars for 400V cooktop connection
    if (kind === '3phase') {
      for (let i = -1; i <= 1; i++) {
        const bar = new THREE.Mesh(geo.phaseBar, techDotMats['3phase']);
        bar.position.set(-0.022 + i * 0.008, 0.023, 0.020);
        group.add(bar);
      }
    }
  }

  /**
   * Builds a single outlet assembly for an entry in ELECTRICAL_SOCKETS.
   */
  function buildSocketMesh(item) {
    const g = new THREE.Group();
    g.name = item.id;
    g.position.set(item.x, item.y, item.z);
    g.rotation.y = getWallRotationY(item.wall);
    g.userData.socket = item;

    switch (item.kind) {
      case 'single': {
        const isDark = Boolean(item.dark);
        const frame = new THREE.Mesh(geo.frameSingle, isDark ? matFrameDark : matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);
        addTypeEWell(g, 0, 0, 0.011, isDark ? 'charcoal' : false, Boolean(item.softWells));
        break;
      }

      case 'double-h':
      case 'quad':
      case 'ups-double': {
        const gangs = item.kind === 'quad' ? 4 : (item.gangs === 4 ? 4 : (item.gangs === 3 ? 3 : 2));
        const isDark = Boolean(item.dark);
        const isSoft = Boolean(item.softWells);
        const frameGeo = gangs === 4
          ? geo.frameQuadH
          : (gangs === 3 ? geo.frameTripleH : geo.frameDoubleH);
        const frame = new THREE.Mesh(frameGeo, isDark ? matFrameDark : matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);

        const pitch = 0.071; // Standard 71 mm Polish multi-gang spacing
        const startX = -((gangs - 1) * pitch) * 0.5;
        for (let i = 0; i < gangs; i++) {
          const cx = startX + i * pitch;
          addTypeEWell(g, cx, 0, 0.011, isDark ? 'charcoal' : false, isSoft);
          if (i < gangs - 1) {
            const div = new THREE.Mesh(geo.dividerV, isDark ? matWellRimDark : matWellRim);
            div.position.set(cx + pitch * 0.5, 0, 0.011);
            g.add(div);
          }
        }
        if (item.kind === 'ups-double') {
          const dot = new THREE.Mesh(geo.techDot, techDotMats.ups);
          dot.position.set(0.062, 0.030, 0.013);
          g.add(dot);
        }
        break;
      }

      case 'rj45-double': {
        // Double Cat6A shielded RJ45 data wall outlet (2× keystone in single architectural frame)
        const frame = new THREE.Mesh(geo.frameSingle, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);

        const face = new THREE.Mesh(geo.faceSingle, matFaceWhite);
        face.position.set(0, 0, 0.0105);
        g.add(face);

        for (const ox of [-0.014, 0.014]) {
          const port = new THREE.Mesh(geo.rj45Port, matPinHole);
          port.position.set(ox, -0.003, 0.012);
          g.add(port);
          const led = new THREE.Mesh(geo.rj45Led, techDotMats.rj45);
          led.position.set(ox, 0.014, 0.012);
          g.add(led);
        }
        break;
      }

      case 'rj45-poe': {
        // Single Cat6A PoE RJ45 wall drop (e.g., UniFi UP-Chime-PoE in Hol)
        const frame = new THREE.Mesh(geo.frameSingle, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);
        addRJ45Module(g, 0, 0, 0.011);
        break;
      }

      case 'rj45-quad': {
        // Quad Cat6A shielded RJ45 data wall outlet (4× keystone in 2-gang architectural frame)
        const frame = new THREE.Mesh(geo.frameDoubleH, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);

        const pitch = 0.071;
        for (const gx of [-pitch * 0.5, pitch * 0.5]) {
          const face = new THREE.Mesh(geo.faceSingle, matFaceWhite);
          face.position.set(gx, 0, 0.0105);
          g.add(face);
          for (const ox of [-0.014, 0.014]) {
            const port = new THREE.Mesh(geo.rj45Port, matPinHole);
            port.position.set(gx + ox, -0.003, 0.012);
            g.add(port);
            const led = new THREE.Mesh(geo.rj45Led, techDotMats.rj45);
            led.position.set(gx + ox, 0.014, 0.012);
            g.add(led);
          }
        }
        const div = new THREE.Mesh(geo.dividerV, matWellRim);
        div.position.set(0, 0, 0.011);
        g.add(div);
        break;
      }

      case 'camera-poe': {
        // Minimalist exterior PoE turret camera (UniFi G5 Turret Ultra, Ø10.2 cm white body + dark optical lens)
        if (item.exterior) {
          g.rotation.y = item.wall === 'E' ? Math.PI / 2
            : item.wall === 'W' ? -Math.PI / 2
            : item.wall === 'S' ? 0
            : Math.PI;
        }
        const base = new THREE.Mesh(geo.camBase, matApBody);
        base.position.set(0, 0, 0.009);
        g.add(base);
        const ball = new THREE.Mesh(geo.camBall, matApBody);
        ball.position.set(0, -0.004, 0.036);
        g.add(ball);
        const lens = new THREE.Mesh(geo.camLens, matPinHole);
        lens.position.set(0, -0.014, 0.074);
        lens.rotation.x = 0.28; // Subtle downward view angle toward yard/driveway
        g.add(lens);
        break;
      }

      case 'fiber-ont': {
        // FTTH optical fiber termination box (gniazdo optyczne SC/APC)
        const body = new THREE.Mesh(geo.jBoxBody, matJBoxBody);
        body.position.set(0, 0, 0.008);
        g.add(body);
        const lid = new THREE.Mesh(geo.jBoxLid, matJBoxLid);
        lid.position.set(0, 0, 0.0175);
        g.add(lid);
        const coupler = new THREE.Mesh(geo.fiberCoupler, techDotMats.fiber);
        coupler.position.set(0, -0.014, 0.020);
        g.add(coupler);
        const dot = new THREE.Mesh(geo.techDot, techDotMats.fiber);
        dot.position.set(0.023, 0.023, 0.0205);
        g.add(dot);
        break;
      }

      case 'wifi-ap': {
        if (item.wall === 'CEIL') {
          // Minimalist ceiling-mounted PoE Wi-Fi 6E/7 saucer disc (Ø16 cm, H=2.8 cm)
          g.rotation.y = 0;
          const base = new THREE.Mesh(geo.apBase, matApBody);
          base.position.set(0, -0.008, 0);
          g.add(base);
          const dome = new THREE.Mesh(geo.apDome, matApBody);
          dome.position.set(0, -0.022, 0);
          g.add(dome);
          const ring = new THREE.Mesh(geo.apLedRing, matApRing);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(0, -0.0285, 0);
          g.add(ring);
        } else {
          // Exterior IP67 wall-mounted PoE AP (e.g., UniFi U7 Outdoor / U6-Mesh under NE pergola)
          // For exterior East wall facing +X outward, rotate +PI/2 so local +Z faces +X
          if (item.exterior) {
            g.rotation.y = item.wall === 'E' ? Math.PI / 2
              : item.wall === 'W' ? -Math.PI / 2
              : item.wall === 'S' ? 0
              : Math.PI;
          }
          const body = new THREE.Mesh(geo.apExtBody, matApBody);
          body.position.set(0, 0, 0.022);
          g.add(body);
          const led = new THREE.Mesh(geo.apExtLed, matApRing);
          led.position.set(0, 0.035, 0.044);
          g.add(led);
        }
        break;
      }

      case 'smoke-detector':
      case 'heat-detector': {
        // Compact battery X-Sense XS01-M / XH02-M Link+ Pro ceiling detector (Ø7.8 cm × 4.4 cm — distinct from Ø16 cm UniFi AP!)
        g.rotation.y = 0;
        const base = new THREE.Mesh(geo.smokeBase, matApBody);
        base.position.set(0, -0.008, 0);
        g.add(base);
        const vent = new THREE.Mesh(geo.smokeVent, matChaseBrush);
        vent.position.set(0, -0.021, 0);
        g.add(vent);
        const cap = new THREE.Mesh(geo.smokeCap, matApBody);
        cap.position.set(0, -0.035, 0);
        g.add(cap);
        const ledMat = item.kind === 'heat-detector' ? techDotMats.ups : techDotMats['3phase'];
        const led = new THREE.Mesh(geo.smokeLed, ledMat);
        led.position.set(0.016, -0.0435, 0);
        g.add(led);
        break;
      }

      case 'co-detector': {
        // Wall-mounted X-Sense SC07-MR Link+ Pro CO + Smoke detector (Ø12.2 × 3.6 cm w/ mini LCD at eye level H=165)
        const body = new THREE.Mesh(geo.coBody, matApBody);
        body.rotation.x = Math.PI / 2;
        body.position.set(0, 0, 0.018);
        g.add(body);
        const lcd = new THREE.Mesh(geo.coLcd, matChaseBrush);
        lcd.position.set(0, 0.016, 0.0365);
        g.add(lcd);
        const btn = new THREE.Mesh(geo.smokeLed, techDotMats['3phase']);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0, -0.018, 0.0365);
        g.add(btn);
        break;
      }

      case 'leak-sensor': {
        // Compact floor water-leak puck X-Sense SWS51 (Ø6.8 × 2.4 cm resting cleanly on floor)
        g.rotation.y = 0;
        const puck = new THREE.Mesh(geo.leakPuck, matApBody);
        puck.position.set(0, 0.012, 0);
        g.add(puck);
        const dot = new THREE.Mesh(geo.smokeLed, matApRing);
        dot.position.set(0, 0.0245, 0);
        g.add(dot);
        break;
      }

      case 'double-v': {
        const frame = new THREE.Mesh(geo.frameDoubleV, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);

        const pitch = 0.071;
        addTypeEWell(g, 0, pitch * 0.5, 0.011, false);
        addTypeEWell(g, 0, -pitch * 0.5, 0.011, false);
        const div = new THREE.Mesh(geo.dividerH, matWellRim);
        div.position.set(0, 0, 0.011);
        g.add(div);
        break;
      }

      case 'splashproof': {
        const frame = new THREE.Mesh(geo.frameSingle, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);
        addTypeEWell(g, 0, 0, 0.011, false);

        // Top hinge bar
        const hinge = new THREE.Mesh(geo.hingeBar, matFrameWhite);
        hinge.position.set(0, 0.031, 0.0145);
        g.add(hinge);

        // Hinged IP44 translucent-white protective cover flap (slightly proud)
        const flapPivot = new THREE.Group();
        flapPivot.position.set(0, 0.031, 0.0155);
        flapPivot.rotation.x = -0.07; // subtly proud at bottom so IP44 flap reads crisply
        const flap = new THREE.Mesh(geo.splashFlap, matSplashFlap);
        flap.position.set(0, -0.030, 0.002);
        flapPivot.add(flap);

        const tab = new THREE.Mesh(geo.splashTab, matFrameWhite);
        tab.position.set(0, -0.061, 0.003);
        flapPivot.add(tab);
        g.add(flapPivot);
        break;
      }

      case 'island': {
        // Custom joinery-integrated twin horizontal outlet on kitchen island cheek
        const trim = new THREE.Mesh(geo.islandTrim, matNickel);
        trim.position.set(0, 0, 0.0035);
        g.add(trim);

        const frame = new THREE.Mesh(geo.islandFrame, matIslandBody);
        frame.position.set(0, 0, 0.006);
        g.add(frame);

        const pitch = 0.071;
        addTypeEWell(g, -pitch * 0.5, 0, 0.0115, true);
        addTypeEWell(g, pitch * 0.5, 0, 0.0115, true);
        break;
      }

      case 'tv-media': {
        // 7-gang RTV cluster cleanly recessed inside RTV cabinet height (world H=22 cm): 4× RJ45 Cat6A (2× dual keystone) + Coax TV/SAT + 4× 230V
        // Upper concealed TV power is handled directly by P_SKT_22 on the TV build-out face (Z=0.268).
        const frame = new THREE.Mesh(geo.frameMedia7, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);

        const pitch = 0.071;
        const xs = [-3, -2, -1, 0, 1, 2, 3].map((k) => k * pitch);
        for (const gx of [xs[0], xs[1]]) {
          const face = new THREE.Mesh(geo.faceSingle, matFaceWhite);
          face.position.set(gx, 0, 0.0105);
          g.add(face);
          for (const ox of [-0.014, 0.014]) {
            const port = new THREE.Mesh(geo.rj45Port, matPinHole);
            port.position.set(gx + ox, -0.003, 0.012);
            g.add(port);
            const led = new THREE.Mesh(geo.rj45Led, techDotMats.rj45);
            led.position.set(gx + ox, 0.014, 0.012);
            g.add(led);
          }
        }
        addCoaxModule(g, xs[2], 0, 0.011);
        for (let i = 3; i < 7; i++) {
          addTypeEWell(g, xs[i], 0, 0.011, false, true);
        }
        break;
      }

      case '3phase':
      case 'aquaclean':
      case 'heater':
      case 'ac':
      case 'appliance': {
        buildTechnicalBox(g, item.kind);
        break;
      }

      default: {
        const frame = new THREE.Mesh(geo.frameSingle, matFrameWhite);
        frame.position.set(0, 0, 0.0055);
        g.add(frame);
        addTypeEWell(g, 0, 0, 0.011, false);
        break;
      }
    }

    return g;
  }

  for (const item of ELECTRICAL_SOCKETS) {
    const unit = buildSocketMesh(item);
    if (item.floor === 'pietro') {
      pietroGroup.add(unit);
    } else {
      parterGroup.add(unit);
    }
  }

  function setVisible(vis) {
    const show = Boolean(vis);
    parterGroup.visible = show;
    pietroGroup.visible = show;
  }

  return {
    parterGroup,
    pietroGroup,
    setVisible,
  };
}

import * as THREE from 'three';
import { LIGHTING_CIRCUITS } from '../data/lightingCircuits.js';

const POINT_LIGHT_POOL_SIZE = 6;
const SPLIT_HEIGHT_Y = 2.8;

const TIME_PRESETS = {
  day: {
    sky: 0xcbd8e6,
    sunColor: 0xffeed6,
    sunIntensity: 2.35,
    sunPos: [24, 28, 18],
    hemiSky: 0xf4ece0,
    hemiGround: 0x5c4f40,
    hemiIntensity: 0.44,
    ambientColor: 0xf2e8d9,
    ambientIntensity: 0.07,
    interiorMultiplier: 0.72,
    emissiveMultiplier: 0.30,
    fillBoost: 0.015,
  },
  dusk: {
    sky: 0x2a354d,
    sunColor: 0xffa65e,
    sunIntensity: 0.85,
    sunPos: [28, 7.5, 16],
    hemiSky: 0x4b5e85,
    hemiGround: 0x2c2622,
    hemiIntensity: 0.34,
    ambientColor: 0x485470,
    ambientIntensity: 0.11,
    interiorMultiplier: 1.45,
    emissiveMultiplier: 1.9,
    fillBoost: 0.045,
  },
  night: {
    sky: 0x0d1320,
    sunColor: 0x7c99cc,
    sunIntensity: 0.16,
    sunPos: [-10, 22, -12],
    hemiSky: 0x18253d,
    hemiGround: 0x0d1016,
    hemiIntensity: 0.09,
    ambientColor: 0x1a2234,
    ambientIntensity: 0.035,
    interiorMultiplier: 1.85,
    emissiveMultiplier: 2.35,
    fillBoost: 0.04,
  },
};

// Wall orientation helpers: local +Z points away from wall surface; local +X is horizontal wall tangent
function getWallRotationY(wall, isExterior = false) {
  if (isExterior) {
    switch (wall) {
      case 'S': return 0;
      case 'N': return Math.PI;
      case 'E': return Math.PI / 2;
      case 'W': return -Math.PI / 2;
      default: return 0;
    }
  }
  switch (wall) {
    case 'N': return 0;
    case 'S': return Math.PI;
    case 'W': return Math.PI / 2;
    case 'E': return -Math.PI / 2;
    default: return 0;
  }
}

function getWallNormal(wall, isExterior = false) {
  const rot = getWallRotationY(wall, isExterior);
  return [Math.sin(rot), 0, Math.cos(rot)];
}

function getWallTangent(wall, isExterior = false) {
  const rot = getWallRotationY(wall, isExterior);
  return [Math.cos(rot), 0, -Math.sin(rot)];
}

function createScallopedDiscGeometry(outerR, waveAmp, lobes, thickness) {
  const shape = new THREE.Shape();
  const steps = lobes * 10;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = outerR - waveAmp * 0.5 + Math.cos(a * lobes) * (waveAmp * 0.5);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.004, thickness * 0.22),
    bevelSize: Math.min(0.004, thickness * 0.22),
    bevelSegments: 2,
    curveSegments: 16,
  });
}

function getFixtureLightPosition(f) {
  switch (f.kind) {
    case 'pendant-ufo':
    case 'pendant-burgundy-sphere':
    case 'pendant-dining-cluster':
    case 'pendant-bedroom-drum': {
      const drop = f.drop ?? 0.5;
      return new THREE.Vector3(f.x, f.y - drop - 0.12, f.z);
    }
    case 'led-strip': {
      if (f.z0 !== undefined && f.z1 !== undefined) {
        const cz = (f.z0 + f.z1) * 0.5;
        const xNudge = f.x < 1.0 ? 0.16 : -0.16;
        return new THREE.Vector3(f.x + xNudge, f.y - 0.08, cz);
      }
      const cx = (f.x0 + f.x1) * 0.5;
      const zNudge = f.z > 4.0 ? -0.18 : 0.18;
      return new THREE.Vector3(cx, f.y - 0.08, f.z + zNudge);
    }
    case 'led-mirror':
    case 'led-mirror-round': {
      return new THREE.Vector3(f.x - 0.22, f.y, f.z);
    }
    case 'ext-sconce': {
      const [nx, , nz] = getWallNormal(f.wall, true);
      return new THREE.Vector3(f.x + nx * 0.32, f.y, f.z + nz * 0.32);
    }
    case 'sconce-fluted':
    case 'sconce-olive-disc':
    case 'sconce-wavy':
    case 'sconce-green-dome':
    case 'sconce-linen-cyl':
    case 'step-light': {
      const [nx, , nz] = getWallNormal(f.wall, false);
      return new THREE.Vector3(f.x + nx * 0.22, f.y, f.z + nz * 0.22);
    }
    default: {
      // Ceiling flush fixtures (spot-tube, spot-recessed, globe-ceiling, rosette, plafon)
      return new THREE.Vector3(f.x, f.y - 0.24, f.z);
    }
  }
}

function computeCentroid(positions) {
  const c = new THREE.Vector3();
  if (!positions.length) return c;
  for (const p of positions) c.add(p);
  c.divideScalar(positions.length);
  return c;
}

export function buildLightingSystem({ scene, mats = {}, interactives }) {
  const parterGroup = new THREE.Group();
  parterGroup.name = 'lighting_parter';
  const pietroGroup = new THREE.Group();
  pietroGroup.name = 'lighting_pietro';

  scene.add(parterGroup);
  scene.add(pietroGroup);

  // Shared lighting hardware materials
  const matBlack = mats.matteBlack || new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.5, metalness: 0.25 });
  const matWhite = mats.whiteMdf || new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.55, metalness: 0.02 });
  const matNickel = mats.brushedNickel || new THREE.MeshStandardMaterial({ color: 0xcbd0d6, roughness: 0.28, metalness: 0.85 });
  const matBurgundy = mats.burgundyLacquer || new THREE.MeshStandardMaterial({ color: 0x6c212c, roughness: 0.32, metalness: 0.08 });
  const matOlive = new THREE.MeshStandardMaterial({ color: 0x768258, roughness: 0.56, metalness: 0.02 });
  const matSage = mats.ceramicSage || new THREE.MeshStandardMaterial({ color: 0x9aa092, roughness: 0.42, metalness: 0.02 });
  const matFlutedGlass = mats.flutedGlass || new THREE.MeshPhysicalMaterial({
    color: 0xe6f0ec, roughness: 0.22, metalness: 0.02, transparent: true, opacity: 0.5,
  });

  const matSwitchFrame = new THREE.MeshStandardMaterial({ color: 0xedeae3, roughness: 0.48, metalness: 0.02 });
  const matSwitchRecess = new THREE.MeshStandardMaterial({ color: 0xd0ccc4, roughness: 0.65, metalness: 0.02 });
  const matSwitchRocker = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.38, metalness: 0.02 });
  const matSwitchFrameDark = new THREE.MeshStandardMaterial({ color: 0x2c2926, roughness: 0.46, metalness: 0.04 });
  const matSwitchRecessDark = new THREE.MeshStandardMaterial({ color: 0x201d1b, roughness: 0.65, metalness: 0.04 });
  const matSwitchRockerDark = new THREE.MeshStandardMaterial({ color: 0x34302c, roughness: 0.38, metalness: 0.04 });
  const matRosetteGreen = mats.wallGreenCorridor || matSage;
  const matBurgundyGloss = new THREE.MeshPhysicalMaterial({
    color: 0x5c1820, roughness: 0.32, metalness: 0.05, clearcoat: 0.65, clearcoatRoughness: 0.16,
  });
  const matEmeraldGloss = new THREE.MeshPhysicalMaterial({
    color: 0x224c34, roughness: 0.14, metalness: 0.06, clearcoat: 0.9, clearcoatRoughness: 0.10,
  });
  const matIndustrialGreen = new THREE.MeshStandardMaterial({
    color: 0x18261e, roughness: 0.36, metalness: 0.12, side: THREE.DoubleSide,
  });
  const matWhiteReflector = new THREE.MeshStandardMaterial({
    color: 0xfaf9f5, roughness: 0.42, metalness: 0.02, side: THREE.DoubleSide,
  });
  const matCharcoalExt = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.48, metalness: 0.38 });
  const matSpotBaffle = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.85, metalness: 0.1 });

  // Reusable shared geometries to minimize draw-call overhead & memory
  const sharedGeo = {
    switchFrame: new THREE.BoxGeometry(0.0796, 0.0796, 0.012),
    switchRecess: new THREE.BoxGeometry(0.056, 0.056, 0.004),
    rockerSingle: new THREE.BoxGeometry(0.050, 0.050, 0.009),
    rockerHalf: new THREE.BoxGeometry(0.023, 0.050, 0.009),
    switchDot: new THREE.BoxGeometry(0.0042, 0.0024, 0.0022),
    switchHitBack: new THREE.BoxGeometry(0.026, 0.056, 0.006),
    rosetteGreen: createScallopedDiscGeometry(0.18, 0.026, 12, 0.016),
    medallionBlack: createScallopedDiscGeometry(0.281, 0.024, 16, 0.022),
  };

  // Vertically fluted/pleated tapered amphora ovoid geometry for P_7A dining lanterns
  function createFlutedAmphoraGeometry(height = 0.42, rTop = 0.125, rBot = 0.078, pleats = 24) {
    const profilePts = [];
    const vSegs = 20;
    for (let i = 0; i <= vSegs; i++) {
      const t = i / vSegs; // 0 = bottom, 1 = top
      const y = (t - 0.5) * height;
      // Smooth tapered amphora curve: rBot at bottom -> full upper belly -> rounded shoulder into collar
      let r;
      if (t < 0.05) {
        r = rBot * (0.94 + (t / 0.05) * 0.06);
      } else if (t > 0.90) {
        const u = (t - 0.90) / 0.10;
        r = rTop * Math.cos(u * Math.PI * 0.44);
      } else {
        const u = (t - 0.05) / 0.85;
        const baseR = rBot + (rTop - rBot) * Math.pow(u, 0.72);
        const belly = Math.sin(u * Math.PI) * 0.022;
        r = baseR + belly;
      }
      profilePts.push(new THREE.Vector2(Math.max(0.022, r), y));
    }
    const radialSegs = pleats * 2;
    const geo = new THREE.LatheGeometry(profilePts, radialSegs);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r > 0.028) {
        const ang = Math.atan2(vz, vx);
        const env = Math.sin(Math.max(0, Math.min(1, (vy / height) + 0.5)) * Math.PI);
        const mod = 1 + 0.044 * env * Math.cos(ang * pleats);
        pos.setX(i, vx * mod);
        pos.setZ(i, vz * mod);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  function getTargetGroup(circuitFloor, y) {
    if (circuitFloor === 'pietro') return pietroGroup;
    if (circuitFloor === 'parter') return parterGroup;
    return y >= SPLIT_HEIGHT_Y ? pietroGroup : parterGroup;
  }

  // Build clickable miniature 3D wall switch
  function buildSwitchUnit(sw, circuit, indicatorMat, switchIndex) {
    const swGroup = new THREE.Group();
    swGroup.name = sw.id;

    const isDouble = Boolean(sw.type && sw.type.toLowerCase().includes('podwójny'));
    const isSecondRocker = Boolean(sw.offset);
    const [tx, , tz] = getWallTangent(sw.wall, false);
    const [nx, , nz] = getWallNormal(sw.wall, false);
    const halfPitch = 0.013; // Symmetrical ±13 mm rockers inside a centered 80×80 mm modular frame
    const secondOffset = isSecondRocker ? (sw.offset < 0 ? -halfPitch : halfPitch) : 0;
    const depthEps = 0.0004 * (switchIndex % 4);

    swGroup.position.set(
      sw.x + tx * secondOffset + nx * depthEps,
      sw.y,
      sw.z + tz * secondOffset + nz * depthEps
    );
    swGroup.rotation.y = getWallRotationY(sw.wall, false);

    const isDark = Boolean(sw.dark);
    const frameMat = isDark ? matSwitchFrameDark : matSwitchFrame;
    const recessMat = isDark ? matSwitchRecessDark : matSwitchRecess;
    const rockerMat = isDark ? matSwitchRockerDark : matSwitchRocker;

    if (!isSecondRocker) {
      // Centered 80×80×12 mm outer frame so single and double switches align dead-straight in vertical stacks
      const frame = new THREE.Mesh(sharedGeo.switchFrame, frameMat);
      frame.position.set(0, 0, 0.006);
      swGroup.add(frame);

      const recess = new THREE.Mesh(sharedGeo.switchRecess, recessMat);
      recess.position.set(0, 0, 0.0115);
      swGroup.add(recess);
    } else {
      // Backing hit plate for second rocker inside the shared centered double frame
      const back = new THREE.Mesh(sharedGeo.switchHitBack, recessMat);
      back.position.set(0, 0, 0.0105);
      swGroup.add(back);
    }

    const rockerMesh = new THREE.Mesh(
      isDouble ? sharedGeo.rockerHalf : sharedGeo.rockerSingle,
      rockerMat
    );
    rockerMesh.position.set(isDouble && !isSecondRocker ? -halfPitch : 0, 0, 0.0145);

    // Subtle warm-white micro indicator dot on the upper face of the rocker
    const dot = new THREE.Mesh(sharedGeo.switchDot, indicatorMat);
    dot.position.set(0, 0.015, 0.0045);
    rockerMesh.add(dot);

    swGroup.add(rockerMesh);

    const targetGroup = getTargetGroup(circuit.floor, sw.y);
    targetGroup.add(swGroup);

    if (interactives && typeof interactives.registerSwitch === 'function') {
      interactives.registerSwitch({
        switchId: sw.id,
        circuitId: circuit.id,
        label: `${circuit.code} — ${circuit.name} (${sw.type})`,
        object: swGroup,
        rockerMesh,
      });
    }

    return swGroup;
  }

  // Build bespoke 3D light fixture for each fixture.kind
  function buildFixture(f, circuit, emissiveMat, softGlowMat) {
    const group = new THREE.Group();
    group.name = `${circuit.id}_${f.kind}`;

    switch (f.kind) {
      case 'pendant-ufo': {
        const drop = f.drop ?? 0.45;
        group.position.set(f.x, f.y, f.z);

        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 20), matBlack);
        canopy.position.y = -0.011;
        group.add(canopy);

        const cordH = Math.max(0.05, drop - 0.05);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, cordH, 8), matBlack);
        cord.position.y = -0.022 - cordH * 0.5;
        group.add(cord);

        const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.048, 0.028, 20), matBlack);
        topCap.position.y = -drop + 0.052;
        group.add(topCap);

        // Single sleek translucent saucer ("UFO", r=0.26)
        const saucer = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 18), emissiveMat);
        saucer.scale.set(1, 0.28, 1);
        saucer.position.y = -drop;
        group.add(saucer);

        // Slim 7 cm matte-black bottom finial rod
        const finialRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.07, 10), matBlack);
        finialRod.position.y = -drop - 0.070 - 0.035;
        group.add(finialRod);

        const finialTip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), matBlack);
        finialTip.position.y = -drop - 0.142;
        group.add(finialTip);
        break;
      }

      case 'sconce-fluted': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, false);

        // Compact wider frosted-fluted half-cylinder (r=0.068, h=0.19) with wide slim black top bar (open bottom)
        const backplate = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.178, 0.008), matBlack);
        backplate.position.set(0, 0, 0.004);
        group.add(backplate);

        const capTop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.074, 0.074, 0.010, 24, 1, false, -Math.PI / 2, Math.PI),
          matBlack
        );
        capTop.position.set(0, 0.098, 0.010);
        group.add(capTop);

        const capBar = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.010, 0.016), matBlack);
        capBar.position.set(0, 0.098, 0.008);
        group.add(capBar);

        // Inner glowing frosted LED tube tucked cleanly behind half-cylinder shade
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.165, 16), emissiveMat);
        core.position.set(0, 0.004, 0.036);
        group.add(core);

        // Open-bottom half-cylinder fluted glass shade facing room (+Z)
        const glassShell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.068, 0.190, 24, 1, true, -Math.PI / 2, Math.PI),
          matFlutedGlass
        );
        glassShell.position.set(0, 0, 0.010);
        group.add(glassShell);

        const ribGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.188, 6);
        for (let i = 0; i <= 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI;
          const rib = new THREE.Mesh(ribGeo, matFlutedGlass);
          rib.position.set(Math.sin(a) * 0.068, 0, 0.010 + Math.cos(a) * 0.068);
          group.add(rib);
        }
        break;
      }

      case 'pendant-burgundy-sphere': {
        const drop = f.drop ?? 1.05;
        group.position.set(f.x, f.y, f.z);

        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.022, 18), matBlack);
        canopy.position.y = -0.011;
        group.add(canopy);

        const cordH = Math.max(0.1, drop - 0.22);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, cordH, 8), matBlack);
        cord.position.y = -0.022 - cordH * 0.5;
        group.add(cord);

        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.024, 16), matBlack);
        collar.position.y = -drop + 0.236;
        group.add(collar);

        // Glossy deep-burgundy upper sphere (r=0.125, clearcoat=0.65) kissing lower opal globe cleanly
        const upperSphere = new THREE.Mesh(new THREE.SphereGeometry(0.125, 28, 20), matBurgundyGloss);
        upperSphere.position.y = -drop + 0.118;
        group.add(upperSphere);

        // Slim matte-black divider ring so upper & lower spheres kiss cleanly
        const divider = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.007, 22), matBlack);
        divider.position.y = -drop - 0.004;
        group.add(divider);

        // Lower opal white glowing globe (r=0.085)
        const lowerGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), emissiveMat);
        lowerGlobe.position.y = -drop - 0.084;
        group.add(lowerGlobe);
        break;
      }

      case 'pendant-dining-cluster': {
        const baseDrop = f.drop ?? 4.95;
        group.position.set(f.x, f.y, f.z);

        // 5 individual tiny black ceiling rosettes following the 32° sloped cathedral ceiling
        // Wider Z spread (dz in [-0.55, +0.55]) with vertically fluted warm-linen tapered amphora ovoids
        const slopeTan = Math.tan((32 * Math.PI) / 180);
        const lanterns = [
          { dx: 0.00, dz: -0.55, drop: baseDrop - 0.12, s: 0.96 },
          { dx: -0.18, dz: -0.26, drop: baseDrop - 0.44, s: 1.00 },
          { dx: 0.16, dz: 0.02, drop: baseDrop + 0.04, s: 1.04 },
          { dx: -0.15, dz: 0.28, drop: baseDrop - 0.30, s: 0.98 },
          { dx: 0.14, dz: 0.55, drop: baseDrop - 0.54, s: 0.94 },
        ];

        const baseAmphoraGeo = createFlutedAmphoraGeometry(0.42, 0.125, 0.078, 24);
        const rosetteGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.016, 16);

        for (const l of lanterns) {
          const ceilDy = l.dz * slopeTan;
          const h = 0.42 * l.s;
          const rBot = 0.078 * l.s;

          // Individual tiny black ceiling rosette flush on sloped cathedral ceiling
          const rosette = new THREE.Mesh(rosetteGeo, matBlack);
          rosette.rotation.x = (-32 * Math.PI) / 180;
          rosette.position.set(l.dx, ceilDy, l.dz);
          group.add(rosette);

          // Slim black suspension cord (r=0.0024) from sloped ceiling rosette down to amphora top
          const topY = -l.drop + h * 0.5;
          const cordLen = Math.max(0.25, ceilDy - topY);
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, cordLen, 8), matBlack);
          cord.position.set(l.dx, topY + cordLen * 0.5, l.dz);
          group.add(cord);

          // Top matte-black cap collar
          const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.038, 0.022, 16), matBlack);
          topCap.position.set(l.dx, topY + 0.006, l.dz);
          group.add(topCap);

          // Vertically fluted/pleated warm-linen tapered amphora ovoid
          const body = new THREE.Mesh(baseAmphoraGeo, emissiveMat);
          body.scale.set(l.s, l.s, l.s);
          body.position.set(l.dx, -l.drop, l.dz);
          group.add(body);

          // Bold matte-black bottom rim band (h=0.022)
          const botBand = new THREE.Mesh(
            new THREE.CylinderGeometry(rBot * 1.04, rBot * 0.99, 0.022, 24),
            matBlack
          );
          botBand.position.set(l.dx, -l.drop - h * 0.5 + 0.011, l.dz);
          group.add(botBand);
        }
        break;
      }

      case 'sconce-olive-disc': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, false);

        // Concealed spacer
        const spacer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 18), matBlack);
        spacer.rotation.x = Math.PI / 2;
        spacer.position.z = 0.006;
        group.add(spacer);

        // Soft warm rear wall halo ring behind the sage-moss disc
        const rearHalo = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 42), softGlowMat);
        rearHalo.position.z = 0.003;
        group.add(rearHalo);

        // Large Ø54 cm (r=0.27 m) warm sage-moss circular wall disc + subtle beveled rim
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.264, 0.270, 0.014, 44), matOlive);
        disc.rotation.x = Math.PI / 2;
        disc.position.z = 0.018;
        group.add(disc);

        const rimBevel = new THREE.Mesh(new THREE.TorusGeometry(0.266, 0.0045, 8, 44), matOlive);
        rimBevel.position.z = 0.023;
        group.add(rimBevel);

        // Centered white opal glass globe (r=0.07) seated flush on disc face
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), emissiveMat);
        globe.position.z = 0.056;
        group.add(globe);
        break;
      }

      case 'rosette-globe-green': {
        group.position.set(f.x, f.y, f.z);

        // Bold scalloped Ø36 cm ceiling rosette matching Ground Bath wallGreenCorridor ceiling
        const rosette = new THREE.Mesh(sharedGeo.rosetteGreen, matRosetteGreen);
        rosette.rotation.x = Math.PI / 2;
        group.add(rosette);

        // Opal white glass globe (r=0.092) seated nearly flush on rosette (no tall collar gap)
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.092, 24, 18), emissiveMat);
        globe.position.y = -0.078;
        group.add(globe);
        break;
      }

      case 'pendant-bedroom-drum': {
        const drop = f.drop ?? 0.55;
        group.position.set(f.x, f.y, f.z);

        // Matte black scalloped Ø56.2 cm ceiling medallion
        const medallion = new THREE.Mesh(sharedGeo.medallionBlack, matBlack);
        medallion.rotation.x = Math.PI / 2;
        group.add(medallion);

        const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.028, 24), matBlack);
        boss.position.y = -0.018;
        group.add(boss);

        const rodLen = Math.max(0.08, drop - 0.10);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, rodLen, 10), matBlack);
        rod.position.y = -0.028 - rodLen * 0.5;
        group.add(rod);

        // Tiered white fabric drum pendant (double-sided glowing shade)
        const shadeMat = emissiveMat;
        const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.155, 32, 1, true), shadeMat);
        upperDrum.position.y = -drop;
        group.add(upperDrum);

        const lowerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.11, 32, 1, true), shadeMat);
        lowerDrum.position.y = -drop - 0.082;
        group.add(lowerDrum);

        // Frosted diffuser bottom cap + inner core
        const diffuser = new THREE.Mesh(new THREE.CircleGeometry(0.203, 28), shadeMat);
        diffuser.rotation.x = Math.PI / 2;
        diffuser.position.y = -drop - 0.132;
        group.add(diffuser);

        const topCap = new THREE.Mesh(new THREE.CircleGeometry(0.262, 28), shadeMat);
        topCap.rotation.x = -Math.PI / 2;
        topCap.position.y = -drop + 0.072;
        group.add(topCap);

        // Slim matte black accent rings
        const ringPositions = [
          { r: 0.267, y: -drop + 0.076 },
          { r: 0.267, y: -drop - 0.076 },
          { r: 0.207, y: -drop - 0.028 },
          { r: 0.207, y: -drop - 0.136 },
        ];
        for (const rp of ringPositions) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(rp.r, 0.0045, 8, 36), matBlack);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = rp.y;
          group.add(ring);
        }

        // 5.5 cm vertical matte-black bottom finial pin under diffuser
        const finialPin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.055, 10), matBlack);
        finialPin.position.y = -drop - 0.132 - 0.0275;
        group.add(finialPin);

        const finialBead = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), matBlack);
        finialBead.position.y = -drop - 0.190;
        group.add(finialBead);
        break;
      }

      case 'sconce-wavy': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, false);

        // Central circular white wall mount (Kids Bath mirror sconce F1_12B)
        const mountDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 24), matWhite);
        mountDisc.rotation.x = Math.PI / 2;
        mountDisc.position.set(0, 0, 0.009);
        group.add(mountDisc);

        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.036, 14), matWhite);
        neck.rotation.x = Math.PI / 2;
        neck.position.set(0, 0, 0.034);
        group.add(neck);

        // Downward frosted white half-globe (r=0.065)
        const halfGlobe = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 24, 14, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
          emissiveMat
        );
        halfGlobe.position.set(0, 0.004, 0.058);
        group.add(halfGlobe);

        const globeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.006, 24), matWhite);
        globeCap.position.set(0, 0.005, 0.058);
        group.add(globeCap);

        // Horizontal gentle-wave white ribbon (W=0.48 m, H=0.025 m, 2 shallow waves)
        const ribShape = new THREE.Shape();
        const ribW = 0.48;
        const ribH = 0.025;
        const samples = 48;
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const lx = (t - 0.5) * ribW;
          const ly = Math.sin(t * Math.PI * 4) * 0.018 + ribH * 0.5;
          if (i === 0) ribShape.moveTo(lx, ly);
          else ribShape.lineTo(lx, ly);
        }
        for (let i = samples; i >= 0; i--) {
          const t = i / samples;
          const lx = (t - 0.5) * ribW;
          const ly = Math.sin(t * Math.PI * 4) * 0.018 - ribH * 0.5;
          ribShape.lineTo(lx, ly);
        }
        ribShape.closePath();

        const ribbonGeo = new THREE.ExtrudeGeometry(ribShape, {
          depth: 0.012,
          bevelEnabled: true,
          bevelThickness: 0.0025,
          bevelSize: 0.002,
          bevelSegments: 2,
        });
        const ribbon = new THREE.Mesh(ribbonGeo, matWhite);
        ribbon.position.set(0, 0.006, 0.036);
        group.add(ribbon);
        break;
      }

      case 'sconce-green-dome': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, false);

        const backplate = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 20), matIndustrialGreen);
        backplate.rotation.x = Math.PI / 2;
        backplate.position.z = 0.008;
        group.add(backplate);

        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.105, 10), matIndustrialGreen);
        arm.rotation.x = Math.PI / 2;
        arm.position.set(0, 0.044, 0.060);
        group.add(arm);

        const dropStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.032, 10), matIndustrialGreen);
        dropStem.position.set(0, 0.032, 0.112);
        group.add(dropStem);

        // Dark green/black stepped double-tier industrial hat/barn shade with white inner reflector
        const upperCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.052, 0.036, 24), matIndustrialGreen);
        upperCrown.position.set(0, 0.004, 0.112);
        group.add(upperCrown);

        const stepShoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.010, 24), matIndustrialGreen);
        stepShoulder.position.set(0, -0.018, 0.112);
        group.add(stepShoulder);

        const lowerBrimOuter = new THREE.Mesh(
          new THREE.CylinderGeometry(0.060, 0.118, 0.048, 28, 1, true),
          matIndustrialGreen
        );
        lowerBrimOuter.position.set(0, -0.046, 0.112);
        group.add(lowerBrimOuter);

        // Crisp white inner reflector lining
        const innerReflector = new THREE.Mesh(
          new THREE.CylinderGeometry(0.056, 0.113, 0.044, 28, 1, true),
          matWhiteReflector
        );
        innerReflector.position.set(0, -0.047, 0.112);
        group.add(innerReflector);

        // Glowing underside diffuser bulb
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 12), emissiveMat);
        bulb.position.set(0, -0.046, 0.112);
        group.add(bulb);
        break;
      }

      case 'sconce-linen-cyl': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, false);

        // Minimal concealed white standoff (frameless glowing alabaster cylinder — NO black backplate/rings!)
        const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.034, 14), matWhite);
        standoff.rotation.x = Math.PI / 2;
        standoff.position.set(0, 0, 0.017);
        group.add(standoff);

        // Frameless glowing white alabaster cylindrical bedside sconce (35 cm per Sheet 52)
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.35, 24), emissiveMat);
        cyl.position.set(0, 0, 0.056);
        group.add(cyl);
        break;
      }

      case 'plafon-puffy': {
        group.position.set(f.x, f.y, f.z);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.016, 24), matWhite);
        base.position.y = -0.008;
        group.add(base);

        // Central puffed dome
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 14), emissiveMat);
        center.scale.set(1, 0.72, 1);
        center.position.y = -0.068;
        group.add(center);

        // 10 plump ribbed glass lobes arranged in a sculptural ring
        const lobeGeo = new THREE.SphereGeometry(0.064, 14, 10);
        const lobeCount = 10;
        for (let i = 0; i < lobeCount; i++) {
          const a = (i / lobeCount) * Math.PI * 2;
          const lobe = new THREE.Mesh(lobeGeo, emissiveMat);
          lobe.scale.set(1, 0.76, 1);
          lobe.position.set(Math.cos(a) * 0.102, -0.056, Math.sin(a) * 0.102);
          group.add(lobe);
        }
        break;
      }

      case 'globe-ceiling':
      case 'globe-ceiling-green':
      case 'globe-ceiling-white': {
        group.position.set(f.x, f.y, f.z);
        const isGreen = f.kind === 'globe-ceiling-green';
        const isWhite = f.kind === 'globe-ceiling-white';
        const baseMat = isGreen ? matEmeraldGloss : (isWhite ? matWhite : matBlack);

        if (isGreen || isWhite) {
          // Flared trumpet ceramic canopy (glossier emerald-green for F1_10A, pure white for F1_14A & F1_15A)
          const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.080, 0.010, 24), baseMat);
          flange.position.y = -0.005;
          group.add(flange);

          const trumpet = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.038, 0.038, 24), baseMat);
          trumpet.position.y = -0.028;
          group.add(trumpet);

          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 24, 16), emissiveMat);
          globe.position.y = -0.118;
          group.add(globe);
        } else {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.024, 22), baseMat);
          base.position.y = -0.012;
          group.add(base);

          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.032, 16), baseMat);
          stem.position.y = -0.036;
          group.add(stem);

          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 16), emissiveMat);
          globe.position.y = -0.118;
          group.add(globe);
        }
        break;
      }

      case 'linear-batten': {
        // Waterproof IP66 linear utility luminaire (e.g. LEDVANCE Damp Proof 1200 in Kotłownia)
        const len = f.len ?? 1.20;
        group.position.set(f.x, f.y, f.z);
        if (f.axis === 'z') group.rotation.y = Math.PI / 2;

        // Ceiling mounting brackets (stainless clips)
        for (const cx of [-len * 0.35, len * 0.35]) {
          const clip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.092), matNickel);
          clip.position.set(cx, -0.007, 0);
          group.add(clip);
        }
        // Light-grey IP66 polycarbonate upper housing
        const housing = new THREE.Mesh(new THREE.BoxGeometry(len, 0.032, 0.084), matWhite);
        housing.position.y = -0.022;
        group.add(housing);
        // Frosted prismatic linear emissive diffuser trough underneath
        const diffuser = new THREE.Mesh(new THREE.BoxGeometry(len - 0.024, 0.028, 0.074), emissiveMat);
        diffuser.position.y = -0.048;
        group.add(diffuser);
        // Slim IP66 side locking latches
        for (const lx of [-len * 0.36, 0, len * 0.36]) {
          for (const sz of [-0.043, 0.043]) {
            const latch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.006), matNickel);
            latch.position.set(lx, -0.036, sz);
            group.add(latch);
          }
        }
        break;
      }

      case 'spot-tube': {
        group.position.set(f.x, f.y, f.z);

        // Slim surface-mounted white architectural spot cylinder (r=0.027, h=0.115) with white inner baffle ring
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.115, 20), matWhite);
        tube.position.y = -0.0575;
        group.add(tube);

        const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0036, 8, 20), matWhite);
        innerRing.rotation.x = Math.PI / 2;
        innerRing.position.y = -0.114;
        group.add(innerRing);

        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.006, 16), emissiveMat);
        lens.position.y = -0.112;
        group.add(lens);
        break;
      }

      case 'spot-recessed': {
        group.position.set(f.x, f.y, f.z);

        const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 22), matWhite);
        trim.position.y = -0.002;
        group.add(trim);

        const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.004, 20), matSpotBaffle);
        baffle.position.y = -0.007;
        group.add(baffle);

        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 20), emissiveMat);
        lens.position.y = -0.0085;
        group.add(lens);
        break;
      }

      case 'step-light': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, false);

        // Tiny flush round white recessed LED puck (Ø4 cm)
        const puckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.005, 18), matWhite);
        puckRing.rotation.x = Math.PI / 2;
        puckRing.position.z = 0.0025;
        group.add(puckRing);

        const ledDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.004, 16), emissiveMat);
        ledDisc.rotation.x = Math.PI / 2;
        ledDisc.position.z = 0.004;
        group.add(ledDisc);
        break;
      }

      case 'led-strip': {
        const isAlongZ = f.z0 !== undefined && f.z1 !== undefined;
        const len = Math.max(0.05, Math.abs(isAlongZ ? f.z1 - f.z0 : f.x1 - f.x0));
        if (isAlongZ) {
          group.position.set(f.x, f.y, (f.z0 + f.z1) * 0.5);
          group.rotation.y = Math.PI / 2;
        } else {
          group.position.set((f.x0 + f.x1) * 0.5, f.y, f.z);
        }

        const channel = new THREE.Mesh(new THREE.BoxGeometry(len, 0.014, 0.018), matNickel);
        group.add(channel);

        const bar = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.03, len - 0.01), 0.009, 0.013), emissiveMat);
        bar.position.y = -0.007;
        group.add(bar);
        break;
      }

      case 'led-mirror': {
        group.position.set(f.x, f.y, f.z);
        const h = f.h ?? 1.52;
        const d = f.d ?? 0.64;

        // Full-height wavy-right backlight strip & soft halo matching the organic 5.5-wave right edge of Ground Bath mirror
        const makeWavyMirrorBand = (padOuter, padInner) => {
          const s = new THREE.Shape();
          const segs = 66;
          const xL = -d * 0.5 - padOuter;
          const yBot = -h * 0.5 - padOuter;
          const yTop = h * 0.5 + padOuter;
          const waveX = (t, pad) => d * 0.5 + pad + Math.sin(t * Math.PI * 11) * 0.028;

          s.moveTo(xL, yBot);
          s.lineTo(waveX(0, padOuter), yBot);
          for (let i = 1; i <= segs; i++) {
            const t = i / segs;
            s.lineTo(waveX(t, padOuter), yBot + t * (yTop - yBot));
          }
          s.lineTo(xL, yTop);
          s.closePath();

          // Inner hollow cutout so no solid plane protrudes through mirror
          const hole = new THREE.Path();
          const ixL = -d * 0.5 + padInner;
          const iyBot = -h * 0.5 + padInner;
          const iyTop = h * 0.5 - padInner;
          hole.moveTo(ixL, iyBot);
          hole.lineTo(ixL, iyTop);
          for (let i = segs; i >= 0; i--) {
            const t = i / segs;
            hole.lineTo(waveX(t, -padInner), iyBot + t * (iyTop - iyBot));
          }
          hole.closePath();
          s.holes.push(hole);
          return s;
        };

        // LED strip stays strictly BEHIND the wavy mirror edge (padOuter <= 0 -> zero protruding white zig-zag ribbon)
        const stripShape = makeWavyMirrorBand(-0.004, 0.026);
        const ledStripFrame = new THREE.Mesh(new THREE.ShapeGeometry(stripShape), emissiveMat);
        ledStripFrame.rotation.y = -Math.PI / 2;
        ledStripFrame.position.x = 0.001;
        group.add(ledStripFrame);

        // Feathered two-stage soft warm backlit wall wash spilling gently onto the olive Masia tiles
        const innerHaloShape = makeWavyMirrorBand(0.028, 0.022);
        const innerHalo = new THREE.Mesh(new THREE.ShapeGeometry(innerHaloShape), softGlowMat);
        innerHalo.rotation.y = -Math.PI / 2;
        innerHalo.position.x = 0.002;
        group.add(innerHalo);

        const outerHaloShape = makeWavyMirrorBand(0.068, 0.026);
        const outerHalo = new THREE.Mesh(new THREE.ShapeGeometry(outerHaloShape), softGlowMat);
        outerHalo.rotation.y = -Math.PI / 2;
        outerHalo.position.x = 0.003;
        group.add(outerHalo);
        break;
      }

      case 'led-mirror-round': {
        // Light anchor only — masterSuite.js builds the exact asymmetric D-cut backlit halo (avoids duplicate torus ring!)
        group.position.set(f.x, f.y, f.z);
        break;
      }

      case 'ext-sconce': {
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = getWallRotationY(f.wall, true);

        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.22, 0.018), matCharcoalExt);
        plate.position.z = 0.009;
        group.add(plate);

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.20, 0.088), matCharcoalExt);
        body.position.z = 0.056;
        group.add(body);

        // Top & bottom warm emissive lenses
        const topLens = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.01, 0.074), emissiveMat);
        topLens.position.set(0, 0.102, 0.056);
        group.add(topLens);

        const botLens = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.01, 0.074), emissiveMat);
        botLens.position.set(0, -0.102, 0.056);
        group.add(botLens);

        // Subtle closed-end warm wall-wash capsules & graze discs tucked closely at the charcoal housing
        const washCapGeo = new THREE.CapsuleGeometry(0.026, 0.055, 8, 14);
        const washUp = new THREE.Mesh(washCapGeo, softGlowMat);
        washUp.scale.set(1.12, 1.0, 0.62);
        washUp.position.set(0, 0.125, 0.048);
        group.add(washUp);

        const washDown = new THREE.Mesh(washCapGeo, softGlowMat);
        washDown.scale.set(1.15, 1.08, 0.62);
        washDown.position.set(0, -0.128, 0.048);
        group.add(washDown);

        const grazeDiscGeo = new THREE.CircleGeometry(0.048, 20);
        const grazeUp = new THREE.Mesh(grazeDiscGeo, softGlowMat);
        grazeUp.scale.set(1.0, 1.35, 1.0);
        grazeUp.position.set(0, 0.155, 0.004);
        group.add(grazeUp);

        const grazeDown = new THREE.Mesh(grazeDiscGeo, softGlowMat);
        grazeDown.scale.set(1.0, 1.42, 1.0);
        grazeDown.position.set(0, -0.16, 0.004);
        group.add(grazeDown);
        break;
      }

      default: {
        group.position.set(f.x ?? 0, f.y ?? 2.6, f.z ?? 0);
        const fallback = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), emissiveMat);
        group.add(fallback);
        break;
      }
    }

    const refY = f.y ?? 0;
    const targetGroup = getTargetGroup(circuit.floor, refY);
    targetGroup.add(group);
    return group;
  }

  // Build all 29 circuits: materials, switches, fixtures, and light-anchor centroids
  const circuitEntries = [];
  let switchCounter = 0;

  for (const circuit of LIGHTING_CIRCUITS) {
    const emissiveColor = new THREE.Color(circuit.color ?? 0xfff1d6);
    const isLinenLantern = circuit.id === 'P_7A';
    const isAlabasterSconce = circuit.id === 'F1_13B' || circuit.id === 'F1_13C';
    const customOnColor = isLinenLantern
      ? new THREE.Color(0xddd4c6)
      : (isAlabasterSconce ? new THREE.Color(0xebe3d5) : null);
    const customOffColor = isLinenLantern
      ? new THREE.Color(0xd5cbbd)
      : (isAlabasterSconce ? new THREE.Color(0xe2d9ca) : null);

    const emissiveMat = new THREE.MeshStandardMaterial({
      color: customOnColor ? customOnColor.clone() : 0xf7f3ea,
      roughness: isLinenLantern ? 0.86 : (isAlabasterSconce ? 0.62 : 0.28),
      metalness: 0.02,
      emissive: emissiveColor,
      emissiveIntensity: 0,
      side: THREE.DoubleSide,
    });

    const softGlowMat = new THREE.MeshBasicMaterial({
      color: emissiveColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const indicatorMat = new THREE.MeshStandardMaterial({
      color: 0xc9c4bc,
      roughness: 0.35,
      metalness: 0.06,
      emissive: new THREE.Color(0xffe9c4),
      emissiveIntensity: 0,
    });

    // Switches
    for (const sw of circuit.switches || []) {
      buildSwitchUnit(sw, circuit, indicatorMat, switchCounter++);
    }

    // Fixtures + anchor light positions
    const allLightPositions = [];
    const parterLightPositions = [];
    const pietroLightPositions = [];

    for (const f of circuit.fixtures || []) {
      buildFixture(f, circuit, emissiveMat, softGlowMat);
      const lp = getFixtureLightPosition(f);
      allLightPositions.push(lp);
      if ((f.y ?? 0) >= SPLIT_HEIGHT_Y) pietroLightPositions.push(lp);
      else parterLightPositions.push(lp);
    }

    const centroidAll = computeCentroid(allLightPositions);
    const centroidParter = parterLightPositions.length ? computeCentroid(parterLightPositions) : centroidAll;
    const centroidPietro = pietroLightPositions.length ? computeCentroid(pietroLightPositions) : centroidAll;

    const fixtureCount = (circuit.fixtures || []).length;
    const fixtureBoost = 1 + Math.min(0.65, Math.max(0, fixtureCount - 1) * 0.22);

    circuitEntries.push({
      circuit,
      emissiveMat,
      softGlowMat,
      indicatorMat,
      customOnColor,
      customOffColor,
      color: emissiveColor,
      centroidAll,
      centroidParter,
      centroidPietro,
      combinedIntensity: (circuit.intensity ?? 1.8) * fixtureBoost,
      distance: Math.min((circuit.distance ?? 4.5) * 1.05, 5.8),
      baseScore: (circuit.intensity ?? 1.8) * (circuit.distance ?? 4.5) * (1 + fixtureCount * 0.08),
    });
  }

  // Dynamic WebGL-safe pool of 6 PointLights kept permanently visible (intensity=0 when unused -> ZERO shader recompilation stalls!)
  const pointLightPool = [];
  for (let i = 0; i < POINT_LIGHT_POOL_SIZE; i++) {
    const pl = new THREE.PointLight(0xfff0d6, 0, 5.8, 2);
    pl.castShadow = false;
    pl.visible = true;
    pl.name = `pooled_circuit_light_${i}`;
    scene.add(pl);
    pointLightPool.push(pl);
  }

  // Sky / Sun / Hemisphere / Ambient Controller
  const hemiLight = new THREE.HemisphereLight(0xf4ece0, 0x5c4f40, 0.44);
  hemiLight.position.set(8, 18, 4);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffeed6, 2.35);
  sunLight.position.set(24, 28, 18);
  sunLight.target.position.set(8.0, 1.5, 4.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 65.0;
  sunLight.shadow.camera.left = -11;
  sunLight.shadow.camera.right = 11;
  sunLight.shadow.camera.top = 11;
  sunLight.shadow.camera.bottom = -11;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.015;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const ambientLight = new THREE.AmbientLight(0xf2e8d9, 0.07);
  scene.add(ambientLight);

  const skyColor = new THREE.Color(TIME_PRESETS.day.sky);
  scene.background = skyColor;

  const offBulbColor = new THREE.Color(0xe6e1d6);
  const onBulbColor = new THREE.Color(0xfffcf5);
  const onIndicatorColor = new THREE.Color(0xffe9c4);
  const offIndicatorColor = new THREE.Color(0xc9c4bc);

  const camPosVec = new THREE.Vector3();

  function update(state = {}, cameraPos = null) {
    const circuitsState = state.circuits || {};
    const timeKey = TIME_PRESETS[state.timeOfDay] ? state.timeOfDay : 'day';
    const preset = TIME_PRESETS[timeKey];
    const floorFilter = state.floorFilter || 'all';
    const highlightedCircuit = state.highlightedCircuit || null;
    const fpsMode = Boolean(state.fpsMode);
    const fpsFloor = state.fpsFloor || 'parter';
    const resolvedCam = cameraPos || state.cameraPos || null;
    const hasCamPos = Boolean(
      resolvedCam &&
      typeof resolvedCam.x === 'number' &&
      typeof resolvedCam.y === 'number' &&
      typeof resolvedCam.z === 'number'
    );
    if (hasCamPos) {
      camPosVec.set(resolvedCam.x, resolvedCam.y, resolvedCam.z);
    }

    // 1. Update Sky & Sun / Moon environment
    skyColor.setHex(preset.sky);
    if (!scene.background || !scene.background.isColor) {
      scene.background = skyColor.clone();
    } else {
      scene.background.copy(skyColor);
    }
    if (scene.fog && scene.fog.color) {
      scene.fog.color.copy(skyColor);
    }

    sunLight.color.setHex(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    sunLight.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);

    hemiLight.color.setHex(preset.hemiSky);
    hemiLight.groundColor.setHex(preset.hemiGround);
    hemiLight.intensity = preset.hemiIntensity;

    // 2. Update all 29 circuits' emissive materials & gather active point-light candidates
    const candidates = [];
    let activeCount = 0;

    for (const entry of circuitEntries) {
      const { circuit, emissiveMat, softGlowMat, indicatorMat } = entry;
      const isOn = Boolean(circuitsState[circuit.id]);
      const isHighlighted = highlightedCircuit === circuit.id;

      if (isOn) {
        activeCount++;
        emissiveMat.color.copy(entry.customOnColor || onBulbColor);
        emissiveMat.emissive.copy(entry.color);
        emissiveMat.emissiveIntensity = (isHighlighted ? 2.4 : 1.35) * preset.emissiveMultiplier;

        softGlowMat.opacity = timeKey === 'night' ? 0.24 : timeKey === 'dusk' ? 0.16 : 0.08;

        indicatorMat.color.copy(onIndicatorColor);
        indicatorMat.emissiveIntensity = 0.25;
      } else {
        emissiveMat.color.copy(entry.customOffColor || offBulbColor);
        if (isHighlighted) {
          emissiveMat.emissive.setHex(0xffd27d);
          emissiveMat.emissiveIntensity = 0.65;
        } else {
          emissiveMat.emissiveIntensity = 0;
        }

        softGlowMat.opacity = 0;

        indicatorMat.color.copy(offIndicatorColor);
        indicatorMat.emissiveIntensity = 0;
      }

      if (!isOn) continue;

      // Filter by active floorFilter so visible zones get priority
      const matchesFilter =
        floorFilter === 'all' ||
        circuit.floor === 'both' ||
        circuit.floor === floorFilter;

      if (!matchesFilter) continue;

      let anchor = entry.centroidAll;
      if (circuit.floor === 'both') {
        if (floorFilter === 'parter') anchor = entry.centroidParter;
        else if (floorFilter === 'pietro') anchor = entry.centroidPietro;
        else if (hasCamPos) {
          anchor = camPosVec.y >= SPLIT_HEIGHT_Y ? entry.centroidPietro : entry.centroidParter;
        }
      }

      let score = entry.baseScore;
      if (isHighlighted) score += 1000;
      if (fpsMode && (circuit.floor === fpsFloor || circuit.floor === 'both')) {
        score += 40;
      }
      if (hasCamPos) {
        const dist = anchor.distanceTo(camPosVec);
        // Strong inverse-distance camera proximity bonus so the active room always receives a pooled PointLight
        score += 240 / (0.5 + dist * dist * 0.4);
        const sameFloor = (camPosVec.y >= SPLIT_HEIGHT_Y) === (anchor.y >= SPLIT_HEIGHT_Y);
        if (sameFloor || circuit.floor === 'both') {
          score += 35;
        }
      }

      candidates.push({ entry, score, anchor });
    }

    // Soft warm interior room-fill boost proportional to active circuits
    const onRatio = circuitEntries.length ? activeCount / circuitEntries.length : 0;
    ambientLight.color.setHex(preset.ambientColor);
    ambientLight.intensity = preset.ambientIntensity + preset.fillBoost * onRatio;

    // 3. Assign top active circuits to the fixed 6-light PointLight pool (keep visible=true to prevent WebGL shader recompiles!)
    candidates.sort((a, b) => b.score - a.score);

    const lowQ = Boolean(state.lowQuality);
    const maxActiveLights = lowQ ? 0 : (timeKey === 'day' ? 4 : POINT_LIGHT_POOL_SIZE);
    const physicalScale = 2.55 * preset.interiorMultiplier;
    for (let i = 0; i < POINT_LIGHT_POOL_SIZE; i++) {
      const pl = pointLightPool[i];
      if (i < maxActiveLights && i < candidates.length) {
        const { entry, anchor } = candidates[i];
        pl.color.copy(entry.color);
        pl.position.copy(anchor);
        pl.distance = entry.distance;
        pl.decay = 2;
        pl.intensity = entry.combinedIntensity * physicalScale;
      } else {
        pl.intensity = 0;
      }
    }
  }

  // Initialize visual state to blueprint defaultOn configuration
  const initialCircuits = {};
  for (const c of LIGHTING_CIRCUITS) {
    initialCircuits[c.id] = Boolean(c.defaultOn);
  }
  update({ circuits: initialCircuits, timeOfDay: 'day', floorFilter: 'all' });

  return {
    parterGroup,
    pietroGroup,
    update,
  };
}

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class CameraRig {
  constructor({ camera, domElement, scene, interactives, store, onActivity = null }) {
    this.camera = camera;
    this.domElement = domElement;
    this.scene = scene;
    this.interactives = interactives;
    this.store = store;
    this.onActivity = onActivity;

    this.orbit = new OrbitControls(camera, domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.maxPolarAngle = Math.PI * 0.495;
    this.orbit.minDistance = 0.6;
    this.orbit.maxDistance = 85;
    this.orbit.screenSpacePanning = true;

    // Smooth preset transition
    this.lerpPos = null;
    this.lerpTarget = null;

    // FPS state
    this.fpsActive = false;
    this.yaw = 0;
    this.pitch = 0;
    this.keys = new Set();
    this.colliders = [];   // { floor, minX, maxX, minZ, maxZ, yMin, yMax }
    this.stairZone = null; // { minX, maxX, minZ, maxZ, getY(x,z) }
    this.atticZone = null; // { minX, maxX, minZ, maxZ, openableId, getY(x,z) }
    this.currentFloorY = 0;
    this.pointerLocked = false;
    this.crouchToggle = false;
    this.crouchAmount = 0; // 0 = standing, 1 = crouched (0.82 m eye)
    this.jumpOffset = 0;   // vertical jump displacement above floor (m)
    this.jumpVel = 0;      // vertical velocity (m/s)

    // Raycasting (throttled to keep CPU/GPU smooth)
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.hovered = null;
    this._lastHoverMs = 0;
    this._lastFpsPickMs = 0;

    // Reusable scratch vectors (avoid per-frame GC allocations)
    this._vForward = new THREE.Vector3();
    this._vRight = new THREE.Vector3();
    this._vMove = new THREE.Vector3();
    this._vUp = new THREE.Vector3(0, 1, 0);
    this._prevPos = new THREE.Vector3();
    this._prevTarget = new THREE.Vector3();
    this._prevQuat = new THREE.Quaternion();

    this._bindEvents();
  }

  _isCrouchRequested() {
    return this.crouchToggle || this.keys.has('ControlLeft') || this.keys.has('ControlRight');
  }

  isAnimating() {
    const targetCrouch = this.fpsActive && this._isCrouchRequested() ? 1 : 0;
    return Boolean(
      this.lerpPos ||
      this.lerpTarget ||
      this.keys.size > 0 ||
      this.jumpOffset > 0 ||
      this.jumpVel !== 0 ||
      Math.abs(targetCrouch - this.crouchAmount) > 0.002
    );
  }

  setNavigationData({ colliders = [], stairZone = null, atticZone = null }) {
    this.colliders = colliders;
    this.stairZone = stairZone;
    this.atticZone = atticZone;
  }

  jumpToPreset(preset, instant = false) {
    if (this.fpsActive) this.exitFPS();
    const pos = new THREE.Vector3(...preset.pos);
    const target = new THREE.Vector3(...preset.target);
    if (instant) {
      this.camera.position.copy(pos);
      this.orbit.target.copy(target);
      this.orbit.update();
      this.lerpPos = null;
      this.lerpTarget = null;
    } else {
      this.lerpPos = pos;
      this.lerpTarget = target;
    }
    this.onActivity?.(3);
  }

  enterFPS(spawnPos, yaw = 0, floor = 'parter') {
    this.fpsActive = true;
    this.orbit.enabled = false;
    this.lerpPos = null;
    this.lerpTarget = null;
    this.crouchToggle = false;
    this.crouchAmount = 0;
    this.jumpOffset = 0;
    this.jumpVel = 0;
    this.currentFloorY = floor === 'strych' ? 5.95 : floor === 'pietro' ? 3.15 : 0;
    const eye = this.store.get().eyeHeight || 1.66;
    this.camera.position.set(spawnPos[0], this.currentFloorY + eye, spawnPos[2]);
    this.yaw = yaw;
    this.pitch = -0.05;
    this._applyFPSRotation();
    this.store.set({ fpsMode: true, fpsFloor: floor, floorFilter: 'all' });
    this.onActivity?.(3);
    try {
      Promise.resolve(this.domElement.requestPointerLock?.()).catch(() => {});
    } catch {}
  }

  teleportFPSFloor(floor, spawnPos, yaw = 0) {
    this.crouchToggle = false;
    this.crouchAmount = 0;
    this.jumpOffset = 0;
    this.jumpVel = 0;
    this.currentFloorY = floor === 'strych' ? 5.95 : floor === 'pietro' ? 3.15 : 0;
    const eye = this.store.get().eyeHeight || 1.66;
    this.camera.position.set(spawnPos[0], this.currentFloorY + eye, spawnPos[2]);
    this.yaw = yaw;
    this.pitch = -0.04;
    this._applyFPSRotation();
    this.store.set({ fpsFloor: floor });
    this.onActivity?.(3);
  }

  exitFPS() {
    if (!this.fpsActive) return;
    this.fpsActive = false;
    this.keys.clear();
    this.crouchToggle = false;
    this.crouchAmount = 0;
    this.jumpOffset = 0;
    this.jumpVel = 0;
    if (document.pointerLockElement === this.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {}
    }
    this.orbit.enabled = true;
    // Set orbit target a few meters ahead of current FPS view
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.orbit.target.copy(this.camera.position).addScaledVector(forward, 3.2);
    this.orbit.target.y = Math.max(0.4, this.orbit.target.y - 0.5);
    this.orbit.update();
    this.store.set({ fpsMode: false });
    this.onActivity?.(3);
  }

  _applyFPSRotation() {
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  _bindEvents() {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.domElement;
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (this.fpsActive) {
        if (code === 'Escape') {
          this.exitFPS();
          return;
        }
        if (code === 'KeyE') {
          this._triggerCenterInteract();
          this.onActivity?.(2);
          return;
        }
        if (code === 'Space') {
          e.preventDefault();
          if (!e.repeat && this.jumpOffset <= 0.005 && this.jumpVel === 0) {
            this.jumpVel = 3.3;
            this.crouchToggle = false;
            this.onActivity?.(3);
          }
          return;
        }
        if (code === 'KeyC') {
          if (!e.repeat) {
            this.crouchToggle = !this.crouchToggle;
            this.onActivity?.(2);
          }
          return;
        }
        this.keys.add(code);
        this.onActivity?.(2);
      } else {
        // Allow WASD panning in Orbit mode whenever focus is not in a text/select input
        const ae = document.activeElement;
        const isFormInput =
          ae instanceof HTMLInputElement ||
          ae instanceof HTMLTextAreaElement ||
          ae instanceof HTMLSelectElement;
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code) && !isFormInput) {
          this.keys.add(code);
          this.onActivity?.(2);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.keys.delete(e.code)) {
        this.onActivity?.(2);
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    window.addEventListener('mousemove', (e) => {
      if (this.fpsActive) {
        if (this.pointerLocked || e.buttons === 1) {
          this.yaw -= e.movementX * 0.0022;
          this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - e.movementY * 0.0022));
          this._applyFPSRotation();
          this.onActivity?.(2);
        }
        return;
      }
      if (e.buttons !== 0) {
        this.onActivity?.(2);
        return; // Skip expensive hover raycast while orbiting/panning
      }
      const now = performance.now();
      if (now - this._lastHoverMs < 65) return;
      this._lastHoverMs = now;
      this._updateHoverFromMouse(e);
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.onActivity?.(2);
      if (this.fpsActive && !this.pointerLocked && e.button === 0) {
        try {
          Promise.resolve(this.domElement.requestPointerLock?.()).catch(() => {});
        } catch {}
      }
    });

    this.domElement.addEventListener('pointerup', (e) => {
      this.onActivity?.(2);
      if (e.button !== 0) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (this.fpsActive) {
        if (this.pointerLocked || dist < 6) {
          this._triggerCenterInteract();
        }
        return;
      }
      if (dist < 6) {
        this._triggerMouseInteract(e);
      }
    });

    this.domElement.addEventListener('wheel', () => this.onActivity?.(3), { passive: true });
    this.domElement.addEventListener('touchstart', () => this.onActivity?.(2), { passive: true });
    this.domElement.addEventListener('touchmove', () => this.onActivity?.(2), { passive: true });

    this.domElement.addEventListener('dblclick', (e) => {
      if (this.fpsActive) return;
      const rect = this.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      this.raycaster.far = Infinity;
      const hits = this.raycaster.intersectObjects(this.scene.children, true);
      const visibleHit = hits.find(
        (h) => this._isVisibleInHierarchy(h.object) && !h.object.userData?.ignoreRaycast && !h.object.userData?.isHelper
      );
      if (visibleHit) {
        this.lerpTarget = visibleHit.point.clone();
        this.lerpPos = null;
        this.onActivity?.(3);
      }
    });

    this.orbit.addEventListener('start', () => {
      this.lerpPos = null;
      this.lerpTarget = null;
      this.onActivity?.(2);
    });
    this.orbit.addEventListener('change', () => {
      this.onActivity?.(2);
    });
    this.orbit.addEventListener('end', () => {
      this.onActivity?.(2);
    });
  }

  _isVisibleInHierarchy(obj, allowInteractiveProxy = false) {
    let p = obj;
    while (p) {
      if (!p.visible && !(allowInteractiveProxy && (p.userData?.closedBatched || p.userData?.switchHitProxy))) return false;
      p = p.parent;
    }
    return true;
  }

  _sameInteractive(a, b) {
    if (!a || !b || a.kind !== b.kind) return false;
    return a.kind === 'switch' ? a.switchId === b.switchId : a.id === b.id;
  }

  _isOpaqueOccluder(hit) {
    const obj = hit.object;
    if (!obj || !obj.isMesh) return false;
    if (obj.userData?.ignoreRaycast || obj.userData?.isHelper) return false;
    const rawMat = obj.material;
    if (!rawMat) return false;
    const mat = Array.isArray(rawMat) ? (rawMat[hit.face?.materialIndex ?? 0] || rawMat[0]) : rawMat;
    if (!mat || mat.visible === false) return false;
    if (mat.transparent && (mat.opacity ?? 1) < 0.85) return false;
    return true;
  }

  _pick(ndcX, ndcY, maxDist = 25) {
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    this.raycaster.far = maxDist;
    const hits = this.raycaster.intersectObjects(this.interactives.hitMeshes, false);

    let bestHit = null;
    for (const h of hits) {
      if (!h.object.userData?.interactive) continue;
      if (!this._isVisibleInHierarchy(h.object, true)) continue;
      bestHit = h;
      break;
    }
    if (!bestHit) {
      this.raycaster.far = Infinity;
      return null;
    }

    const bestInter = bestHit.object.userData.interactive;

    // Wall-occlusion check: find closest solid opaque mesh along the same ray
    this.raycaster.far = bestHit.distance + 0.05;
    const sceneHits = this.raycaster.intersectObjects(this.scene.children, true);
    this.raycaster.far = Infinity;

    let opaqueDist = Infinity;
    for (const sh of sceneHits) {
      if (sh.distance > bestHit.distance + 0.04) break;
      if (!this._isVisibleInHierarchy(sh.object)) continue;
      if (this._sameInteractive(sh.object.userData?.interactive, bestInter)) continue;
      if (sh.object.userData?.isClosedOpenableBatch && Math.abs(sh.distance - bestHit.distance) < 0.08) continue;
      if (!this._isOpaqueOccluder(sh)) continue;
      opaqueDist = sh.distance;
      break;
    }

    if (bestHit.distance > opaqueDist + 0.03) {
      return null;
    }
    return bestInter;
  }

  _updateHoverFromMouse(e) {
    const rect = this.domElement.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      if (this.hovered) {
        this.hovered = null;
        this.domElement.style.cursor = '';
        this.store.set({ hoverText: null });
      }
      return;
    }
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const hit = this._pick(nx, ny, 28);
    const label = hit
      ? (hit.kind === 'switch' ? `💡 Przełącz: ${hit.label}` : hit.kind === 'info' ? `ℹ️ ${hit.label}` : `🚪 Kliknij: ${hit.label}`)
      : null;
    if (label !== this.hovered) {
      this.hovered = label;
      this.domElement.style.cursor = hit && hit.kind !== 'info' ? 'pointer' : '';
      this.store.set({ hoverText: label });
    }
  }

  _triggerMouseInteract(e) {
    const rect = this.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const hit = this._pick(nx, ny, 28);
    if (hit) this._executeInteract(hit);
  }

  _triggerCenterInteract() {
    const hit = this._pick(0, 0, 3.6);
    if (hit) this._executeInteract(hit);
  }

  _executeInteract(hit) {
    if (hit.kind === 'openable') {
      this.store.toggleOpenable(hit.id);
    } else if (hit.kind === 'switch') {
      this.store.toggleCircuit(hit.circuitId);
    }
  }

  _resolveFPSCollisions(x, z, floorY) {
    // Smooth circle-vs-AABB iterative push-out (MTV depenetration):
    // - Naturally slides around wall corners & doorways without snagging
    // - Always ejects the camera along the shortest axis if ever overlapping a collider (impossible to get stuck!)
    let px = x;
    let pz = z;
    const inStairs = px >= 5.45 && px <= 7.85 && pz >= -0.1 && pz <= 2.95;
    const radius = inStairs ? 0.145 : 0.175;
    const r2 = radius * radius;
    const eps = 1e-4;

    for (let iter = 0; iter < 4; iter++) {
      let moved = false;
      for (const c of this.colliders) {
        if (floorY + 0.5 < c.yMin || floorY + 0.1 > c.yMax) continue;
        const closestX = Math.max(c.minX, Math.min(px, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
        const dx = px - closestX;
        const dz = pz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < r2) {
          if (distSq > 1e-9) {
            // Outside box center: push smoothly radially away from closest wall/corner point
            const dist = Math.sqrt(distSq);
            const push = (radius - dist) + eps;
            px += (dx / dist) * push;
            pz += (dz / dist) * push;
          } else {
            // Center is strictly inside AABB: eject along minimum penetration axis!
            const penLeft = px - c.minX;
            const penRight = c.maxX - px;
            const penTop = pz - c.minZ;
            const penBot = c.maxZ - pz;
            const minPen = Math.min(penLeft, penRight, penTop, penBot);
            if (minPen === penLeft) px = c.minX - radius - eps;
            else if (minPen === penRight) px = c.maxX + radius + eps;
            else if (minPen === penTop) pz = c.minZ - radius - eps;
            else pz = c.maxZ + radius + eps;
          }
          moved = true;
        }
      }
      if (!moved) break;
    }
    return { x: px, z: pz };
  }

  update(dt) {
    this._prevPos.copy(this.camera.position);
    this._prevTarget.copy(this.orbit.target);
    this._prevQuat.copy(this.camera.quaternion);

    if (this.fpsActive) {
      // Smooth crouch (Ctrl hold or C toggle -> 0.82 m eye height for inspecting under counters/cabinets/RACK)
      const targetCrouch = this._isCrouchRequested() ? 1 : 0;
      const prevCrouch = this.crouchAmount;
      if (Math.abs(targetCrouch - this.crouchAmount) > 0.001) {
        this.crouchAmount += (targetCrouch - this.crouchAmount) * Math.min(1, dt * 12);
        if (Math.abs(targetCrouch - this.crouchAmount) < 0.002) {
          this.crouchAmount = targetCrouch;
        }
      }
      const isCrouched = this.crouchAmount > 0.4;
      const speed = isCrouched
        ? 1.45
        : ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) ? 3.8 : 2.25);
      const forward = this._vForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const right = this._vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const move = this._vMove.set(0, 0, 0);

      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(forward);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(forward);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);

      if (move.lengthSq() > 0) {
        const clampedDt = Math.min(dt, 0.1);
        move.normalize().multiplyScalar(speed * clampedDt);
        const stepLen = move.length();
        const substeps = Math.max(1, Math.ceil(stepLen / 0.06));
        const sx = move.x / substeps;
        const sz = move.z / substeps;
        let px = this.camera.position.x;
        let pz = this.camera.position.z;
        for (let s = 0; s < substeps; s++) {
          const res = this._resolveFPSCollisions(px + sx, pz + sz, this.currentFloorY);
          px = res.x;
          pz = res.z;
        }
        this.camera.position.x = px;
        this.camera.position.z = pz;
      } else {
        // Safety depenetration even if stationary (e.g., after stair floorY transition)
        const res = this._resolveFPSCollisions(this.camera.position.x, this.camera.position.z, this.currentFloorY);
        this.camera.position.x = res.x;
        this.camera.position.z = res.z;
      }

      // Walkable stairs & unfolding Fakro attic ladder elevation interpolation
      const yNow = this.currentFloorY;
      let onAtticLadder = false;
      if (this.atticZone && this.store.get().openables?.[this.atticZone.openableId]) {
        const az = this.atticZone;
        const px = this.camera.position.x;
        const pz = this.camera.position.z;
        const inAtticBounds = px >= az.minX && px <= az.maxX && pz >= az.minZ && pz <= az.maxZ;
        const isMidLadder = yNow > 3.30 && yNow < 5.80;
        const canClimbFromPietro = yNow >= 2.85 && yNow <= 3.35 && px >= 6.75;
        const canDescendFromStrych = yNow >= 5.75 && px <= 6.15;
        if (inAtticBounds && (isMidLadder || canClimbFromPietro || canDescendFromStrych)) {
          onAtticLadder = true;
          const targetY = az.getY(px, pz, yNow);
          this.currentFloorY += (targetY - this.currentFloorY) * Math.min(1, dt * 10);
          const nextFloor = this.currentFloorY > 4.6 ? 'strych' : 'pietro';
          if (this.store.get().fpsFloor !== nextFloor) {
            this.store.set({ fpsFloor: nextFloor });
          }
        }
      }

      if (!onAtticLadder && this.stairZone) {
        const sz = this.stairZone;
        const px = this.camera.position.x;
        const pz = this.camera.position.z;
        const midX = sz.midX ?? ((sz.minX + sz.maxX) * 0.5);
        const engageMaxZ = sz.z1 != null ? (sz.z1 + 0.15) : sz.maxZ;
        const inBounds = px >= sz.minX && px <= sz.maxX && pz >= sz.minZ && pz <= engageMaxZ;
        const y = this.currentFloorY;
        const isMidStair = y > 0.2 && y < 2.95;
        const canEngageFromParter = y < 0.35 && px >= midX && pz >= 2.25;
        const canEngageFromPietro = y >= 1.5 && y < 4.6 && px < midX;

        if (inBounds && (isMidStair || canEngageFromParter || canEngageFromPietro)) {
          const targetY = sz.getY(px, pz, y);
          if (Math.abs(targetY - y) < 1.2) {
            this.currentFloorY += (targetY - this.currentFloorY) * Math.min(1, dt * 12);
          }
          const nextFloor = this.currentFloorY > 1.6 ? 'pietro' : 'parter';
          if (this.store.get().fpsFloor !== nextFloor) {
            this.store.set({ fpsFloor: nextFloor });
          }
        } else {
          // Settle cleanly onto Parter (0.0), Piętro (3.15), or Strych (5.95) when outside engaged flight
          const floorTarget = y >= 4.6 ? 5.95 : y >= 1.5 ? 3.15 : 0;
          if (Math.abs(this.currentFloorY - floorTarget) > 0.0005) {
            this.currentFloorY += (floorTarget - this.currentFloorY) * Math.min(1, dt * 12);
            if (Math.abs(this.currentFloorY - floorTarget) < 0.002) {
              this.currentFloorY = floorTarget;
            }
          }
          const nextFloor = this.currentFloorY > 4.6 ? 'strych' : this.currentFloorY > 1.6 ? 'pietro' : 'parter';
          if (this.store.get().fpsFloor !== nextFloor) {
            this.store.set({ fpsFloor: nextFloor });
          }
        }
      }

      // Vertical jump physics (Space: v0 = 3.3 m/s, g = 10.5 m/s², soft ceiling clamp indoors)
      const prevJump = this.jumpOffset;
      if (this.jumpOffset > 0 || this.jumpVel !== 0) {
        this.jumpOffset += this.jumpVel * dt;
        this.jumpVel -= 10.5 * dt;
        if (this.jumpOffset <= 0) {
          this.jumpOffset = 0;
          this.jumpVel = 0;
        }
      }

      const baseEye = this.store.get().eyeHeight || 1.66;
      const crouchEye = Math.min(baseEye, 0.82);
      const eye = baseEye + (crouchEye - baseEye) * this.crouchAmount;
      let camY = this.currentFloorY + eye + this.jumpOffset;

      // Ceiling safety cap inside house footprint (Parter <= 2.65 m; Piętro <= 5.60 m unless climbing open hatch; Strych sloped 32° roof)
      const px = this.camera.position.x;
      const pz = this.camera.position.z;
      const isIndoors = px > -0.20 && px < 15.35 && pz > -0.20 && pz < 8.35;
      if (isIndoors) {
        const inDoubleVoid = px >= 7.75 && px <= 15.15 && pz >= 0.0 && pz <= 5.35;
        const inOpenHatch = this.atticZone && this.store.get().openables?.[this.atticZone.openableId]
          && px >= 5.65 && px <= 7.25 && pz >= 2.85 && pz <= 3.70;
        let maxCamY;
        if (this.currentFloorY >= 4.6 || inOpenHatch) {
          maxCamY = 8.62 - Math.abs(pz - 4.075) * 0.62487; // 32° gable roof underside clearance
        } else if (this.currentFloorY >= 1.5 || inDoubleVoid) {
          maxCamY = 5.60;
        } else {
          maxCamY = 2.65;
        }
        if (camY > maxCamY) {
          camY = maxCamY;
          this.jumpOffset = Math.max(0, maxCamY - (this.currentFloorY + eye));
          if (this.jumpVel > 0) this.jumpVel = 0;
        }
      }
      this.camera.position.y = camY;

      // Center crosshair hover prompt in FPS (throttled to ~12 Hz to avoid 60 fps full-scene raycasts)
      const now = performance.now();
      if (now - this._lastFpsPickMs >= 85) {
        this._lastFpsPickMs = now;
        const hit = this._pick(0, 0, 3.6);
        const label = hit
          ? (hit.kind === 'switch' ? `💡 [Klik / E] ${hit.label}` : hit.kind === 'info' ? `ℹ️ ${hit.label}` : `🚪 [Klik / E] ${hit.label}`)
          : null;
        if (label !== this.hovered) {
          this.hovered = label;
          this.store.set({ hoverText: label });
        }
      }
      return (
        this.camera.position.distanceToSquared(this._prevPos) > 1e-10 ||
        Math.abs(1 - Math.abs(this.camera.quaternion.dot(this._prevQuat))) > 1e-10 ||
        this.crouchAmount !== prevCrouch ||
        this.jumpOffset !== prevJump ||
        this.jumpVel !== 0
      );
    }

    // Orbit mode WASD pan
    if (this.keys.size > 0) {
      const panSpeed = 6.5 * dt;
      const forward = this._vForward;
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = this._vRight.crossVectors(forward, this._vUp).normalize();
      const delta = this._vMove.set(0, 0, 0);
      if (this.keys.has('KeyW')) delta.add(forward);
      if (this.keys.has('KeyS')) delta.sub(forward);
      if (this.keys.has('KeyD')) delta.add(right);
      if (this.keys.has('KeyA')) delta.sub(right);
      if (delta.lengthSq() > 0) {
        delta.normalize().multiplyScalar(panSpeed);
        this.camera.position.add(delta);
        this.orbit.target.add(delta);
      }
    }

    // Smooth preset lerp
    const alpha = Math.min(1, dt * 6);
    if (this.lerpPos) {
      this.camera.position.lerp(this.lerpPos, alpha);
      if (this.camera.position.distanceTo(this.lerpPos) < 0.02) this.lerpPos = null;
    }
    if (this.lerpTarget) {
      this.orbit.target.lerp(this.lerpTarget, alpha);
      if (this.orbit.target.distanceTo(this.lerpTarget) < 0.02) this.lerpTarget = null;
    }
    this.orbit.update();

    return (
      this.camera.position.distanceToSquared(this._prevPos) > 1e-10 ||
      this.orbit.target.distanceToSquared(this._prevTarget) > 1e-10 ||
      Math.abs(1 - Math.abs(this.camera.quaternion.dot(this._prevQuat))) > 1e-10
    );
  }
}

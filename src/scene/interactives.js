// Registry for clickable/animated 3D doors, drawers, cabinet fronts, bath screens, and light switches
export class InteractiveRegistry {
  constructor() {
    this.openables = new Map(); // id -> { id, label, type, object, closedVal, openVal, axis, current, target }
    this.switches = new Map();  // switchId -> { switchId, circuitId, label, mesh, rockerMesh }
    this.hitMeshes = [];        // meshes with userData.interactive
  }

  registerOpenable({ id, label, type = 'hingeY', object, openVal, closedVal = 0, axis = 'y', hitMeshes = [], onUpdate = null }) {
    const entry = {
      id,
      label,
      type, // 'hingeY' | 'hingeX' | 'slideX' | 'slideZ' | 'slideY' | 'custom'
      object,
      openVal,
      closedVal,
      axis,
      onUpdate,
      current: 0, // normalized 0..1
      target: 0,
    };
    this.openables.set(id, entry);

    const targets = hitMeshes.length ? hitMeshes : [object];
    for (const root of targets) {
      root.traverse((child) => {
        if (child.isMesh) {
          child.userData.interactive = { kind: 'openable', id, label };
          this.hitMeshes.push(child);
        }
      });
    }
    return entry;
  }

  registerSwitch({ switchId, circuitId, label, object, rockerMesh }) {
    const entry = { switchId, circuitId, label, object, rockerMesh };
    this.switches.set(switchId, entry);
    object.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactive = { kind: 'switch', switchId, circuitId, label };
        this.hitMeshes.push(child);
      }
    });
    return entry;
  }

  registerInfo({ id, label, object, hitMeshes = [] }) {
    const targets = hitMeshes.length ? hitMeshes : [object];
    for (const root of targets) {
      root.traverse((child) => {
        if (child.isMesh && !child.userData.interactive) {
          child.userData.interactive = { kind: 'info', id, label };
          this.hitMeshes.push(child);
        }
      });
    }
  }

  getAllOpenableIds() {
    return Array.from(this.openables.keys());
  }

  syncState(state) {
    for (const [id, entry] of this.openables) {
      entry.target = state.openables[id] ? 1 : 0;
    }
    for (const entry of this.switches.values()) {
      const isOn = Boolean(state.circuits[entry.circuitId]);
      if (entry.rockerMesh) {
        entry.rockerMesh.rotation.x = isOn ? -0.18 : 0.18;
      }
    }
  }

  update(dt) {
    const baseSpeed = Math.min(1, dt * 7.5);
    const customSpeed = Math.min(1, dt * 3.8);
    let moved = false;
    for (const entry of this.openables.values()) {
      if (entry.current === entry.target) continue;
      const speed = entry.type === 'custom' ? customSpeed : baseSpeed;
      if (Math.abs(entry.target - entry.current) < 0.001) {
        entry.current = entry.target;
      } else {
        entry.current += (entry.target - entry.current) * speed;
      }
      moved = true;
      const val = entry.closedVal + (entry.openVal - entry.closedVal) * entry.current;
      if (entry.type === 'hingeY') {
        entry.object.rotation.y = val;
      } else if (entry.type === 'hingeX') {
        entry.object.rotation.x = val;
      } else if (entry.type === 'slideX') {
        entry.object.position.x = val;
      } else if (entry.type === 'slideZ') {
        entry.object.position.z = val;
      } else if (entry.type === 'slideY') {
        entry.object.position.y = val;
      } else if (entry.type === 'custom' && typeof entry.onUpdate === 'function') {
        entry.onUpdate(entry.current);
      }
    }
    return moved;
  }
}

// Reactive state store for Sąsiedzka 3D / 2D Walkthrough
export class HouseStore {
  constructor() {
    this.listeners = new Set();
    this.state = {
      viewMode: '3d',          // '3d' | 'split' | '2d'
      floorFilter: 'all',      // 'all' | 'parter' | 'pietro'
      planFloor: 'parter',     // 'parter' | 'pietro'
      fpsMode: false,
      fpsFloor: 'parter',
      eyeHeight: 1.66,         // 178 cm person -> eye 166 cm
      autoCutaway: true,
      showCeilings: false,
      showLabels: false,
      showLightsDrawer: false,
      showSockets3D: true,
      showPlot: typeof window !== 'undefined'
        ? !['0', 'false'].includes((new URLSearchParams(window.location.search).get('plot') || '').toLowerCase())
        : true,
      lowQuality: (() => {
        if (typeof window === 'undefined') return false;
        const v = (new URLSearchParams(window.location.search).get('lq') || '').toLowerCase();
        return v === '1' || v === 'true';
      })(),
      ikeaClosets: (() => {
        if (typeof window === 'undefined') return false;
        const v = (new URLSearchParams(window.location.search).get('ikea') || '').toLowerCase();
        return v === '1' || v === 'true';
      })(),
      timeOfDay: 'day',        // 'day' | 'dusk' | 'night'
      activeCamera: 'overview',
      allOpen: false,
      // 2D plan options
      rulerMode: false,
      show2DDims: true,
      show2DSwings: true,
      show2DCircuits: true,
      show2DSockets: true,
      // Interactive states keyed by id (0..1 open ratio, or boolean)
      openables: {},           // { id: boolean }
      // Lighting circuits keyed by circuitId (boolean on/off)
      circuits: {},            // initialized from lightingCircuits.js
      highlightedCircuit: null,
      hoverText: null,
    };
  }

  get() {
    return this.state;
  }

  set(partial) {
    const changed = new Set();
    for (const [k, v] of Object.entries(partial)) {
      if (this.state[k] !== v) {
        this.state[k] = v;
        changed.add(k);
      }
    }
    if (changed.size > 0) this._emit(changed);
  }

  initCircuits(circuitsList) {
    const map = {};
    for (const c of circuitsList) {
      map[c.id] = Boolean(c.defaultOn);
    }
    this.state.circuits = map;
    this._emit();
  }

  toggleCircuit(circuitId) {
    this.state.circuits = {
      ...this.state.circuits,
      [circuitId]: !this.state.circuits[circuitId],
    };
    this._emit();
  }

  setAllCircuits(on) {
    const next = {};
    for (const k of Object.keys(this.state.circuits)) {
      next[k] = on;
    }
    this.state.circuits = next;
    this._emit();
  }

  applyEveningScene(eveningIds) {
    const setIds = new Set(eveningIds);
    const next = {};
    for (const k of Object.keys(this.state.circuits)) {
      next[k] = setIds.has(k);
    }
    this.state.circuits = next;
    this.state.timeOfDay = 'dusk';
    this._emit();
  }

  toggleOpenable(id) {
    this.state.openables = {
      ...this.state.openables,
      [id]: !this.state.openables[id],
    };
    this._emit();
  }

  setAllOpenables(ids, open) {
    const next = { ...this.state.openables };
    for (const id of ids) next[id] = open;
    this.state.openables = next;
    this.state.allOpen = open;
    this._emit();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit(changed = null) {
    for (const fn of this.listeners) fn(this.state, changed);
  }
}

export const store = new HouseStore();

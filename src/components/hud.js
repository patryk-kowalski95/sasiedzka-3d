import { CAMERA_PRESETS, FPS_SPAWNS } from '../data/blueprint.js';
import { LIGHTING_CIRCUITS, EVENING_SCENE_CIRCUITS } from '../data/lightingCircuits.js';

export function initHUD({ store, cameraRig, interactives, floorPlan2D }) {
  const workspaceEl = document.getElementById('workspace');
  const viewport3dEl = document.getElementById('viewport-3d');

  // Top bar controls
  const viewModeTabs = document.getElementById('view-mode-tabs');
  const floorTabs = document.getElementById('floor-tabs');
  const btnFps = document.getElementById('btn-fps');
  const btnCutaway = document.getElementById('btn-cutaway');
  const btnCeilings = document.getElementById('btn-ceilings');
  const btnLightsDrawer = document.getElementById('btn-lights-drawer');

  // 3D viewport overlays
  const cameraStrip = document.getElementById('camera-strip');
  const timeTabs = document.getElementById('time-tabs');
  const btnOpenAll = document.getElementById('btn-open-all');
  const btnLabels = document.getElementById('btn-labels');
  const btnSockets3d = document.getElementById('btn-sockets-3d');
  const btnPlot3d = document.getElementById('btn-plot-3d');
  const btnLowQuality = document.getElementById('btn-low-quality');
  const btnIkeaClosets = document.getElementById('btn-ikea-closets');
  const hoverToast = document.getElementById('hover-toast');
  const fpsHud = document.getElementById('fps-hud');
  const eyeHeightTabs = document.getElementById('eye-height-tabs');
  const btnFpsFloorToggle = document.getElementById('btn-fps-floor-toggle');
  const orbitHint = document.getElementById('orbit-hint');

  // Lights drawer
  const lightsDrawer = document.getElementById('lights-drawer');
  const btnCloseDrawer = document.getElementById('btn-close-drawer');
  const btnAllLightsOn = document.getElementById('btn-all-lights-on');
  const btnAllLightsOff = document.getElementById('btn-all-lights-off');
  const btnEveningScene = document.getElementById('btn-evening-scene');
  const chkShowWiring = document.getElementById('chk-show-wiring');
  const lightsList = document.getElementById('lights-list');

  // 2D plan toolbar
  const planFloorTabs = document.getElementById('plan-floor-tabs');
  const btnRuler = document.getElementById('btn-ruler');
  const btnClearRuler = document.getElementById('btn-clear-ruler');
  const chk2dDims = document.getElementById('chk-2d-dims');
  const chk2dSwings = document.getElementById('chk-2d-swings');
  const chk2dCircuits = document.getElementById('chk-2d-circuits');
  const chk2dSockets = document.getElementById('chk-2d-sockets');
  const btnExportSvg = document.getElementById('btn-export-svg');

  // Helper: sync horizontal overflow fade cues on #camera-strip
  function syncCameraStripOverflow() {
    if (!cameraStrip) return;
    const maxScroll = cameraStrip.scrollWidth - cameraStrip.clientWidth;
    const hasOverflow = maxScroll > 4;
    cameraStrip.classList.toggle('is-overflowing', hasOverflow);
    cameraStrip.classList.toggle('can-scroll-left', hasOverflow && cameraStrip.scrollLeft > 4);
    cameraStrip.classList.toggle('can-scroll-right', hasOverflow && cameraStrip.scrollLeft < maxScroll - 4);
  }

  // ================ POPULATE CAMERA STRIP ================
  const cameraButtons = new Map();
  if (cameraStrip) {
    cameraStrip.innerHTML = '';
    for (const preset of CAMERA_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.preset = preset.id;
      btn.textContent = preset.label;
      btn.addEventListener('click', () => {
        const patch = { activeCamera: preset.id };
        if (preset.floor) {
          patch.floorFilter = preset.floor;
          if (preset.floor === 'parter' || preset.floor === 'pietro') {
            patch.planFloor = preset.floor;
          }
        }
        // Auto-enable ceilings on interior eye-level & exterior facade/drone presets; keep off on overview/top-down cuts
        const openViewPresets = new Set(['overview', 'parter_top', 'pietro_top']);
        patch.showCeilings = !openViewPresets.has(preset.id);
        if (preset.id === 'plot_drone') {
          patch.showPlot = true;
        }
        store.set(patch);
        cameraRig.jumpToPreset(preset);
        btn.blur();
      });
      cameraStrip.appendChild(btn);
      cameraButtons.set(preset.id, btn);
    }

    cameraStrip.addEventListener('scroll', syncCameraStripOverflow, { passive: true });
    cameraStrip.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && cameraStrip.scrollWidth > cameraStrip.clientWidth) {
        e.preventDefault();
        cameraStrip.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    window.addEventListener('resize', syncCameraStripOverflow);
    requestAnimationFrame(syncCameraStripOverflow);
  }

  // ================ POPULATE LIGHTING DRAWER ================
  const circuitRows = new Map();
  if (lightsList) {
    lightsList.innerHTML = '';
    const groups = [
      {
        title: 'Parter (rys. 11)',
        items: LIGHTING_CIRCUITS.filter((c) => c.floor === 'parter'),
      },
      {
        title: 'Schody (Parter ↔ Piętro)',
        items: LIGHTING_CIRCUITS.filter((c) => c.floor === 'both'),
      },
      {
        title: 'Piętro (rys. 12)',
        items: LIGHTING_CIRCUITS.filter((c) => c.floor === 'pietro'),
      },
    ];

    for (const grp of groups) {
      if (!grp.items.length) continue;

      const heading = document.createElement('div');
      heading.className = 'light-group-title';
      heading.textContent = grp.title;
      lightsList.appendChild(heading);

      for (const c of grp.items) {
        const row = document.createElement('div');
        row.className = 'circuit-row';
        row.dataset.circuitId = c.id;
        row.setAttribute('role', 'button');
        row.tabIndex = 0;

        const info = document.createElement('div');
        info.className = 'circuit-info';

        const top = document.createElement('div');
        top.className = 'circuit-top';

        const code = document.createElement('span');
        code.className = 'circuit-code';
        code.textContent = c.code;

        const name = document.createElement('span');
        name.className = 'circuit-name';
        name.textContent = c.name;
        name.title = c.name;

        top.appendChild(code);
        top.appendChild(name);

        const meta = document.createElement('div');
        meta.className = 'circuit-meta';
        meta.textContent = `${c.zone} · ${c.topology}`;

        info.appendChild(top);
        info.appendChild(meta);

        const dot = document.createElement('span');
        dot.className = 'circuit-dot';

        row.appendChild(info);
        row.appendChild(dot);

        row.addEventListener('click', () => {
          store.toggleCircuit(c.id);
        });
        row.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            store.toggleCircuit(c.id);
          }
        });
        row.addEventListener('mouseenter', () => {
          store.set({ highlightedCircuit: c.id });
        });
        row.addEventListener('mouseleave', () => {
          if (store.get().highlightedCircuit === c.id) {
            store.set({ highlightedCircuit: null });
          }
        });

        lightsList.appendChild(row);
        circuitRows.set(c.id, row);
      }
    }
  }

  // ================ EVENT BINDINGS ================

  // Blur clicked HUD buttons immediately so Orbit WASD panning keeps working
  const blurOnClick = (e) => {
    const btn = e.target.closest?.('button');
    if (btn) btn.blur();
  };
  document.getElementById('topbar')?.addEventListener('click', blurOnClick);
  viewport3dEl?.addEventListener('click', blurOnClick);
  document.getElementById('plan-toolbar')?.addEventListener('click', blurOnClick);

  // View mode tabs ('3d' | 'split' | '2d')
  viewModeTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-view]');
    if (!btn) return;
    const viewMode = btn.dataset.view;
    if (viewMode === '2d' && store.get().fpsMode) {
      cameraRig.exitFPS();
    }
    store.set({ viewMode });
  });

  // Floor filter tabs ('all' | 'parter' | 'pietro')
  floorTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-floor]');
    if (!btn) return;
    const floorFilter = btn.dataset.floor;
    const patch = { floorFilter };
    if (floorFilter === 'parter' || floorFilter === 'pietro') {
      patch.planFloor = floorFilter;
    }
    store.set(patch);
  });

  // FPS mode toggle
  btnFps?.addEventListener('click', () => {
    const st = store.get();
    if (st.fpsMode) {
      cameraRig.exitFPS();
      return;
    }
    if (st.viewMode === '2d') {
      store.set({ viewMode: '3d' });
    }
    const floor = st.fpsFloor === 'strych' ? 'strych' : st.fpsFloor === 'pietro' ? 'pietro' : 'parter';
    const spawn = FPS_SPAWNS[floor];
    cameraRig.enterFPS(spawn.pos, spawn.yaw, floor);
  });

  // Eye height selector inside FPS HUD
  eyeHeightTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-eye]');
    if (!btn) return;
    const eyeHeight = parseFloat(btn.dataset.eye);
    if (!Number.isNaN(eyeHeight)) {
      store.set({ eyeHeight });
    }
  });

  // FPS Floor teleport toggle (cycles Parter -> Piętro -> Strych -> Parter)
  btnFpsFloorToggle?.addEventListener('click', () => {
    const st = store.get();
    const nextFloor = st.fpsFloor === 'parter' ? 'pietro' : st.fpsFloor === 'pietro' ? 'strych' : 'parter';
    const spawn = FPS_SPAWNS[nextFloor];
    cameraRig.teleportFPSFloor(nextFloor, spawn.pos, spawn.yaw);
  });

  // Cutaway / Ceilings / Labels / Open All
  btnCutaway?.addEventListener('click', () => {
    store.set({ autoCutaway: !store.get().autoCutaway });
  });

  btnCeilings?.addEventListener('click', () => {
    if (store.get().fpsMode) return;
    store.set({ showCeilings: !store.get().showCeilings });
  });

  btnLabels?.addEventListener('click', () => {
    store.set({ showLabels: !store.get().showLabels });
  });

  btnSockets3d?.addEventListener('click', () => {
    store.set({ showSockets3D: !store.get().showSockets3D });
  });

  btnPlot3d?.addEventListener('click', () => {
    store.set({ showPlot: !store.get().showPlot });
  });

  btnLowQuality?.addEventListener('click', () => {
    store.set({ lowQuality: !store.get().lowQuality });
  });

  btnIkeaClosets?.addEventListener('click', () => {
    store.set({ ikeaClosets: !store.get().ikeaClosets });
  });

  btnOpenAll?.addEventListener('click', () => {
    const ids = interactives.getAllOpenableIds();
    store.setAllOpenables(ids, !store.get().allOpen);
  });

  // Time of day tabs ('day' | 'dusk' | 'night')
  timeTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-time]');
    if (!btn) return;
    store.set({ timeOfDay: btn.dataset.time });
  });

  // Lights drawer toggle & actions
  btnLightsDrawer?.addEventListener('click', () => {
    store.set({ showLightsDrawer: !store.get().showLightsDrawer });
  });

  btnCloseDrawer?.addEventListener('click', () => {
    store.set({ showLightsDrawer: false });
  });

  btnAllLightsOn?.addEventListener('click', () => {
    store.setAllCircuits(true);
  });

  btnAllLightsOff?.addEventListener('click', () => {
    store.setAllCircuits(false);
  });

  btnEveningScene?.addEventListener('click', () => {
    store.applyEveningScene(EVENING_SCENE_CIRCUITS);
  });

  chkShowWiring?.addEventListener('change', () => {
    const checked = chkShowWiring.checked;
    const patch = { show2DCircuits: checked };
    // If user explicitly enables "Pokaż obwody w 2D" while in pure 3D view, reveal split view
    if (checked && store.get().viewMode === '3d') {
      patch.viewMode = 'split';
    }
    store.set(patch);
    chkShowWiring.blur();
  });

  // 2D plan toolbar controls
  planFloorTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-plan-floor]');
    if (!btn) return;
    store.set({ planFloor: btn.dataset.planFloor });
  });

  btnRuler?.addEventListener('click', () => {
    store.set({ rulerMode: !store.get().rulerMode });
  });

  btnClearRuler?.addEventListener('click', () => {
    floorPlan2D.clearRuler();
  });

  chk2dDims?.addEventListener('change', () => {
    store.set({ show2DDims: chk2dDims.checked });
    chk2dDims.blur();
  });

  chk2dSwings?.addEventListener('change', () => {
    store.set({ show2DSwings: chk2dSwings.checked });
    chk2dSwings.blur();
  });

  chk2dCircuits?.addEventListener('change', () => {
    store.set({ show2DCircuits: chk2dCircuits.checked });
    chk2dCircuits.blur();
  });

  chk2dSockets?.addEventListener('change', () => {
    store.set({ show2DSockets: chk2dSockets.checked });
    chk2dSockets.blur();
  });

  btnExportSvg?.addEventListener('click', () => {
    floorPlan2D.exportSVG();
  });

  // ================ STATE SYNC ================
  let lastViewMode = null;

  function syncSegmented(container, attr, value) {
    if (!container) return;
    for (const btn of container.querySelectorAll(`button[data-${attr}]`)) {
      btn.classList.toggle('active', btn.dataset[attr] === value);
    }
  }

  function update(state) {
    // Workspace viewMode + resize trigger
    if (workspaceEl && state.viewMode !== lastViewMode) {
      workspaceEl.dataset.view = state.viewMode;
      lastViewMode = state.viewMode;
      window.dispatchEvent(new Event('resize'));
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
        syncCameraStripOverflow();
      });
    }

    syncSegmented(viewModeTabs, 'view', state.viewMode);
    syncSegmented(floorTabs, 'floor', state.floorFilter);
    syncSegmented(timeTabs, 'time', state.timeOfDay);

    // Plan floor tabs (data-plan-floor -> dataset.planFloor)
    if (planFloorTabs) {
      for (const btn of planFloorTabs.querySelectorAll('button[data-plan-floor]')) {
        btn.classList.toggle('active', btn.dataset.planFloor === state.planFloor);
      }
    }

    // FPS button, viewport class & HUD visibility
    const isFps = Boolean(state.fpsMode);
    viewport3dEl?.classList.toggle('fps-active', isFps);
    if (btnFps) {
      btnFps.classList.toggle('fps-active', isFps);
      btnFps.innerHTML = isFps
        ? '<span class="icon">🚶</span> Wyjdź FPS'
        : '<span class="icon">🚶</span> Spacer FPS';
    }
    fpsHud?.classList.toggle('hidden', !isFps);
    orbitHint?.classList.toggle('hidden', isFps);

    if (eyeHeightTabs) {
      for (const btn of eyeHeightTabs.querySelectorAll('button[data-eye]')) {
        const val = parseFloat(btn.dataset.eye);
        btn.classList.toggle('active', Math.abs(val - state.eyeHeight) < 0.02);
      }
    }
    if (btnFpsFloorToggle) {
      btnFpsFloorToggle.textContent = state.fpsFloor === 'strych'
        ? 'Przenieś na Parter'
        : state.fpsFloor === 'pietro'
          ? 'Przenieś na Strych'
          : 'Przenieś na Piętro';
    }

    // Toggle pills
    btnCutaway?.classList.toggle('active', Boolean(state.autoCutaway));
    if (btnCeilings) {
      btnCeilings.classList.toggle('active', Boolean(state.showCeilings || isFps));
      btnCeilings.disabled = isFps;
      btnCeilings.title = isFps
        ? 'Sufity są zawsze widoczne w trybie Spacer FPS'
        : 'Pokaż lub ukryj sufity i dach';
    }
    btnLabels?.classList.toggle('active', Boolean(state.showLabels));
    btnSockets3d?.classList.toggle('active', Boolean(state.showSockets3D));
    btnPlot3d?.classList.toggle('active', Boolean(state.showPlot));
    btnLowQuality?.classList.toggle('active', Boolean(state.lowQuality));
    btnIkeaClosets?.classList.toggle('active', Boolean(state.ikeaClosets));
    btnLightsDrawer?.classList.toggle('active', Boolean(state.showLightsDrawer));
    lightsDrawer?.classList.toggle('hidden', !state.showLightsDrawer);

    if (btnOpenAll) {
      btnOpenAll.classList.toggle('active', Boolean(state.allOpen));
      btnOpenAll.textContent = state.allOpen ? 'Zamknij szafki' : 'Otwórz szafki';
    }

    // Active camera preset pill
    for (const [id, btn] of cameraButtons) {
      btn.classList.toggle('active', state.activeCamera === id);
    }

    // Hover toast
    if (hoverToast) {
      if (state.hoverText) {
        hoverToast.textContent = state.hoverText;
        hoverToast.classList.remove('hidden');
      } else {
        hoverToast.classList.add('hidden');
      }
    }

    // Circuit drawer rows
    for (const [id, row] of circuitRows) {
      const isOn = Boolean(state.circuits[id]);
      const isHi = state.highlightedCircuit === id;
      row.classList.toggle('on', isOn);
      row.style.outline = isHi ? '1px solid #f2b857' : '';
    }

    // 2D plan toolbar checkboxes & ruler button
    btnRuler?.classList.toggle('active', Boolean(state.rulerMode));
    if (chk2dDims) chk2dDims.checked = Boolean(state.show2DDims);
    if (chk2dSwings) chk2dSwings.checked = Boolean(state.show2DSwings);
    if (chk2dCircuits) chk2dCircuits.checked = Boolean(state.show2DCircuits);
    if (chk2dSockets) chk2dSockets.checked = Boolean(state.show2DSockets);
    if (chkShowWiring) chkShowWiring.checked = Boolean(state.show2DCircuits);
  }

  function updateHover(text) {
    if (!hoverToast) return;
    if (text) {
      hoverToast.textContent = text;
      hoverToast.classList.remove('hidden');
    } else {
      hoverToast.classList.add('hidden');
    }
  }

  return { update, updateHover };
}

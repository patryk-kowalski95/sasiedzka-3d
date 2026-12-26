import { HOUSE, ROOMS, EXTERIOR_OPENINGS, STAIRCASE, VOID_POLY } from '../data/blueprint.js';
import { LIGHTING_CIRCUITS } from '../data/lightingCircuits.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const M = 100; // meters -> centimeters

const DEFAULT_VB = { x: -130, y: -120, w: 1775, h: 1120 };

// Floor material -> architectural tint palette
const FLOOR_FILL = {
  outOfScopeFloor: 'url(#hatch-oos)',
  oakHerringbone: '#252625',
  terrazzoGround: '#202b28',
  terrazzoKids: '#212c2b',
  tileKasbah: '#2a2422',
  tileTesseraeFloor: '#1f2b2d',
};

const FLOOR_SUBTLE_TINT = {
  oakHerringbone: 'rgba(181, 152, 112, 0.14)',
  terrazzoGround: 'rgba(116, 158, 128, 0.17)',
  terrazzoKids: 'rgba(116, 164, 152, 0.17)',
  tileKasbah: 'rgba(176, 128, 102, 0.16)',
  tileTesseraeFloor: 'rgba(98, 152, 156, 0.18)',
};

// Open floor transitions where adjacent rooms share no partition wall
const OPEN_SEAMS = {
  parter: [
    { x: 553, y: 395, w: 5, h: 140 },   // Korytarz <-> Hol
    { x: 775, y: 0, w: 26, h: 282 },    // Open stairs <-> Jadalnia (no solid wall!)
    { x: 797, y: 280, w: 6, h: 255 },   // Hol <-> Salon
    { x: 1019, y: 532, w: 496, h: 6 },  // Salon <-> Kuchnia (East of 70 cm fridge masonry stub X=949..1019)
    { x: 242, y: 217, w: 288, h: 6, terrazzo: true }, // Warsztat NW L-join
    { x: 242, y: 320, w: 115, h: 6, terrazzo: true }, // Warsztat NW doorway alcove join
  ],
  pietro: [
    { x: 530, y: 280, w: 26, h: 125 },  // Korytarz Dzieci <-> Antresola double sliding passage
    { x: 775, y: 0, w: 26, h: 282, voidOpen: true }, // Open stairs <-> Void (no solid wall!)
    { x: 1110, y: 456, w: 130, h: 6 },  // Sypialnia neck <-> Sypialnia Master
  ],
};

// Interior door swings, open rounded portals, pocket & Hawa double pocket doors (cm)
const INTERIOR_DOORS = {
  parter: [
    // Wiatrołap -> Hol open rounded portal (R20, NO hinged door!)
    { type: 'portal', x0: 590, x1: 740, y0: 535, y1: 560, r: 20, label: 'R20', cut: { x: 590, y: 534, w: 150, h: 27 } },
    // Łazienka Parter (X=251..341, 90 cm swinging NORTH outward into Hol)
    { type: 'hinged', hx: 251, hy: 535, r: 90, startDeg: 0, endDeg: -90, cut: { x: 251, y: 534, w: 90, h: 15 } },
    // Garderoba Parter pocket sliding door on East wall (X=545..555, Z=655..735, sliding North)
    { type: 'pocket', x: 550, y0: 655, y1: 735, slideDir: 'N', cut: { x: 544, y: 655, w: 12, h: 80 } },
    // Spiżarnia -> Kuchnia concealed Hawa double pocket doors (78 cm clear passage Z=657..735 + 2×10 cm side pockets)
    { type: 'hawa-double', x0: 937, x1: 1019, y0: 657, y1: 735, cut: { x: 936, y: 647, w: 14, h: 88 } },
    // Gościnny / Craftroom door (Z=414..504, 90 cm swinging West — active in-scope swing!)
    { type: 'hinged', hx: 230, hy: 414, r: 90, startDeg: 90, endDeg: 180, cut: { x: 229, y: 414, w: 15, h: 90 } },
    // Warsztat i Ogród door cleanly West of corridor closet (X=252..342, Z=383..395, 90 cm swinging North into alcove)
    { type: 'hinged', hx: 252, hy: 383, r: 90, startDeg: 0, endDeg: -90, cut: { x: 252, y: 382, w: 90, h: 15 } },
    // Open doorless walk-in alcove under stairs from Warsztat i Ogród (X=530..555, Z=172..262, 90 cm open portal — NO door leaf per #97!)
    { type: 'open-passage', x0: 530, x1: 555, y0: 172, y1: 262, cut: { x: 529, y: 172, w: 27, h: 90 }, cutFill: '#263430' },
  ],
  pietro: [
    // Łazienka Dzieci (X=410..500, 90 cm hinged EAST, swinging NORTH outward into Hol)
    { type: 'hinged', hx: 500, hy: 535, r: 90, startDeg: 180, endDeg: 270, cut: { x: 410, y: 534, w: 90, h: 15 } },
    // Double sliding glass/wood door between Kids' Corridor & Antresola (X=530..555, Z=280..405)
    { type: 'slide', x0: 542, y0: 282, x1: 542, y1: 403 },
    // Sypialnia Master entrance from Antresola (X=1130..1220, 90 cm hinged WEST per #189, swinging South)
    { type: 'hinged', hx: 1130, hy: 417, r: 90, startDeg: 0, endDeg: 90, cut: { x: 1130, y: 404, w: 90, h: 15 } },
    // Łazienka Master from Sypialnia (Z=710..790, 80 cm hinged NORTH, swinging EAST outward into Sypialnia Master)
    { type: 'hinged', hx: 1110, hy: 710, r: 80, startDeg: 0, endDeg: 90, cut: { x: 1097, y: 710, w: 15, h: 80 } },
    // Garderoba Master R45 open arch (X=1410..1500, Z=447..459, NO sliding door!)
    { type: 'portal', x0: 1410, x1: 1500, y0: 447, y1: 459, r: 45, label: 'R45', cut: { x: 1410, y: 446, w: 90, h: 14 } },
    // Pokój Chłopca 1 (Z=228..318, hinge S), Pokój Chłopca 2 (Z=440..530, hinge N per 02.pdf!), Schowek (outward S), Gabinet, Pralnia (hinge E outward N per 02.pdf!)
    { type: 'hinged', hx: 338, hy: 318, r: 90, startDeg: -90, endDeg: -180, cut: { x: 337, y: 228, w: 15, h: 90 } },
    { type: 'hinged', hx: 338, hy: 440, r: 90, startDeg: 90, endDeg: 180, cut: { x: 337, y: 440, w: 15, h: 90 } },
    { type: 'hinged', hx: 420, hy: 213, r: 90, startDeg: 0, endDeg: 90, cut: { x: 420, y: 200, w: 90, h: 15 } },
    { type: 'hinged', hx: 630, hy: 417, r: 90, startDeg: 0, endDeg: 90, cut: { x: 630, y: 404, w: 90, h: 15 } },
    { type: 'hinged', hx: 988, hy: 405, r: 90, startDeg: 180, endDeg: 270, cut: { x: 898, y: 404, w: 90, h: 15 } },
  ],
};

function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

function degToRad(d) {
  return (d * Math.PI) / 180;
}

function drawSwingArc(parent, { hx, hy, r, startDeg, endDeg, stroke = '#94a3b8', muted = false }) {
  const s = degToRad(startDeg);
  const e = degToRad(endDeg);
  const xClosed = hx + r * Math.cos(s);
  const yClosed = hy + r * Math.sin(s);
  const xOpen = hx + r * Math.cos(e);
  const yOpen = hy + r * Math.sin(e);
  const sweep = endDeg > startDeg ? 1 : 0;
  const g = el('g', { opacity: muted ? '0.42' : '0.88' }, parent);

  el('line', {
    x1: hx, y1: hy, x2: xOpen, y2: yOpen,
    stroke, 'stroke-width': 2.2, 'stroke-linecap': 'round',
  }, g);
  el('line', {
    x1: hx, y1: hy, x2: xClosed, y2: yClosed,
    stroke, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: '0.35',
  }, g);
  el('path', {
    d: `M ${xClosed.toFixed(1)} ${yClosed.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${xOpen.toFixed(1)} ${yOpen.toFixed(1)}`,
    fill: 'none', stroke, 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: '0.75',
  }, g);
}

function drawSlideDoor(parent, { x0, y0, x1, y1, stroke = '#94a3b8' }) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const g = el('g', { opacity: '0.9' }, parent);
  el('line', {
    x1: x0, y1: y0, x2: x1, y2: y1,
    stroke, 'stroke-width': 3, 'stroke-linecap': 'round',
  }, g);
  const ax0 = mx - ux * (len * 0.34) + nx * 12;
  const ay0 = my - uy * (len * 0.34) + ny * 12;
  const ax1 = mx + ux * (len * 0.34) + nx * 12;
  const ay1 = my + uy * (len * 0.34) + ny * 12;
  el('line', {
    x1: ax0, y1: ay0, x2: ax1, y2: ay1,
    stroke: '#cbd5e1', 'stroke-width': 1.3,
    'marker-end': 'url(#arrow-slide)', 'marker-start': 'url(#arrow-slide-rev)',
  }, g);
}

function drawOpenPortal(parent, { x0, x1, y0, y1, label = '' }) {
  const g = el('g', { opacity: '0.86' }, parent);
  // Crisp jamb edge caps on West and East sides
  el('line', { x1: x0, y1: y0, x2: x0, y2: y1, stroke: '#9ab0c9', 'stroke-width': 2.0 }, g);
  el('line', { x1: x1, y1: y0, x2: x1, y2: y1, stroke: '#9ab0c9', 'stroke-width': 2.0 }, g);
  // Dashed overhead rounded arch projection lines
  el('line', { x1: x0, y1: y0, x2: x1, y2: y0, stroke: '#cbd5e1', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: '0.72' }, g);
  el('line', { x1: x0, y1: y1, x2: x1, y2: y1, stroke: '#cbd5e1', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: '0.72' }, g);
  // Small rounded corner indicators at top/bottom jambs
  const cr = Math.min(6, (y1 - y0) * 0.32);
  el('path', {
    d: `M ${x0 + cr} ${y0} Q ${x0} ${y0} ${x0} ${y0 + cr} M ${x1 - cr} ${y0} Q ${x1} ${y0} ${x1} ${y0 + cr}`,
    fill: 'none', stroke: '#e2c48d', 'stroke-width': 1.3, opacity: '0.8',
  }, g);
  if (label) {
    const t = el('text', {
      x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.5,
      fill: '#d8e3f0', 'font-size': '8.5', 'font-family': 'Consolas, monospace',
      'font-weight': '600', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
      opacity: '0.78',
    }, g);
    t.textContent = label;
  }
}

function drawPocketDoor(parent, { x, y0, y1, slideDir = 'N', stroke = '#94a3b8' }) {
  const g = el('g', { opacity: '0.92' }, parent);
  const len = y1 - y0;
  // Pocket wall cavity recess (slides North into wall above y0)
  const pocketY = slideDir === 'N' ? y0 - len : y1;
  el('rect', {
    x: x - 3.5, y: pocketY, width: 7, height: len,
    fill: '#151c26', stroke: '#7c92ac', 'stroke-width': 1, 'stroke-dasharray': '4 3',
  }, g);
  // Closed door leaf spanning opening
  el('line', {
    x1: x, y1: y0, x2: x, y2: y1,
    stroke, 'stroke-width': 3.0, 'stroke-linecap': 'round',
  }, g);
  // Single-direction slide arrow showing North travel into pocket
  const ayStart = slideDir === 'N' ? y1 - 12 : y0 + 12;
  const ayEnd = slideDir === 'N' ? y0 + 10 : y1 - 10;
  el('line', {
    x1: x + 13, y1: ayStart, x2: x + 13, y2: ayEnd,
    stroke: '#cbd5e1', 'stroke-width': 1.4,
    'marker-end': 'url(#arrow-slide)',
  }, g);
}

function drawHawaDoublePocket(parent, { x0, x1, y0, y1 }) {
  const g = el('g', { opacity: '0.92' }, parent);
  const midY = (y0 + y1) / 2;
  const leaf = (y1 - y0) / 2; // 44 cm each leaf
  const slotDepth = x1 - x0 - 12; // recessed pocket slot inside tall kitchen wall

  // Top & bottom recessed Hawa pocket slots inside the tall kitchen wall
  el('rect', {
    x: x0 + 12, y: y0 - 4, width: slotDepth, height: 5,
    fill: '#151c26', stroke: '#8fa6bf', 'stroke-width': 0.9, 'stroke-dasharray': '3 2',
  }, g);
  el('rect', {
    x: x0 + 12, y: y1 - 1, width: slotDepth, height: 5,
    fill: '#151c26', stroke: '#8fa6bf', 'stroke-width': 0.9, 'stroke-dasharray': '3 2',
  }, g);

  // Concealed flush double leaves at tall-wall front face (X = x1)
  el('line', { x1: x1, y1: y0, x2: x1, y2: midY - 1.5, stroke: '#cbd5e1', 'stroke-width': 2.8, 'stroke-linecap': 'round' }, g);
  el('line', { x1: x1, y1: midY + 1.5, x2: x1, y2: y1, stroke: '#cbd5e1', 'stroke-width': 2.8, 'stroke-linecap': 'round' }, g);

  // Pivot + pocket-retract dashed arcs (North leaf pivots out & slides into North pocket; South leaf into South pocket)
  const r = Math.min(leaf, 42);
  el('path', {
    d: `M ${x1} ${midY} A ${r} ${r} 0 0 0 ${x1 + r} ${y0}`,
    fill: 'none', stroke: '#94a3b8', 'stroke-width': 1.1, 'stroke-dasharray': '4 3', opacity: '0.72',
  }, g);
  el('path', {
    d: `M ${x1} ${midY} A ${r} ${r} 0 0 1 ${x1 + r} ${y1}`,
    fill: 'none', stroke: '#94a3b8', 'stroke-width': 1.1, 'stroke-dasharray': '4 3', opacity: '0.72',
  }, g);

  // Retract arrows pointing West into the tall-wall Hawa pockets
  el('line', {
    x1: x1 - 4, y1: y0 + 10, x2: x0 + 20, y2: y0 + 10,
    stroke: '#cbd5e1', 'stroke-width': 1.2, 'marker-end': 'url(#arrow-slide)',
  }, g);
  el('line', {
    x1: x1 - 4, y1: y1 - 10, x2: x0 + 20, y2: y1 - 10,
    stroke: '#cbd5e1', 'stroke-width': 1.2, 'marker-end': 'url(#arrow-slide)',
  }, g);

  const lbl = el('text', {
    x: (x0 + 12 + x1) / 2, y: midY + 0.5,
    fill: '#cbd5e1', 'font-size': '8.5', 'font-family': 'Consolas, monospace',
    'font-weight': '600', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
    opacity: '0.82',
  }, g);
  lbl.textContent = 'HAWA';
}

function drawDimLine(parent, x1, y1, x2, y2, label, { offset = 0, vertical = false, subtle = false } = {}) {
  const g = el('g', { opacity: subtle ? '0.68' : '0.92' }, parent);
  const color = subtle ? '#7d92ab' : '#a8bdd4';
  const tick = 5;

  el('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': subtle ? 0.9 : 1.15 }, g);
  el('line', { x1: x1 - tick, y1: y1 + tick, x2: x1 + tick, y2: y1 - tick, stroke: color, 'stroke-width': 1.3 }, g);
  el('line', { x1: x2 - tick, y1: y2 + tick, x2: x2 + tick, y2: y2 - tick, stroke: color, 'stroke-width': 1.3 }, g);

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const tx = vertical ? mx - 9 + offset : mx;
  const ty = vertical ? my : my - 7 + offset;

  const t = el('text', {
    x: tx, y: ty,
    fill: subtle ? '#9cb0c7' : '#dbe7f5',
    'font-size': subtle ? '11' : '12.5',
    'font-family': 'Consolas, monospace',
    'font-weight': subtle ? '500' : '600',
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
    ...(vertical ? { transform: `rotate(-90 ${tx} ${ty})` } : {}),
  }, g);
  t.textContent = label;
}

export function createFloorPlan2D({ svgEl, store, sockets = [] }) {
  const wrapEl = svgEl.parentElement;
  const readoutEl = document.getElementById('ruler-readout');
  const clearRulerBtn = document.getElementById('btn-clear-ruler');

  // Normalize optional sockets list (accepts flat array or { parter: [], pietro: [] })
  const normalizedSockets = Array.isArray(sockets)
    ? sockets
    : [
        ...(sockets?.parter || []).map((s) => ({ floor: 'parter', ...s })),
        ...(sockets?.pietro || []).map((s) => ({ floor: 'pietro', ...s })),
      ];

  // Floating tooltip element inside #plan-canvas-wrap
  const tooltipEl = document.createElement('div');
  tooltipEl.style.cssText = [
    'position:absolute', 'pointer-events:none', 'z-index:30', 'display:none',
    'max-width:270px', 'padding:7px 10px', 'border-radius:8px',
    'background:rgba(13,18,26,0.95)', 'border:1px solid rgba(242,184,87,0.55)',
    'color:#eef2f6', 'font-size:11.5px', 'line-height:1.4',
    'box-shadow:0 8px 24px rgba(0,0,0,0.55)', 'backdrop-filter:blur(8px)',
  ].join(';');
  wrapEl?.appendChild(tooltipEl);

  // Persistent pan/zoom viewBox state
  const vb = { ...DEFAULT_VB };

  // Ruler state namespaced per floor (cm coordinates)
  const rulerByFloor = { parter: [], pietro: [] };
  let rulerStart = null;
  let rulerCursor = null;
  let lastRulerFloor = store.get()?.planFloor || 'parter';

  function getActiveFloorKey() {
    return currentState?.planFloor === 'pietro' ? 'pietro' : 'parter';
  }

  function getFloorRulerSegments() {
    return rulerByFloor[getActiveFloorKey()];
  }

  // Panning state
  let isPanning = false;
  let panLastClient = null;
  let panMoved = false;

  // Cached structural key & live electrical element registry for flicker-free updates
  let lastStructureKey = '';
  let currentState = store.get();
  let rulerLayer = null;
  let hoveredTooltipMeta = null; // { kind: 'circuit', circuit, extraLine, clientX, clientY } | { kind: 'socket', socket, clientX, clientY }
  const circuitDomMap = new Map(); // circuitId -> { group, wires, wireGroup, fixtures, switches }

  function applyViewBox() {
    svgEl.setAttribute('viewBox', `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`);
  }

  function clientToSvg(clientX, clientY) {
    const ctm = svgEl.getScreenCTM();
    if (ctm) {
      const pt = svgEl.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const out = pt.matrixTransform(ctm.inverse());
      return { x: out.x, y: out.y };
    }
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: vb.x + ((clientX - rect.left) / rect.width) * vb.w,
      y: vb.y + ((clientY - rect.top) / rect.height) * vb.h,
    };
  }

  function renderTooltipContent() {
    if (!hoveredTooltipMeta || !wrapEl) return;
    const { clientX, clientY } = hoveredTooltipMeta;

    if (hoveredTooltipMeta.kind === 'socket') {
      const s = hoveredTooltipMeta.socket;
      tooltipEl.style.borderColor = 'rgba(56, 189, 248, 0.65)';
      tooltipEl.innerHTML =
        `<div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:2px">` +
          `<strong style="font-family:Consolas,monospace;color:#7dd3fc">${s.typeLabel}</strong>` +
          `<span style="font-family:Consolas,monospace;color:#5eead4;font-weight:700">${s.hLabel}</span>` +
        `</div>` +
        `<div style="font-weight:600;margin-bottom:2px">${s.title}</div>` +
        (s.meta ? `<div style="color:#98a6b8;font-size:10.5px">${s.meta}</div>` : '') +
        (s.note ? `<div style="color:#7dd3fc;font-size:10px;margin-top:3px">${s.note}</div>` : '');
    } else {
      const { circuit: c, extraLine } = hoveredTooltipMeta;
      const isOn = Boolean(store.get().circuits[c.id]);
      const status = isOn
        ? '<span style="color:#f2b857;font-weight:700">WŁ.</span>'
        : '<span style="color:#94a3b8">WYŁ.</span>';
      tooltipEl.style.borderColor = 'rgba(242, 184, 87, 0.55)';
      tooltipEl.innerHTML =
        `<div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:2px">` +
          `<strong style="font-family:Consolas,monospace;color:#ffe2a0">${c.code}</strong>${status}` +
        `</div>` +
        `<div style="font-weight:600;margin-bottom:2px">${c.name}</div>` +
        `<div style="color:#98a6b8;font-size:10.5px">${c.zone} · ${c.topology}</div>` +
        (extraLine ? `<div style="color:#8fb187;font-size:10.5px;margin-top:2px">${extraLine}</div>` : '') +
        `<div style="color:#7d92ab;font-size:10px;margin-top:4px">Kliknij, aby przełączyć obwód w 3D i 2D</div>`;
    }

    const rect = wrapEl.getBoundingClientRect();
    tooltipEl.style.display = 'block';
    const x = Math.min(rect.width - 250, Math.max(10, clientX - rect.left + 14));
    const y = Math.min(rect.height - 95, Math.max(10, clientY - rect.top + 14));
    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
  }

  function hideTooltip() {
    hoveredTooltipMeta = null;
    tooltipEl.style.display = 'none';
  }

  function updateRulerUI() {
    const rulerSegments = getFloorRulerSegments();
    const hasAny = rulerSegments.length > 0 || rulerStart !== null;
    if (clearRulerBtn) {
      clearRulerBtn.classList.toggle('hidden', !hasAny);
    }
    if (!readoutEl) return;
    if (rulerStart && rulerCursor) {
      const d = Math.hypot(rulerCursor.x - rulerStart.x, rulerCursor.y - rulerStart.y);
      readoutEl.textContent = `Pomiar: ${Math.round(d)} cm (${(d / 100).toFixed(2)} m)`;
    } else if (rulerSegments.length > 0) {
      const last = rulerSegments[rulerSegments.length - 1];
      const d = Math.hypot(last.p2.x - last.p1.x, last.p2.y - last.p1.y);
      const suffix = rulerSegments.length > 1 ? ` · #${rulerSegments.length}` : '';
      readoutEl.textContent = `Pomiar: ${Math.round(d)} cm (${(d / 100).toFixed(2)} m)${suffix}`;
    } else if (currentState?.rulerMode) {
      readoutEl.textContent = 'Kliknij 2 punkty na rzucie (Shift = orto)';
    } else {
      readoutEl.textContent = '';
    }
  }

  function renderRulerLayer() {
    if (!rulerLayer) return;
    while (rulerLayer.firstChild) rulerLayer.removeChild(rulerLayer.firstChild);

    const drawSeg = (p1, p2, isPreview = false) => {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      const g = el('g', { 'pointer-events': 'none' }, rulerLayer);

      const ux = dist > 0.1 ? dx / dist : 1;
      const uy = dist > 0.1 ? dy / dist : 0;
      const nx = -uy * 11;
      const ny = ux * 11;

      el('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: '#f2b857',
        'stroke-width': isPreview ? 2 : 2.6,
        'stroke-dasharray': isPreview ? '7 5' : 'none',
      }, g);

      el('line', { x1: p1.x - nx, y1: p1.y - ny, x2: p1.x + nx, y2: p1.y + ny, stroke: '#f2b857', 'stroke-width': 2.2 }, g);
      el('line', { x1: p2.x - nx, y1: p2.y - ny, x2: p2.x + nx, y2: p2.y + ny, stroke: '#f2b857', 'stroke-width': 2.2 }, g);
      el('circle', { cx: p1.x, cy: p1.y, r: 4.5, fill: '#f2b857', stroke: '#10151d', 'stroke-width': 1.5 }, g);
      el('circle', { cx: p2.x, cy: p2.y, r: 4.5, fill: '#f2b857', stroke: '#10151d', 'stroke-width': 1.5 }, g);

      if (dist >= 4) {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const label = `${Math.round(dist)} cm (${(dist / 100).toFixed(2)} m)`;
        const pillW = Math.max(108, label.length * 7.2 + 16);
        el('rect', {
          x: mx - pillW / 2, y: my - 13, width: pillW, height: 22, rx: 6,
          fill: 'rgba(13, 18, 26, 0.94)', stroke: '#f2b857', 'stroke-width': 1.3,
        }, g);
        const txt = el('text', {
          x: mx, y: my - 1,
          fill: '#ffe3a8', 'font-size': '11.5', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, g);
        txt.textContent = label;
      }
    };

    const rulerSegments = getFloorRulerSegments();
    for (const seg of rulerSegments) drawSeg(seg.p1, seg.p2, false);
    if (rulerStart && rulerCursor) {
      drawSeg(rulerStart, rulerCursor, true);
    } else if (rulerStart) {
      el('circle', {
        cx: rulerStart.x, cy: rulerStart.y, r: 5.5,
        fill: '#f2b857', stroke: '#10151d', 'stroke-width': 1.6,
        'pointer-events': 'none',
      }, rulerLayer);
    }
    updateRulerUI();
  }

  function clearRuler() {
    rulerByFloor[getActiveFloorKey()] = [];
    rulerStart = null;
    rulerCursor = null;
    renderRulerLayer();
  }

  // ================ ARCHITECTURAL LAYER BUILDERS ================

  function buildDefs(svg) {
    const defs = el('defs', {}, svg);

    // Out-of-scope diagonal grey hatch
    const patOos = el('pattern', {
      id: 'hatch-oos', width: 16, height: 16,
      patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)',
    }, defs);
    el('rect', { width: 16, height: 16, fill: '#141a22' }, patOos);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 16, stroke: '#273242', 'stroke-width': 2.2 }, patOos);

    // Double-height VOID cross-hatch
    const patVoid = el('pattern', {
      id: 'hatch-void', width: 22, height: 22,
      patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)',
    }, defs);
    el('rect', { width: 22, height: 22, fill: 'rgba(20, 26, 36, 0.72)' }, patVoid);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 22, stroke: 'rgba(218, 179, 108, 0.16)', 'stroke-width': 1.4 }, patVoid);
    el('line', { x1: 0, y1: 0, x2: 22, y2: 0, stroke: 'rgba(218, 179, 108, 0.10)', 'stroke-width': 1.1 }, patVoid);

    // Circuit warm glow filter
    const filt = el('filter', { id: 'circuit-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs);
    el('feGaussianBlur', { stdDeviation: '4.0', result: 'blur' }, filt);
    const merge = el('feMerge', {}, filt);
    el('feMergeNode', { in: 'blur' }, merge);
    el('feMergeNode', { in: 'SourceGraphic' }, merge);

    // Arrowhead markers
    const mkStair = el('marker', {
      id: 'arrow-stair', viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
    }, defs);
    el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#e2c48d' }, mkStair);

    const mkSlide = el('marker', {
      id: 'arrow-slide', viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 5, markerHeight: 5, orient: 'auto',
    }, defs);
    el('path', { d: 'M 1 2 L 9 5 L 1 8 z', fill: '#cbd5e1' }, mkSlide);

    const mkSlideRev = el('marker', {
      id: 'arrow-slide-rev', viewBox: '0 0 10 10', refX: 2, refY: 5,
      markerWidth: 5, markerHeight: 5, orient: 'auto',
    }, defs);
    el('path', { d: 'M 9 2 L 1 5 L 9 8 z', fill: '#cbd5e1' }, mkSlideRev);
  }

  function buildGrid(parent) {
    const g = el('g', { id: 'layer-grid', 'pointer-events': 'none' }, parent);
    const minX = -150, maxX = 1700, minY = -150, maxY = 1010;
    for (let x = minX; x <= maxX; x += 50) {
      const major = x % 200 === 0;
      el('line', {
        x1: x, y1: minY, x2: x, y2: maxY,
        stroke: major ? 'rgba(148,163,184,0.11)' : 'rgba(148,163,184,0.045)',
        'stroke-width': major ? 1.1 : 0.7,
      }, g);
    }
    for (let y = minY; y <= maxY; y += 50) {
      const major = y % 200 === 0;
      el('line', {
        x1: minX, y1: y, x2: maxX, y2: y,
        stroke: major ? 'rgba(148,163,184,0.11)' : 'rgba(148,163,184,0.045)',
        'stroke-width': major ? 1.1 : 0.7,
      }, g);
    }
  }

  function buildShellAndRooms(parent, floor) {
    const g = el('g', { id: 'layer-architecture' }, parent);
    const W = HOUSE.W * M;        // 1515
    const D = HOUSE.D * M;        // 815
    const EW = HOUSE.EXT_WALL * M; // 45

    // Exterior 45 cm masonry wall shell
    el('rect', {
      x: -EW, y: -EW, width: W + 2 * EW, height: D + 2 * EW,
      fill: '#2c384a', stroke: '#8da3bc', 'stroke-width': 2.4,
    }, g);

    // Interior wall poche base (partition & load-bearing walls appear cleanly in room gaps)
    el('rect', {
      x: 0, y: 0, width: W, height: D,
      fill: '#232e3e', stroke: '#9ab0c9', 'stroke-width': 1.6,
    }, g);

    // Rooms
    const rooms = ROOMS[floor] || [];
    for (const r of rooms) {
      const x = r.x0 * M;
      const y = r.z0 * M;
      const w = (r.x1 - r.x0) * M;
      const h = (r.z1 - r.z0) * M;

      el('rect', {
        x, y, width: w, height: h,
        fill: FLOOR_FILL[r.floorMat] || '#212935',
        stroke: r.inScope ? '#7c92ac' : '#425064',
        'stroke-width': r.inScope ? 1.5 : 1.0,
      }, g);

      if (r.inScope && FLOOR_SUBTLE_TINT[r.floorMat]) {
        el('rect', {
          x: x + 1, y: y + 1, width: Math.max(0, w - 2), height: Math.max(0, h - 2),
          fill: FLOOR_SUBTLE_TINT[r.floorMat], 'pointer-events': 'none',
        }, g);
      }
    }

    // Open floor seams between adjacent rooms
    for (const s of (OPEN_SEAMS[floor] || [])) {
      el('rect', {
        x: s.x, y: s.y, width: s.w, height: s.h,
        fill: s.voidOpen ? 'url(#hatch-void)' : (s.terrazzo ? '#263430' : (s.oos ? '#18202b' : '#2f2d28')),
        'pointer-events': 'none',
      }, g);
    }

      // Exterior structures subtle directional callouts on Parter (Carport SW front + Pergola NE garden)
      if (floor === 'parter') {
        const eg = el('g', { id: 'layer-exterior-structures', opacity: '0.78', 'pointer-events': 'none' }, g);
        // Carport (Wiata) along SW front flush with West gable X=-45..836 (exact 01.pdf 881×671 cm, placed cleanly BELOW South dims & title stamp)
        el('rect', {
          x: -45, y: 938, width: 881, height: 44, rx: 3,
          fill: 'rgba(148, 163, 184, 0.06)', stroke: 'rgba(148, 163, 184, 0.45)',
          'stroke-width': 1.2, 'stroke-dasharray': '7 5',
        }, eg);
        const tWiata = el('text', {
          x: 395.5, y: 960, fill: '#94a3b8', 'font-size': '10.5', 'font-family': 'Consolas, monospace',
          'letter-spacing': '0.12em', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, eg);
        tWiata.textContent = '↓ WIATA GARAŻOWA (FRONT SW · 881 × 671 cm) ↓';

        // Straight East Pergola flush with North house corner (X=1560..1860, Z=-45..340, no North wrap!)
        el('path', {
          d: 'M 1560 -45 L 1638 -45 M 1560 -45 L 1560 320 M 1608 320 L 1638 320',
          fill: 'none', stroke: 'rgba(155, 194, 148, 0.5)', 'stroke-width': 1.3, 'stroke-dasharray': '7 5',
        }, eg);
        const tPerg = el('text', {
          x: 1622, y: 112, fill: '#9bc294', 'font-size': '10', 'font-family': 'Consolas, monospace',
          'letter-spacing': '0.1em', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
          transform: 'rotate(90 1622 112)',
        }, eg);
        tPerg.textContent = 'PERGOLA TARASOWA (NE)';
      }

    // Piętro double-height VOID overlay over VOID_POLY
    if (floor === 'pietro') {
      const pts = VOID_POLY.map(([px, pz]) => `${(px * M).toFixed(1)},${(pz * M).toFixed(1)}`).join(' ');
      const vg = el('g', { id: 'layer-void' }, g);
      el('polygon', {
        points: pts,
        fill: 'url(#hatch-void)',
        stroke: '#d6ae68',
        'stroke-width': 2.2,
        'stroke-dasharray': '10 6',
      }, vg);

      el('line', {
        x1: 800, y1: 0, x2: 1515, y2: 255,
        stroke: 'rgba(214, 174, 104, 0.25)', 'stroke-width': 1.2, 'stroke-dasharray': '6 6',
      }, vg);
      el('line', {
        x1: 1515, y1: 0, x2: 800, y2: 280,
        stroke: 'rgba(214, 174, 104, 0.25)', 'stroke-width': 1.2, 'stroke-dasharray': '6 6',
      }, vg);

      // Continuous burgundy steel balustrade guarding stairwell & Antresola mezzanine (X=665..1240, Z=280)
      el('path', {
        d: 'M 665 280 L 1240 280 L 1240 255',
        fill: 'none', stroke: '#b84a5e', 'stroke-width': 4.2,
        'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: '0.95',
      }, vg);
      for (const [px, py] of [[665, 280], [775, 280], [930, 280], [1085, 280], [1240, 280]]) {
        el('circle', { cx: px, cy: py, r: 3.5, fill: '#d96b7e', stroke: '#161b24', 'stroke-width': 1 }, vg);
      }

      // PUSTKA badge positioned high in the void clear of Antresola electrical curves
      el('rect', {
        x: 1065, y: 58, width: 250, height: 60, rx: 8,
        fill: 'rgba(15, 20, 28, 0.86)', stroke: 'rgba(214, 174, 104, 0.65)', 'stroke-width': 1.3,
      }, vg);
      const t1 = el('text', {
        x: 1190, y: 80, fill: '#f3d192', 'font-size': '15.5', 'font-weight': '700',
        'letter-spacing': '0.1em', 'text-anchor': 'middle',
      }, vg);
      t1.textContent = 'PUSTKA · 575 cm';
      const t2 = el('text', {
        x: 1190, y: 102, fill: '#b8c5d6', 'font-size': '11', 'text-anchor': 'middle',
      }, vg);
      t2.textContent = 'Otwarcie nad Salonem i Jadalnią';
    }
  }

  function buildStaircase(parent, floor) {
    const g = el('g', { id: 'layer-staircase' }, parent);
    const x0 = STAIRCASE.x0 * M;       // 555
    const x1 = STAIRCASE.x1 * M;       // 775
    const midX = STAIRCASE.midX * M;   // 665
    const z0 = STAIRCASE.z0 * M;       // 0
    const z1 = STAIRCASE.z1 * M;       // 280
    const turnZ = STAIRCASE.turnZ * M; // 118
    const tread = STAIRCASE.treadD * M;// 27

    el('rect', {
      x: x0, y: z0, width: x1 - x0, height: z1 - z0,
      fill: '#232c38', stroke: 'none',
    }, g);
    // Stair perimeter (North, West, South; East side X=775 has stepped under-stair wall on Parter + burgundy balustrade)
    el('path', {
      d: `M ${x1} ${z0} L ${x0} ${z0} L ${x0} ${z1} L ${x1} ${z1}`,
      fill: 'none', stroke: '#93a8c1', 'stroke-width': 1.8,
    }, g);
    // Thin stepped under-stair wall poche along X=763..775, Z=0..253 on Parter so P_SKT_08 anchors cleanly to wall
    if (floor === 'parter') {
      el('rect', {
        x: 763, y: 0, width: 12, height: 253,
        fill: '#37465b', stroke: '#9ab0c9', 'stroke-width': 1.1,
      }, g);
    }
    // Crisp burgundy balustrade railing line along open East stair edge (X=775, Z=0..280)
    el('line', {
      x1: x1, y1: z0, x2: x1, y2: z1,
      stroke: '#b84a5e', 'stroke-width': 4.0, 'stroke-linecap': 'round',
    }, g);
    for (const py of [0, 95, 190, 280]) {
      el('circle', { cx: x1, cy: py, r: 3.3, fill: '#d96b7e', stroke: '#161b24', 'stroke-width': 1 }, g);
    }

    // Right flight (x = 665..775, z = 118..280): 6 straight treads
    for (let i = 0; i <= 6; i++) {
      const z = z1 - i * tread;
      el('line', {
        x1: midX, y1: z, x2: x1, y2: z,
        stroke: '#94a9c2', 'stroke-width': 1.2,
      }, g);
    }

    // Left flight (x = 555..665, z = 118..280): 6 straight treads
    for (let i = 0; i <= 6; i++) {
      const z = z1 - i * tread;
      el('line', {
        x1: x0, y1: z, x2: midX, y2: z,
        stroke: floor === 'parter' && i < 3 ? 'rgba(148,169,194,0.4)' : '#94a9c2',
        'stroke-width': 1.2,
        ...(floor === 'parter' && i < 3 ? { 'stroke-dasharray': '4 4' } : {}),
      }, g);
    }

    // Winder fan radiating from central spine newel (midX, turnZ)
    const fanTargets = [
      [x1, turnZ], [x1, 48], [726, z0], [midX, z0], [604, z0], [x0, 48], [x0, turnZ],
    ];
    for (const [tx, ty] of fanTargets) {
      el('line', {
        x1: midX, y1: turnZ, x2: tx, y2: ty,
        stroke: '#94a9c2', 'stroke-width': 1.15,
      }, g);
    }

    // Central spine wall/stringer
    el('rect', {
      x: midX - 5, y: turnZ, width: 10, height: z1 - turnZ,
      fill: '#37465b', stroke: '#a9bdd4', 'stroke-width': 1.2,
    }, g);

    // Cut break line on Parter
    if (floor === 'parter') {
      el('line', {
        x1: x0 - 4, y1: 215, x2: midX + 4, y2: 185,
        stroke: '#e2c48d', 'stroke-width': 1.6,
      }, g);
    }

    // Walking line & directional arrow
    el('path', {
      d: 'M 720 272 L 720 118 Q 720 52 665 52 Q 610 52 610 118 L 610 268',
      fill: 'none', stroke: '#e2c48d', 'stroke-width': 1.8,
      'marker-end': 'url(#arrow-stair)',
    }, g);
    el('circle', { cx: 720, cy: 272, r: 4.5, fill: '#e2c48d' }, g);

    // Stair spec label
    el('rect', {
      x: 590, y: 128, width: 150, height: 22, rx: 4,
      fill: 'rgba(15,20,28,0.85)', stroke: 'rgba(226,196,141,0.45)', 'stroke-width': 1,
      'pointer-events': 'none',
    }, g);
    const lbl = el('text', {
      x: midX, y: 140, fill: '#f0d8a8', 'font-size': '10.5',
      'font-family': 'Consolas, monospace', 'font-weight': '600',
      'text-anchor': 'middle', 'dominant-baseline': 'middle',
      'pointer-events': 'none',
    }, g);
    lbl.textContent = '18×17.5 / 27';
  }

  function buildExteriorOpenings(parent, floor, showSwings) {
    const g = el('g', { id: 'layer-openings' }, parent);
    const W = HOUSE.W * M;
    const D = HOUSE.D * M;
    const EW = HOUSE.EXT_WALL * M;
    const openings = EXTERIOR_OPENINGS[floor] || [];

    for (const op of openings) {
      const a0 = op.a0 * M;
      const a1 = op.a1 * M;
      const span = a1 - a0;
      const isHoriz = op.wall === 'N' || op.wall === 'S';

      let rx, ry, rw, rh;
      if (op.wall === 'N') { rx = a0; ry = -EW; rw = span; rh = EW; }
      else if (op.wall === 'S') { rx = a0; ry = D; rw = span; rh = EW; }
      else if (op.wall === 'W') { rx = -EW; ry = a0; rw = EW; rh = span; }
      else { rx = W; ry = a0; rw = EW; rh = span; }

      el('rect', { x: rx, y: ry, width: rw, height: rh, fill: '#151c26' }, g);

      const glassColor = op.kind === 'entry-door' ? '#d4a373' : '#7cc4f5';
      if (isHoriz) {
        el('line', { x1: rx, y1: ry, x2: rx, y2: ry + rh, stroke: '#9db3cc', 'stroke-width': 2 }, g);
        el('line', { x1: rx + rw, y1: ry, x2: rx + rw, y2: ry + rh, stroke: '#9db3cc', 'stroke-width': 2 }, g);
        el('line', { x1: rx, y1: ry + 5, x2: rx + rw, y2: ry + 5, stroke: '#5f748d', 'stroke-width': 1 }, g);
        el('line', { x1: rx, y1: ry + rh - 5, x2: rx + rw, y2: ry + rh - 5, stroke: '#5f748d', 'stroke-width': 1 }, g);
        const cy = ry + rh / 2;
        if (op.kind === 'entry-door') {
          // West glass sidelight (555..643) + mullion (643..647) + East solid oak door leaf (647..744)
          el('line', { x1: rx + 3, y1: cy - 3.5, x2: 643, y2: cy - 3.5, stroke: '#7cc4f5', 'stroke-width': 2 }, g);
          el('line', { x1: rx + 3, y1: cy + 3.5, x2: 643, y2: cy + 3.5, stroke: '#7cc4f5', 'stroke-width': 2 }, g);
          el('rect', { x: 643, y: ry + 4, width: 4, height: rh - 8, fill: '#9db3cc' }, g);
          el('line', { x1: 647, y1: cy - 3.5, x2: 744, y2: cy - 3.5, stroke: '#d4a373', 'stroke-width': 2.6 }, g);
          el('line', { x1: 647, y1: cy + 3.5, x2: 744, y2: cy + 3.5, stroke: '#d4a373', 'stroke-width': 2.6 }, g);
        } else {
          el('line', { x1: rx + 3, y1: cy - 3.5, x2: rx + rw - 3, y2: cy - 3.5, stroke: glassColor, 'stroke-width': 2 }, g);
          el('line', { x1: rx + 3, y1: cy + 3.5, x2: rx + rw - 3, y2: cy + 3.5, stroke: glassColor, 'stroke-width': 2 }, g);
        }
      } else {
        el('line', { x1: rx, y1: ry, x2: rx + rw, y2: ry, stroke: '#9db3cc', 'stroke-width': 2 }, g);
        el('line', { x1: rx, y1: ry + rh, x2: rx + rw, y2: ry + rh, stroke: '#9db3cc', 'stroke-width': 2 }, g);
        el('line', { x1: rx + 5, y1: ry, x2: rx + 5, y2: ry + rh, stroke: '#5f748d', 'stroke-width': 1 }, g);
        el('line', { x1: rx + rw - 5, y1: ry, x2: rx + rw - 5, y2: ry + rh, stroke: '#5f748d', 'stroke-width': 1 }, g);
        const cx = rx + rw / 2;
        if (op.kind === 'hst-slider') {
          el('line', { x1: cx - 5, y1: ry + 3, x2: cx - 5, y2: ry + rh * 0.54, stroke: '#7cc4f5', 'stroke-width': 3 }, g);
          el('line', { x1: cx + 5, y1: ry + rh * 0.46, x2: cx + 5, y2: ry + rh - 3, stroke: '#7cc4f5', 'stroke-width': 3 }, g);
        } else {
          el('line', { x1: cx - 3.5, y1: ry + 3, x2: cx - 3.5, y2: ry + rh - 3, stroke: glassColor, 'stroke-width': 2 }, g);
          el('line', { x1: cx + 3.5, y1: ry + 3, x2: cx + 3.5, y2: ry + rh - 3, stroke: glassColor, 'stroke-width': 2 }, g);
        }
      }

      if (showSwings) {
        if (op.kind === 'entry-door') {
          // East-hinged solid oak door leaf (647..744) swinging OUTWARD South under the carport (per architect plans)
          drawSwingArc(g, { hx: 744, hy: D, r: 95, startDeg: 90, endDeg: 180, stroke: '#e2b678' });
        } else if (op.kind === 'door-double') {
          // Outward-swinging balcony double doors (ext_p_n1 Warsztat -> North garden, hinged on exterior reveal -22)
          const half = span / 2;
          const isMuted = op.id !== 'ext_p_n1';
          drawSwingArc(g, { hx: a0, hy: -22, r: half, startDeg: 0, endDeg: -90, muted: isMuted });
          drawSwingArc(g, { hx: a1, hy: -22, r: half, startDeg: 180, endDeg: 270, muted: isMuted });
        } else if (op.kind === 'door' && op.wall === 'W') {
          // Outward-swinging utility door (ext_p_w3 Kotłownia -> West exterior, hinged on exterior reveal -22)
          drawSwingArc(g, { hx: -22, hy: a0, r: span, startDeg: 90, endDeg: 180, muted: false });
        } else if (op.kind === 'hst-slider') {
          drawSlideDoor(g, { x0: W - 14, y0: a0 + 25, x1: W - 14, y1: a0 + span * 0.52, stroke: '#7cc4f5' });
        }
      }
    }
  }

  function buildFurniture(parent, floor) {
    const g = el('g', {
      id: 'layer-furniture',
      fill: 'rgba(148, 163, 184, 0.08)',
      stroke: 'rgba(176, 194, 214, 0.42)',
      'stroke-width': 1.2,
      'pointer-events': 'none',
    }, parent);

    if (floor === 'parter') {
      // KUCHNIA — Tall West wall (X=949..1019, Z=535..815):
      // North 12 cm masonry stub (Z=535..547) | LODÓWKA 100 cm (Z=547..647) | Hawa 98 cm (10+78+10: Z=657..735 clear) | PIEKARNIK 60 cm (Z=745..805) | Blenda 10 cm (Z=805..815)
      el('rect', { x: 949, y: 535, width: 70, height: 12, fill: '#232e3e', stroke: '#7c92ac', 'stroke-width': 1.5 }, g);
      el('rect', { x: 949, y: 547, width: 70, height: 100, fill: 'rgba(124, 196, 245, 0.09)', stroke: 'rgba(176, 194, 214, 0.5)' }, g);
      const tLod = el('text', {
        x: 1004, y: 597, fill: '#b8d4ea', 'font-size': '9.5', 'font-family': 'Consolas, monospace',
        'font-weight': '600', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        transform: 'rotate(-90 1004 597)', stroke: 'none',
      }, g);
      tLod.textContent = 'LODÓWKA';

      el('rect', { x: 949, y: 647, width: 70, height: 10, fill: 'rgba(148,163,184,0.06)' }, g);
      el('rect', { x: 949, y: 735, width: 70, height: 10, fill: 'rgba(148,163,184,0.06)' }, g);
      el('rect', { x: 949, y: 745, width: 70, height: 60, fill: 'rgba(242, 184, 87, 0.09)', stroke: 'rgba(176, 194, 214, 0.5)' }, g);
      const tPiek = el('text', {
        x: 1004, y: 775, fill: '#ebd2a4', 'font-size': '9', 'font-family': 'Consolas, monospace',
        'font-weight': '600', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        transform: 'rotate(-90 1004 775)', stroke: 'none',
      }, g);
      tPiek.textContent = 'PIEKARNIK';
      el('rect', { x: 949, y: 805, width: 70, height: 10, fill: 'rgba(148,163,184,0.06)' }, g);

      // KUCHNIA — South run (X=1129..1515, Z=755..815) cleanly East of South window (X=1019..1129)
      el('rect', { x: 1129, y: 755, width: 386, height: 60 }, g);
      // Sink at real blueprint position X=1175..1245
      el('rect', { x: 1175, y: 762, width: 70, height: 46, rx: 4, fill: 'rgba(124,196,245,0.10)' }, g);
      el('circle', { cx: 1210, cy: 785, r: 4 }, g);
      el('line', { x1: 1210, y1: 812, x2: 1210, y2: 800, stroke: '#94a3b8', 'stroke-width': 1.5 }, g);
      // Dishwasher (ZMYW.) at X=1247..1307
      el('rect', { x: 1247, y: 757, width: 60, height: 56, 'stroke-dasharray': '4 3', fill: 'rgba(148,163,184,0.06)' }, g);
      const tDw = el('text', {
        x: 1277, y: 771, fill: '#9db3cc', 'font-size': '8.5', 'font-family': 'Consolas, monospace',
        'font-weight': '600', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tDw.textContent = 'ZMYW.';
      // Induction cooktop at X=1387..1467
      el('rect', { x: 1387, y: 760, width: 80, height: 50, rx: 3, fill: 'rgba(30,38,48,0.45)' }, g);
      for (const [cx, cy] of [[1407, 774], [1447, 774], [1407, 796], [1447, 796]]) {
        el('circle', { cx, cy, r: 8, fill: 'none' }, g);
      }

      // Kitchen Island exact 282×110 cm (X=1126..1408, Z=535..645) + 3 bar stools along North side
      el('rect', { x: 1126, y: 535, width: 282, height: 110, rx: 18, fill: 'rgba(109, 138, 103, 0.14)', stroke: 'rgba(165, 196, 158, 0.55)' }, g);
      for (const sx of [1185, 1267, 1349]) {
        el('circle', { cx: sx, cy: 515, r: 16 }, g);
      }

      // SALON & JADALNIA
      // Dining table exact 90×200 cm along Z (X=943..1033, Z=116..316) + 6 chairs (2W + 2E + 1N + 1S)
      el('rect', { x: 943, y: 116, width: 90, height: 200, rx: 8, fill: 'rgba(192, 158, 114, 0.12)' }, g);
      for (const cy of [168, 264]) {
        el('rect', { x: 919, y: cy - 18, width: 18, height: 36, rx: 4 }, g);
        el('rect', { x: 1039, y: cy - 18, width: 18, height: 36, rx: 4 }, g);
      }
      el('rect', { x: 970, y: 92, width: 36, height: 18, rx: 4 }, g);
      el('rect', { x: 970, y: 322, width: 36, height: 18, rx: 4 }, g);
      // HOL — Carved dark oak sideboard on South wall (200 cm: X=778..978, Z=494..534) & angled 45° undulating burgundy corner console (RZUTY Sheet 03)
      el('rect', { x: 778, y: 494, width: 200, height: 40, rx: 3, fill: 'rgba(148, 118, 88, 0.18)', stroke: 'rgba(186, 156, 124, 0.52)' }, g);
      el('rect', {
        x: -52.5, y: -22.5, width: 105, height: 45, rx: 18,
        transform: 'translate(604 329) rotate(-45)',
        fill: 'rgba(138, 42, 58, 0.24)', stroke: 'rgba(204, 118, 132, 0.65)',
      }, g);
      // TV console on North wall
      el('rect', { x: 1118, y: 2, width: 297, height: 42, rx: 2 }, g);
      el('line', { x1: 1210, y1: 10, x2: 1375, y2: 10, stroke: '#94a3b8', 'stroke-width': 3 }, g);
      // Shifted Burgundy L-Sofa clear of East HST balcony (X=1180..1435, Z=145..385)
      el('path', {
        d: 'M 1180 280 L 1340 280 L 1340 145 L 1435 145 L 1435 385 L 1180 385 Z',
        fill: 'rgba(165, 86, 102, 0.18)',
        stroke: 'rgba(204, 146, 156, 0.52)',
      }, g);
      el('line', { x1: 1180, y1: 361, x2: 1435, y2: 361 }, g); // South backrest
      el('line', { x1: 1204, y1: 280, x2: 1204, y2: 361 }, g); // West armrest
      el('line', { x1: 1272, y1: 280, x2: 1272, y2: 361, opacity: '0.55' }, g); // Seat seam
      el('line', { x1: 1340, y1: 280, x2: 1340, y2: 361, opacity: '0.55' }, g); // Chaise seam
      el('line', { x1: 1415, y1: 215, x2: 1415, y2: 385, opacity: '0.55' }, g); // East chaise arm/bolster
      // Table4U Bruno 120×60 oval coffee table closer to Burgundy sofa at (1255, 198)
      el('rect', { x: 1195, y: 168, width: 120, height: 60, rx: 30, fill: 'rgba(161, 106, 62, 0.22)', stroke: 'rgba(196, 142, 92, 0.65)' }, g);
      // NE Salon Kids' Play Corner ("Kącik Zabaw"): round braided rug + cute play table + 2 flower stools + toy crate
      el('circle', { cx: 1454, cy: 96, r: 57, fill: 'rgba(154, 169, 147, 0.14)', stroke: 'rgba(154, 169, 147, 0.45)', 'stroke-dasharray': '4 3' }, g);
      el('rect', { x: 1428, y: 57, width: 44, height: 62, rx: 10, fill: 'rgba(240, 236, 227, 0.25)', stroke: 'rgba(192, 158, 114, 0.65)' }, g);
      el('circle', { cx: 1490, cy: 78, r: 12, fill: 'rgba(192, 158, 114, 0.28)', stroke: 'rgba(192, 158, 114, 0.65)' }, g);
      el('circle', { cx: 1412, cy: 96, r: 12, fill: 'rgba(192, 158, 114, 0.28)', stroke: 'rgba(192, 158, 114, 0.65)' }, g);
      const kcLbl = el('text', {
        x: 1454, y: 36, 'text-anchor': 'middle', fill: 'rgba(166, 206, 156, 0.88)',
        'font-size': 11, 'font-weight': 600, 'letter-spacing': '0.3px',
      }, g);
      kcLbl.textContent = 'Kącik Zabaw';
      // Olive armchair on WEST side (1124, 198)
      const armG = el('g', { transform: 'translate(1124, 198) rotate(24)' }, g);
      el('rect', {
        x: -36, y: -34, width: 72, height: 68, rx: 14,
        fill: 'rgba(109, 138, 103, 0.22)', stroke: 'rgba(154, 189, 146, 0.58)',
      }, armG);
      el('path', { d: 'M -24 -22 Q -28 0 -24 22', fill: 'none', stroke: 'rgba(154, 189, 146, 0.55)', 'stroke-width': 1.4 }, armG);

      // WARSZTAT I OGRÓD + WĘZEŁ SIECIOWY RACK 12U (1:1 synced with workshopRoom.js)
      // 1) Skrócony stół warsztatowy DIY 170×55 (X=74..244, Z=2..57) + imadło (226, 52) + Regał Grow-Light NW (X=4..69, Z=2..46) + Regał w oknie (X=4..44, Z=70..150)
      el('rect', { x: 4, y: 2, width: 65, height: 44, rx: 3, fill: 'rgba(116, 168, 112, 0.22)', stroke: 'rgba(134, 239, 172, 0.68)', 'stroke-width': 1.3 }, g);
      const tRozsNW = el('text', {
        x: 36.5, y: 24, fill: '#bbf7d0', 'font-size': '7.6', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tRozsNW.textContent = 'ROZSADA';
      el('rect', { x: 4, y: 70, width: 40, height: 80, rx: 3, fill: 'rgba(116, 168, 112, 0.22)', stroke: 'rgba(134, 239, 172, 0.68)', 'stroke-width': 1.3 }, g);
      const tRozsW = el('text', {
        x: 24, y: 110, fill: '#bbf7d0', 'font-size': '7.6', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle', transform: 'rotate(-90 24 110)', stroke: 'none',
      }, g);
      tRozsW.textContent = 'ROZSADA';
      el('rect', { x: 74, y: 2, width: 170, height: 55, rx: 3, fill: 'rgba(181, 152, 112, 0.14)', stroke: 'rgba(196, 168, 128, 0.52)' }, g);
      el('rect', { x: 218, y: 45, width: 16, height: 14, rx: 2, fill: 'rgba(100, 116, 139, 0.45)', stroke: '#94a3b8' }, g); // Bench vise
      // 2) Strefa ogrodnicza: Regał BROR 65 cm (X=4..69) + Blat do przesadzania 104 cm (X=70..174) + Zlew z ociekaczem na lewym skraju (X=174..230 + 10 cm margines)
      el('rect', { x: 4, y: 174, width: 65, height: 44, rx: 3, fill: 'rgba(116, 168, 112, 0.22)', stroke: 'rgba(134, 239, 172, 0.68)', 'stroke-width': 1.3 }, g);
      const tRozs = el('text', {
        x: 36.5, y: 196, fill: '#bbf7d0', 'font-size': '8.0', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'letter-spacing': '0.04em', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        stroke: 'none',
      }, g);
      tRozs.textContent = 'ROZSADA';
      el('rect', { x: 70, y: 156.5, width: 170, height: 63.5, rx: 3, fill: 'rgba(109, 138, 103, 0.14)', stroke: 'rgba(154, 189, 146, 0.55)' }, g);
      // Potting tray on 104 cm countertop right beside seedling racks (X=76..116, Z=168..204)
      el('rect', { x: 76, y: 168, width: 40, height: 36, rx: 3, fill: 'rgba(181, 152, 112, 0.22)', stroke: 'rgba(196, 168, 128, 0.58)' }, g);
      // IKEA LÅNGUDDEN sink 56×53 at East end X=174..230, Z=163..216 (center 202, 189) + OMNIRES Y tap
      el('rect', { x: 174, y: 163, width: 56, height: 53, rx: 5, fill: 'rgba(124, 196, 245, 0.12)', stroke: 'rgba(124, 196, 245, 0.58)' }, g);
      el('circle', { cx: 202, cy: 189, r: 4, fill: 'none', stroke: '#7cc4f5' }, g);
      el('line', { x1: 202, y1: 217, x2: 202, y2: 203, stroke: '#94a3b8', 'stroke-width': 1.6 }, g);
      // 3) 12U Network RACK inside Schowek pod schodami on East spine wall facing West toward open portal (X=608..653, Z=187..247, Y=125..189.5 — 1:1 synced with #164!)
      el('rect', {
        x: 608, y: 187, width: 45, height: 60, rx: 3,
        fill: 'rgba(56, 189, 248, 0.22)', stroke: '#38bdf8', 'stroke-width': 1.6,
      }, g);
      el('line', { x1: 608, y1: 191, x2: 608, y2: 243, stroke: '#bae6fd', 'stroke-width': 2.4 }, g); // Glass front door facing West (-X)
      const tRack = el('text', {
        x: 630.5, y: 217, fill: '#bae6fd', 'font-size': '8.4', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        transform: 'rotate(-90 630.5 217)', stroke: 'none',
      }, g);
      tRack.textContent = 'RACK 12U';
      // 3B) Wózek dziecięcy Joolz (90×60×105 cm) zaparkowany na wprost w otwartej wnęce pod schodami pod szafą RACK 12U (X=557..647, Z=187..247)
      el('rect', {
        x: 557, y: 187, width: 90, height: 60, rx: 10,
        fill: 'rgba(116, 168, 112, 0.16)', stroke: 'rgba(134, 239, 172, 0.65)', 'stroke-width': 1.3, 'stroke-dasharray': '4 2',
      }, g);
      const tJoolz = el('text', {
        x: 583, y: 217, fill: '#bbf7d0', 'font-size': '7.6', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        transform: 'rotate(-90 583 217)', stroke: 'none',
      }, g);
      tJoolz.textContent = 'JOOLZ';
      // 4) NE Bike Gear Wall (X=494..530, Z=8..162, Steadyrack + spare wheel)
      el('rect', { x: 494, y: 8, width: 36, height: 154, rx: 3, fill: 'rgba(181, 152, 112, 0.14)', stroke: 'rgba(196, 168, 128, 0.48)' }, g);
      el('line', { x1: 512, y1: 24, x2: 512, y2: 78, stroke: '#94a3b8', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
      el('line', { x1: 512, y1: 96, x2: 512, y2: 148, stroke: '#94a3b8', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
      // 5) SE Folding Bike Repair Stand + Gravel Bike (X=364..522, Z=270..320)
      el('rect', {
        x: 364, y: 274, width: 158, height: 44, rx: 6,
        fill: 'rgba(148, 163, 184, 0.08)', stroke: 'rgba(148, 163, 184, 0.45)', 'stroke-dasharray': '5 3',
      }, g);
      el('line', { x1: 378, y1: 296, x2: 508, y2: 296, stroke: '#94a3b8', 'stroke-width': 2.0 }, g);
      el('circle', { cx: 392, cy: 296, r: 10, fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.2 }, g);
      el('circle', { cx: 494, cy: 296, r: 10, fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.2 }, g);
      // 6) Overhead Wall-Mounted Pull-Up Bar (Marbo Sport MH-D202, H=222 cm on load-bearing East wall X=530 above portal, X=480..530, Z=167..277)
      el('rect', {
        x: 480, y: 167, width: 50, height: 110, rx: 3,
        fill: 'rgba(226, 196, 141, 0.06)', stroke: 'rgba(226, 196, 141, 0.45)', 'stroke-width': 1.0, 'stroke-dasharray': '4 3',
      }, g);
      el('line', { x1: 530, y1: 182, x2: 480, y2: 182, stroke: '#cbd5e1', 'stroke-width': 1.4, 'stroke-dasharray': '4 2' }, g);
      el('line', { x1: 530, y1: 262, x2: 480, y2: 262, stroke: '#cbd5e1', 'stroke-width': 1.4, 'stroke-dasharray': '4 2' }, g);
      el('line', { x1: 480, y1: 167, x2: 480, y2: 277, stroke: '#e2c48d', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-dasharray': '6 3' }, g);
      el('line', { x1: 470, y1: 198, x2: 480, y2: 198, stroke: '#e2c48d', 'stroke-width': 1.6 }, g);
      el('line', { x1: 470, y1: 246, x2: 480, y2: 246, stroke: '#e2c48d', 'stroke-width': 1.6 }, g);
      const tPullup = el('text', {
        x: 506, y: 222, fill: '#f0d8a8', 'font-size': '8.5', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'letter-spacing': '0.06em', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        transform: 'rotate(-90 506 222)', stroke: 'none',
      }, g);
      tPullup.textContent = 'DRĄŻEK';

      // GOŚCINNY / CRAFTROOM Z WŁÓCZKĄ (p_oos_wm, X=0..230, Z=232..588 — 1:1 synced with guestCraftRoom.js #100)
      // Wool flatweave rug 130×180 (X=36..166, Z=328..508)
      el('rect', { x: 36, y: 328, width: 130, height: 180, rx: 4, fill: 'rgba(181, 152, 112, 0.05)', stroke: 'rgba(181, 152, 112, 0.24)', 'stroke-dasharray': '5 4' }, g);
      // IKEA HEMNES unfolded 160×200 guest bed dashed contour (X=10..219, Z=321..400 — 14 cm clear of door Z=414!)
      el('rect', { x: 10, y: 321, width: 209, height: 79, rx: 4, fill: 'none', stroke: 'rgba(165, 196, 158, 0.42)', 'stroke-dasharray': '5 4' }, g);
      // IKEA HEMNES folded daybed-sofa 209×89 (X=10..219, Z=232..321) + cushions
      el('rect', { x: 10, y: 232, width: 209, height: 89, rx: 5, fill: 'rgba(165, 86, 102, 0.14)', stroke: 'rgba(204, 146, 156, 0.52)' }, g);
      el('line', { x1: 10, y1: 256, x2: 219, y2: 256 }, g); // North backrest
      // Overhead IKEA EKET yarn wall projection (X=27..202, Z=232..257)
      el('rect', { x: 27, y: 232, width: 175, height: 25, fill: 'none', stroke: 'rgba(218, 188, 146, 0.48)', 'stroke-dasharray': '3 3' }, g);
      // Wicker yarn basket (28, 339) + knitting floor lamp (24, 364)
      el('circle', { cx: 28, cy: 339, r: 14, fill: 'rgba(192, 158, 114, 0.16)', stroke: 'rgba(214, 178, 130, 0.55)' }, g);
      el('circle', { cx: 24, cy: 364, r: 7, fill: 'rgba(242, 184, 87, 0.22)', stroke: '#e2c48d' }, g);
      // IKEA LAGKAPTEN / ALEX craft desk 120×60 (X=4..124, Z=528..588) + chair (52, 504)
      el('rect', { x: 4, y: 528, width: 120, height: 60, rx: 3, fill: 'rgba(181, 152, 112, 0.16)', stroke: 'rgba(204, 174, 134, 0.55)' }, g);
      el('rect', { x: 88, y: 528, width: 36, height: 60, fill: 'rgba(148, 163, 184, 0.10)' }, g); // ALEX 5-drawer unit
      el('circle', { cx: 52, cy: 504, r: 19, fill: 'rgba(138, 149, 126, 0.18)', stroke: 'rgba(164, 178, 150, 0.52)' }, g);
      // IKEA PAX / GRIMO wardrobe 100×58 (X=128..228, Z=530..588)
      el('rect', { x: 128, y: 530, width: 100, height: 58, rx: 2, fill: 'rgba(138, 149, 126, 0.16)', stroke: 'rgba(164, 178, 150, 0.56)' }, g);
      el('line', { x1: 128, y1: 530, x2: 228, y2: 588, opacity: '0.28' }, g);
      el('line', { x1: 228, y1: 530, x2: 128, y2: 588, opacity: '0.28' }, g);

      // KOTŁOWNIA (p_oos_sw, X=0..230, Z=600..815 — 1:1 synced with 01.pdf, Viessmann gas boiler + DHW 150L + HP reserve #138)
      // 2-flue masonry chimney/pipe shaft in NW corner (X=0..36, Z=612..675)
      el('rect', { x: 0, y: 612, width: 36, height: 63, fill: '#37465b', stroke: '#9ab0c9', 'stroke-width': 1.4 }, g);
      el('circle', { cx: 18, cy: 630, r: 9.5, fill: '#151c26', stroke: '#9ab0c9', 'stroke-width': 1.1 }, g);
      el('circle', { cx: 18, cy: 656, r: 9.5, fill: '#151c26', stroke: '#9ab0c9', 'stroke-width': 1.1 }, g);
      // Viessmann Vitocell 100-W CUGB 150 L DHW tank floor-standing (X=43..101, Z=604..664)
      el('rect', { x: 43, y: 604, width: 58, height: 60, rx: 4, fill: 'rgba(124, 196, 245, 0.13)', stroke: 'rgba(124, 196, 245, 0.56)' }, g);
      el('circle', { cx: 72, cy: 634, r: 21, fill: 'none', stroke: 'rgba(124, 196, 245, 0.48)' }, g);
      // Viessmann Vitodens 100-W 19 kW wall-mounted condensing gas boiler above tank (X=52..92, Z=602..638)
      el('rect', { x: 52, y: 602, width: 40, height: 36, rx: 3, fill: 'rgba(250, 204, 21, 0.12)', stroke: '#facc15', 'stroke-width': 1.2, 'stroke-dasharray': '4 2' }, g);
      // Concentric Ø60/100 flue pipe into NW chimney (X=36..52, Z=618)
      el('line', { x1: 36, y1: 618, x2: 52, y2: 618, stroke: '#cbd5e1', 'stroke-width': 3.2 }, g);
      // Yellow GAZ g40 gas entry through West exterior wall (Z=606) + shut-off valve at (44, 606) + wall badge
      el('line', { x1: -64, y1: 606, x2: 52, y2: 606, stroke: '#facc15', 'stroke-width': 2.0, 'stroke-dasharray': '5 3' }, g);
      el('polygon', { points: '44,602 48,606 44,610 40,606', fill: '#facc15', stroke: '#151c26', 'stroke-width': 0.8 }, g);
      el('rect', { x: -44, y: 584, width: 43, height: 15, rx: 3, fill: 'rgba(21, 28, 38, 0.92)', stroke: '#facc15', 'stroke-width': 1.0 }, g);
      const tGas = el('text', {
        x: -22.5, y: 591.5, fill: '#fde047', 'font-size': '8.2', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tGas.textContent = 'GAZ g40';
      // Sealed Ø110 future Heat Pump hydraulic sleeve in SW exterior wall (X=44, Z=811..819)
      el('rect', { x: 39, y: 811, width: 10, height: 8, rx: 1, fill: 'rgba(56, 189, 248, 0.25)', stroke: '#38bdf8', 'stroke-width': 1.0, 'stroke-dasharray': '2 2' }, g);
      // Viessmann Aquahome 20-N Water Softener (X=108..152, Z=604..656)
      el('rect', { x: 108, y: 604, width: 44, height: 52, rx: 4, fill: 'rgba(148, 163, 184, 0.12)', stroke: 'rgba(176, 194, 214, 0.52)' }, g);
      // Zehnder ComfoAir Q350 Recuperator (overhead NE X=144..222, Z=602..659) over UFH manifold (158..222)
      el('rect', { x: 144, y: 602, width: 78, height: 57, rx: 3, fill: 'rgba(134, 239, 172, 0.10)', stroke: 'rgba(134, 239, 172, 0.50)', 'stroke-dasharray': '4 3' }, g);
      // Huawei PV Inverter (X=213..230, Z=700..752) + Hager Golf RG Electrical Board (X=220..230, Z=758..804)
      el('rect', { x: 213, y: 700, width: 17, height: 52, rx: 2, fill: 'rgba(251, 191, 36, 0.16)', stroke: 'rgba(251, 191, 36, 0.58)' }, g);
      el('rect', { x: 220, y: 758, width: 10, height: 46, rx: 1, fill: 'rgba(248, 113, 113, 0.18)', stroke: 'rgba(248, 113, 113, 0.62)' }, g);
      // IKEA BROR technical rack 65×40 (X=64..129, Z=774..814)
      el('rect', { x: 64, y: 774, width: 65, height: 40, rx: 2, fill: 'rgba(148, 163, 184, 0.12)' }, g);
      // Floor drain (115, 708)
      el('rect', { x: 109, y: 702, width: 12, height: 12, rx: 2, fill: 'none', stroke: 'rgba(124, 196, 245, 0.48)' }, g);

      // CORRIDOR CLOSET (X=369..530, Z=335..395) cleanly East of NW Guest Room door (X=252..342)
      el('rect', { x: 369, y: 335, width: 161, height: 60, fill: 'rgba(148,163,184,0.10)' }, g);
      el('line', { x1: 369, y1: 335, x2: 530, y2: 395, opacity: '0.32' }, g);
      el('line', { x1: 530, y1: 335, x2: 369, y2: 395, opacity: '0.32' }, g);

      // WIATROŁAP — 40 cm recessed bench niche (X=515..555, Z=740..815) recessed into Garderoba Parter, flush with West wall X=555
      el('rect', { x: 515, y: 740, width: 40, height: 75, fill: '#2a2422', stroke: 'none' }, g);
      el('rect', { x: 515, y: 740, width: 40, height: 75, rx: 2, fill: 'rgba(181, 152, 112, 0.20)', stroke: 'rgba(204, 174, 134, 0.62)' }, g);
      el('line', { x1: 523, y1: 744, x2: 523, y2: 811, opacity: '0.5' }, g);
      // East wall curved-end oak console (Z=612..726, X=729..774, clear of front entry door swing) + pouf
      el('rect', { x: 729, y: 612, width: 45, height: 114, rx: 14, fill: 'rgba(181, 152, 112, 0.12)' }, g);
      el('circle', { cx: 744, cy: 669, r: 15, fill: 'rgba(192, 148, 108, 0.14)' }, g);

      // GARDEROBA PARTER (U-shaped cabinetry; South wing stops cleanly at X=515 behind recessed Wiatrołap bench)
      el('rect', { x: 409, y: 548, width: 58, height: 266 }, g);
      el('rect', { x: 467, y: 548, width: 76, height: 56 }, g);
      el('rect', { x: 467, y: 756, width: 48, height: 58 }, g);

      // SPIŻARNIA (STOLARKA sheets 44-45: closed North/NW tall cabinets + 50×144 cm West counter & 100×60 cm South counter)
      el('rect', { x: 787, y: 547, width: 150, height: 60, fill: 'rgba(148,163,184,0.10)' }, g);
      el('rect', { x: 787, y: 607, width: 50, height: 64, fill: 'rgba(148,163,184,0.10)' }, g);
      el('rect', { x: 787, y: 671, width: 50, height: 144, fill: 'rgba(181, 152, 112, 0.10)' }, g); // West counter 50×144 cm
      el('rect', { x: 837, y: 755, width: 100, height: 60, fill: 'rgba(181, 152, 112, 0.10)' }, g); // South counter 100×60 cm

      // ŁAZIENKA PARTER — East wet wall (X=374..396): vanity Z=552..633, WC Z=633..725, curbless shower Z=725..815
      // East wet wall / Geberit installation chase (X=374..396, Z=633..815)
      el('rect', { x: 374, y: 633, width: 22, height: 182, fill: 'rgba(148,163,184,0.16)' }, g);
      // Floating vanity on East wall (Z=552..633, depth 48 cm -> X=348..396)
      el('rect', { x: 348, y: 552, width: 48, height: 81, rx: 4 }, g);
      el('ellipse', { cx: 371, cy: 592, rx: 14, ry: 21, fill: 'rgba(124,196,245,0.10)' }, g);
      // Wall-hung WC on East wet wall (Z=633..725, projecting West from X=374)
      el('rect', { x: 356, y: 662, width: 18, height: 34, rx: 2 }, g);
      el('ellipse', { cx: 342, cy: 679, rx: 22, ry: 15, fill: 'rgba(226,232,240,0.08)' }, g);
      // Curbless shower (X=242..374, Z=725..815) + fluted glass screen along Z=725
      el('rect', { x: 242, y: 725, width: 132, height: 90, fill: 'rgba(124,196,245,0.07)' }, g);
      el('line', { x1: 242, y1: 725, x2: 374, y2: 815, opacity: '0.3' }, g);
      el('line', { x1: 374, y1: 725, x2: 242, y2: 815, opacity: '0.3' }, g);
      el('circle', { cx: 308, cy: 770, r: 5 }, g);
      el('line', { x1: 304, y1: 725, x2: 374, y2: 725, stroke: '#7cc4f5', 'stroke-width': 2.2 }, g);
      el('line', { x1: 270, y1: 725, x2: 304, y2: 725, stroke: '#7cc4f5', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, g);
    } else {
      // SYPIALNIA MASTER (exact 220×219 bed, pillows, nightstands, North foot-of-bed olive console)
      el('rect', { x: 1248, y: 594, width: 220, height: 219, rx: 6, fill: 'rgba(166, 134, 140, 0.14)' }, g);
      el('rect', { x: 1264, y: 752, width: 84, height: 42, rx: 6 }, g);
      el('rect', { x: 1368, y: 752, width: 84, height: 42, rx: 6 }, g);
      el('line', { x1: 1248, y1: 722, x2: 1468, y2: 722 }, g);
      el('rect', { x: 1208, y: 764, width: 38, height: 46, rx: 3 }, g);
      el('rect', { x: 1470, y: 764, width: 38, height: 46, rx: 3 }, g);
      // Olive console on North foot-of-bed wall (X=1275..1375, Z=460..490)
      el('rect', { x: 1275, y: 460, width: 100, height: 30, rx: 3, fill: 'rgba(109, 138, 103, 0.22)', stroke: 'rgba(154, 189, 146, 0.58)' }, g);
      // Antresola East-end burgundy console (X=1218..1238, Z=302..382)
      el('rect', { x: 1218, y: 302, width: 20, height: 80, rx: 3, fill: 'rgba(138, 42, 58, 0.24)', stroke: 'rgba(204, 118, 132, 0.62)' }, g);

      // GARDEROBA MASTER (60 cm wardrobes North/West/East-North + bench, clear path to R45 open arch at X=1410..1500)
      el('rect', { x: 1252, y: 267, width: 203, height: 60 }, g);
      el('rect', { x: 1252, y: 327, width: 60, height: 120 }, g);
      el('rect', { x: 1455, y: 267, width: 60, height: 118 }, g);
      // Ukryty Sejf kl. S1 (40×37×35 cm) zakotwiony w nośnej ścianie wschodniej (X=1474..1511, Z=335..375)
      el('rect', {
        x: 1474, y: 335, width: 37, height: 40, rx: 3,
        fill: 'rgba(248, 113, 113, 0.18)', stroke: 'rgba(252, 165, 165, 0.72)', 'stroke-width': 1.2, 'stroke-dasharray': '3 2',
      }, g);
      const tSafe = el('text', {
        x: 1492.5, y: 355, fill: '#fecaca', 'font-size': '6.8', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tSafe.textContent = 'S1';
      el('rect', { x: 1360, y: 373, width: 52, height: 37, rx: 8 }, g);

      // ŁAZIENKA MASTER (REAL layout — X=812..1098, Z=610..815)
      // 1) West walk-in shower 185×94 (X=812..908, Z=632..815) + North hydro niche (Z=610..632)
      el('rect', { x: 812, y: 610, width: 96, height: 22, fill: 'rgba(148,163,184,0.16)' }, g);
      el('rect', { x: 832, y: 614, width: 56, height: 14, fill: 'rgba(242,184,87,0.10)', stroke: 'rgba(242,184,87,0.45)' }, g);
      el('rect', { x: 812, y: 632, width: 96, height: 183, fill: 'rgba(124,196,245,0.08)' }, g);
      el('line', { x1: 812, y1: 632, x2: 908, y2: 815, opacity: '0.28' }, g);
      el('line', { x1: 908, y1: 632, x2: 812, y2: 815, opacity: '0.28' }, g);
      el('rect', { x: 857, y: 672, width: 6, height: 100, rx: 2, fill: 'rgba(148,163,184,0.28)' }, g); // Linear drain
      el('circle', { cx: 850, cy: 720, r: 8, fill: 'none', opacity: '0.65' }, g); // Rainhead
      // Clear glass enclosure on East side of shower (X=908): fixed Z=740..815, hinged door Z=660..740
      el('line', { x1: 908, y1: 740, x2: 908, y2: 815, stroke: '#7cc4f5', 'stroke-width': 2.2 }, g);
      el('line', { x1: 908, y1: 660, x2: 908, y2: 740, stroke: '#7cc4f5', 'stroke-width': 1.6, 'stroke-dasharray': '5 3' }, g);

      // 2) North double vanity 190×50 (X=908..1098, Z=610..660) with rounded bullnose column (908..938)
      el('path', {
        d: 'M 908 610 L 938 610 L 938 645 A 15 15 0 0 1 908 645 Z',
        fill: 'rgba(148, 120, 92, 0.20)',
      }, g);
      el('rect', { x: 938, y: 610, width: 160, height: 50, rx: 2 }, g);
      // Two undermount basins
      el('rect', { x: 952, y: 622, width: 52, height: 32, rx: 6, fill: 'rgba(124,196,245,0.11)' }, g);
      el('circle', { cx: 978, cy: 638, r: 3.5 }, g);
      el('rect', { x: 1032, y: 622, width: 52, height: 32, rx: 6, fill: 'rgba(124,196,245,0.11)' }, g);
      el('circle', { cx: 1058, cy: 638, r: 3.5 }, g);
      // Dashed pass-through laundry chute into Pralnia (X=1062..1096, Z=598..610)
      el('rect', {
        x: 1062, y: 598, width: 34, height: 12,
        fill: 'rgba(242, 184, 87, 0.16)', stroke: '#f2b857', 'stroke-width': 1.3, 'stroke-dasharray': '3 2',
      }, g);
      el('rect', {
        x: 1064, y: 584, width: 30, height: 14,
        fill: 'rgba(242, 184, 87, 0.08)', stroke: '#f2b857', 'stroke-width': 1.0, 'stroke-dasharray': '3 2', opacity: '0.75',
      }, g);

      // 3) Low Geberit WC under South window (X=968, Z=795) + Green cabinet (X=1028..1098)
      el('rect', { x: 908, y: 795, width: 120, height: 20, fill: 'rgba(109, 138, 103, 0.18)' }, g);
      el('rect', { x: 951, y: 778, width: 34, height: 17, rx: 2 }, g);
      el('ellipse', { cx: 968, cy: 765, rx: 17, ry: 22, fill: 'rgba(226,232,240,0.08)' }, g);
      // Side green cabinet flush with Geberit (X=1028..1098, Z=795..815, depth 20 cm)
      el('rect', {
        x: 1028, y: 795, width: 70, height: 20, rx: 2,
        fill: 'rgba(109, 138, 103, 0.30)', stroke: 'rgba(143, 177, 135, 0.72)',
      }, g);

      // ŁAZIENKA DZIECI (exact 170×70 tub + East ledge + 36×68×12 cm recessed cosmetics niche in East wall + 82 cm 3-part folding screen)
      el('rect', { x: 350, y: 745, width: 170, height: 70, rx: 10, fill: 'rgba(124,196,245,0.09)' }, g);
      el('rect', { x: 360, y: 753, width: 150, height: 54, rx: 16, fill: 'none' }, g);
      el('rect', { x: 520, y: 745, width: 10, height: 70, fill: 'rgba(148,163,184,0.14)' }, g);
      // Recessed 36×68×12 cm backlit cosmetics niche carved into West half of 25 cm East wall (X=530..542, Z=772..808)
      el('rect', { x: 530, y: 772, width: 12, height: 36, fill: 'rgba(242, 184, 87, 0.24)', stroke: '#e2c48d', 'stroke-width': 1.2 }, g);
      // 82 cm 3-part folding bath screen along Z=745 anchored at EAST end (X=446..528)
      el('line', { x1: 446, y1: 745, x2: 528, y2: 745, stroke: '#7cc4f5', 'stroke-width': 2.2 }, g);
      el('circle', { cx: 506, cy: 745, r: 2, fill: '#bae6fd', stroke: 'none' }, g);
      el('circle', { cx: 483, cy: 745, r: 2, fill: '#bae6fd', stroke: 'none' }, g);

      // WYŁAZ STRYCHOWY WS 70×120 cm w stropie 2/10 Korytarz (exact 02.pdf: X=575..695, Z=308..378, clear of F1_10A light X=732!)
      el('rect', { x: 575, y: 293, width: 120, height: 70, fill: 'rgba(226, 196, 141, 0.07)', stroke: '#e2c48d', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, g);
      el('rect', { x: 579, y: 297, width: 112, height: 62, fill: 'none', stroke: 'rgba(226, 196, 141, 0.55)', 'stroke-width': 0.9, 'stroke-dasharray': '4 3' }, g);
      const tWS = el('text', {
        x: 635, y: 328, fill: '#f0d8a8', 'font-size': '9.0', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'letter-spacing': '0.08em', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tWS.textContent = 'WS 70×120 (STRYCH)';
      // West wall: North tall tower (25×45), protruding rounded vanity (45×92), South tall tower (25×45)
      el('rect', { x: 350, y: 547, width: 25, height: 45, rx: 2, fill: 'rgba(180, 174, 162, 0.16)' }, g);
      el('rect', { x: 350, y: 592, width: 45, height: 92, rx: 8 }, g);
      el('ellipse', { cx: 373, cy: 638, rx: 14, ry: 22, fill: 'rgba(124,196,245,0.09)' }, g);
      el('rect', { x: 350, y: 684, width: 25, height: 45, rx: 2, fill: 'rgba(180, 174, 162, 0.16)' }, g);
      // NE 17×17 cm plumbing shaft (X=513..530, Z=547..564) + East 15 cm Geberit chase (X=515..530, Z=564..745, flush with tub!) + urinal (Z=632) + WC (Z=700)
      el('rect', { x: 513, y: 547, width: 17, height: 17, fill: '#37465b', stroke: '#9ab0c9', 'stroke-width': 1.0 }, g);
      el('rect', { x: 515, y: 564, width: 15, height: 181, fill: 'rgba(148,163,184,0.16)' }, g);
      el('ellipse', { cx: 502, cy: 632, rx: 12, ry: 15, fill: 'rgba(226,232,240,0.08)' }, g);
      el('rect', { x: 500, y: 683, width: 15, height: 34, rx: 2 }, g);
      el('ellipse', { cx: 486, cy: 700, rx: 20, ry: 15, fill: 'rgba(226,232,240,0.08)' }, g);

      // GABINET PROGRAMISTY WFH (f_oos_ms, X=555..800, Z=417..815 — 1:1 synced with officeAndKidsRooms.js)
      // Flatweave rug (610..750, 530..730)
      el('rect', { x: 610, y: 530, width: 140, height: 200, rx: 4, fill: 'rgba(181, 152, 112, 0.05)', stroke: 'rgba(181, 152, 112, 0.24)', 'stroke-dasharray': '5 4' }, g);
      // IKEA MITTZON sit-stand desk 160×80 (X=557..637, Z=525..685) + dual monitors
      el('rect', { x: 557, y: 525, width: 80, height: 160, rx: 4, fill: 'rgba(181, 152, 112, 0.16)', stroke: 'rgba(204, 174, 134, 0.56)' }, g);
      el('path', { d: 'M 573 565 Q 567 605 573 645', fill: 'none', stroke: '#94a3b8', 'stroke-width': 2.4 }, g); // 34" curved UW monitor
      el('line', { x1: 572, y1: 652, x2: 572, y2: 676, stroke: '#94a3b8', 'stroke-width': 2.0 }, g); // 27" vertical monitor
      // Profim LightUp ergonomic chair (cx=672, cy=605)
      el('rect', { x: 644, y: 577, width: 52, height: 56, rx: 12, fill: 'rgba(109, 138, 103, 0.18)', stroke: 'rgba(154, 189, 146, 0.52)' }, g);
      // East video-call backdrop with 25×25 cm RC structural column (X=775..800, Z=535..560 per 02.pdf!):
      // North BILLY/OXBERG (769..799, 450..530), RC column (775..800, 535..560), Lameo slats (793..800, 562..682), South BILLY (769..799, 686..766)
      el('rect', { x: 769, y: 450, width: 30, height: 80, rx: 2, fill: 'rgba(181, 152, 112, 0.14)' }, g);
      el('rect', { x: 775, y: 535, width: 25, height: 25, fill: '#37465b', stroke: '#9ab0c9', 'stroke-width': 1.4 }, g);
      el('line', { x1: 775, y1: 535, x2: 800, y2: 560, stroke: '#9ab0c9', 'stroke-width': 0.9, opacity: '0.65' }, g);
      el('line', { x1: 800, y1: 535, x2: 775, y2: 560, stroke: '#9ab0c9', 'stroke-width': 0.9, opacity: '0.65' }, g);
      el('rect', { x: 793, y: 562, width: 7, height: 120, fill: 'rgba(181, 152, 112, 0.34)', stroke: 'rgba(214, 178, 130, 0.65)' }, g);
      el('rect', { x: 769, y: 686, width: 30, height: 80, rx: 2, fill: 'rgba(181, 152, 112, 0.14)' }, g);
      // SW Sleeper-Chair Reading Nook: IKEA LYCKSELE LÖVÅS folded (559..655, 712..792) + dashed unfolded guest bed 80×188 (655..747) + side table (672, 680) + SE floor lamp (774, 788)
      el('rect', { x: 655, y: 712, width: 92, height: 80, rx: 4, fill: 'none', stroke: 'rgba(165, 196, 158, 0.44)', 'stroke-dasharray': '5 4' }, g);
      el('rect', { x: 559, y: 712, width: 96, height: 80, rx: 10, fill: 'rgba(192, 168, 140, 0.16)', stroke: 'rgba(204, 182, 154, 0.54)' }, g);
      el('line', { x1: 580, y1: 712, x2: 580, y2: 792, opacity: '0.55' }, g);
      el('circle', { cx: 672, cy: 680, r: 18, fill: 'rgba(181, 152, 112, 0.12)' }, g);
      el('circle', { cx: 774, cy: 788, r: 7, fill: 'rgba(242, 184, 87, 0.22)', stroke: '#e2c48d' }, g);
      // NW Fitness Corner on load-bearing West wall (X=555): BenchK 210B wall bars (555..564, 436..503) + BenchK B2 3-segment folded mat (572..632, 439..499)
      el('rect', { x: 555, y: 436, width: 10, height: 67, rx: 2, fill: 'rgba(204, 174, 134, 0.22)', stroke: 'rgba(218, 188, 146, 0.65)' }, g);
      el('line', { x1: 560, y1: 442, x2: 560, y2: 497, stroke: 'rgba(218, 188, 146, 0.65)', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, g);
      el('rect', { x: 572, y: 439, width: 60, height: 60, rx: 4, fill: 'rgba(109, 138, 103, 0.14)', stroke: 'rgba(154, 189, 146, 0.52)', 'stroke-dasharray': '5 3' }, g);
      el('line', { x1: 592, y1: 439, x2: 592, y2: 499, opacity: '0.45' }, g);
      el('line', { x1: 612, y1: 439, x2: 612, y2: 499, opacity: '0.45' }, g);

      // POKÓJ CHŁOPCA 1 — 5 LAT (f_oos_nw, X=0..338, Z=0..393 — 1:1 synced with #208: SE PAX 100 + SW 2× TROFAST & MOSSLANDA car gallery)
      // Benuta Mia flatweave play rug (106..246, 125..320)
      el('rect', { x: 106, y: 125, width: 140, height: 195, rx: 6, fill: 'rgba(181, 152, 112, 0.05)', stroke: 'rgba(181, 152, 112, 0.24)', 'stroke-dasharray': '5 4' }, g);
      // 2× IKEA TROFAST play counter 194×44 in SW alcove (X=12..206, Z=347..391) + 3× MOSSLANDA car display shelves above
      el('rect', { x: 12, y: 347, width: 194, height: 44, rx: 3, fill: 'rgba(181, 152, 112, 0.14)', stroke: 'rgba(204, 174, 134, 0.52)' }, g);
      el('line', { x1: 109, y1: 347, x2: 109, y2: 391, opacity: '0.45' }, g);
      el('line', { x1: 16, y1: 386, x2: 202, y2: 386, stroke: 'rgba(242, 184, 87, 0.60)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, g);
      const tAutka = el('text', {
        x: 109, y: 367, fill: '#f0d8a8', 'font-size': '8.2', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'letter-spacing': '0.08em', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tAutka.textContent = 'AUTKA / TROFAST';
      // IKEA PAX / GRIMO sage wardrobe 100×60 in SE alcove behind door hinge (X=234..334, Z=331..391)
      el('rect', { x: 234, y: 331, width: 100, height: 60, rx: 2, fill: 'rgba(138, 149, 126, 0.16)', stroke: 'rgba(164, 178, 150, 0.56)' }, g);
      el('line', { x1: 234, y1: 331, x2: 334, y2: 391, opacity: '0.28' }, g);
      el('line', { x1: 334, y1: 331, x2: 234, y2: 391, opacity: '0.28' }, g);
      // Pinio Swing bed 90×200 in NW corner (X=6..102, Z=2..207) + Pinio safety rail along East edge (X=102, Z=56..146)
      el('rect', { x: 6, y: 2, width: 96, height: 205, rx: 6, fill: 'rgba(186, 134, 114, 0.14)', stroke: 'rgba(208, 156, 136, 0.52)' }, g);
      el('line', { x1: 102, y1: 56, x2: 102, y2: 146, stroke: '#e2c48d', 'stroke-width': 2.8, 'stroke-linecap': 'round' }, g);
      el('rect', { x: 18, y: 12, width: 72, height: 36, rx: 6 }, g);
      el('line', { x1: 6, y1: 76, x2: 102, y2: 76 }, g);
      // Slim oak nightstand 24×36 on NW pier (X=103..127, Z=3..39)
      el('rect', { x: 103, y: 3, width: 24, height: 36, rx: 3, fill: 'rgba(181, 152, 112, 0.14)' }, g);
      // IKEA PÅHL adjustable growing desk 96×58 on East wall North pier (X=278..336, Z=30..126) + Entelo Petit chair (cx=248, cy=78)
      el('rect', { x: 278, y: 30, width: 58, height: 96, rx: 4, fill: 'rgba(181, 152, 112, 0.16)' }, g);
      el('circle', { cx: 248, cy: 78, r: 19, fill: 'rgba(138, 149, 126, 0.18)', stroke: 'rgba(164, 178, 150, 0.52)' }, g);
      // BenchK 110 beech gymnastic ladder 64×15 on East wall South of desk (X=323..338, Z=138..202)
      el('rect', { x: 323, y: 138, width: 15, height: 64, rx: 2, fill: 'rgba(204, 174, 134, 0.22)', stroke: 'rgba(218, 188, 146, 0.65)' }, g);
      el('line', { x1: 330.5, y1: 144, x2: 330.5, y2: 196, stroke: 'rgba(218, 188, 146, 0.65)', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, g);

      // POKÓJ CHŁOPCA 2 — 2 LATA (f_oos_sw, X=0..338, Z=405..815 — NW SUNDVIK under window #190 + 02.pdf West PAX + 160×230 rug)
      // Westwing/Benuta flatweave rug 160×230 (100..260, 495..725)
      el('rect', { x: 100, y: 495, width: 160, height: 230, rx: 6, fill: 'rgba(181, 152, 112, 0.05)', stroke: 'rgba(181, 152, 112, 0.24)', 'stroke-dasharray': '5 4' }, g);
      // West wall built-in PAX/FORSAND wardrobe 235×65 (X=0..65, Z=580..815) CONCEALING 2-flue masonry chimney/pipe shaft (X=0..36, Z=612..675)!
      el('rect', { x: 0, y: 580, width: 65, height: 235, rx: 2, fill: 'rgba(176, 167, 153, 0.16)', stroke: 'rgba(196, 188, 174, 0.56)' }, g);
      el('line', { x1: 0, y1: 580, x2: 65, y2: 815, opacity: '0.24' }, g);
      el('line', { x1: 65, y1: 580, x2: 0, y2: 815, opacity: '0.24' }, g);
      // Concealed 2-flue chimney/pipe shaft inside wardrobe left bay (X=0..36, Z=612..675)
      el('rect', { x: 0, y: 612, width: 36, height: 63, fill: '#37465b', stroke: '#9ab0c9', 'stroke-width': 1.3 }, g);
      el('circle', { cx: 18, cy: 630, r: 9.5, fill: '#151c26', stroke: '#9ab0c9', 'stroke-width': 1.1 }, g);
      el('circle', { cx: 18, cy: 656, r: 9.5, fill: '#151c26', stroke: '#9ab0c9', 'stroke-width': 1.1 }, g);
      // Montessori 200×120 floor bed (outer frame 206×126: X=6..212, Z=408..534) tucked in NW corner along North wall + safety rail with entry opening
      el('rect', { x: 6, y: 408, width: 206, height: 126, rx: 6, fill: 'rgba(116, 146, 168, 0.14)', stroke: 'rgba(148, 178, 200, 0.56)' }, g);
      el('line', { x1: 6, y1: 534, x2: 128, y2: 534, stroke: '#e2c48d', 'stroke-width': 2.8, 'stroke-linecap': 'round' }, g);
      el('line', { x1: 196, y1: 534, x2: 212, y2: 534, stroke: '#e2c48d', 'stroke-width': 2.8, 'stroke-linecap': 'round' }, g);
      el('rect', { x: 16, y: 422, width: 38, height: 96, rx: 6 }, g);
      el('line', { x1: 76, y1: 408, x2: 76, y2: 534 }, g);
      // Compact low book table / basket (X=8..46, Z=538..574) between NW floor bed & West PAX
      el('rect', { x: 8, y: 538, width: 38, height: 36, rx: 3, fill: 'rgba(181, 152, 112, 0.14)' }, g);
      // Moi Mili Linen Tipi Ø96 in sunny South-East play zone (cx=234, cy=736, r=48)
      el('circle', { cx: 234, cy: 736, r: 48, fill: 'rgba(138, 149, 126, 0.10)', stroke: 'rgba(164, 178, 150, 0.48)', 'stroke-dasharray': '5 3' }, g);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        el('line', { x1: 234, y1: 736, x2: (234 + Math.cos(a) * 44).toFixed(1), y2: (736 + Math.sin(a) * 44).toFixed(1), opacity: '0.35' }, g);
      }
      // IKEA FLISAT toddler sensory table 83×58 under S window (X=82.5..165.5, Z=733..791) + 2× FLISAT stools
      el('rect', { x: 82.5, y: 733, width: 83, height: 58, rx: 5, fill: 'rgba(181, 152, 112, 0.16)' }, g);
      el('rect', { x: 90, y: 743, width: 32, height: 38, rx: 2, fill: 'rgba(226, 232, 240, 0.08)' }, g);
      el('rect', { x: 127, y: 743, width: 32, height: 38, rx: 2, fill: 'rgba(226, 232, 240, 0.08)' }, g);
      el('rect', { x: 90, y: 692, width: 28, height: 28, rx: 4, fill: 'rgba(181, 152, 112, 0.14)' }, g);
      el('rect', { x: 131, y: 692, width: 28, height: 28, rx: 4, fill: 'rgba(181, 152, 112, 0.14)' }, g);
      // East wall toddler play storage: IKEA TROFAST 94×44 (X=294..338, Z=555..649) + IKEA KALLAX 2×2 77×39 (X=297..336, Z=662..739)
      el('rect', { x: 294, y: 555, width: 44, height: 94, rx: 3, fill: 'rgba(181, 152, 112, 0.12)' }, g);
      el('rect', { x: 297, y: 662, width: 39, height: 77, rx: 3, fill: 'rgba(181, 152, 112, 0.12)' }, g);

      // PRALNIA PIĘTRO (f_pralnia, X=812..1098, Z=417..598 — BEZ umywalki, P + S obok siebie pod blatem 286 cm + zsyp Master + Pegasus 180 #194)
      // 1) Continuous dry SÄLJAN oak folding counter across full South wall (286×64 cm, X=812..1098, Z=534..598, NO sink!)
      el('rect', { x: 812, y: 534, width: 286, height: 64, rx: 2, fill: 'rgba(181, 152, 112, 0.14)', stroke: 'rgba(196, 168, 128, 0.54)' }, g);
      // Bosch Washer WGG244F9PL (X=816..876, Z=534..596) + Bosch Dryer WQG245D0PL side-by-side (X=880..940, Z=534..596)
      el('rect', { x: 816, y: 534, width: 60, height: 62, rx: 3, fill: 'rgba(124, 196, 245, 0.14)', stroke: 'rgba(124, 196, 245, 0.56)' }, g);
      el('circle', { cx: 846, cy: 565, r: 17, fill: 'none', stroke: 'rgba(124, 196, 245, 0.50)' }, g);
      const tPral = el('text', {
        x: 846, y: 565.5, fill: '#bae6fd', 'font-size': '8.2', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tPral.textContent = 'P';
      el('rect', { x: 880, y: 534, width: 60, height: 62, rx: 3, fill: 'rgba(251, 191, 36, 0.12)', stroke: 'rgba(251, 191, 36, 0.52)' }, g);
      el('circle', { cx: 910, cy: 565, r: 17, fill: 'none', stroke: 'rgba(251, 191, 36, 0.48)' }, g);
      const tSusz = el('text', {
        x: 910, y: 565.5, fill: '#fde68a', 'font-size': '8.2', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle', stroke: 'none',
      }, g);
      tSusz.textContent = 'S';
      // ENHET 60×60 detergent cabinet (944..1004) + open Master Chute bay (1008..1098): JONAXEL (1010..1058) + catch basket under chute (1062..1094)
      el('rect', { x: 944, y: 536, width: 60, height: 58, rx: 2, fill: 'rgba(109, 138, 103, 0.14)', stroke: 'rgba(154, 189, 146, 0.48)' }, g);
      el('rect', { x: 1010, y: 539, width: 48, height: 50, rx: 2, fill: 'rgba(148, 163, 184, 0.08)', 'stroke-dasharray': '3 3' }, g);
      el('rect', { x: 1062, y: 544, width: 32, height: 38, rx: 4, fill: 'rgba(242, 184, 87, 0.10)', stroke: 'rgba(242, 184, 87, 0.52)', 'stroke-dasharray': '3 2' }, g);
      // Overhead IKEA MULIG shirt hanging rail over right folding/chute bay (X=1002..1092, Z=574)
      el('line', { x1: 1002, y1: 574, x2: 1092, y2: 574, stroke: '#cbd5e1', 'stroke-width': 1.5, 'stroke-dasharray': '5 3' }, g);
      // 2) West wall drying zone: Leifheit Telegant 81 + folded IKEA DÄNKA ironing board (X=812..830, Z=424..522)
      el('rect', { x: 812, y: 424, width: 18, height: 98, rx: 4, fill: 'rgba(181, 152, 112, 0.14)', stroke: 'rgba(196, 168, 128, 0.48)' }, g);
      // 3) East freestanding wing dryer Leifheit Pegasus 180 Solid (55 cm deep: X=990..1094, Z=422..477, rods along Z!) + 6-rod ceiling dryer
      el('rect', { x: 990, y: 422, width: 104, height: 55, rx: 4, fill: 'rgba(134, 239, 172, 0.08)', stroke: 'rgba(134, 239, 172, 0.54)', 'stroke-dasharray': '5 3' }, g);
      for (const dx of [1002, 1018, 1034, 1050, 1066, 1082]) {
        el('line', { x1: dx, y1: 427, x2: dx, y2: 472, stroke: 'rgba(148, 163, 184, 0.58)', 'stroke-width': 1.0 }, g);
      }

      // SCHOWEK PIĘTRO (f_oos_nm, X=350..530, Z=0..201 — 1:1 synced with utilityRooms.js #113)
      // U-shape IKEA BOAXEL shelving (N: 354..526×0..42, W: 350..386×44..190, E: 492..530×44..144)
      el('rect', { x: 354, y: 0, width: 172, height: 42, rx: 2, fill: 'rgba(181, 152, 112, 0.14)', stroke: 'rgba(196, 168, 128, 0.52)' }, g);
      el('rect', { x: 350, y: 44, width: 36, height: 146, rx: 2, fill: 'rgba(181, 152, 112, 0.12)', stroke: 'rgba(196, 168, 128, 0.48)' }, g);
      el('rect', { x: 492, y: 44, width: 38, height: 100, rx: 2, fill: 'rgba(181, 152, 112, 0.12)', stroke: 'rgba(196, 168, 128, 0.48)' }, g);
      // SE Stick-Vacuum Charging Dock (504..528, 154..190)
      el('circle', { cx: 516, cy: 172, r: 10, fill: 'rgba(56, 189, 248, 0.14)', stroke: 'rgba(125, 211, 252, 0.55)' }, g);
    }
  }

  function buildInteriorDoors(parent, floor, showSwings) {
    const g = el('g', { id: 'layer-doors' }, parent);
    const doors = INTERIOR_DOORS[floor] || [];
    for (const d of doors) {
      if (d.cut) {
        el('rect', {
          x: d.cut.x, y: d.cut.y, width: d.cut.w, height: d.cut.h,
          fill: d.cutFill || (d.muted ? '#18202b' : '#262b2c'),
        }, g);
      }
      // Open doorless walk-in passage (e.g., under-stair RACK alcove — clean jamb caps + overhead lintel dashes, zero door leaf!)
      if (d.type === 'open-passage') {
        el('line', { x1: d.x0, y1: d.y0, x2: d.x1, y2: d.y0, stroke: '#9ab0c9', 'stroke-width': 1.8 }, g);
        el('line', { x1: d.x0, y1: d.y1, x2: d.x1, y2: d.y1, stroke: '#9ab0c9', 'stroke-width': 1.8 }, g);
        el('line', { x1: d.x0, y1: d.y0, x2: d.x0, y2: d.y1, stroke: '#cbd5e1', 'stroke-width': 1.1, 'stroke-dasharray': '5 4', opacity: '0.68' }, g);
        el('line', { x1: d.x1, y1: d.y0, x2: d.x1, y2: d.y1, stroke: '#cbd5e1', 'stroke-width': 1.1, 'stroke-dasharray': '5 4', opacity: '0.68' }, g);
        continue;
      }
      // Open rounded portals always draw their clean architectural jambs/overhead dashed arch
      if (d.type === 'portal') {
        drawOpenPortal(g, d);
        continue;
      }
      if (!showSwings) continue;
      if (d.type === 'hinged') {
        drawSwingArc(g, d);
      } else if (d.type === 'slide') {
        drawSlideDoor(g, d);
      } else if (d.type === 'pocket') {
        drawPocketDoor(g, d);
      } else if (d.type === 'hawa-double') {
        drawHawaDoublePocket(g, d);
      }
    }
  }

  function boxesOverlap(a, b, pad = 2) {
    return !(
      a.x1 + pad <= b.x0 ||
      a.x0 >= b.x1 + pad ||
      a.y1 + pad <= b.y0 ||
      a.y0 >= b.y1 + pad
    );
  }

  function hasBoxCollision(box, occupied, pad = 2) {
    for (let i = 0; i < occupied.length; i++) {
      if (boxesOverlap(box, occupied[i], pad)) return true;
    }
    return false;
  }

  function buildRoomLabelsAndDims(parent, floor, showDims, occupiedBoxes = []) {
    const g = el('g', { id: 'layer-labels', 'pointer-events': 'none' }, parent);
    const rooms = ROOMS[floor] || [];

    // Register static architectural/furniture text labels so electrical overlays never cross them
    if (floor === 'parter') {
      occupiedBoxes.push(
        { x0: 997, y0: 566, x1: 1011, y1: 624 },  // LODÓWKA
        { x0: 997, y0: 742, x1: 1011, y1: 806 },  // PIEKARNIK
        { x0: 1259, y0: 763, x1: 1295, y1: 779 }, // ZMYW.
        { x0: 965, y0: 685, x1: 1003, y1: 703 },  // HAWA
        { x0: 650, y0: 539, x1: 680, y1: 556 },   // R20
        { x0: 588, y0: 126, x1: 742, y1: 152 },   // 18×17.5 / 27
        { x0: 608, y0: 187, x1: 653, y1: 247 },   // RACK 12U pod schodami (ściana E, twarzą na W)
        { x0: 498, y0: 194, x1: 514, y1: 250 },   // DRĄŻEK nad portalem
        { x0: 8, y0: 185, x1: 65, y1: 207 },      // ROZSADA regał SW
        { x0: 12, y0: 80, x1: 36, y1: 140 },     // ROZSADA regał w oknie
        { x0: 8, y0: 13, x1: 65, y1: 35 },       // ROZSADA regał NW
        { x0: -45, y0: 583, x1: 0, y1: 601 },     // GAZ g40 entry badge
        { x0: 1610, y0: 36, x1: 1636, y1: 188 },  // PERGOLA TARASOWA (NE)
        { x0: 1580, y0: 246, x1: 1620, y1: 290 }, // East 535 dim label
        { x0: 1580, y0: 650, x1: 1620, y1: 700 }, // East 280 dim label
      );
    } else {
      occupiedBoxes.push(
        { x0: 1440, y0: 445, x1: 1470, y1: 461 }, // R45
        { x0: 838, y0: 557, x1: 854, y1: 573 },   // Pralka P badge
        { x0: 902, y0: 557, x1: 918, y1: 573 },   // Suszarka S badge
        { x0: 68, y0: 358, x1: 150, y1: 376 },    // AUTKA / TROFAST badge
        { x0: 588, y0: 126, x1: 742, y1: 152 },   // 18×17.5 / 27
        { x0: 1063, y0: 56, x1: 1317, y1: 120 },  // PUSTKA badge
      );
    }

    const extraArea = {
      p_oos_nw: (5.30 - 2.42) * (3.23 - 2.20) + (3.57 - 2.42) * (3.83 - 3.23),
      f_syp_master: (12.40 - 11.10) * (4.59 - 4.17),
    };

    for (const r of rooms) {
      if (!r.name) continue;
      const wM = r.x1 - r.x0;
      const dM = r.z1 - r.z0;
      const area = wM * dM + (extraArea[r.id] || 0);
      const wCm = Math.round(wM * M);
      const dCm = Math.round(dM * M);

      let cx = ((r.x0 + r.x1) / 2) * M;
      let cy = ((r.z0 + r.z1) / 2) * M;

      if (r.id === 'p_salon') { cx = 1115; cy = 375; }
      else if (r.id === 'p_kuchnia') { cx = 1268; cy = 682; }
      else if (r.id === 'p_wiatrolap') { cx = 666; cy = 632; }
      else if (r.id === 'p_lazienka') { cx = 290; cy = 626; }
      else if (r.id === 'p_hol_w') { cx = 425; cy = 418; }
      else if (r.id === 'p_hol_c') { cx = 720; cy = 406; }
      else if (r.id === 'p_oos_nw') { cx = 335; cy = 186; }
      else if (r.id === 'p_oos_wm') { cx = 108; cy = 428; }
      else if (r.id === 'p_oos_sw') { cx = 114; cy = 740; }
      else if (r.id === 'f_syp_master') { cx = 1310; cy = 545; }
      else if (r.id === 'f_laz_master') { cx = 1004; cy = 700; }
      else if (r.id === 'f_laz_dzieci') { cx = 448; cy = 606; }
      else if (r.id === 'f_hol_w') { cx = 440; cy = 268; }
      else if (r.id === 'f_hol_e') { cx = 920; cy = 352; }
      else if (r.id === 'f_gard_master') { cx = 1380; cy = 336; }
      else if (r.id === 'f_oos_ms') { cx = 708; cy = 668; }
      else if (r.id === 'f_oos_nw') { cx = 132; cy = 268; }
      else if (r.id === 'f_oos_sw') { cx = 176; cy = 676; }
      else if (r.id === 'f_pralnia') { cx = 914; cy = 478; }
      else if (r.id === 'f_oos_nm') { cx = 435; cy = 148; }

      const isNarrow = wCm < 165;
      const titleSize = !r.inScope ? 12 : (isNarrow ? 11.5 : 13.5);
      const titleText = r.name.replace(' (poza zakresem)', '');

      const tName = el('text', {
        x: cx, y: cy - (showDims ? 9 : 4),
        fill: r.inScope ? '#eef3f9' : '#6c7c92',
        'font-size': titleSize,
        'font-weight': r.inScope ? '600' : '500',
        'text-anchor': 'middle',
      }, g);
      tName.textContent = titleText;

      const tArea = el('text', {
        x: cx, y: cy + (showDims ? 6 : 11),
        fill: r.inScope ? '#9bc294' : '#566579',
        'font-size': '11',
        'font-family': 'Consolas, monospace',
        'font-weight': '600',
        'text-anchor': 'middle',
      }, g);
      tArea.textContent = r.inScope ? `${area.toFixed(1)} m²` : `poza zakresem · ${area.toFixed(1)} m²`;

      if (showDims && r.inScope) {
        const tDim = el('text', {
          x: cx, y: cy + 20,
          fill: '#8fa4bd',
          'font-size': '10',
          'font-family': 'Consolas, monospace',
          'text-anchor': 'middle',
        }, g);
        tDim.textContent = `${wCm} × ${dCm} cm`;
      }

      const areaStr = r.inScope ? `${area.toFixed(1)} m²` : `poza zakresem · ${area.toFixed(1)} m²`;
      const dimStr = showDims && r.inScope ? `${wCm} × ${dCm} cm` : '';
      const estW = Math.max(
        titleText.length * (titleSize * 0.66),
        areaStr.length * 7.0,
        dimStr.length * 6.4,
      );
      occupiedBoxes.push({
        x0: cx - estW * 0.5 - 4,
        y0: cy - (showDims ? 20 : 14),
        x1: cx + estW * 0.5 + 4,
        y1: cy + (showDims && r.inScope ? 27 : 19),
      });
    }

    if (showDims) {
      const dg = el('g', { id: 'layer-dimensions' }, g);
      const W = HOUSE.W * M;
      const D = HOUSE.D * M;
      const EW = HOUSE.EXT_WALL * M;

      // Overall exterior dimension chains (1515 cm × 815 cm)
      drawDimLine(dg, 0, -70, W, -70, '1515 cm (wewn.)');
      drawDimLine(dg, -EW, -96, W + EW, -96, '1605 cm (zewn.)', { subtle: true });
      drawDimLine(dg, -72, 0, -72, D, '815 cm (wewn.)', { vertical: true });
      drawDimLine(dg, -98, -EW, -98, D + EW, '905 cm (zewn.)', { vertical: true, subtle: true });

      // Exact clear room-width spans along South facade matching room labels
      // Parter clear widths: 230, 154, 137, 220, 150, 566
      // Piętro clear widths: 338, 180, 245, 286, 405
      const southSpans = floor === 'parter'
        ? [[0, 230], [242, 396], [408, 545], [555, 775], [787, 937], [949, 1515]]
        : [[0, 338], [350, 530], [555, 800], [812, 1098], [1110, 1515]];
      el('line', { x1: 0, y1: D + 74, x2: W, y2: D + 74, stroke: '#5a6e86', 'stroke-width': 0.7, opacity: '0.35' }, dg);
      for (const [a, b] of southSpans) {
        drawDimLine(dg, a, D + 74, b, D + 74, `${b - a}`, { offset: 14, subtle: true });
      }

      const eastSpans = floor === 'parter'
        ? [[0, 535], [535, 815]]
        : [[0, 255], [267, 447], [459, 815]];
      el('line', { x1: W + 74, y1: 0, x2: W + 74, y2: D, stroke: '#5a6e86', 'stroke-width': 0.7, opacity: '0.35' }, dg);
      for (const [a, b] of eastSpans) {
        drawDimLine(dg, W + 74, a, W + 74, b, `${b - a}`, { vertical: true, offset: 18, subtle: true });
      }

      // North compass rose placed in clear NE margin away from dimension chains & electrical curves
      const comp = el('g', { transform: 'translate(1585, -76)' }, dg);
      el('circle', { cx: 0, cy: 0, r: 16, fill: 'rgba(15,20,28,0.75)', stroke: '#6c829b', 'stroke-width': 1.2 }, comp);
      el('path', { d: 'M 0 -11 L 5 5 L 0 2 L -5 5 Z', fill: '#e2c48d' }, comp);
      const nt = el('text', {
        x: 0, y: 27, fill: '#9db3cc', 'font-size': '10', 'font-weight': '700',
        'font-family': 'Consolas, monospace', 'text-anchor': 'middle',
      }, comp);
      nt.textContent = 'N (OGRÓD)';
    }

    const stamp = el('text', {
      x: 0, y: 920, fill: '#7c92ac', 'font-size': '11.5',
      'font-family': 'Consolas, monospace', 'letter-spacing': '0.06em',
    }, g);
    stamp.textContent = floor === 'parter'
      ? 'SĄSIEDZKA · RZUT PARTERU (0.00 m) · SKALA 1:1 (cm)'
      : 'SĄSIEDZKA · RZUT PIĘTRA (+3.15 m) · SKALA 1:1 (cm)';
  }

  // Build interactive electrical circuit DOM once per structural render;
  // style updates happen in-place in updateElectricalStyles() so hover/click never flickers!
  function buildElectricalCircuits(parent, floor, occupiedBoxes = []) {
    circuitDomMap.clear();
    const g = el('g', { id: 'layer-circuits' }, parent);

    const floorCircuits = LIGHTING_CIRCUITS.filter(
      (c) => c.floor === floor || c.floor === 'both',
    );

    const getShortCode = (code) => code.replace(' (P1)', '').replace(' (P)', '').replace('Zew. ', 'Z.');
    const getSwitchBoxW = (shortCode) => Math.max(20, shortCode.length * 6.4 + 8);
    const SWITCH_BOX_H = 16;

    // Proximity-based micro-offsets for dense switch clusters (e.g. 7A/7B/7C/3A/5A and 13A/13B/13C)
    const switchItems = [];
    const switchOffsets = new Map();
    for (const c of floorCircuits) {
      const floorSwitches = c.switches.filter((sw) => {
        if (c.floor !== 'both') return true;
        return floor === 'parter' ? sw.y < 2.5 : sw.y >= 2.5;
      });
      const shortCode = getShortCode(c.code);
      const boxW = getSwitchBoxW(shortCode);
      for (const sw of floorSwitches) {
        switchItems.push({ sw, c, shortCode, boxW, x: sw.x * M, y: sw.z * M });
      }
    }

    // Group switches on the same wall facing within 30 cm so nearby bedside/gang switches never overlap
    const clusters = [];
    for (const item of switchItems) {
      let targetCluster = null;
      for (const cl of clusters) {
        if (cl.wall !== item.sw.wall) continue;
        const d = Math.hypot(cl.cx - item.x, cl.cy - item.y);
        if (d <= 30) {
          targetCluster = cl;
          break;
        }
      }
      if (!targetCluster) {
        clusters.push({ wall: item.sw.wall, cx: item.x, cy: item.y, items: [item] });
      } else {
        targetCluster.items.push(item);
        const n = targetCluster.items.length;
        targetCluster.cx = targetCluster.items.reduce((s, it) => s + it.x, 0) / n;
        targetCluster.cy = targetCluster.items.reduce((s, it) => s + it.y, 0) / n;
      }
    }

    for (const cl of clusters) {
      const list = cl.items;
      const n = list.length;
      const isEW = cl.wall === 'E' || cl.wall === 'W';
      const gap = 4;
      const pushX = cl.wall === 'E' ? -18 : cl.wall === 'W' ? 18 : 0;
      const pushY = cl.wall === 'S' ? -16 : cl.wall === 'N' ? 16 : 0;

      // Sort deterministically along axis for tidy left-to-right / top-to-bottom badge order
      list.sort((a, b) => (isEW ? a.y - b.y : a.x - b.x) || a.c.code.localeCompare(b.c.code));

      if (!isEW) {
        // Horizontal wall gang: size-aware packing so wide badges (e.g. Z.Front) never touch neighbors
        const totalW = list.reduce((sum, it) => sum + it.boxW, 0) + Math.max(0, n - 1) * gap;
        const halfW = totalW / 2;
        const baseX = Math.max(12 + halfW, Math.min(HOUSE.W * M - 12 - halfW, cl.cx + pushX));
        const baseY = Math.max(12, Math.min(HOUSE.D * M - 12, cl.cy + pushY));
        let cursorX = baseX - halfW;
        for (const it of list) {
          const sx = cursorX + it.boxW / 2;
          switchOffsets.set(it.sw.id, { x: sx, y: baseY });
          cursorX += it.boxW + gap;
        }
      } else {
        // Vertical wall gang: stack with clean 4 px vertical gap and clamp each badge inside wall X bounds
        const stepY = SWITCH_BOX_H + gap;
        const halfSpan = ((n - 1) * stepY) / 2;
        const baseY = Math.max(16 + halfSpan, Math.min(HOUSE.D * M - 16 - halfSpan, cl.cy + pushY));
        list.forEach((it, idx) => {
          const halfBw = it.boxW / 2;
          const sx = Math.max(4 + halfBw, Math.min(HOUSE.W * M - 4 - halfBw, cl.cx + pushX));
          const sy = baseY + (idx - (n - 1) / 2) * stepY;
          switchOffsets.set(it.sw.id, { x: sx, y: sy });
        });
      }
    }

    for (const c of floorCircuits) {
      const cg = el('g', { class: 'svg-circuit', 'data-circuit-id': c.id }, g);
      const wireGroup = el('g', { 'pointer-events': 'none' }, cg);

      const entry = {
        group: cg,
        wireGroup,
        wires: [],
        fixtures: [], // [{ root, halo, strokes, fills, text }]
        switches: [], // [{ box, label }]
      };

      const floorSwitches = c.switches.filter((sw) => {
        if (c.floor !== 'both') return true;
        return floor === 'parter' ? sw.y < 2.5 : sw.y >= 2.5;
      });

      const floorFixtures = c.fixtures.filter((f) => {
        if (c.floor !== 'both') return true;
        return floor === 'parter' ? (f.y ?? 0) < 2.0 : (f.y ?? 0) >= 2.0;
      });

      const fixturePts = floorFixtures.map((f) => {
        if (f.kind === 'led-strip') {
          if (f.z0 !== undefined && f.z1 !== undefined) {
            return { x: f.x * M, y: ((f.z0 + f.z1) / 2) * M, raw: f };
          }
          return { x: ((f.x0 + f.x1) / 2) * M, y: f.z * M, raw: f };
        }
        return { x: f.x * M, y: f.z * M, raw: f };
      });

      // 1) Dashed wiring lines: daisy-chain multi-fixture circuits + switch-to-fixture curves
      if (fixturePts.length > 1) {
        for (let i = 0; i < fixturePts.length - 1; i++) {
          const a = fixturePts[i];
          const b = fixturePts[i + 1];
          entry.wires.push(
            el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'stroke-dasharray': '6 5' }, wireGroup),
          );
        }
      }

      for (const sw of floorSwitches) {
        const sp = switchOffsets.get(sw.id) || { x: sw.x * M, y: sw.z * M };
        let targets = fixturePts;
        if (fixturePts.length > 2) {
          let best = fixturePts[0];
          let bestD = Infinity;
          for (const fp of fixturePts) {
            const d = Math.hypot(fp.x - sp.x, fp.y - sp.y);
            if (d < bestD) { bestD = d; best = fp; }
          }
          targets = [best];
        }
        for (const fp of targets) {
          const mx = (sp.x + fp.x) / 2;
          const my = (sp.y + fp.y) / 2;
          const dx = fp.x - sp.x;
          const dy = fp.y - sp.y;
          const dist = Math.hypot(dx, dy) || 1;
          const bow = Math.min(34, dist * 0.14);
          const qx = mx - (dy / dist) * bow;
          const qy = my + (dx / dist) * bow;
          entry.wires.push(
            el('path', {
              d: `M ${sp.x.toFixed(1)} ${sp.y.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${fp.x.toFixed(1)} ${fp.y.toFixed(1)}`,
              fill: 'none', 'stroke-dasharray': '7 5',
            }, wireGroup),
          );
        }
      }

      // Interactive event binder
      const bindCircuitInteractive = (node, extraLine = '') => {
        node.style.cursor = 'pointer';
        node.addEventListener('pointerenter', (e) => {
          if (currentState?.rulerMode) return;
          hoveredTooltipMeta = { kind: 'circuit', circuit: c, extraLine, clientX: e.clientX, clientY: e.clientY };
          renderTooltipContent();
          store.set({ highlightedCircuit: c.id });
        });
        node.addEventListener('pointermove', (e) => {
          if (hoveredTooltipMeta?.kind === 'circuit' && hoveredTooltipMeta.circuit.id === c.id) {
            hoveredTooltipMeta.clientX = e.clientX;
            hoveredTooltipMeta.clientY = e.clientY;
            renderTooltipContent();
          }
        });
        node.addEventListener('pointerleave', () => {
          hideTooltip();
          if (store.get().highlightedCircuit === c.id) {
            store.set({ highlightedCircuit: null });
          }
        });
        node.addEventListener('click', (e) => {
          if (store.get().rulerMode) return;
          e.stopPropagation();
          store.toggleCircuit(c.id);
          if (hoveredTooltipMeta?.kind === 'circuit' && hoveredTooltipMeta.circuit.id === c.id) {
            renderTooltipContent();
          }
        });
      };

      // 2) Fixtures
      for (const fp of fixturePts) {
        const f = fp.raw;
        const fg = el('g', {}, cg);
        const fRec = { root: fg, kind: f.kind, halo: null, strokes: [], solidFills: [], softFills: [], text: null };

        if (f.kind === 'led-strip') {
          const isAlongZ = f.z0 !== undefined && f.z1 !== undefined;
          const x0 = (isAlongZ ? f.x : f.x0) * M;
          const x1 = (isAlongZ ? f.x : f.x1) * M;
          const y0 = (isAlongZ ? f.z0 : f.z) * M;
          const y1 = (isAlongZ ? f.z1 : f.z) * M;
          el('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: 'transparent', 'stroke-width': 20 }, fg);
          const bar = el('line', { x1: x0, y1: y0, x2: x1, y2: y1, 'stroke-linecap': 'round' }, fg);
          fRec.strokes.push(bar);
          fRec.ledBar = bar;
        } else if (f.kind === 'led-mirror' || f.kind === 'led-mirror-round') {
          el('circle', { cx: fp.x, cy: fp.y, r: 22, fill: 'transparent' }, fg);
          const outer = el('circle', { cx: fp.x, cy: fp.y, r: 12, 'stroke-width': 2 }, fg);
          const inner = el('circle', { cx: fp.x, cy: fp.y, r: 5 }, fg);
          fRec.strokes.push(outer);
          fRec.softFills.push(outer);
          fRec.solidFills.push(inner);
        } else if (f.kind.startsWith('pendant')) {
          el('circle', { cx: fp.x, cy: fp.y, r: 24, fill: 'transparent' }, fg);
          fRec.halo = el('circle', { cx: fp.x, cy: fp.y, r: 20, fill: 'rgba(242,184,87,0.17)' }, fg);
          const body = el('circle', {
            cx: fp.x, cy: fp.y,
            r: f.kind === 'pendant-dining-cluster' ? 15 : 11,
            'stroke-width': 2,
          }, fg);
          fRec.strokes.push(body);
          fRec.softFills.push(body);
          if (f.kind === 'pendant-dining-cluster') {
            for (const [ox, oy] of [[0, 0], [-6, -5], [6, -5], [-6, 5], [6, 5]]) {
              fRec.solidFills.push(el('circle', { cx: fp.x + ox, cy: fp.y + oy, r: 2.6 }, fg));
            }
          } else {
            fRec.solidFills.push(el('circle', { cx: fp.x, cy: fp.y, r: 4 }, fg));
          }
        } else if (f.kind.includes('sconce') || f.kind === 'step-light') {
          el('circle', { cx: fp.x, cy: fp.y, r: 20, fill: 'transparent' }, fg);
          const body = el('circle', {
            cx: fp.x, cy: fp.y,
            r: f.kind === 'step-light' ? 6.5 : 8.5,
            'stroke-width': 1.8,
          }, fg);
          fRec.strokes.push(body);
          fRec.solidFills.push(body);
          if (f.kind !== 'step-light') {
            el('circle', { cx: fp.x, cy: fp.y, r: 2.8, fill: '#11161e' }, fg);
          }
        } else {
          el('circle', { cx: fp.x, cy: fp.y, r: 21, fill: 'transparent' }, fg);
          fRec.halo = el('circle', { cx: fp.x, cy: fp.y, r: 16, fill: 'rgba(242,184,87,0.16)' }, fg);
          const body = el('circle', { cx: fp.x, cy: fp.y, r: 9, 'stroke-width': 1.8 }, fg);
          const c1 = el('line', { x1: fp.x - 6, y1: fp.y - 6, x2: fp.x + 6, y2: fp.y + 6, 'stroke-width': 1.2 }, fg);
          const c2 = el('line', { x1: fp.x + 6, y1: fp.y - 6, x2: fp.x - 6, y2: fp.y + 6, 'stroke-width': 1.2 }, fg);
          fRec.strokes.push(body, c1, c2);
          fRec.softFills.push(body);
        }

        if (floorSwitches.length === 0 && fp === fixturePts[0]) {
          const fCode = c.code.replace(' (P1)', '').replace(' (P)', '');
          const ft = el('text', {
            x: fp.x, y: fp.y - 15,
            'font-size': '9.5', 'font-family': 'Consolas, monospace', 'font-weight': '700',
            'text-anchor': 'middle',
          }, fg);
          ft.textContent = fCode;
          fRec.text = ft;
          const fw = Math.max(16, fCode.length * 6.2);
          occupiedBoxes.push({ x0: fp.x - fw / 2, y0: fp.y - 24, x1: fp.x + fw / 2, y1: fp.y - 12 });
        }

        bindCircuitInteractive(fg, floorSwitches.length === 0 ? 'Sterowanie: czujka / wbudowany włącznik' : '');
        entry.fixtures.push(fRec);
      }

      // 3) Switches
      for (const sw of floorSwitches) {
        const sp = switchOffsets.get(sw.id) || { x: sw.x * M, y: sw.z * M };
        const sg = el('g', {}, cg);
        const shortCode = getShortCode(c.code);
        const boxW = getSwitchBoxW(shortCode);
        const boxH = SWITCH_BOX_H;

        el('rect', { x: sp.x - boxW / 2 - 4, y: sp.y - boxH / 2 - 4, width: boxW + 8, height: boxH + 8, fill: 'transparent' }, sg);
        const box = el('rect', {
          x: sp.x - boxW / 2, y: sp.y - boxH / 2, width: boxW, height: boxH, rx: 3.5,
        }, sg);
        const st = el('text', {
          x: sp.x, y: sp.y + 0.5,
          'font-size': '9.5', 'font-family': 'Consolas, monospace', 'font-weight': '700',
          'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, sg);
        st.textContent = shortCode;

        occupiedBoxes.push({
          x0: sp.x - boxW / 2,
          y0: sp.y - boxH / 2,
          x1: sp.x + boxW / 2,
          y1: sp.y + boxH / 2,
        });

        bindCircuitInteractive(sg, `Włącznik: ${sw.type} · ${sw.group}`);
        entry.switches.push({ box, label: st });
      }

      circuitDomMap.set(c.id, entry);
    }

    return g;
  }

  function updateElectricalStyles(state) {
    const highlighted = state.highlightedCircuit;

    for (const [id, entry] of circuitDomMap) {
      const isOn = Boolean(state.circuits[id]);
      const isHi = highlighted === id;
      const dimmed = Boolean(highlighted && !isHi);

      const strokeCol = isHi ? '#ffd67a' : (isOn ? '#f2b857' : '#5e7188');
      const solidFill = isHi ? '#ffe399' : (isOn ? '#f2b857' : '#2c394a');
      const softFill = isOn ? 'rgba(242,184,87,0.34)' : '#1d2633';

      entry.group.setAttribute('opacity', dimmed ? '0.22' : '1');
      if (isHi) entry.wireGroup.setAttribute('filter', 'url(#circuit-glow)');
      else entry.wireGroup.removeAttribute('filter');

      for (const w of entry.wires) {
        w.setAttribute('stroke', strokeCol);
        w.setAttribute('stroke-width', isHi ? '2.4' : (isOn ? '1.6' : '1.15'));
        w.setAttribute('opacity', isHi ? '0.96' : (isOn ? '0.78' : '0.48'));
      }

      for (const f of entry.fixtures) {
        if (isOn || isHi) f.root.setAttribute('filter', 'url(#circuit-glow)');
        else f.root.removeAttribute('filter');

        if (f.halo) f.halo.setAttribute('opacity', isOn || isHi ? '1' : '0');
        for (const s of f.strokes) s.setAttribute('stroke', strokeCol);
        for (const sf of f.solidFills) sf.setAttribute('fill', solidFill);
        for (const bg of f.softFills) bg.setAttribute('fill', softFill);
        if (f.ledBar) f.ledBar.setAttribute('stroke-width', isOn || isHi ? '5' : '3.2');
        if (f.text) f.text.setAttribute('fill', isOn || isHi ? '#ffe2a0' : '#8da2ba');
      }

      for (const sw of entry.switches) {
        sw.box.setAttribute('fill', isOn ? '#f2b857' : '#1b2431');
        sw.box.setAttribute('stroke', isHi ? '#ffffff' : (isOn ? '#ffe4a8' : '#70849c'));
        sw.box.setAttribute('stroke-width', isHi ? '1.9' : '1.3');
        sw.label.setAttribute('fill', isOn ? '#12161d' : '#d2deec');
      }
    }

    if (hoveredTooltipMeta?.kind === 'circuit') {
      renderTooltipContent();
    }
  }

  // ================ 2D ELECTRICAL SOCKETS OVERLAY ================

  function classifySocketKind(raw) {
    const k = String(raw.kind || raw.type || 'single').toLowerCase();
    const gangs = Number(raw.gangs) || 0;
    if (k.includes('3phase') || k.includes('3f') || k.includes('sila') || k.includes('siła') || k.includes('400') || k.includes('indukc')) {
      return { key: '3phase', label: 'SIŁA 3F (400V)', badge: '3F', color: '#60a5fa' };
    }
    if (k.includes('aqua') || k.includes('geberit') || k.includes('bidet')) {
      return { key: 'AquaClean', label: 'AQUACLEAN / WC', badge: 'AQ', color: '#2dd4bf' };
    }
    if (k === 'ac' || k.includes('klima') || k.includes('hvac')) {
      return { key: 'AC', label: 'KLIMATYZACJA AC', badge: 'AC', color: '#67e8f9' };
    }
    if (k === 'smoke-detector') {
      return { key: 'SMOKE', label: `CZUJNIK DYMU X-Sense XS01-M (${raw.sensorCode || 'DYM'})`, badge: raw.sensorCode || 'DYM', color: '#f87171' };
    }
    if (k === 'heat-detector') {
      return { key: 'HEAT', label: `CZUJNIK CIEPŁA X-Sense XH02-M (${raw.sensorCode || 'CIEPŁO'})`, badge: raw.sensorCode || 'CIEPŁO', color: '#fb923c' };
    }
    if (k === 'co-detector') {
      return { key: 'CO', label: `CZUJNIK CZADU+DYMU X-Sense SC07-MR (${raw.sensorCode || 'CO'})`, badge: raw.sensorCode || 'CO', color: '#ef4444' };
    }
    if (k === 'leak-sensor') {
      return { key: 'LEAK', label: `CZUJNIK ZALANIA X-Sense SWS51 (${raw.sensorCode || 'ZAL'})`, badge: raw.sensorCode || 'ZAL', color: '#38bdf8' };
    }
    if (k.includes('heat') || k.includes('grzej') || k.includes('rad') || k.includes('towel')) {
      return { key: 'heater', label: 'GRZEJNIK ELEKTR.', badge: 'GRZ', color: '#38bdf8' };
    }
    if (k.includes('camera') || k === 'cam') {
      return { key: 'CAMERA', label: `KAMERA NVR PoE (${raw.camCode || 'CAM'})`, badge: raw.camCode || 'CAM', color: '#f472b6' };
    }
    if (k.includes('wifi') || k === 'ap') {
      return { key: 'WIFI_AP', label: `ACCESS POINT Wi-Fi 7 PoE+ (${raw.apCode || 'AP'})`, badge: raw.apCode || 'AP', color: '#22d3ee' };
    }
    if (k.includes('fiber') || k.includes('ftth') || k.includes('ont')) {
      return { key: 'FTTH', label: 'ŚWIATŁOWÓD FTTH / ONT (AROT Ø50)', badge: 'FTTH', color: '#4ade80' };
    }
    if (k.includes('rj45-poe')) {
      return { key: 'RJ45', label: 'DZWONEK PoE (1×RJ45 Cat6A · UP-Chime-PoE)', badge: 'PoE', color: '#22d3ee' };
    }
    if (k.includes('rj45-quad') || k === 'lan4') {
      return { key: 'RJ45_4', label: 'GNIAZDO LAN 4×RJ45 Cat6A', badge: '4×LAN', color: '#38bdf8' };
    }
    if (k.includes('rj45') || k === 'lan') {
      return { key: 'RJ45', label: 'GNIAZDO LAN 2×RJ45 Cat6A', badge: '2×LAN', color: '#38bdf8' };
    }
    if (k.includes('ups') || k.includes('rack')) {
      return { key: 'UPS', label: 'ZASILANIE DEDYKOWANE RACK / UPS (2×230V)', badge: 'UPS', color: '#fb923c' };
    }
    if (k.includes('tv') || k.includes('rtv') || k.includes('data') || k.includes('sat')) {
      return { key: 'TV', label: 'RTV / TV / 4×LAN Cat6A', badge: 'TV', color: '#7dd3fc' };
    }
    if (raw.ip === 'IP44' && (k.includes('double') || k.includes('2x'))) {
      return { key: 'splashproof', gangs: 2, label: 'GNIAZDO PODWÓJNE IP44 (2×230V)', badge: '2×IP44', color: '#22d3ee' };
    }
    if (k.includes('splash') || k.includes('ip44') || k.includes('bryzg')) {
      return { key: 'splashproof', label: 'GNIAZDO IP44 (BRYZGOSZCZELNE)', badge: 'IP44', color: '#22d3ee' };
    }
    if (k.includes('island') || k.includes('wysp')) {
      return { key: 'island', label: 'GNIAZDO WYSPY KUCHENNEJ 2×', badge: '2×', color: '#86efac' };
    }
    if (k.includes('appliance') || k.includes('agd') || k.includes('fridge') || k.includes('oven') || k.includes('hood')) {
      return { key: 'appliance', label: 'ZASILANIE AGD (DEDYKOWANE)', badge: 'AGD', color: '#fbbf24' };
    }
    if (k.includes('quad') || k.includes('4x') || gangs >= 4) {
      return { key: 'double', gangs: 4, label: 'GNIAZDO POCZWÓRNE 4×230V', badge: '4×', color: '#38bdf8' };
    }
    if (gangs >= 3 || k.includes('triple') || k.includes('3x')) {
      return { key: 'double', gangs: 3, label: 'GNIAZDO POTRÓJNE 3×', badge: '3×', color: '#38bdf8' };
    }
    if (k.includes('double') || k.includes('2x') || k.includes('podw')) {
      return { key: 'double', gangs: 2, label: 'GNIAZDO 2×', badge: '2×', color: '#38bdf8' };
    }
    return { key: 'single', label: 'GNIAZDO 230V', badge: '', color: '#38bdf8' };
  }

  function resolveSocketHeightCm(raw, floor) {
    if (raw.heightCm !== undefined && raw.heightCm !== null) {
      const num = Number(raw.heightCm);
      if (!Number.isNaN(num)) return Math.round(num);
    }
    if (raw.h !== undefined && raw.h !== null) {
      const str = String(raw.h).replace(/^h\s*=\s*/i, '').trim();
      const num = parseFloat(str);
      if (!Number.isNaN(num)) return num <= 4 ? Math.round(num * 100) : Math.round(num);
    }
    if (raw.height !== undefined && raw.height !== null) {
      const num = Number(raw.height);
      if (!Number.isNaN(num)) return num <= 4 ? Math.round(num * 100) : Math.round(num);
    }
    if (raw.y !== undefined && raw.y !== null) {
      const yVal = Number(raw.y);
      if (!Number.isNaN(yVal)) {
        return Math.max(0, Math.round((floor === 'pietro' && yVal > 2.8 ? yVal - 3.15 : yVal) * 100));
      }
    }
    return 30;
  }

  function buildElectricalSockets(parent, floor, occupiedBoxes = [], insertBeforeNode = null) {
    const floorSockets = normalizedSockets.filter((s) => {
      if (s.floor) return s.floor === floor;
      return floor === 'pietro' ? (Number(s.y) || 0) >= 2.5 : (Number(s.y) || 0) < 2.5;
    });
    if (!floorSockets.length) return;

    const g = el('g', { id: 'layer-sockets' });
    if (insertBeforeNode && insertBeforeNode.parentNode === parent) {
      parent.insertBefore(g, insertBeforeNode);
    } else {
      parent.appendChild(g);
    }

    const minX = 12;
    const maxX = HOUSE.W * M - 12;
    const minY = 12;
    const maxY = HOUSE.D * M - 12;

    const getWallBasis = (wall) => {
      if (wall === 'E') return { nx: -1, ny: 0, tx: 0, ty: 1 };
      if (wall === 'W') return { nx: 1, ny: 0, tx: 0, ty: 1 };
      if (wall === 'S') return { nx: 0, ny: -1, tx: 1, ty: 0 };
      return { nx: 0, ny: 1, tx: 1, ty: 0 }; // 'N' or fallback
    };

    const socketItems = floorSockets.map((s, idx) => ({
      raw: s,
      idx,
      x: Math.abs(s.x) > 25 ? s.x : s.x * M,
      y: Math.abs(s.z) > 25 ? s.z : s.z * M,
      wall: s.wall || '',
      spec: classifySocketKind(s),
    }));

    // Parter Fiber-Optic (Światłowód AROT Ø50) entry path from South street -> Kotłownia -> corridor partition chase (bypassing Pokój gościnny) -> under-stair 12U RACK
    if (floor === 'parter') {
      const fg = el('g', { id: 'layer-fiber-route', 'pointer-events': 'none' }, g);
      el('path', {
        d: 'M 60 882 L 60 815 L 60 618 L 236 618 L 236 390 L 542 390 L 542 266 L 651 266 L 651 202',
        fill: 'none', stroke: '#4ade80', 'stroke-width': 2.0,
        'stroke-dasharray': '7 4', 'stroke-linejoin': 'round', opacity: '0.82',
      }, fg);
      // Street entry arrow tip at South boundary
      el('polygon', { points: '60,860 55,872 65,872', fill: '#4ade80', opacity: '0.9' }, fg);
      // Clean collision-free pill label inside Kotłownia (below Kotłownia room label, clear of South dims)
      const fLx = 104;
      const fLy = 790;
      el('rect', {
        x: fLx - 44, y: fLy - 9, width: 88, height: 18, rx: 4,
        fill: 'rgba(13, 30, 22, 0.92)', stroke: '#4ade80', 'stroke-width': 1.1,
      }, fg);
      const ft = el('text', {
        x: fLx, y: fLy + 0.5, fill: '#86efac', 'font-size': '7.6', 'font-family': 'Consolas, monospace',
        'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
      }, fg);
      ft.textContent = 'ŚWIATŁOWÓD Ø50';
      occupiedBoxes.push({ x0: fLx - 46, y0: fLy - 11, x1: fLx + 46, y1: fLy + 11 });
    }

    // Place technical/larger badge icons first so small symbols wrap cleanly around them
    const placedRecords = [];
    for (const item of socketItems) {
      const s = item.raw;
      const spec = item.spec;
      if (spec.key === 'WIFI_AP' || spec.key === 'CAMERA' || spec.key === 'SMOKE' || spec.key === 'HEAT' || spec.key === 'LEAK') {
        // Ceiling / Floor / Exterior nodes sit at exact architectural coordinates
        const px = item.x;
        const py = item.y;
        const rBox = (spec.key === 'CAMERA' || spec.key === 'SMOKE' || spec.key === 'HEAT' || spec.key === 'LEAK') ? 10 : 12;
        occupiedBoxes.push({ x0: px - rBox, y0: py - rBox, x1: px + rBox, y1: py + rBox });
        const extBasis = s.exterior
          ? (item.wall === 'E' ? { nx: 1, ny: 0, tx: 0, ty: 1 }
            : item.wall === 'W' ? { nx: -1, ny: 0, tx: 0, ty: 1 }
            : item.wall === 'N' ? { nx: 0, ny: -1, tx: 1, ty: 0 }
            : { nx: 0, ny: 1, tx: 1, ty: 0 })
          : { nx: 0, ny: 1, tx: 1, ty: 0 };
        placedRecords.push({ item, s, spec, px, py, ...extBasis });
        continue;
      }

      const { nx, ny, tx, ty } = getWallBasis(item.wall);
      const isBadge = !['single', 'double', 'splashproof'].includes(spec.key);
      const iconHW = spec.key === 'RJ45' || spec.key === 'RJ45_4' || spec.key === 'FTTH' ? 13 : (isBadge ? 10.5 : 8);
      const iconHH = isBadge ? 7.5 : 8;

      const idealX = item.x + nx * 13;
      const idealY = item.y + ny * 13;

      // Build ordered candidate positions near wall mount so icons NEVER collide with switches, text, cabinets or other icons
      const candidates = [];
      for (const inw of [13, 28, 42, 58, 72]) {
        for (const lat of [0, -18, 18, -32, 32, -46, 46]) {
          const cx = item.x + nx * inw + tx * lat;
          const cy = item.y + ny * inw + ty * lat;
          if (cx - iconHW < minX || cx + iconHW > maxX || cy - iconHH < minY || cy + iconHH > maxY) continue;
          const dist = Math.hypot(cx - idealX, cy - idealY) + (inw > 13 ? 3 : 0);
          candidates.push({ cx, cy, dist });
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);

      let px = Math.max(minX + iconHW, Math.min(maxX - iconHW, idealX));
      let py = Math.max(minY + iconHH, Math.min(maxY - iconHH, idealY));
      for (const cand of candidates) {
        const box = { x0: cand.cx - iconHW, y0: cand.cy - iconHH, x1: cand.cx + iconHW, y1: cand.cy + iconHH };
        if (!hasBoxCollision(box, occupiedBoxes, 2)) {
          px = cand.cx;
          py = cand.cy;
          break;
        }
      }

      occupiedBoxes.push({ x0: px - iconHW, y0: py - iconHH, x1: px + iconHW, y1: py + iconHH });
      placedRecords.push({ item, s, spec, px, py, nx, ny, tx, ty });
    }

    for (const rec of placedRecords) {
      const { item, s, spec, px, py, nx, ny, tx, ty } = rec;
      const hCm = resolveSocketHeightCm(s, floor);
      const isNamedNode = ['WIFI_AP', 'CAMERA', 'SMOKE', 'HEAT', 'CO', 'LEAK'].includes(spec.key);
      const hLabel = isNamedNode ? spec.badge : `h=${hCm}`;

      const sg = el('g', {
        class: 'svg-socket',
        'data-socket-id': s.id || `sock_${floor}_${item.idx}`,
      }, g);
      sg.style.cursor = 'pointer';

      // Subtle leader tick if icon shifted off its immediate wall anchor to clear a switch gang
      if (!isNamedNode && Math.hypot(px - item.x, py - item.y) > 20) {
        el('line', {
          x1: item.x, y1: item.y, x2: px, y2: py,
          stroke: spec.color, 'stroke-width': 0.9, 'stroke-dasharray': '2.5 2.5',
          opacity: '0.45', 'pointer-events': 'none',
        }, sg);
      }

      // Invisible generous hover hit target
      el('circle', { cx: px, cy: py, r: 15, fill: 'transparent' }, sg);

      // Hover highlight ring (hidden until pointerenter)
      const ring = el('circle', {
        cx: px, cy: py, r: 11.5,
        fill: 'rgba(56, 189, 248, 0.14)', stroke: '#7dd3fc', 'stroke-width': 1.4,
        opacity: '0',
      }, sg);

      // Orient socket semicircle stem toward the room based on wall
      let rot = 0;
      if (item.wall === 'N') rot = 180;
      else if (item.wall === 'E') rot = -90;
      else if (item.wall === 'W') rot = 90;

      const iconG = el('g', { transform: `translate(${px.toFixed(1)}, ${py.toFixed(1)})` }, sg);

      if (spec.key === 'single' || spec.key === 'double' || spec.key === 'splashproof') {
        const og = el('g', { transform: `rotate(${rot})` }, iconG);
        // Architectural socket symbol: stem + semicircle facing inward
        el('line', { x1: 0, y1: 6.5, x2: 0, y2: 1.5, stroke: spec.color, 'stroke-width': 1.8 }, og);
        el('path', {
          d: 'M -6 1.5 A 6 6 0 0 1 6 1.5',
          fill: 'rgba(13, 24, 36, 0.92)', stroke: spec.color, 'stroke-width': 1.8, 'stroke-linecap': 'round',
        }, og);
        // Protective earth tick
        el('line', { x1: 0, y1: -4.5, x2: 0, y2: -7.5, stroke: '#5eead4', 'stroke-width': 1.5 }, og);
        if (spec.key === 'double') {
          if (spec.gangs >= 3) {
            el('line', { x1: -4.2, y1: -1.8, x2: -4.2, y2: -6.0, stroke: spec.color, 'stroke-width': 1.25 }, og);
            el('line', { x1: 4.2, y1: -1.8, x2: 4.2, y2: -6.0, stroke: spec.color, 'stroke-width': 1.25 }, og);
            el('circle', { cx: 0, cy: -1.2, r: 1.5, fill: '#bae6fd' }, og);
          } else {
            el('line', { x1: -3.2, y1: -2.2, x2: -3.2, y2: -6.2, stroke: spec.color, 'stroke-width': 1.3 }, og);
            el('line', { x1: 3.2, y1: -2.2, x2: 3.2, y2: -6.2, stroke: spec.color, 'stroke-width': 1.3 }, og);
          }
        } else if (spec.key === 'splashproof') {
          // Hinged IP44 protective flap cap bar across socket mouth
          el('line', { x1: -6.5, y1: 1.5, x2: 6.5, y2: 1.5, stroke: '#5eead4', 'stroke-width': 2.0, 'stroke-linecap': 'round' }, og);
        }
      } else if (spec.key === 'island') {
        el('rect', {
          x: -9.5, y: -6, width: 19, height: 12, rx: 3,
          fill: 'rgba(20, 26, 22, 0.95)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        el('circle', { cx: -3.8, cy: 0, r: 2.4, fill: 'none', stroke: spec.color, 'stroke-width': 1.3 }, iconG);
        el('circle', { cx: 3.8, cy: 0, r: 2.4, fill: 'none', stroke: spec.color, 'stroke-width': 1.3 }, iconG);
      } else if (spec.key === 'appliance') {
        el('rect', {
          x: -10, y: -6.2, width: 20, height: 12.4, rx: 2.5,
          fill: 'rgba(34, 24, 10, 0.94)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.5, fill: '#fde68a', 'font-size': '6.5', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = 'AGD';
      } else if (spec.key === '3phase') {
        // 3-phase technical triangle badge
        el('polygon', {
          points: '0,-8 8,6 -8,6',
          fill: 'rgba(15, 28, 46, 0.94)', stroke: spec.color, 'stroke-width': 1.7, 'stroke-linejoin': 'round',
        }, iconG);
        const bt = el('text', {
          x: 0, y: 3.2, fill: '#bae6fd', 'font-size': '6.8', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = '3F';
      } else if (spec.key === 'TV') {
        el('rect', {
          x: -9, y: -6.5, width: 18, height: 13, rx: 2.5,
          fill: 'rgba(15, 26, 44, 0.94)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.5, fill: '#e0f2fe', 'font-size': '7.5', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = 'TV';
      } else if (spec.key === 'AquaClean') {
        el('circle', {
          cx: 0, cy: 0, r: 7.5,
          fill: 'rgba(13, 36, 38, 0.94)', stroke: spec.color, 'stroke-width': 1.6,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.6, fill: '#99f6e4', 'font-size': '6.8', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = 'AQ';
      } else if (spec.key === 'AC') {
        el('rect', {
          x: -9.5, y: -6.5, width: 19, height: 13, rx: 3,
          fill: 'rgba(12, 34, 44, 0.94)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.5, fill: '#cffafe', 'font-size': '7.5', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = 'AC';
      } else if (spec.key === 'heater') {
        el('rect', {
          x: -10, y: -6.5, width: 20, height: 13, rx: 2.5,
          fill: 'rgba(13, 28, 42, 0.94)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        el('path', {
          d: 'M -6 2 Q -3 -3 0 2 T 6 2',
          fill: 'none', stroke: '#5eead4', 'stroke-width': 1.4, 'stroke-linecap': 'round',
        }, iconG);
      } else if (spec.key === 'RJ45' || spec.key === 'RJ45_4') {
        el('rect', {
          x: -12, y: -6.5, width: 24, height: 13, rx: 2.5,
          fill: 'rgba(10, 30, 46, 0.95)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.6, fill: '#bae6fd', 'font-size': '6.2', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = spec.badge || (spec.key === 'RJ45_4' ? '4×LAN' : '2×LAN');
      } else if (spec.key === 'CAMERA') {
        // Exterior PoE turret camera symbol with directional field-of-view cone
        const fovRot = item.wall === 'N' ? -90 : (item.wall === 'S' ? 90 : (item.wall === 'W' ? 180 : 0));
        const cg = el('g', { transform: `rotate(${fovRot})` }, iconG);
        el('path', {
          d: 'M 0 0 L 24 -13 A 27 27 0 0 1 24 13 Z',
          fill: 'rgba(244, 114, 182, 0.14)', stroke: 'rgba(244, 114, 182, 0.50)',
          'stroke-width': 1.0, 'stroke-dasharray': '3 3', 'pointer-events': 'none',
        }, cg);
        el('circle', {
          cx: 0, cy: 0, r: 6.8,
          fill: '#2b1222', stroke: '#f472b6', 'stroke-width': 1.7,
        }, cg);
        el('circle', { cx: 2.2, cy: 0, r: 2.4, fill: '#fbcfe8' }, cg);
      } else if (spec.key === 'UPS') {
        el('rect', {
          x: -10.5, y: -6.5, width: 21, height: 13, rx: 2.5,
          fill: 'rgba(42, 22, 12, 0.95)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.6, fill: '#fed7aa', 'font-size': '6.8', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = 'UPS';
      } else if (spec.key === 'FTTH') {
        el('rect', {
          x: -12, y: -6.5, width: 24, height: 13, rx: 2.5,
          fill: 'rgba(12, 34, 22, 0.95)', stroke: spec.color, 'stroke-width': 1.5,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.6, fill: '#86efac', 'font-size': '6.4', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = 'FTTH';
      } else if (spec.key === 'WIFI_AP') {
        // Subtle Wi-Fi coverage wave rings + minimalist Ø16 cm PoE ceiling AP puck
        el('circle', {
          cx: 0, cy: 0, r: 24, fill: 'rgba(34, 211, 238, 0.05)',
          stroke: 'rgba(34, 211, 238, 0.30)', 'stroke-width': 1.0, 'stroke-dasharray': '4 4',
          'pointer-events': 'none',
        }, iconG);
        el('circle', {
          cx: 0, cy: 0, r: 14, fill: 'none',
          stroke: 'rgba(34, 211, 238, 0.55)', 'stroke-width': 1.1,
          'pointer-events': 'none',
        }, iconG);
        el('circle', {
          cx: 0, cy: 0, r: 7.5,
          fill: '#0f2736', stroke: '#22d3ee', 'stroke-width': 1.8,
        }, iconG);
        el('circle', { cx: 0, cy: 0, r: 2.6, fill: '#67e8f9' }, iconG);
      } else if (spec.key === 'SMOKE' || spec.key === 'HEAT' || spec.key === 'CO' || spec.key === 'LEAK') {
        const bgMap = { SMOKE: '#341315', HEAT: '#361f0e', CO: '#3b1111', LEAK: '#0d2638' };
        const txtMap = { SMOKE: 'S', HEAT: '°C', CO: 'CO', LEAK: 'H₂O' };
        el('circle', {
          cx: 0, cy: 0, r: 7.5,
          fill: bgMap[spec.key], stroke: spec.color, 'stroke-width': 1.7,
        }, iconG);
        const bt = el('text', {
          x: 0, y: 0.6, fill: '#fef2f2', 'font-size': spec.key === 'LEAK' ? '5.4' : '6.8', 'font-family': 'Consolas, monospace',
          'font-weight': '700', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        }, iconG);
        bt.textContent = txtMap[spec.key];
      }

      // Collision-free height label placement around icon (never overlaps switches, room labels, furniture text or other sockets)
      const lblHW = (hLabel.length * 5.2 + 4) * 0.5;
      const lblHH = 5.6;
      const rawOffsets = spec.key === 'CAMERA'
        ? [
            [tx * 28, ty * 28],
            [-tx * 28, -ty * 28],
            [0, -18],
            [0, 18],
            [nx * 24, ny * 24],
            [tx * 34, ty * 34],
            [-tx * 34, -ty * 34],
          ]
        : [
            [nx * 14, ny * 14],
            [0, -14],
            [0, 14],
            [tx * 22, ty * 22],
            [-tx * 22, -ty * 22],
            [nx * 18 + tx * 14, ny * 18 + ty * 14],
            [nx * 18 - tx * 14, ny * 18 - ty * 14],
            [nx * 24, ny * 24],
            [-nx * 14, -ny * 14],
            [tx * 26, ty * 26 - 10],
            [-tx * 26, -ty * 26 - 10],
            [tx * 26, ty * 26 + 10],
            [-tx * 26, -ty * 26 + 10],
            [0, -24],
            [0, 24],
            [nx * 30, ny * 30],
            [nx * 24 + tx * 24, ny * 24 + ty * 24],
            [nx * 24 - tx * 24, ny * 24 - ty * 24],
            [-nx * 18 + tx * 18, -ny * 18 + ty * 18],
            [-nx * 18 - tx * 18, -ny * 18 - ty * 18],
            [0, -34],
            [0, 34],
            [nx * 36, ny * 36],
            [nx * 44, ny * 44],
            [-nx * 24, -ny * 24],
            [-nx * 32, -ny * 32],
            [-nx * 24 + tx * 16, -ny * 24 + ty * 16],
            [-nx * 24 - tx * 16, -ny * 24 - ty * 16],
            [tx * 34, ty * 34],
            [-tx * 34, -ty * 34],
            [0, -46],
            [0, 46],
            [nx * 24, ny * 24 + 34],
            [nx * 24, ny * 24 - 34],
            [nx * 52, ny * 52],
          ];

      let lx = px + (spec.key === 'CAMERA' ? tx * 28 : nx * 24);
      let ly = py + (spec.key === 'CAMERA' ? ty * 28 : ny * 24);
      const minLabelX = s.exterior ? -115 : 4;
      const maxLabelX = s.exterior ? HOUSE.W * M + 120 : HOUSE.W * M - 4;
      const minLabelY = s.exterior ? -64 : 4;
      const maxLabelY = s.exterior ? HOUSE.D * M + 68 : HOUSE.D * M - 4;
      for (const [dx, dy] of rawOffsets) {
        const cx = px + dx;
        const cy = py + dy;
        if (cx - lblHW < minLabelX || cx + lblHW > maxLabelX || cy - lblHH < minLabelY || cy + lblHH > maxLabelY) continue;
        const box = { x0: cx - lblHW, y0: cy - lblHH, x1: cx + lblHW, y1: cy + lblHH };
        if (!hasBoxCollision(box, occupiedBoxes, 1.5)) {
          lx = cx;
          ly = cy;
          break;
        }
      }
      occupiedBoxes.push({ x0: lx - lblHW, y0: ly - lblHH, x1: lx + lblHW, y1: ly + lblHH });

      if (spec.key === 'WIFI_AP' || spec.key === 'CAMERA') {
        const isCam = spec.key === 'CAMERA';
        el('rect', {
          x: (lx - lblHW - 2).toFixed(1), y: (ly - lblHH - 0.5).toFixed(1),
          width: (lblHW * 2 + 4).toFixed(1), height: (lblHH * 2 + 1).toFixed(1), rx: 3,
          fill: isCam ? 'rgba(38, 14, 28, 0.92)' : 'rgba(11, 28, 40, 0.92)',
          stroke: isCam ? '#f472b6' : '#22d3ee', 'stroke-width': 1.0,
          'pointer-events': 'none',
        }, sg);
      }

      const ht = el('text', {
        x: lx.toFixed(1), y: ly.toFixed(1),
        fill: spec.key === 'CAMERA' ? '#fbcfe8'
          : (spec.key === 'WIFI_AP' ? '#a5f3fc'
          : (spec.key === 'FTTH' ? '#86efac'
          : (spec.key === 'UPS' ? '#fed7aa' : '#7dd3fc'))),
        'font-size': '7.5', 'font-family': 'Consolas, monospace',
        'font-weight': isNamedNode ? '700' : '600',
        'text-anchor': 'middle', 'dominant-baseline': 'middle',
        opacity: '0.94', 'pointer-events': 'none',
      }, sg);
      ht.textContent = hLabel;

      const metaParts = [
        s.zone || s.room || '',
        item.wall ? (item.wall === 'CEIL' ? 'sufit' : `ściana ${item.wall}`) : '',
        s.ip ? String(s.ip) : '',
        s.circuit ? `obw. ${s.circuit}` : '',
      ].filter(Boolean);

      const tooltipPayload = {
        typeLabel: spec.label,
        hLabel: `h=${hCm} cm`,
        title: s.label || s.name || spec.label,
        meta: metaParts.join(' · '),
        note: s.note || s.desc || '',
      };

      sg.addEventListener('pointerenter', (e) => {
        if (currentState?.rulerMode) return;
        ring.setAttribute('opacity', '1');
        hoveredTooltipMeta = { kind: 'socket', socket: tooltipPayload, clientX: e.clientX, clientY: e.clientY };
        renderTooltipContent();
      });
      sg.addEventListener('pointermove', (e) => {
        if (hoveredTooltipMeta?.kind === 'socket') {
          hoveredTooltipMeta.clientX = e.clientX;
          hoveredTooltipMeta.clientY = e.clientY;
          renderTooltipContent();
        }
      });
      sg.addEventListener('pointerleave', () => {
        ring.setAttribute('opacity', '0');
        hideTooltip();
      });
    }
  }

  // ================ MAIN RENDER ================

  function render(state) {
    currentState = state;
    svgEl.classList.toggle('ruler-mode', Boolean(state.rulerMode));

    const floorKey = getActiveFloorKey();
    if (floorKey !== lastRulerFloor) {
      lastRulerFloor = floorKey;
      // Clear any half-drawn preview when switching floors so measurements stay per-floor
      rulerStart = null;
      rulerCursor = null;
    }

    const structureKey = [
      state.planFloor,
      state.show2DDims ? 1 : 0,
      state.show2DSwings ? 1 : 0,
      state.show2DCircuits ? 1 : 0,
      state.show2DSockets ? 1 : 0,
    ].join('|');

    if (structureKey !== lastStructureKey) {
      lastStructureKey = structureKey;
      hideTooltip();

      while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
      applyViewBox();

      buildDefs(svgEl);
      buildGrid(svgEl);
      buildShellAndRooms(svgEl, state.planFloor);
      buildStaircase(svgEl, state.planFloor);
      buildExteriorOpenings(svgEl, state.planFloor, state.show2DSwings);
      buildFurniture(svgEl, state.planFloor);
      buildInteriorDoors(svgEl, state.planFloor, state.show2DSwings);
      const occupiedBoxes = [];
      buildRoomLabelsAndDims(svgEl, state.planFloor, state.show2DDims, occupiedBoxes);
      let circuitsLayer = null;
      if (state.show2DCircuits) {
        circuitsLayer = buildElectricalCircuits(svgEl, state.planFloor, occupiedBoxes);
      } else {
        circuitDomMap.clear();
      }
      if (state.show2DSockets) {
        buildElectricalSockets(svgEl, state.planFloor, occupiedBoxes, circuitsLayer);
      }

      rulerLayer = el('g', { id: 'layer-ruler' }, svgEl);
      renderRulerLayer();
    }

    if (state.show2DCircuits) {
      updateElectricalStyles(state);
    }
    updateRulerUI();
  }

  // ================ PAN, ZOOM & RULER EVENTS ================

  svgEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 0.88 : 1.14;
    const nextW = Math.max(320, Math.min(3400, vb.w * factor));
    const scale = nextW / vb.w;
    const nextH = vb.h * scale;
    const pt = clientToSvg(e.clientX, e.clientY);
    vb.x = pt.x - (pt.x - vb.x) * scale;
    vb.y = pt.y - (pt.y - vb.y) * scale;
    vb.w = nextW;
    vb.h = nextH;
    applyViewBox();
  }, { passive: false });

  svgEl.addEventListener('pointerdown', (e) => {
    const rulerActive = Boolean(currentState?.rulerMode);
    if (e.button === 1 || e.button === 2 || (!rulerActive && e.button === 0)) {
      if (e.target.closest?.('.svg-circuit') && e.button === 0) return;
      isPanning = true;
      panMoved = false;
      panLastClient = { x: e.clientX, y: e.clientY };
      svgEl.setPointerCapture?.(e.pointerId);
    }
  });

  svgEl.addEventListener('pointermove', (e) => {
    if (isPanning && panLastClient) {
      const rect = svgEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dx = e.clientX - panLastClient.x;
        const dy = e.clientY - panLastClient.y;
        if (Math.hypot(dx, dy) > 2) panMoved = true;
        const scale = Math.max(vb.w / rect.width, vb.h / rect.height);
        vb.x -= dx * scale;
        vb.y -= dy * scale;
        panLastClient = { x: e.clientX, y: e.clientY };
        applyViewBox();
      }
      return;
    }

    if (currentState?.rulerMode && rulerStart) {
      const pt = clientToSvg(e.clientX, e.clientY);
      if (e.shiftKey) {
        if (Math.abs(pt.x - rulerStart.x) > Math.abs(pt.y - rulerStart.y)) {
          pt.y = rulerStart.y;
        } else {
          pt.x = rulerStart.x;
        }
      }
      rulerCursor = pt;
      renderRulerLayer();
    }
  });

  svgEl.addEventListener('pointerup', (e) => {
    if (isPanning) {
      isPanning = false;
      panLastClient = null;
      svgEl.releasePointerCapture?.(e.pointerId);
      if (panMoved) return;
    }

    if (currentState?.rulerMode && e.button === 0) {
      const pt = clientToSvg(e.clientX, e.clientY);
      if (!rulerStart) {
        rulerStart = pt;
        rulerCursor = pt;
      } else {
        if (e.shiftKey) {
          if (Math.abs(pt.x - rulerStart.x) > Math.abs(pt.y - rulerStart.y)) {
            pt.y = rulerStart.y;
          } else {
            pt.x = rulerStart.x;
          }
        }
        if (Math.hypot(pt.x - rulerStart.x, pt.y - rulerStart.y) >= 3) {
          getFloorRulerSegments().push({ p1: rulerStart, p2: pt });
        }
        rulerStart = null;
        rulerCursor = null;
      }
      renderRulerLayer();
    }
  });

  svgEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (currentState?.rulerMode && rulerStart) {
      rulerStart = null;
      rulerCursor = null;
      renderRulerLayer();
    }
  });

  svgEl.addEventListener('dblclick', (e) => {
    if (currentState?.rulerMode) return;
    if (e.target.closest?.('.svg-circuit')) return;
    Object.assign(vb, DEFAULT_VB);
    applyViewBox();
  });

  // ================ SVG EXPORT ================

  function exportSVG() {
    const floor = currentState?.planFloor || 'parter';
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', SVG_NS);
    clone.setAttribute('width', String(DEFAULT_VB.w));
    clone.setAttribute('height', String(DEFAULT_VB.h));
    clone.setAttribute('viewBox', `${DEFAULT_VB.x} ${DEFAULT_VB.y} ${DEFAULT_VB.w} ${DEFAULT_VB.h}`);

    const bg = document.createElementNS(SVG_NS, 'rect');
    bg.setAttribute('x', String(DEFAULT_VB.x));
    bg.setAttribute('y', String(DEFAULT_VB.y));
    bg.setAttribute('width', String(DEFAULT_VB.w));
    bg.setAttribute('height', String(DEFAULT_VB.h));
    bg.setAttribute('fill', '#11161e');
    clone.insertBefore(bg, clone.firstChild);

    const serializer = new XMLSerializer();
    const source = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(clone);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = floor === 'pietro' ? 'sasiedzka-pietro.svg' : 'sasiedzka-parter.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { render, clearRuler, exportSVG };
}

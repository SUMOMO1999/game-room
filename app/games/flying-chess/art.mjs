import { ART_VERSION, BOARD_VERSION, SIDES, RING_CELLS, HOME_CELLS, LAUNCH_CELLS,
  HANGAR_CELLS, boardPosition } from './board.mjs';

// Original airfield artwork. The 600 × 600 coordinates belong to board.mjs.
const INK = '#122631';
const IVORY = '#fff3db';
const planePath = 'M0,-12 C2,-12 3,-10 3,-7 L3,-2 L12,4 L12,7 L3,4 L3,8 L7,11 L7,13 L0,11 L-7,13 L-7,11 L-3,8 L-3,4 L-12,7 L-12,4 L-3,-2 L-3,-7 C-3,-10 -2,-12 0,-12 Z';
const sideById = new Map(SIDES.map(side => [side.id, side]));
const sideLights = { red: '#ff9b88', blue: '#a6dcff', yellow: '#f8d486', green: '#a8e6be' };
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
const text = (x, y, value, size = 12, fill = INK, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${escape(value)}</text>`;

function marker(side, x, y, size) {
  const color = side.color;
  if (side.marker === 'circle') return `<circle cx="${x}" cy="${y}" r="${size / 2}" fill="${color}"/>`;
  if (side.marker === 'square') return `<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" rx="1" fill="${color}"/>`;
  if (side.marker === 'diamond') return `<path d="M${x},${y - size / 2} L${x + size / 2},${y} L${x},${y + size / 2} L${x - size / 2},${y} Z" fill="${color}"/>`;
  return `<path d="M${x},${y - size / 2} L${x + size / 2},${y + size / 2} L${x - size / 2},${y + size / 2} Z" fill="${color}"/>`;
}

function boardBase() {
  const hangarBoxes = [[34, 34], [424, 34], [424, 424], [34, 424]];
  const hangars = SIDES.map(side => {
    const [x, y] = hangarBoxes[side.index];
    const light = sideLights[side.id];
    const slots = HANGAR_CELLS.filter(cell => cell.side === side.id).map(cell => {
      const px = cell.x - x, py = cell.y - y;
      return `<circle cx="${px}" cy="${py}" r="22" fill="${INK}" stroke="${light}" stroke-opacity=".62" stroke-dasharray="5 4"/>
        <circle cx="${px}" cy="${py}" r="17" fill="none" stroke="#99bdc3" stroke-opacity=".23"/>
        ${text(px, py + 5, cell.number, 13, light, 'text-anchor="middle"')}`;
    }).join('');
    return `<g data-region="${side.id}-hangar" transform="translate(${x} ${y})">
      <rect y="4" width="142" height="142" rx="14" fill="#091920"/>
      <rect width="142" height="142" rx="14" fill="#193540" stroke="${light}" stroke-opacity=".64" stroke-width="1.5"/>
      <rect x="4" y="4" width="134" height="134" rx="11" fill="${side.color}" opacity=".34"/>
      <path d="M12,32 H130 M12,130 L28,114 M130,130 L114,114" fill="none" stroke="${light}" stroke-opacity=".46"/>
      <rect x="10" y="10" width="17" height="17" rx="4" fill="${side.tint}"/>${marker(side, 18.5, 18.5, 9)}
      ${text(33, 24, `${side.label}机库`, 13, IVORY, 'font-weight="750"')}${slots}</g>`;
  }).join('');
  const ringPoints = [...RING_CELLS, RING_CELLS[0]].map(cell => `${cell.x},${cell.y}`).join(' ');
  const ring = RING_CELLS.map(cell => {
    const side = sideById.get(cell.side);
    return `<g data-cell-id="${cell.id}" transform="translate(${cell.x} ${cell.y})"><title>${escape(cell.label)}</title>
      <circle cy="1.7" r="13.6" fill="#10202a"/>
      <circle r="13.2" fill="${side.tint}" stroke="${sideLights[side.id]}" stroke-width="1.5"/>
      <circle r="8.8" fill="${side.color}" opacity=".22"/>${marker(side, 0, 0, 7)}</g>`;
  }).join('');
  const homeLanes = SIDES.map(side => `<g data-home-lane="${side.id}" transform="rotate(${side.index * 90} 300 300)">
    <path d="M96,282 H267 V274 L294,300 L267,326 V318 H96 Z" fill="${side.color}" stroke="${sideLights[side.id]}" stroke-width="1.5"/>
    <path d="M104 300 H286" stroke="${sideLights[side.id]}" stroke-width="1.5" stroke-dasharray="4 4" opacity=".66"/></g>`).join('');
  const homes = HOME_CELLS.map(cell => {
    const side = sideById.get(cell.side);
    return `<g data-cell-id="${cell.id}" data-safe-home="true"><title>${escape(cell.label)}</title><circle cx="${cell.x}" cy="${cell.y}" r="10.5" fill="${side.tint}" stroke="${INK}" stroke-width="1.2"/>
      ${text(cell.x, cell.y + 4, cell.number === 6 ? '✓' : cell.number, 11, side.color, 'text-anchor="middle" font-weight="700"')}</g>`;
  }).join('');
  const launch = LAUNCH_CELLS.map(cell => {
    const side = sideById.get(cell.side), first = boardPosition(cell.side, 0);
    return `<g data-cell-id="${cell.id}"><title>${escape(cell.label)}</title><path d="M${cell.x},${cell.y} L${first.x},${first.y}" fill="none" stroke="${sideLights[side.id]}" stroke-width="2" stroke-dasharray="3 3"/>
      <circle cx="${cell.x}" cy="${cell.y}" r="17" fill="${side.color}" stroke="${sideLights[side.id]}" stroke-width="2"/>
      <circle cx="${cell.x}" cy="${cell.y}" r="11.5" fill="${side.tint}"/>
      ${marker(side, cell.x, cell.y, 9)}${text(cell.x, cell.y + 31, '起飞', 12, IVORY, 'text-anchor="middle" class="airfield-note"')}</g>`;
  }).join('');
  const flights = SIDES.map(side => {
    const from = boardPosition(side.id, 17), to = boardPosition(side.id, 29);
    return `<g data-flight-side="${side.id}" stroke="${sideLights[side.id]}" opacity=".58" fill="none">
      <path d="M${from.x},${from.y} L${to.x},${to.y}" stroke-width="2" stroke-dasharray="6 6"/>
      <circle cx="${from.x}" cy="${from.y}" r="18"/><circle cx="${to.x}" cy="${to.y}" r="18"/></g>`;
  }).join('');
  const surveyLines = Array.from({ length: 13 }, (_, index) => 60 + index * 40)
    .map(at => `M${at} 17 V583 M17 ${at} H583`).join(' ');
  const corners = [0, 90, 180, 270].map(angle =>
    `<path transform="rotate(${angle} 300 300)" d="M16 69 V24 Q16 16 24 16 H69 M96 16 H134 M16 96 V134"/>`).join('');
  return `<rect width="600" height="600" rx="18" fill="#10252e"/>
    <rect x="7" y="7" width="586" height="586" rx="14" fill="#1a3440" stroke="#6f9397" stroke-width="1.25"/>
    <path d="${surveyLines}" fill="none" stroke="#9fbdbe" stroke-opacity=".11"/>
    <g fill="none" stroke="#ecd698" stroke-opacity=".71" stroke-width="2.5">${corners}</g>
    <circle cx="300" cy="300" r="108" fill="#284854" opacity=".45"/>
    <circle cx="300" cy="300" r="107" fill="none" stroke="#9dc5c8" stroke-opacity=".24" stroke-dasharray="2 6"/>
    ${hangars}
    <g fill="none" stroke-linejoin="round"><polyline points="${ringPoints}" stroke="#0d2330" stroke-width="33"/>
      <polyline points="${ringPoints}" stroke="#547680" stroke-width="27"/>
      <polyline points="${ringPoints}" stroke="#b5c9c2" stroke-width="1.5" stroke-dasharray="3 4"/></g>
    ${flights}${homeLanes}${ring}${homes}${launch}
    <circle cx="300" cy="300" r="8" fill="${INK}" stroke="#f2cd85" stroke-width="1.5"/>
    <path d="M300 295 V305 M295 300 H305" stroke="#f2cd85" stroke-width="1.5"/>`;
}
const airfield = boardBase();

function validatePlanes(planes) {
  if (!Array.isArray(planes)) throw new TypeError('Planes must be an array');
  const ids = new Set(), numbers = new Set();
  for (const plane of planes) {
    if (!plane || typeof plane.id !== 'string' || !plane.id || !sideById.has(plane.side)) {
      throw new TypeError('Each plane needs a stable id and a known side');
    }
    if (!Number.isInteger(plane.number) || plane.number < 1 || plane.number > 4) {
      throw new RangeError('Each plane needs a stable number from 1 to 4');
    }
    boardPosition(plane.side, plane.progress, plane.number);
    if (ids.has(plane.id) || numbers.has(`${plane.side}:${plane.number}`)) {
      throw new TypeError('Plane ids and side numbers must be unique');
    }
    ids.add(plane.id); numbers.add(`${plane.side}:${plane.number}`);
  }
}

function routeArt(route, planes) {
  const plane = planes.find(item => item.id === route.planeId);
  if (!plane || route.side !== plane.side || route.from !== plane.progress || !Array.isArray(route.segments)
      || !Array.isArray(route.landings)) throw new TypeError('Route must describe a displayed plane');
  const side = sideById.get(route.side);
  const styles = {
    walk: { color: IVORY, dash: '' }, launch: { color: sideLights[side.id], dash: '' },
    jump: { color: '#ffcf7e', dash: '9 6' }, fly: { color: '#99e7fa', dash: '3 6' },
    bounce: { color: '#ffaf90', dash: '2 3' },
  };
  const segments = route.segments.map(segment => {
    const style = styles[segment.kind];
    if (!style || !Array.isArray(segment.steps)) throw new TypeError('Unknown route segment');
    const progress = [segment.from, ...segment.steps, segment.to].filter((value, index, values) =>
      index === 0 || value !== values[index - 1]);
    const points = progress.map(value => boardPosition(route.side, value, plane.number));
    if (points.length < 2) return '';
    const coordinates = points.map(point => `${point.x},${point.y}`).join(' ');
    const [before, end] = points.slice(-2), angle = Math.atan2(end.y - before.y, end.x - before.x);
    const arrow = [end, { x: end.x - 11 * Math.cos(angle) + 5 * Math.sin(angle), y: end.y - 11 * Math.sin(angle) - 5 * Math.cos(angle) },
      { x: end.x - 11 * Math.cos(angle) - 5 * Math.sin(angle), y: end.y - 11 * Math.sin(angle) + 5 * Math.cos(angle) }]
      .map(point => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
    return `<g data-route-kind="${segment.kind}"><polyline points="${coordinates}" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
      <polyline points="${coordinates}" fill="none" stroke="${style.color}" stroke-width="4" stroke-dasharray="${style.dash}" stroke-linejoin="round"/>
      <polygon points="${arrow}" fill="${style.color}" stroke="${INK}" stroke-width="1"/></g>`;
  }).join('');
  const landings = route.landings.map((landing, index) => {
    const position = boardPosition(route.side, landing.progress, plane.number);
    if (!Array.isArray(landing.capturedIds)) throw new TypeError('Landing captures must be an array');
    const captured = landing.capturedIds.length;
    return `<g data-route-landing="${position.id}"><circle cx="${position.x}" cy="${position.y}" r="19" fill="none" stroke="${IVORY}" stroke-width="2" stroke-dasharray="4 3"/>
      ${captured || route.landings.length > 1 ? text(position.x, position.y - 24, captured ? `${index + 1} · 返库×${captured}` : index + 1, 12, IVORY, 'text-anchor="middle" font-weight="700" class="airfield-note"') : ''}</g>`;
  }).join('');
  const final = boardPosition(route.side, route.to, plane.number);
  return `<g data-route-preview="${escape(route.planeId)}"><title>${escape(route.description || `${side.label}路线预览`)}</title>
    ${segments}${landings}<circle cx="${final.x}" cy="${final.y}" r="23" fill="none" stroke="${INK}" stroke-width="5"/>
    <circle cx="${final.x}" cy="${final.y}" r="23" fill="none" stroke="${IVORY}" stroke-width="2.5"/>
    ${route.to !== -1 ? text(final.x, final.y + 38, route.finished ? '完成' : '目的地', 13, IVORY, 'text-anchor="middle" font-weight="750" class="airfield-note"') : ''}</g>`;
}

function planeArt(planes, { selectedId, legalIds, lastMoveId, observer, paused }) {
  const legal = new Set(observer || paused ? [] : legalIds), groups = new Map();
  for (const plane of planes) {
    const position = boardPosition(plane.side, plane.progress, plane.number);
    if (!groups.has(position.id)) groups.set(position.id, []);
    groups.get(position.id).push(plane);
  }
  return [...groups.values()].map(group => {
    group.sort((a, b) => a.number - b.number || a.id.localeCompare(b.id));
    const selected = !observer && !paused && group.some(plane => plane.id === selectedId);
    const recent = group.some(plane => plane.id === lastMoveId);
    const usable = group.some(plane => legal.has(plane.id));
    const plane = group.find(item => selected && item.id === selectedId) || group.find(item => item.id === lastMoveId) || group[0];
    const side = sideById.get(plane.side), position = boardPosition(plane.side, plane.progress, plane.number);
    const complete = plane.progress === 55;
    const state = complete ? '已完成' : selected ? '选中' : usable ? '可行动' : paused ? '已暂停' : observer ? '观战'
      : legal.size ? '不可行动' : '公开位置';
    const label = `${group.map(item => `${sideById.get(item.side).label}${item.number}`).join('、')} · ${position.label} · ${state}`;
    const ids = group.map(item => item.id).join(' ');
    return `<g data-plane-ids="${escape(ids)}" data-plane-state="${state}" transform="translate(${position.x} ${position.y})"><title>${escape(label)}</title>
      ${recent ? `<circle r="23" fill="none" stroke="${sideLights[side.id]}" stroke-width="3" stroke-opacity=".78" data-plane-halo/>` : ''}
      ${usable && !selected ? `<circle r="21" fill="none" stroke="${IVORY}" stroke-width="2.5" stroke-dasharray="4 3" data-plane-halo/>` : ''}
      ${selected ? `<circle r="22" fill="${INK}" stroke="${IVORY}" stroke-width="3" data-plane-halo/>` : ''}
      <circle cy="3" r="17" fill="#081920"/>
      <circle r="17" fill="${side.color}" stroke="${sideLights[side.id]}" stroke-width="1.75"/>
      <path d="${planePath}" transform="translate(-2 0) rotate(-19) scale(.91)" fill="${IVORY}" stroke="${INK}" stroke-opacity=".38" stroke-width="1"/>
      <circle cx="-12" cy="-12" r="5.5" fill="${IVORY}"/>${marker(side, -12, -12, 6)}
      <circle cx="11" cy="10" r="8" fill="${IVORY}" stroke="${side.color}" stroke-width="1.25"/>
      ${text(11, 14, plane.number, 12, INK, 'text-anchor="middle" font-weight="850"')}
      ${complete ? `<circle cx="14" cy="-13" r="8" fill="${IVORY}"/>${text(14, -9, '✓', 12, INK, 'text-anchor="middle" font-weight="800"')}` : ''}
      ${group.length > 1 ? `<g data-stack-count="${group.length}"><rect x="9" y="-26" width="26" height="20" rx="10" fill="${INK}"/>
        ${text(22, -12, `×${group.length}`, 12, 'white', 'text-anchor="middle" font-weight="700"')}
        <rect x="-26" y="20" width="52" height="17" rx="7" fill="white" stroke="${side.color}"/>
        ${text(0, 33, group.map(item => item.number).join('·'), 12, side.color, 'text-anchor="middle" font-weight="700"')}</g>` : ''}</g>`;
  }).join('');
}

/** This image is a reading surface. Large, ordinary HTML controls own all interaction. */
export function boardSvg({ planes = [], hiddenIds = [], selectedId = null, legalIds = [], route = null,
  lastMoveId = null, observer = false, paused = false } = {}) {
  validatePlanes(planes);
  if (!Array.isArray(legalIds) || legalIds.some(id => typeof id !== 'string')) throw new TypeError('Legal plane ids must be an array');
  const preview = route && !observer && !paused ? routeArt(route, planes) : '';
  const visibleSelection = !observer && !paused ? selectedId : null;
  const label = `飞行棋公开棋盘，${planes.length}架飞机${observer ? '，观战模式' : ''}${paused ? '，已暂停' : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600" role="img" aria-label="${label}" data-board-version="${BOARD_VERSION}" data-art-version="${ART_VERSION}" focusable="false">
    <title>${label}</title><desc>52格公共环道，四条六格安全归航道。圆、方、菱、三角区分四阵营，飞机序号保持稳定；小格子不承担点击操作。</desc>
    <style>svg[data-board-version] text{font-family:system-ui,-apple-system,"PingFang SC",sans-serif}svg[data-board-version] .airfield-note{paint-order:stroke;stroke:${INK};stroke-width:3px;stroke-linejoin:round}</style>
    ${airfield}${preview}${planeArt(planes.filter(plane => !hiddenIds.includes(plane.id)), { selectedId: visibleSelection, legalIds, lastMoveId, observer, paused })}
    ${paused || observer ? `<rect x="237" y="577" width="126" height="20" rx="10" fill="${INK}"/>
      ${text(300, 591, paused ? '暂停 · 保留棋位' : '观战 · 只读棋盘', 12, 'white', 'text-anchor="middle"')}` : ''}</svg>`;
}

// The face and its inverse share one definition, so the settled cube cannot
// show a different value from the public die. Opposite faces sum to seven.
const dieFaces = [
  { x: 0, y: 0, pips: [5] },
  { x: 0, y: 90, pips: [1, 9] },
  { x: 90, y: 0, pips: [1, 5, 9] },
  { x: -90, y: 0, pips: [1, 3, 7, 9] },
  { x: 0, y: -90, pips: [1, 3, 5, 7, 9] },
  { x: 0, y: 180, pips: [1, 3, 4, 6, 7, 9] },
];
const rotateDie = (x, y, z = 0) => `rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`;
export function dieRotation(value, { xTurns = 0, yTurns = 0, bank = 0 } = {}) {
  const face = dieFaces[value - 1];
  if (!face || !Number.isInteger(value)) throw new RangeError('Die value must be an integer from 1 to 6');
  return rotateDie(xTurns * 360 - face.x, yTurns * 360 - face.y, bank);
}

export const flyingDieMarkup = dieFaces.map(({ x, y, pips }, index) =>
  `<span class="flying-die-face" data-face="${index + 1}" style="transform:${rotateDie(x, y)} translateZ(var(--die-depth))">${pips.map(pip =>
    `<i class="flying-die-pip" style="grid-area:${Math.ceil(pip / 3)}/${(pip - 1) % 3 + 1}"></i>`).join('')}</span>`).join('');

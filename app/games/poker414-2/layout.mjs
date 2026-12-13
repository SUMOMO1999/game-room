/** Geometry only: every selectable card keeps a non-overlapping 44px target. */
export function handLayout(width, count, { short = false, maxHeight = Infinity, overlap = false, tight = false, little = false, adaptive = false } = {}) {
  if (!Number.isFinite(width) || width < 44 || !Number.isInteger(count) || count < 0 || count > 108 || typeof short !== 'boolean' || typeof overlap !== 'boolean' || !(maxHeight === Infinity || Number.isFinite(maxHeight) && maxHeight >= 0)) {
    throw new RangeError('手牌布局需要有效宽度和牌数。');
  }
  if (overlap) {
    // Only the artwork overlaps. Every exposed strip remains 44px wide;
    // the last card in each row is fully visible rather than clipped.
    const step = 44, preferred = Math.min(width, tight ? 64 : short ? 68 : 80);
    const standard = Math.floor((width - preferred) / step) + 1;
    const available = Math.floor(width / step);
    // Trim the last card's spare artwork only when that saves a complete row.
    const denser = adaptive && Math.ceil(count / available) < Math.ceil(count / standard);
    const columns = Math.min(Math.max(1, count), denser ? available : standard);
    const cardWidth = Math.min(preferred, width - (columns - 1) * step);
    const rows = Math.ceil(count / columns);
    const gap = little || (adaptive && rows * step + (rows - 1) * 7 > maxHeight) ? 1 : 7;
    const cardHeight = Math.max(44, Math.min(short ? 66 : 100, Math.floor((maxHeight - Math.max(0, rows - 1) * gap) / Math.max(1, rows))));
    return { columns, rows, cardWidth, cardHeight, step, gap, height: rows ? rows * cardHeight + (rows - 1) * gap : 0 };
  }
  const gap = tight ? 1 : 2, maxColumns = Math.max(1, Math.floor((width + gap) / (44 + gap)));
  const columns = Math.min(Math.max(1, count), maxColumns, short ? 24 : 18);
  const rows = Math.ceil(count / columns);
  const cardWidth = Math.min(short ? 50 : 62, (width - gap * (columns - 1)) / columns);
  const preferredHeight = short ? 51 : Math.round(cardWidth * 1.35);
  const cardHeight = Math.max(44, Math.min(preferredHeight, Math.floor((maxHeight - Math.max(0, rows - 1) * gap) / Math.max(1, rows))));
  return { columns, rows, cardWidth, cardHeight, gap, height: rows ? rows * cardHeight + (rows - 1) * gap : 0 };
}

/** Public history may be smaller; the latest actionable target stays full size. */
export function publicLayout(width, height, groups, { compact = false } = {}) {
  const counts = groups.map(group => group.length);
  function fit(cardWidth) {
    const cardHeight = Math.round(cardWidth * 1.35), gap = Math.max(5, cardWidth * .55);
    let x = 0, rows = counts.length ? 1 : 0;
    for (const count of counts) {
      const groupWidth = count * cardWidth + Math.max(0, count - 1);
      if (groupWidth > width) return null;
      if (x && x + gap + groupWidth > width) { rows++; x = 0; }
      x += (x ? gap : 0) + groupWidth;
    }
    return rows * (cardHeight + (compact ? 0 : 14)) + Math.max(0, rows - 1) * 8 <= height ? { cardWidth, cardHeight, gap } : null;
  }
  for (let size = 36; size >= 12; size--) { const result = fit(size); if (result) return result; }
  return { cardWidth: 12, cardHeight: 16, gap: 6 };
}

// Cards are laid out in play order. A group can cross rows, including when a
// single twelve-pair run is wider than the table. Keep the active play distinct.
function pileHeight(width, counts, size) {
  let used = 0, rows = 0;
  for (const count of counts) {
    for (let i = 0; i < count; i++) {
      const next = size + (used ? i ? 1 : 5 : 0);
      if (!used || used + next > width) { rows++; used = size + (used && i === 0 ? 4 : 0); }
      else used += next;
    }
  }
  return rows ? rows * (Math.round(size * 1.35) + 2) - 2 : 0;
}

export function tableCards(width, height, history, active) {
  const target = active ? [active] : [];
  const gap = history.length && active ? 4 : 0;
  const minimum = size => pileHeight(width, history, size) + pileHeight(width, target, size) + gap;
  // A player can still hold all 36 cards when 70 have already been played.
  // Use compact, alternating groups for history, keeping the full live play on its own row.
  if (width > 0 && height > 0 && history.length && minimum(12) > height) {
    const count = history.reduce((sum,n) => sum+n,0);
    for (const [minWidth, minHeight] of [[12,16],[12,10],[10,9]]) {
      for (let face = 25; face >= 12; face--) {
        const activeHeight = active ? Math.ceil(active / Math.floor(width/face)) * Math.round(face*1.35) : 0;
        const room = height - activeHeight - (active ? 1 : 0);
        const rows = Math.floor(room / minHeight);
        if (rows < 1) continue;
        const past = Math.min(face,Math.floor(width / Math.ceil(count/rows)));
        if (past < minWidth) continue;
        const used = Math.ceil(count/Math.floor(width/past));
        const pastHeight = Math.min(Math.round(past*1.35),Math.floor(room/used));
        return {face,past,pastHeight,minimum:minimum(17)};
      }
    }
  }
  let floor = 17;
  while (floor > 12 && minimum(floor) > height) floor--;
  let face = floor;
  const reserved = pileHeight(width, history, floor);
  for (let n = floor + 1; n <= 74 && active; n++) {
    if (reserved + gap + pileHeight(width, target, n) > height) break;
    face = n;
  }
  const rest = height - gap - pileHeight(width, target, face);
  let past = floor;
  const limit = active ? Math.min(34, Math.floor(face * .72)) : 42;
  while (past < limit && pileHeight(width, history, past + 1) <= rest) past++;
  return { face, past, minimum: minimum(17) };
}

export const FREE_CELL_WIDTH = 1080;
export const FREE_CELL_HEIGHT = 81;
export const FREE_SCALE = .32;
export const FREE_CONTENT_PADDING = 48;
export const FREE_GLYPHS = ['♡', '∞', '✳', '☕', '🌱', '🍋'] as const;
export const FREE_CONTENT_WIDTHS = [48, 48, 48, 58, 58, 58];
export const FREE_CUE_INTERVAL = 8400;
// Reproduce the supplied composition: quiet horizontal baselines, uneven gaps,
// and a nearly empty second line. Coordinates are measured on its 775px width.
const REFERENCE_SCALE = FREE_CELL_WIDTH / 775;
const SCORE: [number, string?][][] = [
  [[363], [523, 'pause']],
  [[660, 'go']],
  [[166], [477], [534, 'be']],
  [[119], [332], [497, 'somewhere']],
  [[60, 'pause'], [258], [378], [656], [705, 'go']],
  [[293], [640, 'be'], [749]],
  [[327], [446, 'somewhere']],
  [[304], [618]],
];
export const FREE_SHEET_ROWS = SCORE.length;
const modulo = (n: number, m: number) => ((n % m) + m) % m;
function randomFor(column: number, row: number) {
  let seed = Math.imul(column, 374761393) ^ Math.imul(row, 668265263) ^ 0x6d2b79f5;
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
const symbolCount = SCORE.flat().filter(([, word]) => !word).length;

export function createFreeLine(column: number, row: number) {
  const random = randomFor(column, row);
  const rowSlot = modulo(row, SCORE.length);
  const sheet = Math.floor(row / SCORE.length);
  const phase = column * 3 + sheet * 5;
  const pattern = SCORE[modulo(rowSlot + phase, SCORE.length)];
  let symbolIndex = 0;
  for (let r = 0; r < rowSlot; r++) symbolIndex += SCORE[modulo(r + phase, SCORE.length)].filter(([, word]) => !word).length;
  return pattern.map(([x, word], index) => {
    const autoIndex = word ? -1 : symbolIndex++;
    const openAtRest = !word && modulo(autoIndex + column * 2 + sheet * 3, 5) !== 0;
    // Wide, medium and compact openings share the original anchors. Leave
    // enough room for the neighbouring word instead of scattering its baseline.
    const available = pattern.reduce((room, [otherX, otherWord], otherIndex) => {
      if (otherIndex === index) return room;
      const distance = Math.abs(otherX - x) * REFERENCE_SCALE;
      return Math.min(room, otherWord ? distance - otherWord.length * 26.75 / 2 - 18 : distance / 2 - 12);
    }, 180);
    const halfWidth = word ? word.length * 26.75 / 2 : openAtRest
      ? Math.max(69 * FREE_SCALE, Math.min(available, [48, 112, 72, 174, 92][modulo(autoIndex + sheet, 5)]))
      : 69 * FREE_SCALE;
    return {
      id: `${column}:${row}:${index}`, column, row, symbol: !word,
      glyph: Math.floor(random() * FREE_GLYPHS.length),
      x: column * FREE_CELL_WIDTH + x * REFERENCE_SCALE,
      y: row * FREE_CELL_HEIGHT + 54,
      // IBM Plex Mono Light at 50px, with the edition's -.065em tracking.
      halfWidth,
      word: word ?? '', autoIndex,
      openAtRest,
      restSpread: openAtRest ? halfWidth / FREE_SCALE - 69 : 0,
      hold: 4500,
    };
  });
}

/** Compact empty brackets stay on the paper; only one gesture per sheet. */
export function freeAutoAge(cell: ReturnType<typeof createFreeLine>[number], time: number) {
  const cue = Math.floor(time / FREE_CUE_INTERVAL);
  const sheet = Math.floor(cell.row / SCORE.length);
  const pick = Math.floor(randomFor(cell.column + cue * 29, sheet + cue * 17)() * symbolCount);
  return cell.autoIndex === pick ? time % FREE_CUE_INTERVAL : FREE_CUE_INTERVAL;
}

export function freeWindow(x: number, y: number, width: number, height: number) {
  return {
    column: Math.floor(x / FREE_CELL_WIDTH) - 2,
    row: Math.floor(y / FREE_CELL_HEIGHT) - 2,
    columns: Math.ceil(width / FREE_CELL_WIDTH) + 5,
    rows: Math.ceil(height / FREE_CELL_HEIGHT) + 5,
  };
}

export function freeCells(window: ReturnType<typeof freeWindow>) {
  const cells = [] as ReturnType<typeof createFreeLine>;
  for (let y = 0; y < window.rows; y++) for (let x = 0; x < window.columns; x++) {
    cells.push(...createFreeLine(window.column + x, window.row + y));
  }
  return cells;
}

export function createFreeLayout(cells: ReturnType<typeof freeCells>) {
  const rows = new Map<number, number[]>();
  cells.forEach((cell, i) => { const row = rows.get(cell.row) ?? []; row.push(i); rows.set(cell.row, row); });
  return (widths: number[]) => {
    const positions = cells.map(cell => cell.x);
    for (const row of rows.values()) for (const source of row) {
      const extra = Math.max(0, widths[source] - cells[source].halfWidth);
      if (extra < .001) continue;
      for (const target of row) {
        if (target === source) continue;
        const dx = cells[target].x - cells[source].x;
        const distance = Math.abs(dx);
        // A smooth finite reach keeps offscreen tile changes invisible.
        const t = Math.max(0, Math.min(1, (2400 - distance) / 1800));
        const influence = t * t * (3 - 2 * t);
        positions[target] += Math.sign(dx) * extra * influence;
      }
    }
    return positions;
  };
}

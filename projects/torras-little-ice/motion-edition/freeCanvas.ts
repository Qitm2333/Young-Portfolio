export const FREE_CELL_WIDTH = 1080;
export const FREE_CELL_HEIGHT = 88;
export const FREE_SCALE = .43;
export const FREE_CONTENT_PADDING = 18;
export const FREE_GLYPHS = ['in', 'between', 'a little room', 'let it drift', 'no rush', '🌱', '🍋', '🦋'] as const;
export const FREE_CONTENT_WIDTHS = [44, 180, 334, 308, 180, 44, 44, 44];
export const FREE_CUE_INTERVAL = 7400;
// An uneven reading path, with the same shared baselines as the quiet copy.
// Each mark owns the copy around it rather than floating in an empty field.
const SCORE = [
  { x: 438, open: false },
  { x: 760, word: 'elsewhere' },
  { x: 268, open: true },
  { x: 660, open: false },
  { x: 178, open: true },
  { x: 554, open: false },
  { x: 364, open: true },
  { x: 786, word: 'slowly' },
  { x: 526, open: false },
  { x: 246, open: true },
  { x: 722, open: false },
  { x: 430, open: true },
  { x: 610, word: 'somewhere' },
];
export const FREE_SHEET_ROWS = SCORE.length;
const modulo = (n: number, m: number) => ((n % m) + m) % m;
function randomFor(column: number, row: number, copySeed = 0) {
  let seed = Math.imul(column, 374761393) ^ Math.imul(row, 668265263) ^ Math.imul(copySeed + 1, 0x6d2b79f5);
  seed = Math.imul(seed ^ seed >>> 16, 0x7feb352d);
  seed = Math.imul(seed ^ seed >>> 15, 0x846ca68b);
  seed = (seed ^ seed >>> 16) || 1;
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
const symbolCount = SCORE.filter(line => !line.word).length;

export function createFreeLine(column: number, row: number, copySeed = 0) {
  const random = randomFor(column, row, copySeed);
  const rowSlot = modulo(row, SCORE.length);
  const sheet = Math.floor(row / SCORE.length);
  const phase = modulo(column * 3 + sheet * 5, SCORE.length);
  const pattern = SCORE[modulo(rowSlot + phase, SCORE.length)];
  const autoIndex = pattern.word ? -1 : Array.from({ length: rowSlot }, (_, i) => SCORE[modulo(i + phase, SCORE.length)]).filter(line => !line.word).length;
  const glyph = Math.floor(random() * FREE_GLYPHS.length);
  const openAtRest = !pattern.word && !!pattern.open;
  const halfWidth = pattern.word ? pattern.word.length * 25.68 / 2
    : openAtRest ? FREE_CONTENT_WIDTHS[glyph] / 2 + FREE_CONTENT_PADDING + 28 : 69 * FREE_SCALE;
  return [{
    id: `${column}:${row}:0`, column, row, symbol: !pattern.word, glyph,
    x: column * FREE_CELL_WIDTH + pattern.x,
    y: row * FREE_CELL_HEIGHT + 54,
    halfWidth, word: pattern.word ?? '', autoIndex, openAtRest,
    // Long, independent rests give each gesture some quiet space.
    hold: 2300 + Math.floor(random() * 1800),
    copyIndex: rowSlot,
    copySeed: Math.imul(column, 131) ^ Math.imul(sheet, 719) ^ copySeed,
    italic: modulo(row + column, 3) === 1,
  }];
}

/** Independent sheet phases and bounded cue jitter keep the paper off a shared beat.
 * The shortest gap is 6.9s, leaving room for a complete gesture and its rest. */
export function freeAutoAge(cell: ReturnType<typeof createFreeLine>[number], time: number) {
  if (!cell.symbol) return Infinity;
  const sheet = Math.floor(cell.row / SCORE.length);
  const phase = randomFor(cell.column - 101, sheet + 61)() * FREE_CUE_INTERVAL;
  const start = (cue: number) => cue * FREE_CUE_INTERVAL + phase
    + (randomFor(cell.column + cue * 37, sheet + cue * 23 + 401)() - .5) * 500;
  let cue = Math.floor((time - phase) / FREE_CUE_INTERVAL);
  if (time < start(cue)) cue--;
  else if (time >= start(cue + 1)) cue++;
  const pick = Math.floor(randomFor(cell.column + cue * 29, sheet + cue * 17)() * symbolCount);
  return cell.autoIndex === pick ? time - start(cue) : Infinity;
}

export function freeWindow(x: number, y: number, width: number, height: number) {
  return {
    column: Math.floor(x / FREE_CELL_WIDTH) - 2,
    row: Math.floor(y / FREE_CELL_HEIGHT) - 2,
    columns: Math.ceil(width / FREE_CELL_WIDTH) + 5,
    rows: Math.ceil(height / FREE_CELL_HEIGHT) + 5,
  };
}

export function freeCells(window: ReturnType<typeof freeWindow>, copySeed = 0) {
  const cells = [] as ReturnType<typeof createFreeLine>;
  for (let y = 0; y < window.rows; y++) for (let x = 0; x < window.columns; x++) {
    cells.push(...createFreeLine(window.column + x, window.row + y, copySeed));
  }
  return cells;
}

export function createFreeLayout(cells: ReturnType<typeof freeCells>) {
  const rows = new Map<number, number[]>();
  cells.forEach((cell, i) => { const row = rows.get(cell.row) ?? []; row.push(i); rows.set(cell.row, row); });
  return (widths: number[]) => {
    const positions = cells.map(cell => cell.x);
    for (const row of rows.values()) for (const source of row) {
      const extra = widths[source] - cells[source].halfWidth;
      if (Math.abs(extra) < .001) continue;
      for (const target of row) {
        if (target === source) continue;
        const dx = cells[target].x - cells[source].x;
        const distance = Math.abs(dx);
        const t = Math.max(0, Math.min(1, (1800 - distance) / 1200));
        const influence = t * t * (3 - 2 * t);
        positions[target] += Math.sign(dx) * extra * influence;
      }
    }
    return positions;
  };
}

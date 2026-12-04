const COLUMN_PITCH = 136;
const ROW_PITCH = 88;
const ORIGINAL_STAGGER = 88;

/** Equal phases form a straight wavefront through the staggered grid.
 * Its rise/run is 2 * ROW_PITCH / COLUMN_PITCH, rather than the old 1:1
 * row/column grouping. Preserve the complete sweep's original duration.
 */
export function createArrayWave(width: number, height: number) {
  const columns = Math.ceil(width / COLUMN_PITCH) + 2;
  const rows = Math.ceil(height / ROW_PITCH) + 2;
  const count = columns + Math.ceil((rows - 1) / 2);
  const lanes = Array.from({ length: count }, () => [] as { id: number; row: number; column: number; x: number; y: number }[]);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const x = width / 2 + (column - (columns - 1) / 2) * COLUMN_PITCH + (row % 2 ? .25 : -.25) * COLUMN_PITCH;
    const y = height / 2 + (row - (rows - 1) / 2) * ROW_PITCH;
    lanes[column + Math.ceil(row / 2)].push({ id: row * columns + column, row, column, x, y });
  }
  const sweepDuration = (columns + rows - 2) * ORIGINAL_STAGGER;
  return { lanes, stagger: sweepDuration / (count - 1), sweepDuration };
}

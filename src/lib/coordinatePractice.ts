/** Opt-in integer coordinate tasks on a bounded Cartesian grid. */
export interface CoordinateGrid { min: number; max: number }
export function validGrid(grid: CoordinateGrid): boolean {
  return !!grid && Number.isInteger(grid.min) && Number.isInteger(grid.max) &&
    grid.min >= -10 && grid.max <= 10 && grid.min < 0 && grid.max > 0;
}
export function parsePoint(value: string, grid: CoordinateGrid): [number, number] | null {
  if (!validGrid(grid) || typeof value !== "string" || value.length > 40) return null;
  const match = /^\s*(-?\d{1,2})\s*,\s*(-?\d{1,2})\s*$/.exec(value);
  if (!match) return null;
  const x = Number(match[1]), y = Number(match[2]);
  return [x,y].every(n => n >= grid.min && n <= grid.max) ? [x,y] : null;
}
export function pointMatches(value: string, expected: string, grid: CoordinateGrid): boolean {
  const a = parsePoint(value,grid), b = parsePoint(expected,grid);
  return !!a && !!b && a[0] === b[0] && a[1] === b[1];
}

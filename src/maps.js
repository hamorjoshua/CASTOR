// Campaign maps as data. Cells are numbered row-major from 0 in the top-left
// corner, so on a 5-wide map cell 7 is column C, row 2.
// Town names and other presentation live in the interface, not here.
export const maps = Object.freeze({
  // The original fixed board: the first year of the career.
  plains: Object.freeze({
    id: 'plains',
    width: 5,
    height: 5,
    walls: Object.freeze([6, 8, 16, 18]),
    towns: Object.freeze([1, 9, 15, 23]),
    strongholds: Object.freeze([0, 4, 20, 24]),
    depots: Object.freeze([3, 5, 19, 21]),
    start: 12,
    supplies: 4,
    strength: 6,
    days: 12
  })
});

export const defaultMap = maps.plains;

/** Return a list of problems with a map definition; empty when it is usable. */
export function mapProblems(map) {
  const problems = [];
  const {width, height} = map ?? {};
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2)
    return ['width and height must be integers of at least 2'];
  const size = width * height;
  const groups = ['walls', 'towns', 'strongholds', 'depots'];
  const used = new Map();
  for (const name of groups) {
    if (!Array.isArray(map[name])) { problems.push(`${name} must be a list of cells`); continue; }
    for (const p of map[name]) {
      if (!Number.isInteger(p) || p < 0 || p >= size) problems.push(`${name} has cell ${p} outside the map`);
      else if (used.has(p)) problems.push(`cell ${p} is in both ${used.get(p)} and ${name}`);
      else used.set(p, name);
    }
  }
  if (!map.towns?.length) problems.push('a map needs at least one town');
  if (!Number.isInteger(map.start) || map.start < 0 || map.start >= size) problems.push('start must be a cell on the map');
  else if (used.has(map.start)) problems.push(`the army cannot start on ${used.get(map.start)}`);
  for (const key of ['supplies', 'strength', 'days'])
    if (!Number.isInteger(map[key]) || map[key] < 1) problems.push(`${key} must be a positive integer`);
  return problems;
}

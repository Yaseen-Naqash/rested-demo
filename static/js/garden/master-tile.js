export const config = Object.freeze({
  sectorWidth: 192, sectorHeight: 144,
  masterColumns: 10, masterRows: 10,
  viewArea: 10 * 192 * 144,
  centralX: 96, centralY: 72,
  minZoom: 0.62, maxZoom: 2.5, maxChunks: 80,
});

export const sections = ['سرو', 'بلوط', 'افرا', 'کاج'];
const layouts = [
  [[37,42],[62,42],[89,42],[114,42],[140,42],[37,94],[62,94],[89,94],[114,94],[140,94]],
  [[44,39],[73,39],[102,39],[131,39],[44,68],[73,68],[102,68],[131,68],[60,105],[104,105]],
  [[38,45],[66,45],[38,72],[66,72],[38,99],[66,99],[126,43],[153,43],[126,71],[153,71]],
  [[39,37],[61,37],[39,63],[61,63],[128,37],[150,37],[128,63],[150,63],[59,109],[132,109]],
  [[35,42],[52,42],[139,42],[156,42],[35,66],[156,66],[35,94],[56,94],[138,94],[156,94]],
];

function modulo(value, size) { return ((value % size) + size) % size; }

export function hash(x, y, seed = 0) {
  let bits = Math.imul(x ^ 1779033703, 2246822519) ^ Math.imul(y ^ seed, 3266489917);
  bits = Math.imul(bits ^ (bits >>> 15), 668265263);
  return ((bits ^ (bits >>> 13)) >>> 0) / 4294967296;
}

export function sectorAt(x, y) {
  return [Math.floor(x / config.sectorWidth), Math.floor(y / config.sectorHeight)];
}

export function sectorDesign(column, row) {
  const x = modulo(column, config.masterColumns);
  const y = modulo(row, config.masterRows);
  if (x === 0 && y === 0) return 4;
  if ((x + y * 3) % 7 === 0) return 3;
  return Math.floor(hash(x, y, 44) * 3);
}

export function sectionOf(column, row) {
  return sections[(column < 0 ? 1 : 0) + (row > 0 ? 2 : 0)];
}

export function plotKey(column, row, slot) { return [column, row, slot].join(':'); }

export function sectorPlots(column, row) {
  return layouts[sectorDesign(column, row)].map(([x,y], slot) => ({
    column, row, slot, x, y,
    id: plotKey(column, row, slot),
    label: 'R / ' + column + ' / ' + row + ' / ' + (slot + 1),
  }));
}

export function nearbyPlot(x, y) {
  const [column,row] = sectorAt(x,y);
  const localX = x - column * config.sectorWidth;
  const localY = y - row * config.sectorHeight;
  return sectorPlots(column,row).find((p) => Math.abs(p.x - localX) <= 10 && Math.abs(p.y - localY) <= 11);
}

export function plotFromId(id) {
  if (!/^-?\d{1,7}:-?\d{1,7}:\d$/.test(id ?? '')) return undefined;
  const [column,row,slot] = id.split(':').map(Number);
  return sectorPlots(column,row)[slot];
}

export function plotPosition(plot) {
  return [plot.column * config.sectorWidth + plot.x, plot.row * config.sectorHeight + plot.y];
}


// Buildings are drawn on a character grid. Roofs, floor plans and setbacks
// have independent silhouettes, shared by the lettering and its occlusion mask.
export type CityBlock = {
  x: number; bottom: number; size: number; kind: 'lantern' | 'slab' | 'hotel' | 'clock' | 'steps' | 'arcade' | 'glass';
  width: number; levels: number; seed: number;
};
function architecture({ kind, width: w, levels, seed }: CityBlock) {
  const top = kind === 'lantern' || kind === 'clock' ? 8 : kind === 'hotel' || kind === 'arcade' || kind === 'steps' ? 6 : 4;
  const last = top + levels + 3, depth = 3;
  const grid = Array.from({ length: last + 1 }, () => Array(w + 8).fill(' ') as string[]);
  const put = (x: number, y: number, text: string) => {
    [...text].forEach((c, i) => { if (grid[y] && x + i >= 0 && x + i < grid[y].length) grid[y][x + i] = c; });
  };
  const roof = (left: number, right: number, y: number) => {
    put(left + depth, y - depth, '_'.repeat(right - left));
    for (let i = 0; i < depth; i++) {
      put(left + i, y - i, '/'); put(right + i, y - i, '/');
    }
    put(left + 1, y, '_'.repeat(right - left - 1));
  };
  roof(kind === 'steps' ? 8 : 2, w + 2, top);
  if (kind === 'lantern') {
    put(Math.floor(w / 2) + 3, 0, '|');
    put(Math.floor(w / 2) + 2, 1, '/\\');
    put(Math.floor(w / 2), 2, '/_||_\\');
    put(Math.floor(w / 2), 3, '|_[]_|');
    put(Math.floor(w / 2) - 1, 4, '/______\\');
  } else if (kind === 'clock') {
    put(Math.floor(w / 2) + 2, 0, '|');
    put(Math.floor(w / 2), 1, '/\\');
    put(Math.floor(w / 2) - 1, 2, '/__\\');
    put(Math.floor(w / 2) - 1, 3, '|::|');
    put(Math.floor(w / 2) - 2, 4, '/____\\');
  } else if (kind === 'hotel') {
    put(5, 0, '.--------.'); put(5, 1, '| HOTEL  |'); put(5, 2, "'--|--|--'");
  } else if (kind === 'slab' || kind === 'glass') {
    put(w - 5, 0, '.___.'); put(w - 5, 1, '|___|');
  } else if (kind === 'arcade') {
    for (let x = 4; x < w - 2; x += 7) { put(x, 0, '/\\'); put(x - 1, 1, '/__\\'); }
  }
  for (let i = 0; i < levels; i++) {
    const y = top + 1 + i;
    const inset = kind === 'steps' ? (i < levels / 3 ? 6 : i < levels * 2 / 3 ? 3 : 0) : 0;
    const left = 2 + inset, right = w + 2;
    put(left, y, '|'); put(right, y, '|'); put(right + depth, y, '|');
    if (i % 3 !== 2) put(right + 1, y, i % 2 ? ':' : '.');
    if (kind === 'steps' && (i === Math.ceil(levels / 3) || i === Math.ceil(levels * 2 / 3))) {
      put(left, y, '_'.repeat(right - left + 1));
    } else if (kind === 'glass') {
      for (let x = left + 2; x < right; x += 3) put(x, y, i % 4 === 3 ? '+' : '|');
      if (i % 4 === 3) for (let x = left + 1; x < right; x++) if (grid[y][x] === ' ') put(x, y, '-');
    } else if ((kind === 'hotel' || kind === 'slab') && i % 4 === 3) {
      put(left + 1, y, '-'.repeat(right - left - 1));
    } else if (kind === 'arcade' && i > levels - 4) {
      for (let x = left + 2; x + 2 < right; x += 5) put(x, y, i === levels - 3 ? '/\\' : '| |');
    } else {
      // Window bays vary by floor, with a sill between groups of apartments.
      const spacing = kind === 'lantern' ? 3 : kind === 'slab' ? 5 : 4;
      for (let x = left + 2; x + 1 < right; x += spacing) {
        const n = Math.floor(10000 * Math.abs(Math.sin(i * 17 + x * 7 + seed * 11))) % 19;
        const sill = kind === 'steps' && i % 3 === 2;
        const pane = kind === 'slab' ? '[]' : (i + seed) % 2 ? '::' : '[]';
        put(x, y, sill ? '__' : n < 3 ? '##' : n < 6 ? '  ' : pane);
      }
    }
  }
  if (kind === 'hotel' || kind === 'slab') {
    const door = Math.floor(w / 2) - 1;
    put(door - 2, top + levels - 2, ' _________ ');
    put(door - 2, top + levels - 1, '/_/_/_/_/_\\');
    put(door - 2, top + levels,    '|  |##|   |');
  }
  if (kind === 'clock') {
    const x = Math.floor(w / 2);
    put(x, top + 2, '.----.'); put(x, top + 3, '| /  |'); put(x, top + 4, '|  o |'); put(x, top + 5, "'----'");
  }
  put(2, top + levels + 1, '|'+ '_'.repeat(w - 1) + '| /');
  put(2, top + levels + 2, '|'+ (kind === 'arcade' ? '___/\\___'.repeat(Math.ceil(w / 8)).slice(0,w - 1) : '_'.repeat(w - 1)) + '|/');
  put(0, last, '_'.repeat(w + 6));
  return grid.map(row => row.join('').trimEnd());
}
function shape(lines: string[], size: number) {
  const cw = size * .6, lh = size * .93;
  const edges = lines.map((line, i) => ({ y: (i - .78) * lh, l: line.search(/\S/), r: line.trimEnd().length }))
    .filter(row => row.l >= 0);
  // A stepped envelope follows each roof and setback, including the plinth.
  return 'M' + edges.map(row => row.l * cw + ',' + row.y + 'L' + row.l * cw + ',' + (row.y + lh)).join('L')
    + 'L' + edges.slice().reverse().map(row => row.r * cw + ',' + (row.y + lh) + 'L' + row.r * cw + ',' + row.y).join('L') + 'Z';
}
const drawings = new Map<CityBlock, {lines: string[]; outline: string}>();
function drawing(block: CityBlock) {
  let result = drawings.get(block);
  if (!result) {
    const lines = architecture(block);
    result = { lines, outline: shape(lines, block.size) };
    drawings.set(block, result);
  }
  return result;
}
export function CityBuilding({ block, solid = false }: { block: CityBlock; solid?: boolean }) {
  const {lines, outline} = drawing(block);
  const top = block.bottom - (lines.length - 1) * block.size * .93;
  return <g transform={'translate(' + block.x + ' ' + top + ')'} className={'city-building architecture-' + block.kind}>
    {solid ? <path d={outline} fill="black" /> : lines.map((line, i) =>
      <text key={i} y={i * block.size * .93} style={{fontSize:block.size}} xmlSpace="preserve">
        {line.split(/(#+)/).map((part, j) => <tspan key={j} className={part.includes('#') ? 'window' : undefined}>{part}</tspan>)}
      </text>)}
  </g>;
}
// Different ground heights sit on retaining walls, with short flights of stairs
// leading down to the shared street. The wall belongs to the same moving tile.
export function CityPlinth({ block, solid = false }: { block: CityBlock; solid?: boolean }) {
  const size = 16, length = Math.round((block.width + 6) * block.size / size);
  const count = Math.max(2, Math.ceil((216 - block.bottom) / (size * .93)));
  const lines = Array.from({length:count}, (_, i) => {
    if (!i || i === count - 1) return '_'.repeat(length + (i ? 4 : 0));
    const wall = Array.from({length:length - 2}, (_, j) => (j + i * 3) % 6 ? '_' : '|').join('');
    return '|' + wall + '|'+ ' '.repeat(count - i - 1) + '_|';
  });
  return <g className="city-plinth" transform={'translate(' + block.x + ' ' + (block.bottom + 9) + ')'}>
    {solid ? <path d={shape(lines,size)} fill="black" /> : lines.map((line,i) =>
      <text key={i} y={i * size * .93} style={{fontSize:size}} xmlSpace="preserve">{line}</text>)}
  </g>;
}
export const skylineBlocks: CityBlock[] = [
  {x:-1550,bottom:30,size:13,kind:'slab',width:23,levels:16,seed:1},
  {x:-1310,bottom:12,size:13,kind:'lantern',width:12,levels:26,seed:2},
  {x:-1140,bottom:52,size:13,kind:'glass',width:26,levels:20,seed:3},
  {x:-855,bottom:20,size:13,kind:'steps',width:26,levels:25,seed:4},
  {x:-560,bottom:66,size:13,kind:'slab',width:29,levels:13,seed:5},
  {x:-265,bottom:27,size:13,kind:'lantern',width:13,levels:27,seed:6},
  {x:-92,bottom:40,size:13,kind:'glass',width:18,levels:21,seed:7},
  {x:120,bottom:62,size:13,kind:'slab',width:28,levels:18,seed:8},
  {x:405,bottom:25,size:13,kind:'steps',width:22,levels:28,seed:9},
  {x:654,bottom:45,size:13,kind:'hotel',width:20,levels:21,seed:10},
  {x:870,bottom:65,size:13,kind:'glass',width:25,levels:15,seed:11},
  {x:1140,bottom:30,size:13,kind:'lantern',width:13,levels:25,seed:12},
  {x:1330,bottom:50,size:13,kind:'slab',width:25,levels:16,seed:13},
];
export const cityBlocks: CityBlock[] = [
  {x:-1625,bottom:180,size:18,kind:'slab',width:27,levels:16,seed:14},
  {x:-1215,bottom:118,size:18,kind:'glass',width:18,levels:22,seed:15},
  {x:-920,bottom:158,size:18,kind:'arcade',width:25,levels:9,seed:16},
  {x:-555,bottom:134,size:18,kind:'steps',width:25,levels:24,seed:17},
  {x:-190,bottom:190,size:18,kind:'hotel',width:21,levels:15,seed:18},
  {x:150,bottom:122,size:18,kind:'lantern',width:12,levels:22,seed:19},
  {x:401,bottom:165,size:18,kind:'slab',width:28,levels:17,seed:20},
  {x:804,bottom:135,size:18,kind:'clock',width:15,levels:20,seed:21},
  {x:1086,bottom:185,size:18,kind:'arcade',width:28,levels:9,seed:22},
];
export const nearBlocks: CityBlock[] = [
  {x:-1095,bottom:468,size:23,kind:'steps',width:17,levels:19,seed:23},
  {x:755,bottom:466,size:23,kind:'arcade',width:21,levels:8,seed:24},
];

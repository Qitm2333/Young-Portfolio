import React from 'react';
import fiber from '../assets/paper-grain.png?inline';
import { PALETTES } from '../score';

const { paper, colors, wash } = PALETTES[0];
const [coral, lemon, mint, blue] = colors;
// Centre and half-height in % of the sheet, ink, density, horizontal cut.
type Band = [number, number, string, number, ('left'|'right'|'shore'|'mirror'|'centre')?];
const bands: Record<string, Band[]> = {
  tide: [
    [2, 12, mint, .32], [5, 3, blue, .46], [10, 5, coral, .22], [19, 4, mint, .19],
    [38, 9, blue, .12], [54, 13, mint, .2], [58, 9, mint, .55, 'mirror'],
    [65, 8, coral, .62, 'shore'], [64, 1.8, coral, .72], [70, 6, blue, .3, 'mirror'],
    [79, 6, coral, .12], [92, 13, mint, .42], [94, 2.6, blue, .37], [100, 5, lemon, .16],
  ],
  echo: [
    [0, 20, wash[0], .66], [11, 8, coral, .62, 'shore'], [12, 2.4, coral, .56],
    [17, 7, blue, .34, 'mirror'], [23, 6, mint, .22], [33, 3, coral, .13],
    [68, 4, mint, .17], [80, 11, mint, .55, 'mirror'], [87, 2.8, blue, .66],
    [88, 9, blue, .51, 'shore'], [100, 14, wash[0], .46],
  ],
  weave: [
    [1, 17, blue, .61, 'right'], [8, 8, coral, .66, 'left'], [14, 4, mint, .67, 'right'],
    [20, 9, lemon, .17, 'left'], [32, 11, mint, .54, 'left'], [36, 5, blue, .24, 'right'],
    [57, 8, coral, .19, 'left'], [65, 11, wash[0], .7, 'right'], [69, 3, blue, .53, 'left'],
    [80, 6, lemon, .2, 'right'], [87, 12, mint, .61, 'left'], [94, 6, coral, .54, 'right'], [100, 5, blue, .24],
  ],
  mist: [
    [0, 14, mint, .32], [6, 2, mint, .22], [17, 8, blue, .21, 'centre'],
    [25, 15, wash[0], .23, 'shore'], [39, 4, mint, .1], [62, 10, blue, .17, 'centre'],
    [76, 3, mint, .19], [87, 13, coral, .37, 'centre'], [89, 2, coral, .33, 'centre'], [97, 9, blue, .2],
  ],
};

const studies = [
  ['original','Original','原版'], ['tide','Tide','潮汐'], ['echo','Echo','回声'],
  ['weave','Weave','交织'], ['mist','Mist','薄雾'],
] as const;
export type PaperId = typeof studies[number][0];
export function initialPaper(): PaperId {
  const id = new URLSearchParams(location.search).get('paper');
  return studies.find(([key]) => key === id)?.[0] ?? 'original';
}

// One deterministic print per study, reused by both the swatch and the stage.
const sheets = new Map<PaperId, string>();
function sheet(id: PaperId) {
  const cached = sheets.get(id);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  const w = canvas.width = 540, h = canvas.height = 720;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  let seed = 41;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [y, radius, ink, density, cut] of bands[id]) {
    const start = (y-radius)*h/100, half = radius*h/100;
    // Bundle neighbouring scanlines into uneven, translucent passes of ink.
    for (let row = 0; row < 2*half;) {
      const rows = 1 + Math.floor(rand()*4);
      const t = (row + rows/2)/half - 1;
      const edge = Math.min(1, Math.abs(t));
      ctx.globalAlpha = density * Math.pow(1-edge*edge, 1.6) * (.83+.17*rand());
      ctx.fillStyle = ink;
      if (cut) {
        const gradient = ctx.createLinearGradient(0,0,w,0);
        const clear = ink + '00';
        const extent = .045 + .34 * Math.pow(edge, .65) + rand()*.026;
        if (cut === 'shore' || cut === 'mirror') {
          const outside = cut === 'shore' ? ink : clear;
          const inside = cut === 'shore' ? clear : ink;
          gradient.addColorStop(.46-extent, outside);
          gradient.addColorStop(.54-extent, inside);
          gradient.addColorStop(.46+extent, inside);
          gradient.addColorStop(.54+extent, outside);
        } else if (cut === 'centre') {
          gradient.addColorStop(0, clear); gradient.addColorStop(.5, ink); gradient.addColorStop(1, clear);
        } else {
          const end = .5 + t*.27 + (rand()-.5)*.08;
          gradient.addColorStop(end-.18, cut === 'left' ? ink : clear);
          gradient.addColorStop(end+.18, cut === 'left' ? clear : ink);
        }
        ctx.fillStyle = gradient;
      }
      ctx.fillRect(0, Math.round(start)+row, w, rows);
      row += rows;
    }
  }
  const url = canvas.toDataURL();
  sheets.set(id, url);
  return url;
}

function MovingWash({id, open}: {id: PaperId; open: boolean}) {
  // Feather the inner edge of each moving print over a faint stationary wash.
  // The gradient is curved so the area around the strand clears first.
  return <g className="moving-wash" data-open={open}>
    <defs>
      <image id="wash-print" href={sheet(id)} width="1080" height="1440" />
      <radialGradient id="wash-feather" cx=".95" cy=".5" r=".68"
        gradientTransform="translate(0 .5) scale(1 2.25) translate(0 -.5)">
        <stop offset=".39" stopColor="white" stopOpacity="0" />
        <stop offset=".66" stopColor="white" stopOpacity=".5" />
        <stop offset=".94" stopColor="white" />
      </radialGradient>
      <mask id="wash-edge" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1440">
        <rect width="1080" height="1440" fill="url(#wash-feather)" />
      </mask>
    </defs>
    <rect width="1080" height="1440" fill={paper} />
    <use href="#wash-print" opacity=".22" />
    {[false, true].map(right => <g key={String(right)} transform={right ? 'translate(1080 0) scale(-1 1)' : undefined}>
      <g className="wash-half" mask="url(#wash-edge)">
        <use href="#wash-print" transform={right ? 'translate(1080 0) scale(-1 1)' : undefined} />
      </g>
    </g>)}
  </g>;
}

export function WavePaper({id, open}: {id: PaperId; open?: boolean}) {
  return <g aria-hidden="true" pointerEvents="none">
    {open === undefined ? <image href={sheet(id)} width="1080" height="1440" /> : <MovingWash id={id} open={open} />}
    <image href={fiber} width="1080" height="1440" preserveAspectRatio="xMidYMid slice" opacity=".09" style={{mixBlendMode:'multiply'}} />
  </g>;
}

export function PaperPicker({value, onChange, lang}: {value: PaperId; onChange: (id: PaperId) => void; lang: 'zh'|'en'}) {
  return <div className="paper-picker" role="group" aria-label={lang === 'en' ? 'Background' : '背景'}>
    {studies.map(([id,en,zh]) => <button key={id} aria-pressed={value===id} onClick={()=>onChange(id)}>
      <span style={{backgroundImage: id === 'original' ? 'linear-gradient('+wash.join(',')+', '+paper+' 65%)' : 'url('+sheet(id)+')'}} />
      {lang === 'en' ? en : zh}
    </button>)}
  </div>;
}

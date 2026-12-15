import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useArtClock } from '../inline-notes/useArtClock';
import { Fold, prepareFold, set } from './fold';

import { Snow, snowClock, Village } from './Winter';

import { Train, trainClock } from './Train';

export const studies = [
  { id: 'home', number: '01', zh: '灯还亮着', en: 'Still up' },
  { id: 'train', number: '01-2', zh: '末班车', en: 'Last train' },
  { id: 'lights', number: '02', zh: '一串灯', en: 'In a blink' },
  { id: 'wish', number: '03', zh: '小小心愿', en: 'A little wish' },
  { id: 'code', number: '04', zh: '星火', en: 'Sparkler' },
] as const;
export type StudyId = typeof studies[number]['id'];
const move = (x: number, y: number) => 'translate(' + x + ' ' + y + ')';
function Word({ children, delay, tone }: { children: ReactNode; delay: number; tone?: string }) {
  return <Fold delay={delay} tone={tone}><text textAnchor="middle">{children}</text></Fold>;
}
function Line({ y, x = 0, children, gap = 16 }: { y: number; x?: number; children: ReactNode; gap?: number }) {
  return <g transform={move(x, y)} data-gap={gap}>{children}</g>;
}
function Home({ landscape, train }: { landscape: boolean; train: boolean }) {
  return <>
    {train ? <Train /> : <Village landscape={landscape} />}
    <Snow count={78} />
    <Line y={landscape ? -486 : -555}><text className="soft">the last train</text><Word delay={40}>11:58</Word><text className="slant">just in time.</text></Line>
    <Line y={landscape ? 480 : 551}><text className="slant">{train ? 'one more' : 'you’re'}</text><Word delay={1630} tone="door">{train ? 'stop' : 'still up'}</Word><text className="soft">{train ? 'to go.' : 'for me.'}</text></Line>
  </>;
}
const lights = [
  ['*'], ['<','o','>'], ['>>','@','<<'], ['>','*','on','<'], ['>>','o','+','<<'],
  ['>','@','&','o','<'], ['>>','o','off','*','<<'], ['>','o','*','o','@','<'],
  ['>>','+','o','again','*','<<'],
];
function Lights() {
  return <>
    {lights.map((row,i) => <Line key={i} y={-432+i*88} gap={19}>
      {row.map((glyph,j) => {
        const delay = 70 + i*145 + (i%2 ? row.length-j-1 : j)*154;
        if (glyph.includes('<') || glyph.includes('>')) return <text key={j} className="pine">{glyph}</text>;
        const tone = glyph === '@' ? 'door' : glyph === '*' ? 'gold' : glyph.length > 1 ? 'ink' : '';
        return <Word key={j} delay={delay} tone={tone}>{glyph}</Word>;
      })}
    </Line>)}
    <Line y={361}><text className="pine">|||</text></Line>
    <Line y={480}><text className="slant">in the</text><Word delay={2080} tone="door">blink</Word><text className="soft">of an eye.</text></Line>
  </>;
}
// Place each run at the true moving shoulder, including the spring overshoot.
// A row may have several independent cubes separated by fixed-size type.
export function Study({ id, landscape, paused, reduced, seek }: {
  id: StudyId; landscape: boolean; paused: boolean; reduced: boolean; seek: number;
}) {
  const host = useRef<HTMLElement>(null);
  const draw = useRef<(time: number) => void>(() => {});
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek,
    paint: time => draw.current(time), stats: host });
  useLayoutEffect(() => {
    const stage = host.current!;
    const train = id === 'train' ? trainClock(stage) : null;
    const snow = snowClock(stage, landscape ? 1600 : 1080, landscape ? 815 : 970, 0);
    const rows = Array.from(stage.querySelectorAll<SVGGElement>('[data-gap]'), row => {
      const gap = Number(row.dataset.gap);
      const parts = Array.from(row.children, child => {
        if (child instanceof SVGTextElement) {
          const half = child.getComputedTextLength() / 2;
          return { child, measure: () => half };
        }
        return { child, measure: prepareFold(child as SVGGElement, 7200, 1340) };
      });
      return (time: number) => {
        const halves = parts.map(part => part.measure(time, reduced));
        let x = -halves.reduce((a,b) => a+b,0) - (parts.length-1)*gap/2;
        parts.forEach(({ child },i) => {
          set(child,'transform',move(x+halves[i],0));
          x += halves[i]*2 + gap;
        });
      };
    });
    draw.current = time => {
      stage.dataset.time = String(time);
      rows.forEach(paint => paint(time));
      snow(time);
      train?.(time);
    };
    draw.current(clock.current);
  }, [id, reduced, clock, landscape]);
  return <section ref={host} className={'edition-column specimen ' + id}>
    <svg className="column-field" viewBox={landscape ? '-800 -600 1600 1200' : '-540 -720 1080 1440'}>
      {id === 'lights' ? <Lights /> : <Home landscape={landscape} train={id === 'train'} />}
    </svg>
  </section>;
}

import { railDetails } from './Excursions';
import { festivalClock } from './WinterRoutes';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useArtClock } from '../inline-notes/useArtClock';
import { Fold, prepareFold, set } from './fold';

import { Snow, snowClock, Village, villageWeather, fireworksClock, type TrainScene } from './Winter';

import { PaperTree, paperClock } from './PaperTree';
import { TrainPaper } from './TrainColors';
import { Train, trainClock } from './Train';

export const studies = [
  { id: 'home', number: '01', zh: '灯还亮着', en: 'Still up' },
  { id: 'train', number: '01-2', zh: '末班车', en: 'Last train' },
  { id: 'lights', number: '02', zh: '一串灯', en: 'In a blink' },
  { id: 'wish', number: '03', zh: '小小心愿', en: 'A little wish' },
  { id: 'code', number: '04-1', zh: '星火', en: 'Sparkler' },
  { id: 'overprint', number: '04-1.5', zh: '套印', en: 'Overprint' },
  { id: 'print', number: '04-2', zh: '礼笺', en: 'Gift note' },
] as const;
export const obsoleted = [
  { id: 'town', number: '01-3', zh: '沿街', en: 'Main St.' },
  { id: 'midnight', number: '01-4', zh: '夜行', en: 'Night rail' },
  { id: 'ribbon', number: '99-3', zh: '拆开', en: 'Unwrap' },
  { id: 'sorbet', number: '99-4', zh: '雪芭', en: 'Sorbet' },
] as const;
export type StudyId = typeof studies[number]['id'] | typeof obsoleted[number]['id'];
const move = (x: number, y: number) => 'translate(' + x + ' ' + y + ')';
function Word({ children, delay, tone }: { children: ReactNode; delay: number; tone?: string }) {
  return <Fold delay={delay} tone={tone}><text textAnchor="middle">{children}</text></Fold>;
}
function Line({ y, x = 0, children, gap = 16 }: { y: number; x?: number; children: ReactNode; gap?: number }) {
  return <g transform={move(x, y)} data-gap={gap}>{children}</g>;
}
function Home({ landscape, id, trainScene }: { landscape: boolean; id: 'home' | 'train' | 'town' | 'midnight'; trainScene: TrainScene }) {
  const train = id !== 'home';
  const copy = id === 'town' ? ['the bakery', 'still open', 'at 11:58.', 'two warm', 'rolls', 'for the road.']
    : id === 'midnight' ? ['the last train', 'tonight', 'is ours.', 'the moon', 'follows', 'us home.']
    : ['the last train', '11:58', 'just in time.', train ? 'one more' : 'you’re', train ? 'stop' : 'still up', train ? 'to go.' : 'for me.'];
  return <>
    {id === 'home' ? <Village landscape={landscape} /> : <Train variant={id} landscape={landscape} scene={trainScene} />}
    {id !== 'train' && <Snow count={train ? 36 : 78} />}
    <Line y={landscape ? -486 : -555}><text className="soft">{copy[0]}</text><Word delay={40}>{copy[1]}</Word><text className="slant">{copy[2]}</text></Line>
    <Line y={landscape ? 480 : 551}><text className="slant">{copy[3]}</text><Word delay={1630} tone="door">{copy[4]}</Word><text className="soft">{copy[5]}</text></Line>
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
export function Study({ id, landscape, paused, reduced, seek, trainScene = 'village' }: {
  id: StudyId; landscape: boolean; paused: boolean; reduced: boolean; seek: number; trainScene?: TrainScene;
}) {
  const host = useRef<HTMLElement>(null);
  const draw = useRef<(time: number) => void>(() => {});
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek,
    paint: time => draw.current(time), stats: host });
  useLayoutEffect(() => {
    const stage = host.current!;
    const paper = id === 'ribbon' || id === 'sorbet' ? paperClock(stage) : null;
    const train = stage.querySelector('.locomotive') ? trainClock(stage) : null;
    const snow = id === 'train' ? villageWeather(stage, landscape)
      : snowClock(stage, landscape ? 1600 : 1080, landscape ? 815 : 970, 0);
    const rows = Array.from(stage.querySelectorAll<SVGGElement>('[data-gap]'), row => {
      const gap = Number(row.dataset.gap);
      const parts = Array.from(row.children, child => {
        if (child instanceof SVGTextElement) {
          const half = child.getComputedTextLength() / 2;
          return { child, measure: () => half };
        }
        return { child, measure: prepareFold(child as SVGGElement, paper ? 9000 : 7200, paper ? 3060 : 1340) };
      });
      return (time: number) => {
        const halves = parts.map(part => part.measure(time, reduced));
        if (row.hasAttribute('data-message')) set(row, 'data-half', halves[0].toFixed(2));
        let x = -halves.reduce((a,b) => a+b,0) - (parts.length-1)*gap/2;
        parts.forEach(({ child },i) => {
          set(child,'transform',move(x+halves[i],0));
          x += halves[i]*2 + gap;
        });
      };
    });
    const details = id === 'train' ? railDetails(stage) : null;
    const fireworks = trainScene === 'midnight' ? festivalClock(stage) : fireworksClock(stage);
    draw.current = time => {
      stage.dataset.time = String(time);
      rows.forEach(paint => paint(time));
      paper?.(reduced ? 0 : time);
      snow(time);
      train?.(time);
      details?.(reduced ? 3200 : time);
      fireworks(time, reduced);
    };
    draw.current(clock.current);
  }, [id, trainScene, reduced, clock, landscape]);
  return <section ref={host} className={'edition-column specimen ' + id}>
    <svg className="column-field" viewBox={landscape ? '-800 -600 1600 1200' : '-540 -720 1080 1440'}>
      {id === 'train' && <TrainPaper />}
      {id === 'ribbon' || id === 'sorbet' ? <PaperTree ribbon={id === 'ribbon'} landscape={landscape} />
        : id === 'lights' ? <Lights /> : id === 'wish' || id === 'code' || id === 'overprint' || id === 'print' ? null : <Home landscape={landscape} id={id} trainScene={trainScene} />}
    </svg>
  </section>;
}

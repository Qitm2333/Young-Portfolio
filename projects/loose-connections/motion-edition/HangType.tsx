import React, { useLayoutEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import type { HangingOverlay } from '../HangingSpace';
import { centerY, FORMATS, PALETTES } from '../score';
import { folioTop, topInset, useTogetherFlow } from './TogetherFlow';
import Hang, { type FolioLayout } from './Hang';
import Canopy from './Canopy';
import { slider, type Language } from './Studio';

const { width, height } = FORMATS.portrait;
const flowDefaults = {words: ['the','space','between'], speed: 1, animate: false};
const growthDefaults = {words:['we are still becoming', 'little by little', 'one thing leads to another', 'everything is connected'], size:75};
const belowDefaults = {words: ['look', 'up', 'with', 'me'], size: 100};
const willowDefaults = {words: ['we', 'sway', 'as', 'one'], size: 100};
const distanceDefaults = {words: ['far', 'yet', 'so', 'close'], size: 100};
const defaults = { words: ['you', '&', 'me'], size: 100 };
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const slot = (strand: number, joint: number) =>
  strand >= 1 && strand <= 3 && joint === (strand === 2 ? 1 : 2) ? strand - 1 : -1;

export default function HangType({lang}: {lang: Language}) {
  const [layout, choose] = useState<'together' | FolioLayout>(() => {
    const id = new URLSearchParams(location.search).get('layout');
    return id === 'willow' || id === 'grow' || id === 'below' || id === 'distance' ? id : 'together';
  });
  const together = layout === 'together';
  const below = layout === 'below';
  const growing = layout === 'grow';
  const willow = layout === 'willow';
  const [leaves, setLeaves] = useState(willowDefaults);
  const [poem, setPoem] = useState(growthDefaults);
  const [up, setUp] = useState(belowDefaults);
  const [distance, setDistance] = useState(distanceDefaults);
  const [flow, setFlow] = useState(flowDefaults);
  const animateDots = together && flow.animate;
  // Screen-space center of Distance's ring at the default 16.5° view.
  const railY = .37337;
  const apexY = together ? topInset : folioTop;
  const marquee = useTogetherFlow(flow.words,flow.speed,animateDots,together ? railY : undefined, below ? 'center' : growing ? 'exit' : layout === 'distance' ? 'footer' : undefined, apexY);
  const [settings, set] = useState(defaults);
  const {words, size} = settings;
  const label = (en: string, zh: string) => lang === 'en' ? en : zh;
  const textRef = useRef<SVGGElement>(null);
  const bounds = useRef<DOMRect[]>([]);
  useLayoutEffect(() => {
    if (!textRef.current) return;
    const nodes = Array.from(textRef.current.querySelectorAll('text'));
    const measure = () => { bounds.current = nodes.map(t => t.getBBox()); };
    const observer = new ResizeObserver(measure);
    nodes.forEach(node => observer.observe(node));
    measure();
    return () => observer.disconnect();
  }, [words,together]);

  const point = new Vector3();
  const overlay: HangingOverlay = {
    railBetweenPins: true,
    railY,
    cardScale: (strand, joint, span) => words[slot(strand, joint)]?.trim() ? 1-clamp((span-.24)/.25) : 1,
    draw(rig, camera, time, span) {
      if (animateDots) marquee.draw(time,span);
      const labels = textRef.current?.children;
      if (!labels) return;
      const reveal = clamp((span-.49)/.43);
      rig.cards.forEach((card, j) => {
        const i = slot(card.strandIndex, card.joint);
        if (i < 0) return;
        const face = rig.faces[j];
        face.updateWorldMatrix(true, false);
        point.set(0, -centerY(card.piece)*card.scale, 0).applyMatrix4(face.matrixWorld).project(camera);
        const m = face.matrixWorld.elements;
        const turn = Math.atan2(m[4], m[5])*28;
        const b = bounds.current[i];
        const scale = b?.width ? Math.min(size/100, 126*reveal/b.width, 64*reveal/b.height) : 0;
        const x = width*(1+point.x)/2, y = height*(1-point.y)/2;
        labels[i].setAttribute('transform', 'translate('+x+' '+y+') rotate('+turn+') scale('+scale+') translate('+(-b.x-b.width/2)+' '+(-b.y-b.height/2)+')');
      });
    },
  };
  const foreground = <svg className="lc-canvas" viewBox="0 0 1080 1440" pointerEvents="none" fill={PALETTES[0].ink} role="img" aria-label={(animateDots ? [...flow.words,...words] : words).join(' ')}>
    {marquee.element}
    <g ref={textRef}>{words.map((word, i) => <text className="word-pendant" key={i} transform="scale(0)" style={{fontSize:78}}>{word}</text>)}</g>
  </svg>;
  const tabs = (
    <div className="wave-modes hang-scenes" role="group" aria-label={label('Typography','文字挂饰')}>
      <button aria-pressed={together} onClick={()=>choose('together')}><small>01</small>{label('Together','同行')}</button>
      <button aria-pressed={layout === 'distance'} onClick={()=>choose('distance')}><small>02</small>{label('Distance','距离')}</button>
      <button aria-pressed={below} onClick={()=>choose('below')}><small>03</small>{label('Looking Up','仰望')}</button>
      <button aria-pressed={growing} onClick={()=>choose('grow')}><small>04</small>{label('Becoming','长成书签')}</button>
      <button aria-pressed={willow} onClick={()=>choose('willow')}><small>05</small>{label('Willow','柳枝')}</button>
    </div>
  );
  const active = willow ? leaves : growing ? poem : together ? settings : below ? up : distance;
  const update = willow ? setLeaves : growing ? setPoem : together ? set : below ? setUp : setDistance;
  const wordControls = <section className="strand-type">
    <div style={{gridTemplateColumns:growing ? 'minmax(0,1fr)' : 'repeat('+active.words.length+',minmax(0,1fr))'}}>
      {active.words.map((word, i) => <label key={i}>{(growing ? label('Line ', '诗句 ') : label('Word ', '词语 '))+(i+1)}<input type="text" value={word}
        onChange={e => update({...active, words: active.words.map((w,j) => i===j ? e.target.value : w)})}/></label>)}
    </div>
    {slider(label('Type size','字号'),active.size,60,135,1,'%',value => update({...active,size:value}))}
  </section>;
  if (!together) {
    const dots = !willow && <svg className="lc-canvas" viewBox="0 0 1080 1440" pointerEvents="none" aria-hidden="true">{marquee.element}</svg>;
    return <Hang key={layout} lang={lang} typography={{layout, topInset:apexY, moveFoot:marquee.moveFoot, apex:below || growing ? marquee.apex : undefined,
      lettering:active, controls:<>{tabs}{wordControls}</>, dots, reset:()=>update(willow ? willowDefaults : growing ? growthDefaults : below ? belowDefaults : distanceDefaults)}}/>;
  }
  const controls = <>
    {tabs}
    <div className="details">
      <label><input type="checkbox" checked={flow.animate}
        onChange={e=>setFlow({...flow,animate:e.target.checked})}/>{label('Animate dots','上下点动效')}</label>
    </div>
    {animateDots && <section className="strand-type">
      <div style={{gridTemplateColumns:'repeat(3,minmax(0,1fr))'}}>
        {flow.words.map((word,i)=><label key={i}>{label('Top word ','上方词语 ')+(i+1)}<input type="text" value={word}
          onChange={e=>setFlow({...flow,words:flow.words.map((w,j)=>j===i?e.target.value:w)})}/></label>)}
      </div>
      {slider(label('Marquee speed','走马灯速度'),flow.speed,0,3,.05,'×',speed=>setFlow({...flow,speed}))}
    </section>}
    {wordControls}
  </>;
  return <Canopy lang={lang} lettering={{id:'together',overlay,foreground,controls,reset:()=>{set(defaults);setFlow(flowDefaults);}}}/>;
}

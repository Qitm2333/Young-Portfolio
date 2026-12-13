import React, { useLayoutEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import type { HangingOverlay } from '../HangingSpace';
import { centerY, FORMATS, PALETTES } from '../score';
import Canopy from './Canopy';
import { slider, type Language } from './Studio';

const { width, height } = FORMATS.portrait;
const defaults = { words: ['you', '&', 'me'], size: 100 };
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const slot = (strand: number, joint: number) =>
  strand >= 1 && strand <= 3 && joint === (strand === 2 ? 1 : 2) ? strand - 1 : -1;

export default function HangType({lang}: {lang: Language}) {
  const [settings, set] = useState(defaults);
  const {words, size} = settings;
  const label = (en: string, zh: string) => lang === 'en' ? en : zh;
  const textRef = useRef<SVGGElement>(null);
  const bounds = useRef<DOMRect[]>([]);
  useLayoutEffect(() => {
    const nodes = Array.from(textRef.current!.querySelectorAll('text'));
    const measure = () => { bounds.current = nodes.map(t => t.getBBox()); };
    const observer = new ResizeObserver(measure);
    nodes.forEach(node => observer.observe(node));
    measure();
    return () => observer.disconnect();
  }, [words]);

  const point = new Vector3();
  const overlay: HangingOverlay = {
    cardScale: (strand, joint, span) => words[slot(strand, joint)]?.trim() ? 1-clamp((span-.24)/.25) : 1,
    draw(rig, camera, time, span) {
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
  const foreground = <svg className="lc-canvas" viewBox="0 0 1080 1440" pointerEvents="none" fill={PALETTES[0].ink} role="img" aria-label={words.join(' ')}>
    <g ref={textRef}>{words.map((word, i) => <text className="word-pendant" key={i} transform="scale(0)" style={{fontSize:78}}>{word}</text>)}</g>
  </svg>;
  const controls = <section className="strand-type">
    <h2>02 {label('Pendant', '文字挂饰')}</h2>
    <div style={{gridTemplateColumns:'repeat(3,minmax(0,1fr))'}}>
      {words.map((word, i) => <label key={i}>{label('Word ', '词语 ')+(i+1)}<input type="text" value={word}
        onChange={e => set({...settings, words: words.map((w,j) => i===j ? e.target.value : w)})}/></label>)}
    </div>
    {slider(label('Type size','字号'),size,60,135,1,'%',value => set({...settings,size:value}))}
  </section>;
  return <Canopy lang={lang} lettering={{id:'pendant',overlay,foreground,controls,reset:()=>set(defaults)}}/>;
}

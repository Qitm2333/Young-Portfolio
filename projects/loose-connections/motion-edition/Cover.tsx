import React, { useLayoutEffect, useRef, useState } from 'react';
import { Board, pieces, printDefaults, PrintControls, Tools } from './Board';

const defaults = { ...printDefaults, tempo: 1, sway: 1, rotation: 6, curve: 1 };
type Settings = typeof defaults;

function CoverArt({ settings, playing, question }: { settings: Settings; playing: boolean; question: string }) {
  const thread = useRef<SVGPathElement>(null);
  const forms = useRef<SVGGElement>(null);
  const phase = useRef(0);
  const { tempo, sway, rotation, curve, scale, weight } = settings;
  useLayoutEffect(() => {
    const path = thread.current!;
    const groups = forms.current!.children;
    let last = performance.now();
    let frame = 0;
    function draw(now: number) {
      if (playing) phase.current += Math.min(now - last, 100) * tempo / 1250;
      last = now;
      const t = phase.current;
      const lift = 76 * sway * Math.sin(t);
      const low = 100 + 295 * curve + lift;
      const high = 100 - 285 * curve - lift;
      path.setAttribute('d', `M72 68 C380 ${low} 630 ${high} 928 124`);
      // Keep a fixed parameter on the cubic, not a fraction of its changing arc length.
      pieces.forEach(({ position: u, angle, size, center }, i) => {
        const v = 1 - u;
        const x = 72*v**3 + 3*380*v*v*u + 3*630*v*u*u + 928*u**3;
        const y = 68*v**3 + 3*low*v*v*u + 3*high*v*u*u + 124*u**3;
        const turn = u === 0 || u === 1 ? 0 : angle + rotation * Math.sin(t - 4 * u);
        groups[i].setAttribute('transform', `translate(${x} ${y}) rotate(${turn}) scale(${size * scale}) translate(0 ${-center})`);
      });
      if (playing) frame = requestAnimationFrame(draw);
    }
    draw(last);
    return () => cancelAnimationFrame(frame);
  }, [playing, tempo, sway, rotation, curve, scale]);

  return <Board settings={settings} heading="Loose Connections" question={question}>
    <path ref={thread} fill="none" stroke="currentColor" strokeWidth={weight} />
    <g ref={forms}>{pieces.map(({ paths, color }, i) => <g key={i} fill={settings.colors[color]}>
      {paths.map((path, j) => <path key={j} {...path} />)}
    </g>)}</g>
  </Board>;
}

export function Cover({ lang }: { lang: 'en' | 'zh' }) {
  const label = (en: string, zh: string) => lang === 'en' ? en : zh;
  const [settings, set] = useState(() => ({ ...defaults, softLight: new URLSearchParams(location.search).get('glow') !== '0' }));
  React.useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('glow', settings.softLight ? '1' : '0');
    history.replaceState(history.state, '', url);
  }, [settings.softLight]);
  const [playing, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const print = { label, settings, set: (next: typeof printDefaults) => set({ ...settings, ...next }) };
  function slider(key: keyof Pick<Settings, 'tempo' | 'sway' | 'rotation' | 'curve' | 'scale' | 'weight'>,
    name: string, min: number, max: number, step: number, unit = '×') {
    return <label className="slider">
      {name}
      <input type="range" aria-label={name} min={min} max={max} step={step} value={settings[key]}
        onChange={e => set({...settings, [key]: e.target.valueAsNumber})} />
      <span>{settings[key].toFixed(step === 1 ? 0 : step === .1 ? 1 : 2)}{unit}</span>
    </label>;
  }
  return <>
    <CoverArt settings={settings} playing={playing} question={label('When I move, what moves with me?', '我在这头轻轻一拉，那头会发生什么？')} />
    <aside>
      <section>
        <Tools {...print} playing={playing} play={play} onReset={() => set(defaults)} />
        {slider('tempo', label('Tempo', '速度'), .1, 3, .05)}
        {slider('sway', label('Sway', '摆幅'), 0, 3, .05)}
        {slider('rotation', label('Rotation', '旋转幅度'), 0, 30, 1, '°')}
      </section>
      <section>
        <h2>{label('Composition', '构图')}</h2>
        {slider('curve', label('Curvature', '曲线起伏'), 0, 1.7, .05)}
        {slider('scale', label('Shape size', '图形大小'), .5, 1.5, .05)}
        {slider('weight', label('Line weight', '线宽'), .5, 4, .1, ' px')}
      </section>
      <PrintControls {...print} />
    </aside>
  </>;
}

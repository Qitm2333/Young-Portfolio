import React, { useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { glyphPaths } from '../glyphs';
import { CachedPaper, SoftLightFilter } from '../Print';
import { PALETTES, type Shape } from '../score';

const accents: [Shape, number, number, number, number][] = [
  // Shape, fixed point on the curve, scale, ink, rotation.
  ['disc', 0, .32, 0, 0], ['star', .24, .66, 3, -12], ['disc', .31, .42, 1, 0],
  ['clover', .47, 1.28, 2, 24], ['bean', .58, .86, 3, -25],
  ['flower', .75, 1.32, 0, 12], ['disc', .83, .51, 1, 0], ['disc', 1, .16, 2, 0],
];

const pieces = accents.map(([shape, position, size, color, angle]) => ({
  position, size, color, angle, paths: glyphPaths({shape, size, color}),
  center: shape === 'bean' ? 24 : shape === 'clover' ? 33 : 38,
}));
const defaults = {
  tempo: 1, sway: 1, rotation: 6, curve: 1, scale: 1, weight: 1.4,
  title: true, caption: true, softLight: true, colors: PALETTES[0].colors.slice(0, 4) as string[],
};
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

  return <div className="artboard">
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs><SoftLightFilter /></defs>
    </svg>
    <div className="lc-postprocess" data-soft-light={settings.softLight}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1440" role="img" aria-label={settings.caption ? 'Loose Connections. ' + question : 'Loose Connections'}>
        <CachedPaper width={1080} height={1440} palette={PALETTES[0]} softLight={false} />
        {settings.title && <text x="540" y="478" className="cover-title" lang="en">Loose Connections</text>}
        <g transform="translate(40 614)">
          <path ref={thread} fill="none" stroke="currentColor" strokeWidth={weight} />
          <g ref={forms}>{pieces.map(({ paths, color }, i) => <g key={i} fill={settings.colors[color]}>
            {paths.map((path, j) => <path key={j} {...path} />)}
          </g>)}</g>
        </g>
        {settings.caption && <text x="540" y="974" fontSize="29">{question}</text>}
      </svg>
    </div>
  </div>;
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
  const toggle = playing ? label('Pause', '暂停') : label('Play', '播放');
  const reset = label('Reset settings', '恢复默认参数');
  const inks = [label('Coral', '珊瑚红'), label('Yellow', '黄色'), label('Mint', '薄荷绿'), label('Blue', '蓝色')];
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
        <div className="tools">
          <h2>{label('Motion', '动态')}</h2>
          <button className="lc-soft-light-toggle" aria-pressed={settings.softLight}
            title={label('Toggle soft light post-processing', '切换柔光后处理，对比原画')}
            onClick={() => set({ ...settings, softLight: !settings.softLight })}>
            <Sparkles aria-hidden="true" />{label('Soft light', '柔光')}
          </button>
          <button title={toggle} aria-label={toggle} onClick={() => play(!playing)}>
            {playing ? <Pause /> : <Play />}
          </button>
          <button title={reset} aria-label={reset} onClick={() => set(defaults)}><RotateCcw /></button>
        </div>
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
      <section>
        <h2>{label('Type & color', '文字与色彩')}</h2>
        <div className="details">
          <label><input type="checkbox" checked={settings.title} onChange={e => set({...settings, title: e.target.checked})} />{label('Title', '标题')}</label>
          <label><input type="checkbox" checked={settings.caption} onChange={e => set({...settings, caption: e.target.checked})} />{label('Caption', '题句')}</label>
          <div className="inks">{settings.colors.map((ink, i) => <input key={i} aria-label={inks[i]} title={inks[i]} type="color" value={ink}
            onChange={e => set({...settings, colors: settings.colors.map((c, j) => j === i ? e.target.value : c)})} />)}</div>
        </div>
      </section>
    </aside>
  </>;
}

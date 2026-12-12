import React from 'react';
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

export const pieces = accents.map(([shape, position, size, color, angle]) => ({
  position, size, color, angle, paths: glyphPaths({shape, size, color}),
  center: shape === 'bean' ? 24 : shape === 'clover' ? 33 : 38,
}));
export const printDefaults = {
  scale: 1, weight: 1.4, title: true, caption: true, softLight: true,
  colors: PALETTES[0].colors.slice(0, 4) as string[],
};
type PrintSettings = typeof printDefaults;
type Label = (en: string, zh: string) => string;
type Controls = { settings: PrintSettings; set: (settings: PrintSettings) => void; label: Label };

export function Board({settings, question, heading, spacing = 0, children, background}: {
  background?: React.ReactNode;
  settings: PrintSettings; question: string; heading: string; spacing?: number; children: React.ReactNode;
}) {
  return <div className="artboard">
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs><SoftLightFilter /></defs>
    </svg>
    <div className="lc-postprocess" data-soft-light={settings.softLight}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1440" role="img" aria-label={settings.caption ? heading + '. ' + question : heading}>
        {background ?? <CachedPaper width={1080} height={1440} palette={PALETTES[0]} softLight={false} />}
        {settings.title && <text x="540" y={478 - spacing} className="cover-title" lang="en">{heading}</text>}
        <g transform="translate(40 614)">
          {children}
        </g>
        {settings.caption && <text x="540" y={974 + spacing} fontSize="29">{question}</text>}
      </svg>
    </div>
  </div>;
}

export function Tools({ settings, set, label, playing, play, onReset, children }: Controls & {
  children?: React.ReactNode;
  playing: boolean; play: (value: boolean) => void; onReset: () => void;
}) {
  const toggle = playing ? label('Pause', '暂停') : label('Play', '播放');
  const reset = label('Reset settings', '恢复默认参数');
  return (
  <div className="tools">
    <h2>{label('Motion', '动态')}</h2>
    {children}
    <button className="lc-soft-light-toggle" aria-pressed={settings.softLight}
      title={label('Toggle soft light post-processing', '切换柔光后处理，对比原画')}
      onClick={() => set({ ...settings, softLight: !settings.softLight })}>
      <Sparkles aria-hidden="true" />{label('Soft light', '柔光')}
    </button>
    <button title={toggle} aria-label={toggle} onClick={() => play(!playing)}>
      {playing ? <Pause /> : <Play />}
    </button>
    <button title={reset} aria-label={reset} onClick={onReset}><RotateCcw /></button>
  </div>
  );
}

export function PrintControls({ settings, set, label }: Controls) {
  const inks = [label('Coral', '珊瑚红'), label('Yellow', '黄色'), label('Mint', '薄荷绿'), label('Blue', '蓝色')];
  return <section>
    <h2>{label('Type & color', '文字与色彩')}</h2>
    <div className="details">
      <label><input type="checkbox" checked={settings.title} onChange={e => set({...settings, title: e.target.checked})} />{label('Title', '标题')}</label>
      <label><input type="checkbox" checked={settings.caption} onChange={e => set({...settings, caption: e.target.checked})} />{label('Caption', '题句')}</label>
      <div className="inks">{settings.colors.map((ink, i) => <input key={i} aria-label={inks[i]} title={inks[i]} type="color" value={ink}
        onChange={e => set({...settings, colors: settings.colors.map((c, j) => j === i ? e.target.value : c)})} />)}</div>
    </div>
  </section>;
}

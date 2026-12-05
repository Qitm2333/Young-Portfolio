import './faceMotion.css';
import type { CSSProperties } from 'react';
import { ArrowDown, ArrowUp, ListPlus, Play, Plus, RotateCcw, Square, Trash2 } from 'lucide-react';

const motions = [
  // Hold length, action length, action delay, and peak keyframe.
  ['sway', '左右摆动', 'Sway', 1270, 960, 0, .24], ['wave', '波浪', 'Wave', 1440, 620, 0, .34],
  ['blink', '眨眼', 'Blink', 1180, 840, 0, .36], ['bounce', '弹跳', 'Bounce', 1300, 950, 0, .35],
  ['breathe', '呼吸', 'Breathe', 1740, 820, 0, .43], ['dash', '小跑', 'Dash', 1440, 1070, 0, .34],
] as const;

export type FaceEntry = { id: string; text: string; motion: typeof motions[number][0] };
const previousPresets: FaceEntry[] = [
  { id: 'smile', text: '•̀ᴗ•́', motion: 'sway' },
  { id: 'delight', text: 'ヽ(≧▽≦)ﾉ', motion: 'wave' },
  { id: 'sleepy', text: 'ᴗ_ᴗ', motion: 'blink' },
  { id: 'surprise', text: '＼( °o° )／', motion: 'bounce' },
  { id: 'peek', text: '˙꒳˙', motion: 'sway' },
  { id: 'glad', text: '(ﾉ◕ヮ◕)ﾉ ✧', motion: 'wave' },
];
const facePresets: FaceEntry[] = [
  previousPresets[0],
  { id: 'lounging', text: '∠( ᐛ 」∠)＿ ᶻᶻᶻ', motion: 'breathe' },
  previousPresets[2],
  { id: 'table-flip', text: '(╯°□°)╯︵ ┻━┻', motion: 'wave' },
  previousPresets[4],
  { id: 'running', text: 'ε=ε=┌( >_<)┘', motion: 'dash' },
  { id: 'surprise', text: '°o°', motion: 'bounce' },
  { id: 'spell', text: '(∩｀・ω・)⊃━☆ﾟ.*･｡ﾟ', motion: 'wave' },
];
const newScenes = facePresets.filter(entry => !previousPresets.some(previous => previous.id === entry.id));

const storageKey = 'little-ice.face-rotation';
const oldPresetText: Record<string, string> = { delight: '≧▽≦', surprise: '°o°', glad: '◕‿◕' };
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const glyphs = (text: string) => Array.from(segmenter.segment(text), item => item.segment);

export function readFaces(): FaceEntry[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return facePresets;
    const entries: unknown = JSON.parse(raw);
    if (Array.isArray(entries) && entries.every(entry => entry && typeof entry.id === 'string'
      && typeof entry.text === 'string' && motions.some(([motion]) => entry.motion === motion))) {
      // Motion edits alone should not pin a browser to the old six-face lineup.
      const byId = new Map<string, FaceEntry>(entries.map(entry => [entry.id, entry]));
      const previousLineup = entries.length === previousPresets.length && previousPresets.every((preset, index) =>
        entries[index].id === preset.id && [preset.text, oldPresetText[preset.id]].includes(entries[index].text));
      if (!previousLineup) return entries;
      const motionsEdited = previousPresets.some(preset => byId.get(preset.id)?.motion !== preset.motion);
      if (!motionsEdited) return facePresets;
      const editedScenes = previousPresets.filter(preset => !facePresets.some(entry => entry.id === preset.id)
        && byId.get(preset.id)?.motion !== preset.motion).map(preset => byId.get(preset.id)!);
      return [...facePresets.map(preset => ({ ...preset, motion: byId.get(preset.id)?.motion ?? preset.motion })), ...editedScenes];
    }
  } catch { /* The editor also works without local storage. */ }
  return facePresets;
}

export function saveFaces(entries: FaceEntry[]) {
  try {
    if (entries === facePresets) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, JSON.stringify(entries));
  }
  catch { /* Keep the current session editable. */ }
}

const timing = (entry: FaceEntry) => motions.find(([motion]) => motion === entry.motion)!;
export const faceDuration = (entry: FaceEntry) => timing(entry)[3];
const waveTravel = 310;
export function faceAccent(entry: FaceEntry) {
  const [, , , , duration, delay, peak] = timing(entry);
  const last = glyphs(entry.text.trim()).length - 1;
  // The center of a traveling wave meets the opening peak; its edges lead and follow.
  const waveCenter = entry.motion === 'wave' ? waveTravel * Math.max(0, last) / (2 * Math.max(2, last)) : 0;
  return { start: delay, peak: delay + duration * peak + waveCenter };
}
// Publishing layouts can play the same six actions on their own scene clock.
export function faceActionTiming(entry: FaceEntry) {
  const [, , , , duration] = timing(entry);
  return { ...faceAccent(entry), duration, travel: entry.motion === 'wave' ? waveTravel : 0 };
}
export const FACE_LEAD = 280;
export type FaceCue = { entry: FaceEntry; next?: FaceEntry; start: number; serial: number; anticipate: boolean; arrive: boolean; index: number; total: number };

function faceText(entry: FaceEntry | undefined) {
  const text = entry?.text.trim() ?? '';
  if (entry?.motion !== 'wave') return text;
  const characters = glyphs(text);
  return characters.map((glyph, i) => <span className="face-glyph" key={i}
    style={{ '--wave-offset': `${(i / Math.max(2, characters.length - 1)) * waveTravel}ms` } as CSSProperties}>{glyph}</span>);
}

export function FaceShow({ cue, layoutEntries = [] }: { cue: FaceCue | null; layoutEntries?: FaceEntry[] }) {
  const entry = cue?.entry;
  const motion = entry && timing(entry);
  return <div className="effects face-show" data-measure aria-hidden="true">
    <span className="fit-source" data-fit-source data-motion={entry?.motion}>{faceText(entry)}</span>
    {layoutEntries.map(entry => <span className="fit-source" data-fit-layout data-motion={entry.motion} key={entry.id}>{faceText(entry)}</span>)}
    {cue?.next && <span className="fit-source" data-fit-next data-motion={cue.next.motion}>{faceText(cue.next)}</span>}
    {cue && motion && <span className="face-slot" key={cue.serial} style={{ '--cue-length': `${motion[3]}ms`, '--cue-start': `${cue.start}ms`,
      '--action-length': `${motion[4]}ms`, '--action-delay': `${motion[5]}ms` } as CSSProperties}
      data-arrive={cue.arrive} data-depart={Boolean(cue.next)}>
      <span className="face-characters" data-motion={cue.entry.motion}>{faceText(cue.entry)}</span>
    </span>}
  </div>;
}

export function FaceEditor({ en, entries, cue, playing, separate, onSeparateChange, onChange, onPreview, onPlay, onStop }: {
  en: boolean; entries: FaceEntry[]; cue: FaceCue | null; playing: boolean; separate: boolean; onSeparateChange: (separate: boolean) => void;
  onChange: (entries: FaceEntry[]) => void; onPreview: (entry: FaceEntry) => void; onPlay: () => void; onStop: () => void;
}) {
  const playable = entries.filter(entry => entry.text.trim()).length;
  const missingScenes = newScenes.filter(scene => !entries.some(entry => entry.id === scene.id || entry.text.trim() === scene.text));
  const at = (index: number) => String(index).padStart(2, '0');
  const update = (id: string, patch: Partial<Pick<FaceEntry, 'text' | 'motion'>>) =>
    onChange(entries.map(entry => entry.id === id ? { ...entry, ...patch } : entry));
  const move = (index: number, step: number) => {
    const next = entries.slice();
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };
  const resetLabel = en ? 'Restore default faces' : '恢复默认颜文字';
  return <section className="face-editor" aria-label={en ? 'Face rotation' : '颜文字轮换'}>
    <header>
      <div className="face-editor-title"><h2>{en ? 'Face rotation' : '颜文字轮换'}</h2>
        <span className="face-count" aria-live="off">{playing && cue ? `${at(cue.index + 1)} / ${at(cue.total)}` : at(playable)}</span>
      </div>
      <div className="face-tools">
        {missingScenes.length > 0 && <button className="reset-input" type="button"
          title={en ? 'Add new preset faces' : '添加新版表情'} aria-label={en ? 'Add new preset faces' : '添加新版表情'}
          onClick={() => onChange([...entries, ...missingScenes])}><ListPlus size={17} /></button>}
        <button className="reset-input" type="button" title={resetLabel} aria-label={resetLabel} onClick={() => onChange(facePresets)}><RotateCcw size={16} /></button>
        <button className="add-face face-play" type="button" disabled={!playing && !playable} onClick={playing ? onStop : onPlay}>
          {playing ? <Square size={13} /> : <Play size={14} />}{playing ? (en ? 'Stop' : '停止') : (en ? 'Play all' : '播放全部')}
        </button>
      </div>
    </header>
    <label className="face-toggle">
      <input type="checkbox" role="switch" checked={separate} onChange={event => onSeparateChange(event.currentTarget.checked)} />
      {en ? 'Close between faces' : '逐个开合'}
    </label>
    <ol>
      {entries.map((entry, i) => <li key={entry.id} aria-current={playing && cue?.entry.id === entry.id ? 'true' : undefined}>
        <span className="face-order" aria-hidden="true">{at(i + 1)}</span>
        <input id={`face-entry-${entry.id}`} aria-label={en ? `Face ${i + 1}` : `颜文字 ${i + 1}`} maxLength={40} value={entry.text}
          placeholder="•ᴗ•" spellCheck={false} onChange={event => update(entry.id, { text: event.currentTarget.value })} />
        <select aria-label={en ? `Motion ${i + 1}` : `动效 ${i + 1}`} value={entry.motion}
          onChange={event => update(entry.id, { motion: event.currentTarget.value as FaceEntry['motion'] })}>
          {motions.map(([id, zh, label]) => <option key={id} value={id}>{en ? label : zh}</option>)}
        </select>
        <div className="face-tools">
          <button type="button" className="reset-input" title={en ? 'Preview face' : '预览颜文字'} aria-label={en ? `Preview face ${i + 1}` : `预览颜文字 ${i + 1}`}
            disabled={!entry.text.trim()} onClick={() => onPreview(entry)}><Play size={15} /></button>
          <button type="button" className="reset-input" title={en ? 'Move up' : '上移'} aria-label={en ? `Move face ${i + 1} up` : `上移颜文字 ${i + 1}`}
            disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
          <button type="button" className="reset-input" title={en ? 'Move down' : '下移'} aria-label={en ? `Move face ${i + 1} down` : `下移颜文字 ${i + 1}`}
            disabled={i === entries.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
          <button type="button" className="reset-input" title={en ? 'Remove face' : '删除颜文字'} aria-label={en ? `Remove face ${i + 1}` : `删除颜文字 ${i + 1}`}
            onClick={() => onChange(entries.filter(item => item.id !== entry.id))}><Trash2 size={15} /></button>
        </div>
      </li>)}
    </ol>
    {!entries.length && <p className="face-empty">{en ? 'No faces yet' : '暂无颜文字'}</p>}
    <button type="button" className="add-face" onClick={() => {
      const id = globalThis.crypto?.randomUUID?.() ?? `face-${Date.now()}-${entries.length}`;
      onChange([...entries, { id, text: '', motion: 'sway' }]);
      requestAnimationFrame(() => document.getElementById(`face-entry-${id}`)?.focus());
    }}><Plus size={16} />{en ? 'Add face' : '新增颜文字'}</button>
  </section>;
}

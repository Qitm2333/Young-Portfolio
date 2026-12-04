import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { projectCaseUrl } from '../../../src/data/projectResources';
import { balanceLines, makeSequence, parsePassage, PASSAGES, type Word } from './content';
import { makeInlineMotion } from './motion';
import { Stream, STREAM_PASSAGES } from './stream';
import { Weekdays } from './weekdays';
import { Orbit } from './orbit';
import { Christmas } from './christmas';
import './style.css';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
const reviewing = params.get('review') === '1';
const initialTime = Math.max(0, Number(params.get('time')) || 0);
const initialSeed = params.has('seed') ? Number(params.get('seed')) || 1 : Math.floor(Math.random() * 1e6);
const STORAGE_KEY = 'little-ice-inline-passage-v1';
const STREAM_KEY = 'little-ice-scrolling-passage-v1';
function savedPassage() { try { return localStorage.getItem(STORAGE_KEY) || PASSAGES[0]; } catch { return PASSAGES[0]; } }
function savedStream() { try { return localStorage.getItem(STREAM_KEY) || STREAM_PASSAGES[0]; } catch { return STREAM_PASSAGES[0]; } }
function storedPassage(text: string, stream = false) { try { localStorage.setItem(stream ? STREAM_KEY : STORAGE_KEY, text); } catch { /* Private mode keeps the text for this visit. */ } }

function Inline({ word, motion, register, trigger }: { word: Word; motion: ReturnType<typeof makeInlineMotion>; register: (node: HTMLButtonElement | null) => void; trigger: () => void }) {
  const rest = motion.frame(-1, 0);
  return <button ref={register} className="inline-symbol" aria-label={`Reveal ${word.label}`} onClick={trigger}
    style={{ width: rest.width, height: motion.height }}>
    <svg aria-hidden="true" className="symbol-contour" width="100%" height="100%">
      <g className="symbol-centre"><g transform={`scale(${motion.scale})`} fill="none" stroke="currentColor" strokeWidth={1.2 / motion.scale} strokeLinecap="round" strokeLinejoin="round">
        <path d={rest.path} /><path d={rest.path} transform="rotate(180)" />
      </g></g>
    </svg>
    <span aria-hidden="true" className="symbol-emoji" style={{ fontSize: motion.emojiSize }}>{word.emoji}</span>
  </button>;
}

function Review({ size }: { size: number }) {
  const motion = useMemo(() => makeInlineMotion(size), [size]);
  const { sampler } = motion;
  const close = sampler.openDuration + 1300;
  const times = [0, 80, 160, 260, 360, 560, 800, sampler.openDuration, close, close + 80, close + 160, close + 260, close + 420, close + 650, close + sampler.closeDuration - 20, close + sampler.closeDuration];
  return <div className="review-grid">{times.map((time, index) => {
    const frame = motion.frame(time, 1300);
    return <figure key={index}><svg viewBox="-95 -55 190 110"><g fill="none" stroke="currentColor" strokeWidth={1.2 / motion.scale} strokeLinecap="round" transform={`scale(${motion.scale})`}><path d={frame.path} /><path d={frame.path} transform="rotate(180)" /></g><text textAnchor="middle" dominantBaseline="central" opacity={frame.reveal} fontSize={motion.emojiSize} fontFamily="Apple Color Emoji, sans-serif">🌷</text></svg><figcaption>{Math.round(time)} ms</figcaption></figure>;
  })}</div>;
}

function App() {
  const tabs = ['inline', 'stream', 'weekdays', 'orbit', 'christmas'];
  const [tab, setTab] = useState(() => tabs[Math.max(0, Math.min(tabs.length - 1, Math.floor(Number(params.get('tab'))) - 1 || 0))]);
  const [passage, setPassage] = useState(() => (params.get('tab') !== '2' && params.get('text')?.slice(0, 600)) || savedPassage());
  const [streamPassage, setStreamPassage] = useState(() => (params.get('tab') === '2' && params.get('text')?.slice(0, 600)) || savedStream());
  const [draft, setDraft] = useState(passage);
  const [editing, setEditing] = useState(false);
  const [seed, setSeed] = useState(initialSeed);
  const [paused, setPaused] = useState(() => params.get('paused') === '1');
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [focus, setFocus] = useState(capture);
  const [ready, setReady] = useState(false);
  const [measure, setMeasure] = useState({ width: 1000, size: 44, tracking: -2.42, family: '"Weekday Mono", ui-monospace, monospace', weight: '300' });
  const [scrub, setScrub] = useState(initialTime);
  const passageRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const symbols = useRef(new Map<number, HTMLButtonElement>());
  const clock = useRef(initialTime);
  const manual = useRef(new Map<number, { start: number; hold: number }>());
  const redraw = useRef<() => void>(() => {});
  const words = useMemo(() => parsePassage(passage), [passage]);
  const motion = useMemo(() => makeInlineMotion(measure.size), [measure.size]);
  const sequence = useMemo(() => makeSequence(words.filter(word => word.emoji).map(word => word.id), seed), [words, seed]);

  // Break lines using each insert's maximum footprint. Within a line the text
  // can breathe with the brackets, without sending a word to another line.
  const lines = useMemo(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    return balanceLines(words, measure.width, measure.size * .25, word => {
      context.font = `${word.italic ? 'italic ' : ''}${measure.weight} ${measure.size}px ${measure.family}`;
      const textWidth = context.measureText(word.text).width + Math.max(0, [...word.text].length - 1) * measure.tracking;
      return textWidth + (word.emoji ? motion.maxWidth + measure.size * .18 : 0);
    });
  }, [words, motion, measure]);

  useLayoutEffect(() => {
    const node = passageRef.current!;
    const measureText = () => {
      if (!node.clientWidth) return;
      const style = getComputedStyle(node);
      setMeasure({ width: node.clientWidth, size: parseFloat(style.fontSize), tracking: parseFloat(style.letterSpacing) || 0, family: style.fontFamily, weight: style.fontWeight });
    };
    const observer = new ResizeObserver(measureText);
    observer.observe(node); measureText();
    let active = true;
    void Promise.all([document.fonts.load('300 44px "Weekday Mono"'), document.fonts.load('italic 300 44px "Weekday Mono"')])
      .then(() => document.fonts.ready).then(() => { if (active) { measureText(); setReady(true); } });
    return () => { active = false; observer.disconnect(); };
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    let raf = 0;
    let previous = 0;
    const paint = () => {
      const time = clock.current;
      const local = time % sequence.period;
      for (const cue of sequence.cues) {
        const override = manual.current.get(cue.id);
        const autoAge = local >= cue.start ? local - cue.start : time >= sequence.period ? local - cue.start + sequence.period : -1;
        const age = override ? time - override.start : reduced ? -1 : autoAge;
        const hold = override?.hold ?? cue.hold;
        const frame = motion.frame(age, hold, reduced);
        const node = symbols.current.get(cue.id);
        if (!node) continue;
        node.style.width = `${frame.width}px`;
        node.dataset.active = String(frame.active);
        node.setAttribute('aria-pressed', String(frame.active));
        for (const path of node.querySelectorAll('path')) path.setAttribute('d', frame.path);
        const emoji = node.querySelector<HTMLElement>('.symbol-emoji')!;
        emoji.style.opacity = String(frame.reveal);
        if (override && !frame.active && (autoAge < 0 || autoAge > motion.sampler.openDuration + cue.hold + motion.sampler.closeDuration)) manual.current.delete(cue.id);
      }
    };
    redraw.current = paint;
    const animate = (now: number) => {
      if (previous) clock.current += Math.min(now - previous, 48);
      previous = now;
      paint();
      raf = requestAnimationFrame(animate);
    };
    const resume = () => {
      cancelAnimationFrame(raf); previous = 0;
      if (tab === 'inline' && !document.hidden && ready && !paused && !editing && !reduced) raf = requestAnimationFrame(animate);
      paint();
    };
    document.addEventListener('visibilitychange', resume);
    resume();
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resume); };
  }, [sequence, motion, paused, editing, ready, reduced, lines, tab]);

  useEffect(() => {
    if (editing) { editorRef.current?.focus(); editorRef.current?.setSelectionRange(draft.length, draft.length); }
  }, [editing]);

  const reset = () => { clock.current = 0; manual.current.clear(); setScrub(0); };
  const generate = () => {
    const stream = tab === 'stream';
    const choices = (stream ? STREAM_PASSAGES : PASSAGES).filter(text => text !== (stream ? streamPassage : passage));
    const next = choices[Math.floor(Math.random() * choices.length)];
    (stream ? setStreamPassage : setPassage)(next); setDraft(next); storedPassage(next, stream); setSeed(value => value + 1); reset();
  };
  const selectTab = (next: string) => {
    setEditing(false);
    setTab(next);
    const url = new URL(location.href); url.searchParams.set('tab', String(tabs.indexOf(next) + 1));
    history.replaceState(null, '', url);
  };
  const closeEditor = () => { setEditing(false); editButtonRef.current?.focus(); };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setEditing(false); setFocus(capture); }
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
      if (event.code === 'Space') { event.preventDefault(); setPaused(value => !value); }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  return <main className={`page is-${tab}${focus ? ' is-focused' : ''}${capture ? ' is-capture' : ''}${reviewing ? ' is-review' : ''}`} data-ready={ready}>
    {!capture && <header className="page-nav"><a href={projectCaseUrl('torras-little-ice')} aria-label="Back to Little Ice">↖</a>
      <div className="experiment-tabs" role="tablist" aria-label="Experiments" onKeyDown={event => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1)! : tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          selectTab(next); document.getElementById(`${next}-tab`)?.focus();
        }
      }}>
        <button id="inline-tab" role="tab" aria-selected={tab === 'inline'} aria-controls="inline-panel" tabIndex={tab === 'inline' ? 0 : -1} onClick={() => selectTab('inline')}><span>01</span> In between</button>
        <button id="stream-tab" role="tab" aria-selected={tab === 'stream'} aria-controls="stream-panel" tabIndex={tab === 'stream' ? 0 : -1} onClick={() => selectTab('stream')}><span>02</span> In motion</button>
        <button id="weekdays-tab" role="tab" aria-selected={tab === 'weekdays'} aria-controls="weekdays-panel" tabIndex={tab === 'weekdays' ? 0 : -1} onClick={() => selectTab('weekdays')}><span>03</span> If / Else</button>
        <button id="orbit-tab" role="tab" aria-selected={tab === 'orbit'} aria-controls="orbit-panel" tabIndex={tab === 'orbit' ? 0 : -1} onClick={() => selectTab('orbit')}><span>04</span> In orbit</button>
        <button id="christmas-tab" role="tab" aria-selected={tab === 'christmas'} aria-controls="christmas-panel" tabIndex={tab === 'christmas' ? 0 : -1} onClick={() => selectTab('christmas')}><span>05</span> A little wish</button>
      </div>
      <button onClick={() => setFocus(value => !value)} aria-label={focus ? 'Show controls' : 'Hide controls'} aria-pressed={focus}>{focus ? '↙' : '↗'}</button></header>}
    <section id="inline-panel" role="tabpanel" aria-labelledby="inline-tab" className="canvas" aria-label="Interactive passage" hidden={tab !== 'inline'}>
      <div className="passage" ref={passageRef} aria-label={passage}>
        {lines.map((line, index) => <div className="passage-line" key={line[0]?.id ?? index}>{line.map(word => <span className="word" key={word.id}>
          {word.text && <span className={`word-text${word.italic ? ' is-italic' : ''}`}>{word.text}</span>}
          {word.emoji && <Inline word={word} motion={motion} register={node => { if (node) symbols.current.set(word.id, node); else symbols.current.delete(word.id); }} trigger={() => {
            if (!reduced && symbols.current.get(word.id)?.dataset.active === 'true') return;
            manual.current.set(word.id, { start: clock.current, hold: 1500 });
            if (paused && !reduced) setPaused(false);
            if (reduced) {
              const node = symbols.current.get(word.id)!;
              if (node.dataset.active === 'true') manual.current.set(word.id, { start: clock.current - 10000, hold: 0 });
            }
            redraw.current();
          }} />}
        </span>)}</div>)}
      </div>
    </section>
    <Stream passage={streamPassage} seed={seed} paused={paused} reduced={reduced} editing={editing} active={tab === 'stream'} initialTime={initialTime} seek={scrub} />
    <Weekdays active={tab === 'weekdays'} paused={paused} reduced={reduced} seek={scrub} initialTime={initialTime} capture={capture} onPause={() => setPaused(value => !value)} reviewing={reviewing} onSeek={time => { setScrub(time); setPaused(true); }} />
    <Orbit active={tab === 'orbit'} paused={paused} reduced={reduced} seek={scrub} initialTime={initialTime} capture={capture} onPause={() => setPaused(value => !value)} reviewing={reviewing} onSeek={time => { setScrub(time); setPaused(true); }} />
    <Christmas active={tab === 'christmas'} paused={paused} reduced={reduced} seek={scrub} initialTime={initialTime} capture={capture} onPause={() => setPaused(value => !value)} reviewing={reviewing} onSeek={time => { setScrub(time); setPaused(true); }} />
    {!capture && (tab === 'inline' || tab === 'stream') && <div className="toolbar" aria-label="Passage controls">
      <button ref={editButtonRef} onClick={() => { setDraft(tab === 'stream' ? streamPassage : passage); setEditing(true); }}>Edit text <span aria-hidden="true">↗</span></button>
      <span className="tool-divider" />
      <button onClick={generate}>Generate <span aria-hidden="true">↻</span></button>
      <button className="play-button" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play animation' : 'Pause animation'} aria-pressed={paused}><span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span></button>
    </div>}
    {editing && <div className="editor-backdrop" onClick={closeEditor}><form className="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" onClick={event => event.stopPropagation()} onSubmit={event => {
      event.preventDefault(); const text = draft.trim(); if (!text) return;
      const stream = tab === 'stream';
      (stream ? setStreamPassage : setPassage)(text); storedPassage(text, stream); setSeed(value => value + 1); reset(); closeEditor();
    }} onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); closeEditor(); }
      if (event.key === 'Tab') {
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button, textarea')];
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
        if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus(); }
      }
    }}><div className="editor-heading"><label id="editor-title" htmlFor="passage-input">Your words</label><button type="button" aria-label="Close editor" onClick={closeEditor}>×</button></div>
      <textarea id="passage-input" ref={editorRef} value={draft} onChange={event => setDraft(event.target.value)} maxLength={600} placeholder="Coffee, sunshine, and a little room to dream…" spellCheck lang="en" />
      <div className="editor-footer"><span>{draft.length} / 600</span><button className="apply" disabled={!draft.trim()} type="submit">Apply ↗</button></div>
    </form></div>}
    {reviewing && (tab === 'inline' || tab === 'stream') && <><div className="review-transport"><button onClick={() => { reset(); setPaused(false); }}>Replay</button><input aria-label="Review time" type="range" min="0" max={tab === 'stream' ? 11800 : sequence.period - 1} step="1" value={scrub} onChange={event => { const time = Number(event.target.value); clock.current = time; setScrub(time); setPaused(true); redraw.current(); }} /><output>{scrub} ms</output></div>{tab === 'inline' && <Review size={44} />}</>}
  </main>;
}

const root = import.meta.hot?.data.root ?? createRoot(document.getElementById('root')!);
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<App />);

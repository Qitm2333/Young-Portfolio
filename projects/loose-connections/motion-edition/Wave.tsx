import React, { useLayoutEffect, useRef, useState } from 'react';
import { DEFAULT_OPENING_SPEED } from '../spanMotion';
import { FoldHorizontal, UnfoldHorizontal } from 'lucide-react';
import { Board, pieces, printDefaults, PrintControls, Tools } from './Board';
import { drawBandWaves, initialPaper, initialWash, PaperPicker, WashPicker, WavePaper } from './WavePaper';
import { advanceFlow, advanceSpan, exciteFlow, flowMark, initialMode, launchTilt, modes, stillFlow, waveFrame } from './waveMotion';

const base = { tempo: 1, amplitude: 112, wavelength: .72, slack: 1, entryTurn: 60, spinSpeed: 1,
  openingSpeed: DEFAULT_OPENING_SPEED, burstSpeed: 3.5, decayMs: 1050, scale: printDefaults.scale, weight: printDefaults.weight };
const presets = {
  base,
  flow: { ...base, tempo: 3, amplitude: 120, wavelength: .7, entryTurn: 720, spinSpeed: 2.5, scale: .8, weight: .9 },
};

// Keep the large shapes away from the crossings throughout the knot cycle.
const knotPositions = [0, 0.1, 0.24, 0.4, 0.5, 0.73, 0.83, 1];

type Pendant = typeof pieces[number] & { word?: string; width?: number };
const wordStrand: Pendant[] = [
  pieces[0],
  { ...pieces[1], position: .106 },
  { ...pieces[2], position: .259, size: 1, word: 'you', width: 112 },
  { ...pieces[3], position: .438 },
  { ...pieces[4], position: .59, size: 1, word: '&', width: 60 },
  { ...pieces[5], position: .733 },
  { ...pieces[6], position: .889, size: 1, word: 'me', width: 93 },
  pieces[7],
];

export function Wave({lang}: {lang: 'en' | 'zh'}) {
  const label = (en: string, zh: string) => lang === 'en' ? en : zh;
  const [mode, choose] = useState(initialMode);
  const [selectedWash, setWash] = useState(initialWash);
  const [background, setBackground] = useState(initialPaper);
  const wash = background === 'original' && selectedWash !== 'spread' && selectedWash !== 'sweep' ? 'base' : selectedWash;
  const preset = mode.id === 'flow' ? 'flow' : 'base';
  const [controls, setControls] = useState(presets);
  const [paper, setPaper] = useState(() => ({ ...printDefaults, softLight: new URLSearchParams(location.search).get('glow') !== '0' }));
  const settings = { ...paper, ...controls[preset] };
  const [playing, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const path = useRef<SVGPathElement>(null);
  const forms = useRef<SVGGElement>(null);
  const gaps = useRef<SVGGElement>(null);
  const [words, setWords] = useState(true);
  const showWords = words && mode.id !== 'knot';
  const strand: Pendant[] = showWords ? wordStrand : pieces;
  const timeline = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLOutputElement>(null);
  const progress = useRef(0);
  const waveCanvas = useRef<HTMLCanvasElement>(null);
  const washSpan = useRef(0);
  const washPhase = useRef(0);
  const [open, setOpen] = useState(false);
  const aperture = useRef({ span: 0, velocity: 0 });
  const impulse = useRef(stillFlow);
  const fed = useRef(0);
  const flow = mode.id === 'flow';
  const ToggleIcon = open ? FoldHorizontal : UnfoldHorizontal;
  const action = open ? label('Close', '合上') : label('Open', '拉开');
  const {tempo, openingSpeed, burstSpeed, decayMs, amplitude, wavelength, slack, entryTurn, spinSpeed, scale, weight, softLight} = settings;
  const print = { label, settings: paper, set: setPaper };
  function toggleFlow() {
    if (playing) {
      // Replace the impulse on a second tap instead of stacking bursts.
      impulse.current = exciteFlow(impulse.current, (burstSpeed - 1) * tempo / mode.seconds);
    } else if (!open && !aperture.current.span) {
      fed.current = 1;
    }
    setOpen(!open);
  }
  function reset() {
    setBackground('original');
    setWash('base');
    if (mode.id !== 'knot') setWords(true);
    setControls({ ...controls, [preset]: presets[preset] });
    setPaper(printDefaults);
    if (flow) setOpen(false);
  }

  React.useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('wave', mode.id);
    if (wash === 'base') url.searchParams.delete('wash');
    else url.searchParams.set('wash',wash);
    if (background === 'original') url.searchParams.delete('paper');
    else url.searchParams.set('paper', background);
    url.searchParams.set('glow', softLight ? '1' : '0');
    history.replaceState(history.state, '', url);
  }, [mode, softLight, background, wash]);

  useLayoutEffect(() => {
    let last = performance.now(), request = 0;
    const tilts = flow
      ? strand.map(({position}) => {
          const tilt = launchTilt(position, amplitude, wavelength) * spinSpeed;
          return Math.max(-1, Math.min(1, tilt)) * entryTurn;
        })
      : [];
    const input = timeline.current!;
    function paint() {
      const span = flow ? aperture.current.span : 1;
      const { lead, lift, stretch } = flow ? impulse.current : stillFlow;
      const frame = waveFrame(mode.id, progress.current + lead, amplitude * (1 + lift), wavelength, slack, span, stretch);
      path.current!.setAttribute('d', frame.d);
      path.current!.setAttribute('stroke-dasharray', frame.dash);
      let gap = 0;
      strand.forEach(({position, angle, size, center, word}, i) => {
        const pin = position === 0 || position === 1;
        const moving = flow && !pin ? flowMark(position, progress.current, size * scale) : null;
        const u = mode.id === 'knot' ? knotPositions[i] : moving?.u ?? position;
        const { x, y } = frame.point(u);
        // Only show ornaments that have crossed the inlet since opening.
        let factor = mode.id === 'knot' && !pin ? .82 : 1;
        if (moving) factor = moving.u <= fed.current + .001 ? moving.size * Math.min(1, span) : 0;
        if (flow && position === 1) factor = Math.min(1, span * 12);
        if (word) {
          // A word stays upright, with a little pitch borrowed from the incoming wave.
          const a = frame.point(Math.max(0, u - .075));
          const b = frame.point(Math.min(1, u + .025));
          const pitch = Math.atan2(b.y - a.y, b.x - a.x) * 10;
          const transform = `translate(${x} ${y}) rotate(${pitch}) scale(${Math.min(scale, 1.05)*factor})`;
          forms.current!.children[i].setAttribute('transform', transform);
          gaps.current!.children[gap++].setAttribute('transform', transform);
          return;
        }
        const turn = moving ? tilts[i] * moving.remainingTurn : 0;
        const transform = `translate(${x} ${y}) rotate(${angle + turn}) scale(${size*scale*factor}) translate(0 ${-center})`;
        forms.current!.children[i].setAttribute('transform', transform);
      });
      if (waveCanvas.current) {
        drawBandWaves(waveCanvas.current, background, washPhase.current, washSpan.current);
      }
      input.value = String(progress.current);
      time.current!.value = (progress.current * mode.seconds).toFixed(2) + ' s';
    }
    function tick(now: number) {
      const dt = Math.max(0, now-last) / 1000;
      last = now;
      const previous = aperture.current;
      if (waveCanvas.current) {
        const amount = dt / (open ? .72 : .64);
        washSpan.current = open ? Math.min(1,washSpan.current+amount) : Math.max(0,washSpan.current-amount);
        if (playing) {
          const direction = open ? 1 : -1;
          const impulse = 1 + 1.7*(1-washSpan.current);
          washPhase.current = (washPhase.current + direction*dt*tempo*impulse/mode.seconds + 1) % 1;
        }
        if (!washSpan.current) washPhase.current = 0;
      } else {
        washSpan.current = Number(open);
        washPhase.current = progress.current;
      }
      if (flow) {
        aperture.current = advanceSpan(previous.span, previous.velocity, open, dt * openingSpeed);
        if (!open && aperture.current.span === 0) {
          impulse.current = stillFlow;
          fed.current = 0;
          progress.current = 0;
        }
      }
      if (playing && (!flow || aperture.current.span > 0)) {
        let step = dt * tempo / mode.seconds;
        if (flow) {
          if (previous.span === 0) progress.current = 1 - strand[strand.length - 2].position;
          const motion = advanceFlow(impulse.current, dt, open, decayMs);
          impulse.current = motion;
          step += motion.markStep;
          fed.current = Math.min(1, fed.current + step);
        }
        progress.current = (progress.current + step) % 1;
      }
      paint();
      schedule();
    }
    function schedule() {
      const transitioning = flow && (aperture.current.span !== Number(open) || aperture.current.velocity !== 0);
      const paperMoving = waveCanvas.current && washSpan.current !== Number(open);
      if (paperMoving || transitioning || (playing && (!flow || open))) request = requestAnimationFrame(tick);
    }
    function seek() {
      cancelAnimationFrame(request);
      play(false);
      if (flow) {
        setOpen(true);
        impulse.current = stillFlow;
        aperture.current = { span: 1, velocity: 0 };
        fed.current = 1;
      }
      progress.current = input.valueAsNumber;
      washPhase.current = progress.current;
      if (flow) washSpan.current = 1;
      paint();
    }
    input.addEventListener('input', seek);
    paint();
    schedule();
    return () => { cancelAnimationFrame(request); input.removeEventListener('input',seek); };
  }, [mode, strand, flow, open, background, wash, playing, tempo, openingSpeed, decayMs, amplitude, wavelength, slack, entryTurn, spinSpeed, scale]);

  function slider(key: keyof typeof base,
    name: string, min: number, max: number, step: number, unit = '') {
    return <label className="slider">{name}
      <input aria-label={name} type="range" min={min} max={max} step={step} value={settings[key]}
        onChange={e => setControls({ ...controls, [preset]: { ...controls[preset], [key]: e.target.valueAsNumber } })} />
      <span>{settings[key].toFixed(step >= 1 ? 0 : 2)}{unit}</span>
    </label>;
  }
  return <>
    <Board settings={settings} heading="Connection" spacing={90}
      background={<WavePaper id={background} waveCanvas={waveCanvas} wash={wash} playing={playing} open={flow ? open : undefined} />}
      question={label('When I move, what moves with me?', '我在这头轻轻一拉，那头会发生什么？')}>
      {showWords && <mask id="word-gaps" maskUnits="userSpaceOnUse" x="0" y="-400" width="1000" height="1000">
        <rect y="-400" width="1000" height="1000" fill="white" />
        <g ref={gaps} fill="black">{strand.map(({word, width = 0}) => word &&
          <rect key={word} x={-width/2-9} y="-34" width={width+18} height="72" rx="16" />)}</g>
      </mask>}
      <path ref={path} fill="none" stroke="currentColor" strokeWidth={weight} mask={showWords ? 'url(#word-gaps)' : undefined} />
      <g ref={forms}>{strand.map(({paths,color,word,width}, i) => <g key={i} fill={word ? 'currentColor' : settings.colors[color]}>
        {word ? <text className="word-pendant" lang="en" y={word === '&' ? 26 : word === 'you' ? 10 : 17}
          textLength={width} lengthAdjust="spacingAndGlyphs">{word}</text> : paths.map((p,j) => <path key={j} {...p} />)}
      </g>)}</g>
    </Board>
    <aside>
      <div className="wave-modes" role="group" aria-label={label('Wave type', '波动类型')}>
        {modes.map(option => <button key={option.id} aria-pressed={option === mode}
          onClick={() => {
            if (option === mode) return;
            impulse.current = stillFlow;
            aperture.current = { span: 0, velocity: 0 };
            washPhase.current = washSpan.current = 0;
            progress.current = fed.current = 0;
            setOpen(false);
            choose(option);
          }}>
          <small>{option.number}</small>{option[lang]}
        </button>)}
      </div>
      <PaperPicker value={background} onChange={setBackground} lang={lang} />
      {flow && <WashPicker paperId={background} value={wash} onChange={setWash} lang={lang} />}
      <section>
        <Tools {...print} playing={playing} play={play} onReset={reset}>
          {flow && <button className="flow-toggle" aria-expanded={open} title={action} onClick={toggleFlow}>
            <ToggleIcon aria-hidden="true" />{action}
          </button>}
        </Tools>
        {mode.id !== 'knot' && <div className="details"><label>
          <input type="checkbox" checked={words} onChange={event => setWords(event.target.checked)} />
          {label('Word pendants', '文字挂饰')}
        </label></div>}
        <label className="slider">{label('Timeline','进度')}
          <input ref={timeline} type="range" aria-label={label('Timeline','进度')} min="0" max="1" step=".001" />
          <output ref={time} />
        </label>
        {slider('tempo',label('Tempo','速度'),.1,3,.05,'×')}
        {flow && slider('openingSpeed',label('Opening speed','开合速度'),.5,1.5,.05,'×')}
        {flow && slider('burstSpeed',label('Burst speed','开合倍率'),1,8,.1,'×')}
        {flow && slider('decayMs',label('Decay','衰减时间'),200,1500,10,' ms')}
        {mode.id !== 'knot' && slider('amplitude',label('Amplitude','振幅'),0,185,1,' px')}
        {mode.id !== 'knot' && slider('wavelength',label('Wavelength','波长'),.3,2,.01,'×')}
        {mode.id === 'flow' && slider('entryTurn',label('Turn limit','旋转上限'),0,720,1,'°')}
        {mode.id === 'flow' && slider('spinSpeed',label('Spin speed','旋转倍率'),0,10,.1,'×')}
        {mode.id === 'knot' && slider('slack',label('Slack','松弛量'),0,1,.01,'×')}
      </section>
      <section>
        <h2>{label('Composition','构图')}</h2>
        {slider('scale', label('Shape size', '图形大小'), .45, 1.35, .05, '×')}
        {slider('weight', label('Line weight', '线宽'), .5, 4, .1, ' px')}
      </section>
      <PrintControls {...print} />
    </aside>
  </>;
}

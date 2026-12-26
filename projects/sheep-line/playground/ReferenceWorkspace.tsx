import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, EyeOff, Pause, Play, Redo2, RotateCcw, StepBack, StepForward, Undo2 } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { bounded, centerPath, cycle, PREVIEW_FPS, sampleTrack, shapePath, transform, writePose, type Pose, type VectorTrack } from './animation';
import { isStudyDocument, STUDY_STORAGE_KEY, type StudyDocument } from './projectDocument';
import { defaultClips, phases, sourceURL, stillTime } from './referenceStudy';
import { readPosition, reviewLink } from './reviewLink';
import { studies, type Study } from './performances';
import { BlinkAxis, BlinkPanel } from './BlinkDesigner';
import { correction, newBlink, writeTarget, type Eye as EyeID } from './blink';
import { MixButtons, MotionBreakdown, MiniFace } from './MotionBreakdown';
import { PerformanceGuides } from './PerformanceGuides';
import { StateFlowPanel } from './StateFlowPanel';
import { flowDrawingValues, findEntryPhase, sampleAuthoredFlowTransition, sampleStateLoop, transitionClip, type FlowDirection, type FlowEase, type FlowState } from './stateFlow';
import { audible, compose, fullMix, neutral } from './idleMix';
import { IdleCurveEditor } from './IdleCurveEditor';
import { ShapeGuides, ShapePanel } from './IdleShapeEditor';
import type { Part, Shape } from './idleShape';
import type { Timing } from './idleTiming';
import { IdleReference } from './IdleReference';
import { channelIDs, channels, expressionIDs, workspaceIDs, channelDefault, limits, exposure, exposureLength, idleDrawing, idlePhases, idleStudy, initialRig, loopPhases, makeIdleLoop, sampleRig, type Channel, type IdleRig, type MotionKey } from './idleRig';

const zh = new URLSearchParams(location.search).get('lang') !== 'en';
const lang = zh ? 'zh' : 'en';
const l = (cn: string, en: string) => zh ? cn : en;
const time = (frame: number) => `${(frame / PREVIEW_FPS).toFixed(2)} s`;
const frameLabel = (frame: number) => `${String(Math.floor(frame)).padStart(3, '0')}f`;
const defaults: StudyDocument = { version: 2, clips: defaultClips };
function workspaceURL() {
  const url = new URL(location.href);
  for (const name of ['frame','track','solo','mute']) url.searchParams.delete(name);
  return url;
}
function read(): StudyDocument {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STUDY_STORAGE_KEY) || 'null');
    if (isStudyDocument(value)) return value;
  } catch { /* A blocked or outdated store falls back to the bundled study. */ }
  return defaults;
}
function Icon({ label, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className="icon" title={label} aria-label={label} {...props}>{children}</button>;
}

export function ReferenceWorkspace() {
  const [document, setDocument] = useState(read);
  const [clipIndex, setClipIndex] = useState(() => new URLSearchParams(location.search).get('study') === 'idle' ? defaultClips.length : 0);
  const [stepped, setStepped] = useState(() => new URLSearchParams(location.search).get('preview') !== 'loop');
  const idle = clipIndex === defaultClips.length;
  const [tool, setTool] = useState<'motion' | 'shape' | 'curve'>('motion');
  const [shapeMode, setShapeMode] = useState<'outline' | 'blink'>('outline');
  const [stateMode, setStateMode] = useState(false);
  const [flowActive, setFlowActive] = useState<FlowState>('idle');
  const [flowTransition, setFlowTransition] = useState<{ from: ReturnType<typeof sampleRig>; to: FlowState; direction: FlowDirection; targetPhase: number; duration: number; ease: FlowEase } | null>(null);
  const [flowDirection, setFlowDirection] = useState<FlowDirection>('idle-to-glance');
  const [flowStrength, setFlowStrength] = useState(1);
  const [flowPhaseOffset, setFlowPhaseOffset] = useState(0);
  const [flowDuration, setFlowDuration] = useState(42);
  const [flowEase, setFlowEase] = useState<FlowEase>('smooth');
  const [flowProgress, setFlowProgress] = useState(0);
  const [flowValues, setFlowValues] = useState(() => sampleRig(makeIdleLoop(initialRig), 0));
  // React state is the rendered snapshot; this ref is the exact pose painted
  // on the last animation tick, so a click during a loop starts from that pose.
  const flowValuesRef = useRef(flowValues);
  const [observation, setObservation] = useState<'split' | 'source' | 'single'>(() => {
    const view = new URLSearchParams(location.search).get('view');
    return view === 'single' || view === 'source' || view === 'split' ? view : stepped ? 'source' : 'split';
  });
  const [eye, setEye] = useState<EyeID>('eye-left');
  const [amount, setAmount] = useState(100);
  const [demo, setDemo] = useState(false);
  const [manual, setManual] = useState(true);
  const [context, setContext] = useState(false);
  const designing = idle && tool === 'shape' && shapeMode === 'blink';
  const split = idle && !stateMode && observation === 'split';
  const [part, setPart] = useState<Part>('brow');
  const [node, setNode] = useState(0);
  const [align, setAlign] = useState(true);
  const [detail, setDetail] = useState<{ x: number; y: number; scale: number } | null>(null);
  const [focusFrame, setFocusFrame] = useState<number | null>(null);
  const shaping = idle && tool === 'shape' && shapeMode === 'outline', graph = idle && tool === 'curve';
  const [performanceID, setPerformanceID] = useState<Study | 'idle'>(() => {
    const value = new URLSearchParams(location.search).get('clip');
    return value === 'glance' || value === 'shake' ? value : 'idle';
  });
  const extension = idle && performanceID !== 'idle' ? studies[performanceID] : null;
  const take = stepped ? 'source' : 'loop';
  const choices = [...document.clips, idleStudy];
  const name = choices[clipIndex].name;
  const duration = extension ? (stepped ? extension.duration : extension.loopDuration) : choices[clipIndex].duration;
  const ids = extension ? expressionIDs : channelIDs;
  const [position] = useState(() => readPosition(new URLSearchParams(idle ? location.search : ''), ids, duration, stepped));
  const [channel, setChannel] = useState<Channel>(position.channel);
  const [mix, setMix] = useState(position.mix);
  const filtered = idle && !designing && !!(mix.solo.length || mix.mute.length);
  const [linkStatus, setLinkStatus] = useState('');
  useEffect(() => {
    if (!linkStatus) return;
    const timer = setTimeout(() => setLinkStatus(''), 2200);
    return () => clearTimeout(timer);
  }, [linkStatus]);
  const looping = idle && !stepped;
  const sourceRig = document.idle ?? initialRig;
  const loopRig = useMemo(() => document.idleLoop ?? makeIdleLoop(sourceRig), [document.idleLoop, sourceRig]);
  const base = looping ? loopRig : sourceRig;
  const tracks = extension && performanceID !== 'idle' ? document.performances?.[performanceID]?.[take] ?? extension[take] : base;
  const rig = useMemo(() => ({ ...tracks, shape: base.shape, blinkDesign: base.blinkDesign }), [tracks,base]);
  const design = useMemo(() => rig.blinkDesign ?? newBlink(rig.shape), [rig.blinkDesign, rig.shape]);
  const auto = useMemo(() => ({ ...design, targets: { 'eye-left': [], 'eye-right': [] } }), [design]);
  const [trackId, setTrackId] = useState('main');
  const [selected, selectPoint] = useState(0);
  const [frame, setFrame] = useState(position.frame);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [guides, setGuides] = useState(false);
  const [onion, setOnion] = useState(false);
  const [compare, setCompare] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const [pathTab, setPathTab] = useState(false);
  const [linked, setLinked] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [undo, setUndo] = useState<StudyDocument[]>([]);
  const [redo, setRedo] = useState<StudyDocument[]>([]);
  const [saved, setSaved] = useState(true);
  const [fps, setFps] = useState('—');
  const video = useRef<HTMLVideoElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const clock = useArtClock({ active: playing, paused: !playing, reduced: false, seek: 0, initialTime: 0,
    paint: milliseconds => {
      if (playing && stateMode) {
        const elapsed = milliseconds * PREVIEW_FPS / 1000 * speed;
        if (flowTransition && elapsed < flowTransition.duration) {
          const values = sampleAuthoredFlowTransition(flowTransition.from, flowRig(flowTransition.to), transitionClip(flowTransition.direction), elapsed, flowTransition.duration, flowTransition.ease, flowTransition.targetPhase, flowStrength);
          flowValuesRef.current = values;
          setFlowValues(values);
          const progress = elapsed / flowTransition.duration;
          setFlowProgress(previous => {
            const visible = Math.min(1, Math.round(progress * 20) / 20);
            return visible === previous ? previous : visible;
          });
        } else {
          const state = flowTransition?.to ?? flowActive;
          const phase = flowTransition ? flowTransition.targetPhase + elapsed : flowPhaseOffset + elapsed;
          const values = sampleStateLoop(flowRig(state), phase);
          flowValuesRef.current = values;
          setFlowValues(values);
          setFlowProgress(flowTransition ? 1 : 0);
          if (flowTransition) {
            // `phase` already includes the transition's elapsed time. Start the
            // destination loop clock from zero here; otherwise the next paint
            // would add the same elapsed time a second time and skip forward
            // by one transition duration (the visible handoff flash).
            setFlowActive(state);
            setFlowPhaseOffset(phase);
            setFlowTransition(null);
            clock.current = 0;
          }
        }
        return;
      }
      if (playing) {
        const next = cycle(milliseconds * PREVIEW_FPS / 1000 * speed, duration);
        setFrame(next);
        if (video.current && compare && !clipIndex && !video.current.seeking && Math.abs(video.current.currentTime - next / PREVIEW_FPS) > .09) video.current.currentTime = next / PREVIEW_FPS;
      }
    },
  });
  const demoClock = useArtClock({ active: demo, paused: !demo, reduced: false, seek: 0, initialTime: 0,
    paint: ms => { if (demo) setAmount(50 - 50*Math.cos(ms*Math.PI/850)); },
  });
  function scrubAmount(v: number) { setDemo(false); setAmount(bounded(Math.round(v),0,100)); }
  function toggleDemo() {
    if (demo) scrubAmount(amount);
    else { demoClock.current = Math.acos(1-amount/50)*850/Math.PI; setDemo(true); }
  }
  const clip = document.clips[idle ? 0 : clipIndex];
  const rows = idle ? ids.map(id => ({ id, name: channels[id].name, keys: rig[id] ?? channelDefault(id,duration) })) : clip.tracks;
  const activeId = idle ? channel : trackId;
  // Inspect the source's in-betweens without changing its playback exposures.
  const sampledFrame = idle && stepped && (!graph || playing) ? exposure(frame,duration) : frame;
  const inBetween = graph && stepped && !playing && frame !== exposure(frame,duration);
  const controls = sampleRig(rig, sampledFrame);
  const flowIdleRig = looping ? loopRig : makeIdleLoop(sourceRig);
  const flowGlanceRig = document.performances?.glance?.loop ?? studies.glance.loop;
  const flowRig = (id: FlowState) => id === 'idle' ? flowIdleRig : flowGlanceRig;
  const motion = rig[channel] ?? channelDefault(channel,duration);
  const preview = stateMode ? flowDrawingValues(flowValues) : designing ? { ...(context ? controls : neutral), blink: amount } : compose(controls,mix);
  const renderedDesign = designing ? (manual ? design : auto) : rig.blinkDesign;
  const drawings = idle ? idleDrawing(preview, rig.shape, renderedDesign) : [];
  const focused = graph ? focusFrame ?? sampledFrame : sampledFrame;
  const nextIndex = motion.findIndex(k => k.frame > focused);
  const curveIndex = nextIndex < 0 ? motion.length - 2 : Math.max(0, nextIndex - 1);
  const outgoing = graph ? motion[curveIndex] : [...motion].reverse().find(k => k.frame <= sampledFrame) ?? motion[0];
  const track = clip.tracks.find(t => t.id === trackId)!;
  const pose = sampleTrack(track, frame);
  const pointIndex = Math.min(selected, pose.points.length - 1);
  const point = pose.points[pointIndex];
  const editingFrame = Math.min(duration, Math.round(sampledFrame));
  const activeKeys: { frame: number }[] = idle ? motion : track.keys;
  const exact = activeKeys.find(k => k.frame === editingFrame);
  const currentKey = [...track.keys].reverse().find(k => k.frame <= frame) ?? track.keys[0];
  const keyBefore = [...track.keys].reverse().find(k => k.frame < frame - .01) ?? track.keys[0];
  const keyAfter = track.keys.find(k => k.frame > frame + .01) ?? track.keys[track.keys.length - 1];
  const drag = useRef<{ index: number; handle: 'in' | 'out' | ''; x: number; y: number; moved: boolean } | null>(null);
  const keyDrag = useRef<{ id: string; frame: number; moved: boolean } | null>(null);
  const performanceWindow = useRef({ stamp: 0, frames: 0 });

  useEffect(() => {
    window.document.documentElement.lang = zh ? 'zh-CN' : 'en';
    window.document.title = l('羊线 · Notion AI 复刻研究', 'Sheep Line · Notion AI study');
  }, []);
  useEffect(() => {
    try { localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(document)); setSaved(true); }
    catch { setSaved(false); }
  }, [document]);
  useEffect(() => {
    const element = video.current;
    if (!element || clipIndex) return;
    element.playbackRate = speed;
    if (playing && compare) {
      element.currentTime = frame / PREVIEW_FPS;
      void element.play().catch(() => {});
    } else { element.pause(); element.currentTime = stillTime(frame); }
    return () => element.pause();
  }, [playing, speed, compare, clipIndex, overlay]);
  useEffect(() => {
    if (!playing && video.current && !clipIndex && compare) video.current.currentTime = stillTime(frame);
  }, [frame, playing, compare, clipIndex]);
  useEffect(() => {
    if (!playing) { performanceWindow.current = { stamp: 0, frames: 0 }; return; }
    const now = performance.now(), last = performanceWindow.current;
    if (!last.stamp) last.stamp = now;
    last.frames++;
    if (now - last.stamp >= 1000) {
      setFps(String(Math.round(last.frames * 1000 / (now - last.stamp))));
      performanceWindow.current = { stamp: now, frames: 0 };
    }
  }, [frame, playing]);

  function seek(next: number) { setFocusFrame(null); setPlaying(false); setFrame(bounded(Math.round(next), 0, duration)); }
  function checkpoint() { setUndo(prev => [...prev.slice(-39), document]); setRedo([]); }
  function toggle() {
    if (designing) { toggleDemo(); return; }
    if (stateMode) { setPlaying(!playing); return; }
    if (playing) { setFocusFrame(null); setPlaying(false); setFrame(editingFrame); }
    else { if (graph) setFocusFrame(outgoing.frame); clock.current = cycle(frame, duration) * 1000 / (PREVIEW_FPS * speed); setPlaying(true); }
  }
  async function copyPosition() {
    seek(editingFrame);
    try {
      await navigator.clipboard.writeText(reviewLink(location.href, editingFrame, channel, mix, observation));
      setLinkStatus(l('已复制定位','Link copied'));
    } catch { setLinkStatus(l('复制失败','Copy failed')); }
  }
  function chooseObservation(view: typeof observation) {
    setObservation(view);
    const url = workspaceURL();
    url.searchParams.set('view',view);
    history.replaceState(history.state,'',url);
  }
  function switchPreview(useExposures: boolean) {
    scrubAmount(amount); setMix(fullMix);
    if (extension) seek(Math.min(frame, useExposures ? extension.duration : extension.loopDuration));
    setDetail(null); setFocusFrame(null); setStepped(useExposures);
    const url = workspaceURL();
    if (useExposures) url.searchParams.delete('preview');
    else url.searchParams.set('preview', 'loop');
    history.replaceState(history.state, '', url);
  }
  function choosePerformance(id: typeof performanceID) {
    setStateMode(false); setPerformanceID(id); setChannel('blink'); setMix(fullMix); setDetail(null); scrubAmount(amount); seek(0);
    const url = workspaceURL();
    if (id === 'idle') url.searchParams.delete('clip'); else url.searchParams.set('clip',id);
    history.replaceState(history.state,'',url);
  }
  function enterStateFlow() {
    const next = !stateMode;
    setPlaying(false); setStateMode(next); setTool('motion'); setFlowTransition(null); setFlowActive('idle');
    setFlowDirection('idle-to-glance'); setFlowPhaseOffset(0); flowValuesRef.current = sampleRig(flowIdleRig, 0); setFlowValues(flowValuesRef.current); setFlowProgress(0); clock.current = 0; setFrame(0);
  }
  function transitionState(target: FlowState) {
    if (flowTransition || target === flowActive) return;
    const direction: FlowDirection = flowActive === 'idle' ? 'idle-to-glance' : 'glance-to-idle';
    const targetRig = flowRig(target);
    const from = flowValuesRef.current;
    const targetPhase = findEntryPhase(from, targetRig);
    setFlowDirection(direction);
    setFlowPhaseOffset(targetPhase);
    setFlowTransition({ from, to: target, direction, targetPhase, duration: flowDuration, ease: flowEase });
    setFlowProgress(0); clock.current = 0; setFrame(0); setPlaying(true);
  }
  function resetStateFlow() {
    setPlaying(false); setFlowActive('idle'); setFlowTransition(null); setFlowDirection('idle-to-glance'); setFlowPhaseOffset(0); flowValuesRef.current = sampleRig(flowIdleRig, 0); setFlowValues(flowValuesRef.current);
    setFlowProgress(0); clock.current = 0; setFrame(0);
  }
  function chooseClip(index: number) {
    scrubAmount(amount); setMix(fullMix); setStateMode(false); setTool('motion'); setDetail(null); setFocusFrame(null); setPlaying(false); setClipIndex(index); setFrame(0); setHidden([]); selectPoint(0);
    setCompare(index !== 1); setOverlay(false);
    const url = workspaceURL();
    if (index === defaultClips.length) url.searchParams.set('study', 'idle');
    else url.searchParams.delete('study');
    if (index === defaultClips.length && performanceID !== 'idle') url.searchParams.set('clip',performanceID);
    else url.searchParams.delete('clip');
    if (index !== defaultClips.length || stepped) url.searchParams.delete('preview');
    else url.searchParams.set('preview', 'loop');
    history.replaceState(history.state, '', url);
  }
  function chooseTrack(id: string) {
    if (idle) { setChannel(id as Channel); setFocusFrame(null); if (shaping) setTool('motion'); }
    else { setTrackId(id); selectPoint(0); }
  }
  function chooseTool(next: typeof tool) {
    scrubAmount(amount); setDetail(null); setTool(next); setStateMode(false); seek(editingFrame);
    if (next === 'shape') { setNode(0); setShapeMode('outline'); }
    if (next === 'curve' && editingFrame === 0) {
      // Enter on a moving segment rather than the long opening hold.
      const span = (i: number) => Math.abs(motion[i+1].value-motion[i].value);
      const strongest = motion.slice(0, -1).reduce((best, _, i) => span(i) > span(best) ? i : best, 0);
      seek(motion[strongest].frame);
    }
  }
  function editRig(next: IdleRig) {
    // The first edit to either take separates them, so the other pose study
    // remains identical even after a reload or an export/import round trip.
    const revised = extension ? { ...base, shape: next.shape, blinkDesign: next.blinkDesign } : next;
    setDocument(prev => ({ ...prev,
      idle: looping ? sourceRig : revised,
      idleLoop: looping ? revised : loopRig,
    }));
  }
  function writeTracks(next: IdleRig) {
    if (!extension || performanceID === 'idle') { editRig(next); return; }
    setDocument(prev => ({ ...prev, performances: { ...prev.performances,
      [performanceID]: { ...prev.performances?.[performanceID], [take]: next } } }));
  }
  function updateMotion(id: Channel, keys: MotionKey[]) { writeTracks({ ...tracks, [id]: keys }); }
  const shapeProps = {
    drawings: designing ? drawings.filter(d => d.id.startsWith('eye-')) : drawings,
    shape: designing && amount > 0 ? {
      'eye-left': correction(design,'eye-left',amount,rig.shape), 'eye-right': correction(design,'eye-right',amount,rig.shape),
    } : rig.shape ?? {},
    part: designing ? eye : part, index: node, linked: align, checkpoint,
    select: (id: Part, i: number, onStage = false) => {
      if (designing) {
        if (!onStage && eye !== id) setDetail(null);
        setEye(id as EyeID); setNode(i); return;
      }
      if (!onStage && (part !== id || (id === 'main' && detail?.scale === 4))) setDetail(null);
      setPart(id); setNode(i);
    },
    change: (shape: Shape) => {
      if (designing && amount > 0) {
        editRig({ ...rig, blinkDesign: writeTarget(design,eye,amount,rig.shape,shape[eye]) });
      } else {
        // Capture proportions before the first base edit, not on file import.
        editRig({ ...rig, shape, blinkDesign: design });
      }
    },
  };
  const zoom = (shaping || designing) && !playing && !demo ? detail : null;
  const blinkProps = { lang, design, eye, amount, demo, scrub: scrubAmount } as const;
  function magnify(scale: number) {
    const part = shapeProps.part;
    const root = svg.current;
    const path = root?.querySelector<SVGPathElement>(`[data-render-track="${part}"]`);
    if (!root || !path || scale === 1) { setDetail(null); return; }
    const matrix = root.getScreenCTM()!.inverse().multiply(path.getScreenCTM()!);
    const box = path.getBBox();
    const center = scale === 4 && Math.max(box.width, box.height) > 55
      ? new DOMPoint(...drawings.find(d => d.id === part)!.nodes[node].at)
      : new DOMPoint(box.x + box.width/2, box.y + box.height/2);
    const p = center.matrixTransform(matrix);
    setDetail({ x: p.x-134/scale, y: p.y-134/scale, scale });
  }
  function editCurve(curve?: Timing) {
    updateMotion(channel, motion.map(k => k === outgoing ? { ...k, curve } : k));
  }
  function setValue(id: Channel, value: number) {
    setFocusFrame(null); setChannel(id); setFrame(editingFrame);
    const keys = rig[id] ?? channelDefault(id,duration), existing = keys.find(k => k.frame === editingFrame);
    const next: MotionKey = { ...existing, frame: editingFrame, value, ease: existing?.ease ?? 'smooth' };
    const updated = [...keys.filter(k => k !== existing), next].sort((a, b) => a.frame - b.frame);
    if (looping && (editingFrame === 0 || editingFrame === duration)) {
      const other = editingFrame === 0 ? updated.length - 1 : 0;
      updated[other] = { ...updated[other], value };
    }
    updateMotion(id, updated);
  }
  function restore(forward = false) {
    const list = forward ? redo : undo;
    if (!list.length) return;
    (forward ? setRedo : setUndo)(list.slice(0, -1));
    (forward ? setUndo : setRedo)(prev => [...prev, document]);
    setDocument(list[list.length - 1]); setPlaying(false); scrubAmount(amount);
  }
  function updateTrack(next: VectorTrack) {
    setDocument(prev => ({ ...prev, clips: prev.clips.map((c, i) => i === clipIndex ? { ...c, tracks: c.tracks.map(t => t.id === next.id ? next : t) } : c) }));
  }
  function editPose(next: Pose) {
    let changed = writePose(track, editingFrame, next);
    if (editingFrame === 0 || editingFrame === duration) changed = writePose(changed, editingFrame === 0 ? duration : 0, next);
    updateTrack(changed);
  }
  function editTurn(patch: Partial<NonNullable<VectorTrack['keys'][number]['turn']>>) {
    updateTrack({ ...track, keys: track.keys.map(k => k === currentKey ? { ...k, turn: { angle: -90, x: 134, y: 134, ...k.turn, ...patch } } : k) });
  }
  function editPoint(patch: Partial<typeof point>) {
    editPose({ ...pose, points: pose.points.map((p, i) => i === pointIndex ? { ...p, ...patch } : p) });
  }
  function addOrDeleteKey() {
    checkpoint();
    if (idle) {
      if (exact) updateMotion(channel, motion.filter(k => k !== exact));
      else setValue(channel, sampleRig(rig, editingFrame)[channel]);
      return;
    }
    if (exact && editingFrame !== 0 && editingFrame !== duration) updateTrack({ ...track, keys: track.keys.filter(k => k !== exact) });
    else editPose(pose);
  }
  function reset() {
    checkpoint(); setDetail(null); scrubAmount(amount); setMix(fullMix);
    if (extension) writeTracks(extension[take]);
    else if (idle) editRig({ ...(looping ? makeIdleLoop(initialRig) : initialRig), shape: base.shape, blinkDesign: base.blinkDesign });
    else setDocument(prev => ({ ...prev, clips: prev.clips.map((c, i) => i === clipIndex ? defaultClips[i] : c) }));
    seek(0);
  }
  function download() {
    const performance = (id: Study) => ({ source: studies[id].source, loop: studies[id].loop, ...document.performances?.[id] });
    const performances = { glance: performance('glance'), shake: performance('shake') };
    const blob = new Blob([JSON.stringify({ ...document, idle: sourceRig, idleLoop: loopRig, performances })], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = window.document.createElement('a');
    link.href = url; link.download = 'sheep-line-notion-study.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function loadFile(file?: File) {
    if (!file) return;
    void file.text().then(text => {
      const loaded: unknown = JSON.parse(text);
      if (!isStudyDocument(loaded)) throw new Error('Invalid project');
      checkpoint(); setDetail(null); setMix(fullMix); scrubAmount(amount); setDocument(loaded); seek(0);
    }).catch(() => alert(l('这个文件不是有效的羊线研究项目，当前编辑已保留。', 'This is not a valid study project. Your edits have been preserved.')));
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.matches('input, select, textarea, [contenteditable=true]')) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') restore(event.shiftKey);
      else if (event.code === 'Space') toggle();
      else if (designing && ['ArrowLeft','ArrowRight'].includes(event.code)) scrubAmount(amount + (event.code === 'ArrowLeft' ? -1 : 1)*(event.shiftKey ? 10 : 1));
      else if (event.code === 'ArrowLeft') seek(frame - (event.shiftKey ? 10 : 1));
      else if (event.code === 'ArrowRight') seek(frame + (event.shiftKey ? 10 : 1));
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  function local(event: React.PointerEvent<SVGSVGElement>) { return new DOMPoint(event.clientX, event.clientY).matrixTransform(event.currentTarget.getScreenCTM()!.inverse()); }
  function down(event: React.PointerEvent<SVGSVGElement>) {
    if (idle || !event.isPrimary || event.button !== 0 || playing || !guides) return;
    const hit = (event.target as SVGElement).dataset;
    if (!hit.anchor) return;
    const index = +hit.anchor, handle = (hit.handle ?? '') as 'in' | 'out' | '';
    const p = pose.points[index], cursor = local(event);
    // Convert the pointer into the selected path's local coordinates, including its edited transform.
    const inverse = new DOMMatrix().translate(pose.x, pose.y).translate(134,134).rotate(pose.rotation).translate(-134,-134).inverse();
    const relative = cursor.matrixTransform(inverse);
    drag.current = { index, handle, x: relative.x - p.x - (handle ? p[`${handle}X`] : 0), y: relative.y - p.y - (handle ? p[`${handle}Y`] : 0), moved: false };
    selectPoint(index); event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (!d.moved) { checkpoint(); d.moved = true; }
    const inverse = new DOMMatrix().translate(pose.x,pose.y).translate(134,134).rotate(pose.rotation).translate(-134,-134).inverse();
    const cursor = local(event).matrixTransform(inverse), p = pose.points[d.index];
    const x = cursor.x - d.x, y = cursor.y - d.y;
    let patch = d.handle ? { [`${d.handle}X`]: x - p.x, [`${d.handle}Y`]: y - p.y } : { x: bounded(x, 0, 268), y: bounded(y, 0, 268) };
    if (linked && d.handle) {
      const opposite = d.handle === 'in' ? 'out' : 'in';
      patch = { ...patch, [`${opposite}X`]: p.x - x, [`${opposite}Y`]: p.y - y };
    }
    editPose({ ...pose, points: pose.points.map((q, i) => i === d.index ? { ...q, ...patch } : q) });
  }
  function grip(index: number, handle: '' | 'in' | 'out' = '') {
    const p = pose.points[index];
    let dx = handle ? p[`${handle}X`] : 0, dy = handle ? p[`${handle}Y`] : 0;
    if (handle) { const length = Math.hypot(dx,dy); const reach = Math.max(1, 12 / (length || 1)); dx = length ? dx * reach : handle === 'in' ? -12 : 12; dy *= reach; }
    return <g key={`${index}-${handle}`} transform={`translate(${p.x + dx} ${p.y + dy})`}>
      <circle r={handle ? 1.5 : index === pointIndex ? 2 : 1.25} className={handle ? 'handle' : index === pointIndex ? 'selected' : 'anchor'} />
      <circle r={handle ? 4 : 3.1} className="hit" data-anchor={index} data-handle={handle} />
    </g>;
  }
  function scrub(event: React.PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const value = bounded(Math.round((event.clientX - rect.left) / rect.width * duration), 0, duration);
    if (!keyDrag.current) { seek(value); return; }
    const d = keyDrag.current, row = rows.find(t => t.id === d.id)!;
    const index = row.keys.findIndex(k => k.frame === d.frame);
    if (index <= 0 || index >= row.keys.length - 1) return;
    const step = idle && stepped ? exposureLength : 1;
    const lo = (Math.floor(row.keys[index - 1].frame / step) + 1) * step;
    const hi = (Math.ceil(row.keys[index + 1].frame / step) - 1) * step;
    if (hi < lo) return;
    const next = bounded(Math.round(value / step) * step, lo, hi);
    if (next === d.frame) return;
    if (!d.moved) { checkpoint(); d.moved = true; }
    if (idle) {
      const id = d.id as Channel;
      updateMotion(id, rig[id].map((k, i) => i === index ? { ...k, frame: next } : k));
    } else {
      const path = clip.tracks.find(t => t.id === d.id)!;
      updateTrack({ ...path, keys: path.keys.map((key, i) => i === index ? { ...key, frame: next } : key) });
    }
    d.frame = next; seek(next);
  }
  const keyPointer = (event: React.PointerEvent<HTMLDivElement>, id?: string) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const hit = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-frame]');
    if (hit && id) { chooseTrack(id); keyDrag.current = { id, frame: +hit.dataset.frame!, moved: false }; seek(+hit.dataset.frame!); }
    else scrub(event);
  };
  function slider(label: string, value: number, min: number, max: number, step: number, apply: (v: number) => void, output?: string, precise = false) {
    return <label className={`slider ${precise ? 'precise-slider' : ''}`}>{label}<input aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={playing || inBetween}
      onPointerDown={checkpoint} onKeyDown={e => { if (e.key.startsWith('Arrow') && !e.repeat) checkpoint(); }} onChange={e => apply(e.target.valueAsNumber)} />
      {precise ? <input aria-label={`${label}关键帧值`} type="number" min={min} max={max} step={step} value={Number(value.toFixed(step < 1 ? 2 : 0))} disabled={playing || inBetween}
        onFocus={checkpoint} onChange={e=>{ const n=e.target.valueAsNumber; if(Number.isFinite(n)) apply(bounded(n,min,max)); }} /> : <output>{output ?? value.toFixed(0)}</output>}</label>;
  }
  const sourceVisible = idle ? !stateMode && !graph && !designing && observation === 'source' : compare && clipIndex !== 1;
  const double = !stateMode && (sourceVisible || graph || split || designing);
  const viewBox = zoom ? `${zoom.x} ${zoom.y} ${268/zoom.scale} ${268/zoom.scale}` : '0 0 268 268';
  const tiles = split && <MotionBreakdown duration={duration} rig={rig} values={controls} lang={lang} channel={channel} mix={mix} frame={sampledFrame}
    choose={chooseTrack} />;
  const returning = !!extension && frame > extension.duration;
  const stops = extension ? [...extension.stops, ...(duration > extension.duration ? [{start:extension.duration, name:{zh:'回程',en:'Return'}}] : [])] : looping ? loopPhases : idle ? idlePhases : phases;
  const phase = [...stops].reverse().find(p => frame >= p.start);
  const prevFrame = [...activeKeys].reverse().find(k => k.frame < sampledFrame - .01)?.frame ?? 0;
  const nextFrame = activeKeys.find(k => k.frame > sampledFrame + .01)?.frame ?? duration;
  return <div className="layout study-layout">
    <aside className="sidebar study-sidebar">
      <h1>{l('动作研究', 'Motion study')}</h1>
      <p className="hint">Notion AI · {idle ? l('表情研究','Expression studies') : l('右上符号复刻', 'Upper-right symbol')}</p>
      <div className="clip-choices">
        {choices.map((c, i) => <button className="choice" key={c.id} aria-pressed={clipIndex === i} onClick={() => chooseClip(i)}>
          <span>{c.id === 'idle' ? l('表情研究','Expressions') : c.name[lang]}<small>{c.id === 'idle' ? l('3 个片段','3 clips') : `${time(c.duration)} ↻`}</small></span>
        </button>)}
      </div>
      {idle ? <>
        {!stateMode && <div className="performances">{(['idle','glance','shake'] as const).map(id => <button key={id} aria-pressed={performanceID === id} onClick={() => choosePerformance(id)}>
          {id === 'idle' ? l('待机','Idle') : studies[id].name[lang]}</button>)}</div>}
        <button className="state-flow-toggle" aria-pressed={stateMode} onClick={enterStateFlow}>{stateMode ? '返回表演编辑' : '状态串联试验'}</button>
        {stateMode ? <StateFlowPanel active={flowActive} transitioning={!!flowTransition} target={flowTransition?.to ?? null}
          direction={flowDirection} clip={transitionClip(flowDirection)} strength={flowStrength} setStrength={setFlowStrength}
          progress={flowProgress} duration={flowDuration} ease={flowEase} playing={playing} setDuration={setFlowDuration} setEase={setFlowEase}
          transition={transitionState} selectDirection={setFlowDirection} toggle={toggle} reset={resetStateFlow} /> : <>
        <div className="tabs">
          <button aria-pressed={stepped} onClick={() => switchPreview(true)}>{l('原片节奏', 'Source timing')}</button>
          <button aria-pressed={!stepped} onClick={() => switchPreview(false)}>{l('连续预览', 'Continuous')}</button>
        </div>
        {tool === 'shape' && <div className="shape-subtools"><button aria-pressed={shapeMode==='outline'} onClick={()=>setShapeMode('outline')}>基础造型</button><button aria-pressed={shapeMode==='blink'} onClick={()=>{setShapeMode('blink');setManual(true);setNode(0);setChannel('blink');setAmount(100);}}>闭眼形态</button></div>}
        {(shaping || designing) && <p className="edit-hint">{l('基础形态与闭眼修形共享同一造型，供各表演使用。','Base and blink shapes are shared across performances.')}</p>}
        {designing ? <BlinkPanel {...blinkProps} linked={align} setLinked={setAlign} manual={manual} setManual={setManual}
          pick={id => shapeProps.select(id,0)} checkpoint={checkpoint} update={blinkDesign => editRig({ ...rig, blinkDesign })} /> : shaping ? <ShapePanel {...shapeProps} lang={lang} setLinked={setAlign} playing={playing} /> : <>
        <section>
          <div className="row"><h2>{l('动作控制', 'Motion controls')}</h2><small>{frameLabel(editingFrame)}</small></div>
          {ids.map(id => {
            const { name, min, max, step, unit } = limits(id,!!extension);
            return <div key={id} className="rig-control" data-active={id === channel} onPointerDown={() => chooseTrack(id)}>
              {slider(name[lang], controls[id], min, max, step, v => setValue(id, v), `${controls[id].toFixed(step === 1 ? 0 : 1)}${unit}`, idle)}
            </div>;
          })}
        </section>
        <section>
          <div className="row"><h2>{channels[channel].name[lang]}</h2><small>{frameLabel(outgoing.frame)} →</small></div>
          <div className="row ease-row"><label htmlFor="motion-ease">{l('出帧插值', 'Interpolation')}</label>
            <select id="motion-ease" value={outgoing.curve ? 'custom' : outgoing.ease} disabled={playing || outgoing.frame === duration} onChange={e => {
              checkpoint(); updateMotion(channel, motion.map(k => k === outgoing ? { ...k, curve: undefined, ease: e.target.value as MotionKey['ease'] } : k));
            }}>
              {outgoing.curve && <option value="custom" disabled>{l('自定义曲线', 'Custom')}</option>}
              <option value="smooth">{l('缓入缓出', 'Smooth')}</option><option value="linear">{l('线性', 'Linear')}</option>
              <option value="spring">{l('回弹', 'Spring')}</option><option value="settle">{l('渐停', 'Settle')}</option>
              <option value="lead">{l('回程 · 先行', 'Return · lead')}</option><option value="follow">{l('回程 · 跟随', 'Return · follow')}</option>
              <option value="fall">{l('加速回落', 'Fall')}</option><option value="hold">{l('保持', 'Hold')}</option>
            </select>
          </div>
          <p className="edit-hint">{graph ? (stepped ? l('暂停时可拖网格看中间帧。播放时仍按原片节奏，每 5 帧取样。', 'Scrub in-betweens while paused. Playback holds each exposure for 5 frames.') : l('拖圆点调节出入速度，拖网格预览。修改只影响这一段。', 'Drag handles to retime this segment. Scrub the grid to preview.')) : extension ? l('转向负值朝左，压眉负值挑眉。俯仰改变鼻梁透视。','Negative turn looks left. Negative brow lifts the arch. Pitch changes perspective.') : looping ? l('倾斜先回正，抬落稍后收住。首尾数值联动，编辑不影响原片节奏。', 'Tilt leads the return. Start and end values are linked. Edits leave source timing intact.') : l('抬落与倾斜控制整张脸。压眉改变眉弓，眨眼负值让眼睛微微睁大。', 'Lift and tilt move the face. Brow bends both arches. Negative blink opens the eyes wider.')}</p>
        </section>
        </>}
        </>}
      </> : <>
      <div className="tabs"><button aria-pressed={!pathTab} onClick={() => setPathTab(false)}>{l('动画', 'Animation')}</button><button aria-pressed={pathTab} onClick={() => { setPathTab(true); setGuides(true); setPlaying(false); setFrame(editingFrame); }}>{l('路径', 'Path')}</button></div>
      <section>
        <div className="row"><h2>{l('路径轨道', 'Path tracks')}</h2><label><input type="checkbox" checked={guides} onChange={() => setGuides(!guides)} />{l('锚点', 'Points')}</label></div>
        <div className="path-tracks">{clip.tracks.map(t => <div className="path-track" key={t.id} data-active={t.id === trackId}>
          <button className="track-select" aria-pressed={t.id === trackId} onClick={() => chooseTrack(t.id)}><span className={`track-symbol ${t.kind}`} />{t.name[lang]}<small>{t.keys.length} ◆</small></button>
          <Icon label={hidden.includes(t.id) ? l('显示', 'Show') + t.name[lang] : l('隐藏', 'Hide') + t.name[lang]} onClick={() => setHidden(hidden.includes(t.id) ? hidden.filter(id => id !== t.id) : [...hidden, t.id])}>{hidden.includes(t.id) ? <EyeOff /> : <Eye />}</Icon>
        </div>)}</div>
      </section>
      {pathTab ? <section>
        <div className="row"><h2>{l('锚点', 'Anchor')}</h2><div className="row pager"><Icon label={l('上一点', 'Previous point')} onClick={() => selectPoint((pointIndex + pose.points.length - 1) % pose.points.length)}><ChevronLeft /></Icon>{pointIndex + 1} / {pose.points.length}<Icon label={l('下一点', 'Next point')} onClick={() => selectPoint((pointIndex + 1) % pose.points.length)}><ChevronRight /></Icon></div></div>
        {slider('X', point.x, 0, 268, .1, v => editPoint({ x: v }), point.x.toFixed(1))}
        {slider('Y', point.y, 0, 268, .1, v => editPoint({ y: v }), point.y.toFixed(1))}
        {track.kind === 'stroke' && slider(l('局部宽度', 'Width'), point.width, 2, 22, .1, v => editPoint({ width: v }), point.width.toFixed(1))}
        <label className="linked"><input type="checkbox" checked={linked} onChange={() => setLinked(!linked)} />{l('手柄镜像联动', 'Mirror handles')}</label>
      </section> : <section>
        <div className="row"><h2>{l('当前轨道', 'Selected path')}</h2>{track.name[lang]}</div>
        {track.kind === 'stroke' && slider(l('线宽倍率', 'Weight'), pose.thickness, .4, 1.8, .01, v => editPose({ ...pose, thickness: v }), `${pose.thickness.toFixed(2)}×`)}
        {slider(l('不透明度', 'Opacity'), pose.opacity, 0, 1, .01, v => editPose({ ...pose, opacity: v }), `${Math.round(pose.opacity * 100)}%`)}
        {slider(l('旋转', 'Rotation'), pose.rotation, -180, 180, 1, v => editPose({ ...pose, rotation: v }), `${Math.round(pose.rotation)}°`)}
        <div className="row ease-row"><label htmlFor="key-ease">{l('出帧插值', 'Interpolation')}</label><select id="key-ease" value={currentKey.ease} disabled={playing} onChange={e => { checkpoint(); updateTrack({ ...track, keys: track.keys.map(k => k === currentKey ? { ...k, ease: e.target.value as VectorTrack['keys'][number]['ease'], turn: k.turn ?? { angle: -90, x: 134, y: 134 } } : k) }); }}><option value="flow">{l('连续', 'Flow')}</option><option value="ease">{l('缓入缓出', 'Ease in/out')}</option><option value="turn">{l('旋转展开', 'Turning morph')}</option><option value="linear">{l('线性', 'Linear')}</option><option value="hold">{l('保持', 'Hold')}</option></select></div>
        {currentKey.ease === 'turn' && <>
          {slider(l('转动角度', 'Turn angle'), currentKey.turn?.angle ?? -90, -180, 180, 1, angle => editTurn({ angle }), `${currentKey.turn?.angle ?? -90}°`)}
          {slider(l('中心 X', 'Pivot X'), currentKey.turn?.x ?? 134, 0, 268, 1, x => editTurn({ x }), String(currentKey.turn?.x ?? 134))}
          {slider(l('中心 Y', 'Pivot Y'), currentKey.turn?.y ?? 134, 0, 268, 1, y => editTurn({ y }), String(currentKey.turn?.y ?? 134))}
          <label className="linked"><input type="checkbox" checked={!!currentKey.turn?.range} disabled={playing} onChange={e => { checkpoint(); editTurn({ range: e.target.checked ? [0, pose.points.length - 1] : undefined }); }} />{l('仅转动部分锚点', 'Turn a point range')}</label>
          {currentKey.turn?.range && <>
            {slider(l('起始锚点', 'First point'), currentKey.turn.range[0] + 1, 1, currentKey.turn.range[1] + 1, 1, v => editTurn({ range: [v - 1, currentKey.turn!.range![1]] }))}
            {slider(l('结束锚点', 'Last point'), currentKey.turn.range[1] + 1, currentKey.turn.range[0] + 1, pose.points.length, 1, v => editTurn({ range: [currentKey.turn!.range![0], v - 1] }))}
          </>}

        </>}

      </section>}
      </>}
      {!stateMode && !shaping && !designing && <section>
        <div className="row"><h2>{l('关键帧', 'Keyframes')}</h2>{!idle && <label><input type="checkbox" checked={onion} onChange={() => setOnion(!onion)} />{l('洋葱皮', 'Onion skin')}</label>}</div>
        <p className="edit-hint">{idle && stepped ? l('每 5 帧一个原片姿态。拖动菱形调整时间。', 'One exposure per 5 frames. Drag diamonds to retime.') : l('修改自动记到当前轨道。拖动菱形调整时间。', 'Edits key the selected path. Drag diamonds to retime.')}</p>
        <div className="actions"><button className="primary" onClick={toggle}>{playing ? <Pause /> : <Play />}{playing ? l('暂停', 'Pause') : l('播放', 'Play')}</button><button onClick={addOrDeleteKey} disabled={playing || inBetween || (!!exact && (editingFrame === 0 || editingFrame === duration))}>{exact ? l('删除帧', 'Delete key') : l('添加帧', 'Add key')}</button></div>
      </section>}
      {!stateMode && <footer className="study-footer">
        <div className="row"><span>{stateMode ? '状态串联为临时预览' : saved ? l('已保存在本机', 'Saved locally') : l('未保存', 'Not saved')}</span><div className="row"><Icon label={l('保存项目 JSON', 'Save project JSON')} onClick={download}><Download /></Icon>{!stateMode && !designing && !shaping && <Icon label={idle ? l('重置当前表演轨道','Reset clip tracks') : l('重置本动画', 'Reset this animation')} onClick={reset}><RotateCcw /></Icon>}</div></div>
        <div className="row"><a href={`?study=line&lang=${lang}`}>{l('单线练习', 'Line practice')} ↗</a><label className="file-label">{l('导入项目', 'Import project')}<input type="file" accept="application/json,.json" onChange={e => { loadFile(e.target.files?.[0]); e.target.value = ''; }} /></label></div>
      </footer>}
    </aside>
    <main className={`study-main ${double ? 'has-reference' : ''} ${idle ? 'idle-main' : ''} ${extension ? 'extension-main' : ''} ${designing ? 'design-main' : ''} ${sourceVisible && overlay ? 'overlay-reference' : ''}`}>
      <header className="meta row">
        {stateMode ? <span className="status">状态串联 · 试验</span> : idle ? <div className="idle-tools" role="group" aria-label={l('编辑工具','Edit tools')}>
          {(['motion','shape','curve'] as const).map((id,i) => <button key={id} aria-pressed={tool===id} onClick={() => chooseTool(id)}>{[l('表演','Clip'),l('造型','Shape'),l('曲线','Curve')][i]}</button>)}
        </div> : <span className="status">{name[lang]} · 60 FPS</span>}
        <div className="row study-options">
          {designing ? <label><input type="checkbox" checked={context} onChange={() => { setContext(!context); setDetail(null); }} />{l('带入当前表情','In context')}</label> : idle ? stateMode ? null :
            <select aria-label={l('观察方式','View')} value={graph && !split ? 'single' : observation} onChange={e => chooseObservation(e.target.value as typeof observation)}>
              <option value="split">{l('动作拆解','Breakdown')}</option>
              {!graph && <option value="source">{l('原片对照','Reference')}</option>}
              <option value="single">{graph ? l('仅曲线','Curve only') : l('最终预览','Result')}</option>
            </select> : <label><input type="checkbox" checked={sourceVisible} disabled={clipIndex === 1} onChange={() => setCompare(!compare)} />{l('原片对照', 'Reference')}</label>}{sourceVisible && <label><input type="checkbox" checked={overlay} onChange={() => setOverlay(!overlay)} />{l('叠加', 'Overlay')}</label>}{!stateMode && <><Icon label={l('撤销', 'Undo')} disabled={!undo.length} onClick={() => restore()}><Undo2 /></Icon><Icon label={l('重做', 'Redo')} disabled={!redo.length} onClick={() => restore(true)}><Redo2 /></Icon></>}</div>
      </header>
      <div className="comparison-canvases">
        {designing && <div className="auto-blink"><span className="canvas-label">{l('自动造型','Generated')}</span>
          <MiniFace disc rig={{ ...rig, blinkDesign: auto }} values={preview} viewBox={viewBox} /></div>}
        {!graph && tiles}
        {graph && <div className={split ? 'graph-with-split' : 'graph-only'}><IdleCurveEditor lang={lang} channel={channel} keys={motion} index={curveIndex}
          frame={sampledFrame} playing={playing} checkpoint={checkpoint} change={editCurve}
          seek={f => { seek(f); setFocusFrame(outgoing.frame); }} select={i => seek(motion[i].frame)} />{tiles}</div>}
        {sourceVisible && <div className="reference-pane"><span className="canvas-label">{returning ? l('原片结束 · 保持末姿','End of reference · held') : l('原片 · 24fps', 'Reference · 24fps')}</span><div className="reference-window">{idle ? <div style={zoom ? { transformOrigin: '0 0', transform: `scale(${zoom.scale}) translate(${-zoom.x/268*100}%,${-zoom.y/268*100}%)` } : undefined}><IdleReference key={performanceID} frame={frame} lang={lang} lower={!!extension} duration={extension?.duration} start={extension?.start} /></div> : <video ref={video} muted loop playsInline preload="auto" src={sourceURL} onLoadedData={e => { e.currentTarget.currentTime = playing ? frame / PREVIEW_FPS : stillTime(frame); }} />}</div></div>}
        <div className="vector-pane"><span className="canvas-label">{designing ? (amount === 0 ? l('基础造型','Base shape') : manual ? l('修形结果','Corrected') : l('修形已隐藏','Corrections hidden')) : stateMode ? `状态预览 · ${flowActive === 'idle' ? '待机' : '侧目'}` : returning ? l('设计回程','Authored return') : filtered ? l('部分合成','Partial mix') : split ? l('完整合成','Full mix') : inBetween ? l('矢量 · 帧间预览', 'Vector · in-between') : extension ? extension.name[lang] : looping ? l('矢量 · 待机循环', 'Vector · idle loop') : idle && stepped ? l('矢量 · 原片节奏', 'Vector · source timing') : l('矢量复刻 · 60fps', 'Vector study · 60fps')}{playing && fps !== '—' && <small>{l('实测', 'live')} {fps}</small>}</span>
          {(shaping || designing) && !playing && !demo && <div className="shape-zoom speeds">{[1,2,4].map(z => <button key={z} aria-label={`${l('造型放大','Zoom')} ${z}×`} aria-pressed={(zoom?.scale ?? 1) === z} onClick={() => magnify(z)}>{z}×</button>)}</div>}
          <svg ref={svg} className="artboard study-artboard" data-preview-frame={frame} data-clip={idle ? performanceID : clip.id} data-sample={sampledFrame} viewBox={viewBox} aria-label={l('矢量动画画布', 'Vector animation canvas')} onPointerDown={down} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
            <circle className="study-disc" cx="132" cy="132" r="122" />
            {idle ? drawings.map(s => <path key={s.id} data-render-track={s.id} d={s.d} transform={s.transform}
              className={s.stroke ? 'idle-stroke' : 'vector-shape'} strokeWidth={s.stroke} />) : clip.tracks.filter(t => !hidden.includes(t.id)).map(t => { const p = sampleTrack(t, frame); return <path key={t.id} data-render-track={t.id} className="vector-shape" d={shapePath(t,p)} opacity={p.opacity} transform={transform(p)} />; })}
            {idle && !stateMode && !playing && !designing && !shaping && <PerformanceGuides channel={channel} rig={rig} values={controls} frame={editingFrame} checkpoint={checkpoint} select={seek} change={v=>setValue(channel,v)} />}
            {(shaping || (designing && !demo && (manual || amount === 0))) && !playing && <ShapeGuides {...shapeProps} scale={zoom?.scale ?? 1} />}
            {!idle && guides && !playing && <g className="vector-guides" transform={transform(pose)}>
              {onion && [keyBefore,keyAfter].map((k,i) => <path key={i} className="ghosts" strokeWidth="1.2" d={centerPath(k.pose.points, track.kind === 'fill')} />)}
              <path className="center-guide" d={centerPath(pose.points, track.kind === 'fill')} />
              {(['in','out'] as const).map(handle => {
                if (track.kind !== 'fill' && (handle === 'in' && pointIndex === 0 || handle === 'out' && pointIndex === pose.points.length-1)) return null;
                const dx=point[`${handle}X`],dy=point[`${handle}Y`], length=Math.hypot(dx,dy), reach=Math.max(1,12/(length||1));
                return <g key={handle}><line x1={point.x} y1={point.y} x2={point.x+(length?dx*reach:handle==='in'?-12:12)} y2={point.y+dy*reach} />{grip(pointIndex,handle)}</g>;
              })}
              {pose.points.map((_,i)=>grip(i))}
            </g>}
          </svg>
        </div>
      </div>
      {designing ? <BlinkAxis {...blinkProps} rig={{ ...rig, blinkDesign: renderedDesign }} back={() => chooseTool('motion')} toggle={toggleDemo} /> : stateMode ? <div className="flow-stage-status"><span>{flowTransition ? `过渡 ${flowProgress < 1 ? `${Math.round(flowProgress*100)}%` : '完成'}` : `当前状态 · ${flowActive === 'idle' ? '待机循环' : '侧目循环'}`}</span><button onClick={toggle}>{playing ? '暂停预览' : '播放当前状态'}</button></div> : <>
      {clipIndex !== 1 ? <nav className="phase-strip" aria-label={l('动作阶段', 'Animation phases')}>{stops.map(p => <button key={p.start} aria-pressed={p===phase} onClick={()=>seek(p.start)}>{p.name[lang]}<small>{(p.start/PREVIEW_FPS).toFixed(2)}s</small></button>)}</nav> : <p className="loop-note">{l('以关键姿态组织卷线，另用 36 帧舒展回接。独立编辑，不改变主片段。', 'Key pose coil study with a 36-frame return. Edits independently of the main clip.')}</p>}
      <div className="study-transport row">
        <div className="row"><Icon label={l('上一关键帧', 'Previous keyframe')} onClick={()=>seek(prevFrame)}><StepBack /></Icon><Icon label={playing?l('暂停时间轴','Pause timeline'):l('播放时间轴','Play timeline')} onClick={toggle}>{playing?<Pause />:<Play />}</Icon><Icon label={l('下一关键帧','Next keyframe')} onClick={()=>seek(nextFrame)}><StepForward /></Icon><output>{frameLabel(frame)} <span>/ {duration}f</span></output><span className="seconds">{time(frame)}</span></div>
        {idle && tool === 'motion' && <button className="copy-position" title={l('复制帧、轨道和独显状态。造型和动画修改请用项目 JSON 传递。','Copy frame, track and mix. Send the project JSON separately for edits.')} onClick={copyPosition}>{linkStatus || l('复制定位','Copy position')}</button>}
        <div className="speeds">{[.25,.5,1,2].map(rate=><button key={rate} aria-pressed={rate===speed} onClick={()=>{clock.current*=speed/rate;setSpeed(rate);}}>{rate}×</button>)}</div>
      </div>
      <div className={`multi-timeline ${idle ? 'mix-timeline' : ''}`}>
        <span className="timeline-title">{idle ? filtered ? <button onClick={() => setMix(fullMix)}>{l('恢复全部','Clear mix')} ↺</button> : l('独显 / 禁用','Solo / Mute') : l('轨道', 'Tracks')}</span>
        <div className="time-ruler" onPointerDown={e=>keyPointer(e)} onPointerMove={scrub} onLostPointerCapture={()=>{keyDrag.current=null;}}>
          {Array.from({length:Math.floor(duration/PREVIEW_FPS)+1},(_,i)=><span key={i} style={{left:`${i*PREVIEW_FPS/duration*100}%`}}>{i}s</span>)}
          <div className="time-needle" style={{left:`${frame/duration*100}%`}} />
        </div>
        {rows.map(t=><React.Fragment key={t.id}><div className="track-controls" data-included={!idle || audible(mix,t.id as Channel)}><button className="timeline-name" aria-pressed={t.id===activeId} onClick={()=>chooseTrack(t.id)}>{t.name[lang]}</button>{idle && <MixButtons id={t.id as Channel} lang={lang} mix={mix} update={setMix} />}</div><div className="key-row" data-track={t.id} data-selected={t.id===activeId} onPointerDown={e=>keyPointer(e,t.id)} onPointerMove={scrub} onLostPointerCapture={()=>{keyDrag.current=null;}}>
          {graph && t.id === channel && <div className="curve-span" style={{left:`${outgoing.frame/duration*100}%`, width:`${(motion[curveIndex+1].frame-outgoing.frame)/duration*100}%`}} />}
          {t.keys.map((key,i)=><button key={i} type="button" className="key-diamond" data-frame={key.frame} aria-label={`${t.name[lang]} ${frameLabel(key.frame)}`} aria-pressed={key.frame===editingFrame && t.id===activeId} title={`${t.name[lang]} · ${frameLabel(key.frame)}`} style={{left:`${key.frame/duration*100}%`}} onClick={e=>{if(!e.detail){chooseTrack(t.id);seek(key.frame);}}} />)}
          <div className="time-needle" style={{left:`${frame/duration*100}%`}} />
        </div></React.Fragment>)}
      </div>
      </>}
      <div className="study-credit row"><span>BUCK / Notion AI · {l('临摹研究，非原创发布素材', 'Reconstruction study · original by BUCK')}</span><span>{designing ? l('形态轴 · 不写入时间关键帧','Pose axis · no timeline keys') : stateMode ? `状态串联 · ${flowTransition ? `${flowActive === 'idle' ? '待机' : '侧目'} → ${flowTransition.to === 'idle' ? '待机' : '侧目'}` : flowActive === 'idle' ? '待机循环' : '侧目循环'}` : extension ? (duration > extension.duration ? l('左下符号 · 130f 后为设计回程','Lower left · authored return after 130f') : l('左下符号 · 原片对照研究','Lower left · reference study')) : looping ? l('待机循环 · 120f 回到起始姿态', 'Idle loop · 120f returns to rest') : idle ? l('0–119f 片段重播 · 120f 接展开', 'Replay 0–119f · Unfold begins at 120f') : guides?l('拖动锚点或手柄编辑','Drag anchors or handles'):l('空格播放 · ← → 逐帧','Space to play · ← → step')}</span></div>
    </main>
  </div>;
}

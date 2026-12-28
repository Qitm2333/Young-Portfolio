import { createTransport, type Shot as Segment } from './machineTransport';
import { cycle } from './animation';
import { neutral, type Values } from './idleMix';
import { idleDrawing, sampleRig } from './idleRig';
import { drawPart, type Drawing, type XY } from './idleShape';
import { ramp, type Ink } from './lineFlow';
import { studies } from './performances';
import { blendValues } from './stateFlow';

// A node can idle indefinitely. The sequence samples just its opening phrase;
// the remaining time belongs to solo playback, not to the next transition.
export const states = ['idle', 'brow', 'orbit', 'shake'] as const;
export type State = typeof states[number];
export const periods = { idle: 180, brow: 156, orbit: 76, shake: 228 };
// The return link picks up at the second reversal, not midway across the face.
const shakeStart=15, shakeReturn=49;
// Length of the phrase, then of the outgoing link, in 60 Hz frames.
const cues = { idle:[12,67], brow:[52,17], orbit:[19,41], shake:[shakeReturn,97-shakeReturn] };
export type Shot = Segment<State>;
export const shots: Shot[] = [];
for (const [i,from] of states.entries()) {
  const prev = shots.at(-1);
  const start = prev ? prev.start + prev.length : 0;
  const [length,link] = cues[from];
  shots.push({from, start, length}, {from, to:states[(i+1)%states.length], start:start+length, length:link});
}
export { initialHead, type Head } from './machineTransport';
export const {totalFrames,locate,current,seekLocal,setSolo,previewPhase,advanceHead,audition}=createTransport(shots,periods);

const tau = 2*Math.PI;
const beat = (f:number,a:number,b:number,c:number) => ramp(a,b,f)*(1-ramp(b,c,f));
const rest = {...neutral,look:0,pitch:0};
// One head turn, in local frames. Adjacent arcs share a reversal; there
// is no neutral key (and therefore no stop) between the two sides.
function shakeTurn(f:number) {
  return -.38*beat(f,shakeStart,27,38)+.72*beat(f,27,38,shakeReturn)
    -.68*beat(f,38,shakeReturn,60)+.23*beat(f,shakeReturn,60,78);
}
function shakePose(f:number): Values {
  // Come up on the left, then fall through centre into the first swing.
  // The head banks just behind the turn, tracing a shallower arc each time.
  const turn=shakeTurn(f), bank=shakeTurn(f-1.5);
  const windup=beat(f,shakeStart,25,36), weight=beat(f,25,35,57);
  const blink=ramp(24,32,f)*(1-ramp(shakeReturn,62,f));
  return {...rest,look:100*turn,tilt:-3.6*bank,
    lift:12*windup-5*weight+5*bank*bank-1.5*beat(f,92,163,periods.shake),
    pitch:8*weight,press:-18*blink,blink:100*blink};
}
const raised = sampleRig(studies.glance.source,95);
type Face = Exclude<State,'orbit'>;
// Compress the press/pitch plateau in the idle → brow transition without
// changing either endpoint. The offset enters and exits with zero slope.
export function idleToBrowSourceFrame(t:number) {
  const sourceFrame=10+t*85+4*beat(t,0,.19,.78);
  return sourceFrame+6*ramp(35,48,sourceFrame)*(1-ramp(54,95,sourceFrame));
}
function pose(id:Face,frame:number): Values {
  const f=cycle(frame,periods[id]), a=f/periods[id]*tau;
  const breath=1-Math.cos(a);
  if (id==='idle') {
    const blink=beat(f,77,83,92);
    return {...rest,lift:2.4*breath-3*blink,tilt:1.4*Math.sin(a)*breath,blink:100*blink,press:40*blink};
  }
  if (id==='brow') {
    const arch=beat(f,34,56,98);
    return {...raised,look:-100+6*breath,lift:raised.lift-3*breath+5*arch,
      tilt:raised.tilt+3*arch,press:-28*arch,blink:22*beat(f,90,99,114)};
  }
  return shakePose(f);
}

// Each ellipse is specified by its displacement at 0 and a quarter turn.
// The pieces travel up together, sweep right, then fall into the catch.
// Whole turns keep the independent orbit open for as many laps as needed.
const pieces = [
  // pivot x/y, first x/y, quarter x/y, spin, initial angle, safe radius
  [109.4,83.1, -31,-85, 10,-54, -1,-24,98],
  [166.05,95.6, 64,-61, 10,-55, 1,54,94],
  [113.85,146.95, 6,-45, 32,52, -1,-42,73],
  [112,196, 28,-34, 68,70, -2,-55,90],
  [112,106.5, 12,-98, 77,-56, 1,0,104],
  [158.5,113.8, 22,-51, 65,12, 1,0,104],
];
// Additional motion relative to the face rig, shared by the stage and inspector.
export function pieceMotion(i:number,phase:number,amount:number,landing?:number) {
  const a=phase*tau, c=Math.cos(a), s=Math.sin(a);
  const [cx,cy,x0,y0,x1,y1,spin,offset,limit]=pieces[i];
  // The tip takes the outside lane just before the quarter turn.
  const sling=i===3 ? Math.sin(2*a)**2 : 0;
  const x=x0*c+x1*s+29*sling*s, y=y0*c+y1*s-28*sling*c;
  const r=Math.hypot(x,y);
  const scale=r>limit-12 ? (limit-12+12*Math.tanh((r-limit+12)/12))/r : 1;
  const dx=134+scale*x-cx, dy=134+scale*y-cy;
  // Choose the landing winding once, not again on every frame. Otherwise
  // the tip would unwind almost a whole revolution just before reassembly.
  // At full separation each stroke is a straight, centred segment, so
  // either end can lead into the catch.
  const unit=i<4 ? 180 : 360;
  const angle=(p:number)=>offset+360*spin*p+(i===3 ? 24*Math.sin(3*tau*p) : 0);
  const end=landing!==undefined ? unit*Math.round(angle(landing)/unit) : 0;
  const spinPhase=landing===undefined ? phase : landing+(phase-landing)*amount;
  const turn=(angle(spinPhase)-end)*amount;
  return {cx,cy,x:dx*amount,y:dy*amount,turn};
}
function orbit(face:Drawing[],phase:number,amount:number,landing?:number): Ink[] {
  if (amount<=0) return face;
  const [brow,main,tip,left,right]=face;
  const line=(part:Drawing,i:number,id:string)=>{
    const [a,b]=part.nodes.slice(i,i+2);
    const flatten=(handle:XY,t:number):XY=>handle.map((v,k)=>v+amount*(a.at[k]+t*(b.at[k]-a.at[k])-v)) as XY;
    return {...drawPart(part.id,[{at:a.at,outgoing:flatten(a.outgoing!,1/3)},
      {at:b.at,incoming:flatten(b.incoming!,2/3)}],part.transform,undefined,part.stroke),id};
  };
  // The tip loses its rounded heel in flight, freeing either end to land.
  const bar=drawPart('tip',tip.nodes.map(({at,outgoing},i)=>{
    const target=[[84,190],[140,190],[140,202],[84,202],[84,190]][i];
    const blend=(p:XY):XY=>[p[0]+(target[0]-p[0])*amount,p[1]+(target[1]-p[1])*amount];
    return {at:blend(at),outgoing:outgoing && blend(outgoing)};
  }),tip.transform);
  return [line(brow,0,'brow'),line(main,0,'arch'),line(main,1,'main'),bar,left,right].map((part,i)=>{
    const {cx,cy,x,y,turn}=pieceMotion(i,phase,amount,landing);
    const a=phase*tau;
    const pivot=i<4 ? `${cx} ${cy}` : '0 0';
    const stretch=i<4 ? '' : ` scale(${1+.24*amount*Math.sin(a)} ${1-.19*amount*Math.sin(a)})`;
    return {...part,transform:`translate(${x} ${y}) ${part.transform} rotate(${turn} ${pivot})${stretch}`};
  });
}
const face=(v:Values)=>idleDrawing(v);
const resting=face(rest);
type Motion = {values:Values;phase?:number;amount?:number;landing?:number};
function loopMotion(id:State,f:number):Motion {
  return id==='orbit' ? {values:rest,phase:cycle(f,periods.orbit)/periods.orbit,amount:1} : {values:pose(id,f)};
}
function render({values,phase,amount,landing}:Motion) {
  const art=values===rest?resting:face(values);
  return amount ? orbit(art,phase!,amount,landing) : art;
}
export function loopDrawing(id:State,f:number): Ink[] {
  return render(loopMotion(id,f));
}
export function shotDrawing(shot:Shot,f:number,pickup?:number): Ink[] {
  return render(shotMotion(shot,f,pickup));
}
export function shotMotion(shot:Shot,f:number,pickup=shot.to ? cues[shot.from][0] : 0):Motion {
  const {from,to,length}=shot;
  if (!to || f<=0) return loopMotion(from,pickup+f);
  if (f>=length) return loopMotion(to,f-length);
  const t=f/length;
  if (from==='orbit') {
    // Continue the actual turn, including its angular velocity, while pulling
    // the parts in. Unwrap only once at the trigger to avoid a mid-flight cut.
    const phase=(pickup+f)/periods.orbit;
    const squash=beat(t,.02,.25,.52);
    const rebound=beat(t,.48,.66,.94);
    const v={...rest,lift:-51*squash+35*beat(t,.25,.59,1)+11*rebound,
      press:100*squash-22*rebound,pitch:67*squash+24*rebound,blink:33*squash,
      tilt:3*beat(t,.28,.56,.92)-4*rebound,
      look:-26*beat(t,.04,.26,.51)+12*beat(t,.51,.69,.95)};
    // Keep the orbit moving while pieces settle through most of the link. The
    // final few frames hand the completed face cleanly to the shake loop.
    const orbitAmount=1-ramp(0,.9,t);
    const facePose=blendValues(v,rest,ramp(.34,.99,t));
    return {values:facePose,phase,amount:orbitAmount,landing:pickup/periods.orbit};
  }
  // Do not start a new shake while settling out of the quiet tail.
  const source=pose(from,from==='shake' ? Math.min(pickup+f,periods.shake) : pickup+f);
  if (from==='idle') {
    // Use the reference approach, not the side glance's return to rest.
    const approach=sampleRig(studies.glance.source,idleToBrowSourceFrame(t));
    return {values:blendValues(source,approach,ramp(0,.12,t))};
  }
  if (from==='brow') {
    const v=blendValues(source,rest,ramp(.03,.65,t));
    const load=beat(t,0,.24,.45);
    v.blink+=96*load; v.press+=65*load; v.lift+=-24*load+33*beat(t,.23,.59,1);
    v.press+=90*beat(t,.22,.55,.93);
    v.pitch+=27*load+14*beat(t,.24,.54,.93);
    // Hand the motion to the pieces across the whole link. Start the release
    // a little before the midpoint so the first three frames do not look held.
    const release=ramp(-.08,.92,t);
    // The loop owns phase zero. Even the last fractional tick of the link
    // must still approach it from behind, never cross it and jump back.
    return {values:blendValues(v,rest,release),phase:(f-length)/periods.orbit,amount:release};
  }
  // An exit from the entrance hold must not initiate a new shake.
  if (pickup<=shakeStart) return {values:rest};
  // Carry the actual turn through the link. Fade early manual exits too.
  return {values:blendValues(source,rest,ramp(.53,1,t))};
}

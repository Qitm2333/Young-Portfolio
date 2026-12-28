import { channel } from './channel';
import { measure, ramp, trim, type Ink } from '../playground/lineFlow';
import { PREVIEW_FPS } from '../playground/animation';
import type { XY } from '../playground/idleShape';

// Work in the reference's 176 × 220 field. Only the clock is converted:
// pose and trim channels run continuously between the 24 fps observations.
const source = (frame:number) => frame * 24 / PREVIEW_FPS;
const transform = 'scale(1.52272727) translate(0 -22)';
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const blend = (a:number[],b:number[],t:number) => a.map((x,i)=>mix(x,b[i],t));

function stroke(d:string):Ink[] {
  return d ? [{id:'line',d,stroke:12,transform}] : [];
}
// A flat list of cubic handles and ends following the first anchor.
function measurePath(points:number[]) {
  const path=[];
  const at=(i:number):XY=>[points[i],points[i+1]];
  for(let i=0;i+7<points.length;i+=6) path.push(measure([at(i),at(i+2),at(i+4),at(i+6)]));
  return path;
}
const length=(path:ReturnType<typeof measurePath>)=>path.reduce((sum,c)=>sum+c.length,0);

// Keep source-time keys with the channels that use them. Timing lanes convert
// these times to local frames only after selecting the fragment.
export const lineKeys={
  pull:[[0,0],[5,.47],[10,.93],[14,1],[17,.81],[20,.20],[22,-.24],[26,.026],[30,0]],
  land:[[17,0],[20,.62],[22,1],[26,0]],
  lift:[[2,0],[6,.57],[14,1],[17,.78],[21.5,0]],
  squeeze:[[0,0],[5,.54],[9,1],[15,1],[18,.7],[22,-.58],[26,.04],[30,0]],
  rise:[[33,0],[37,.48],[39.5,1]],
  turn:[[38,0],[40,.16],[43,.65],[46,.94],[49,1.02],[53,1]],
  unwind:[[66,0],[68,.24],[71,1]],
  reach:[[70,0],[74,.56],[81,1]],
  tension:[[81,0],[87,.38],[90,1]],
  gather:[[89.5,0],[91,.21],[93.6,1]],
  close:[[92,0],[93,.14],[94.5,.76],[96,1]],
  recoil:[[93,0],[95,1],[97.5,-.32],[100,.1],[104,0]],
  squash:[[93,0],[95,1],[97.5,-.24],[101,0]],
  exit:[[112,0],[118,.26],[121,.66],[124,.87],[128,1]],
  centre:[[0,41],[.22,53],[.44,85],[.59,98],[.82,137],[1,148]],
  curl:[[0,0],[.13,.34],[.28,1],[.48,.85],[.64,1.09],[.81,.32],[.9,0]],
  height:[[0,0],[.16,36],[.31,63],[.52,51],[.64,70],[.83,21],[.925,-7],[1,0]],
} satisfies Record<string,[number,number][]>;

export function flexible(frame:number,amount=0) {
  const f=source(frame);
  const pull=(t:number)=>channel(t,...lineKeys.pull);
  const outer=pull(f), eye=pull(f+.35*ramp(0,5,f)*(1-ramp(22,30,f)));
  const stretch=outer*(1+amount*.0023);
  const crown=76-34*stretch, cx=80+10*outer;
  const land=channel(f,...lineKeys.land);
  const left=61+2*outer-3*land, right=124-6*outer;
  const lift=channel(f,...lineKeys.lift);
  // The small counter closes before the crown reaches its apex. On landing
  // it opens wider than its rest shape; the left foot stays on the baseline.
  const squeeze=channel(f,...lineKeys.squeeze);
  const y=128-14*squeeze, x=88-2*squeeze;
  return stroke(`M${left} 151 C${54-12*outer-6*land} ${119-18*stretch} ${51-11*outer-5*land} ${crown} ${cx} ${crown}
    C${cx+32+14*outer+5*land} ${crown} ${109+16*eye+4*land} ${y} ${x} ${y}
    C${71-5*land} ${y} ${75-4*land+4*eye} ${102+5*squeeze} ${96+4*eye} ${102+5*squeeze}
    C${116-4*eye} ${102+5*squeeze} ${124-10*lift} ${122-12*eye} ${right} ${151-34*lift}`);
}

// A wave broadens, folds back through its own tangent, then opens a counter.
// The two ends are exposed by distance on the *current* path, not the logo.
const wave=[9,88, 17,88,27,88,36,88, 29,98,24,111,32,111,
  43,111,48,97,65,97, 82,97,91,116,103,129, 115,142,131,144,146,145];
const peak=[8,80, 17,80,24,80,34,80, 20,100,4,145,30,145,
  58,145,80,87,88,87, 96,87,88,120,101,132, 114,144,130,148,151,143];
const letter=[38,77, 49,77,59,77,70,77, 56,100,39,146,69,146,
  93,146,143,77,110,77, 94,77,81,112,90,132, 96,147,111,150,121,144];
export function foldMotion(frame:number) {
  // For solo playback only, let the tip run back toward the opening dash.
  // Release the loop before retracting the left bar (not a reversed replay).
  const release=ramp(85,120,frame);
  const f=source(Math.min(frame,85))+30;
  const rise=channel(f,...lineKeys.rise)*(1-ramp(96,120,frame));
  const turn=channel(f,...lineKeys.turn)*(1-ramp(86,109,frame));
  return {f,rise,turn,release};
}
export function growth(frame:number,amount=0) {
  const {f,rise,turn,release}=foldMotion(frame);
  const shape=blend(blend(wave,peak,rise),letter,turn);
  const aperture=turn*amount*.102;
  shape[16]+=aperture; shape[22]-=aperture*.6;
  // One signed tangent on both sides: the handles must reverse together
  // when the peak becomes a loop, including at non-default aperture.
  shape[20]=shape[18]+(shape[18]-shape[16])*(1-.52*turn);
  const path=measurePath(shape);
  const lead=length(path.slice(0,2));
  const start=channel(f,[30,lead+11],[35,lead+4],[38,lead-3],[41,lead*.605],[43,lead*.29],[48,0]);
  const end=channel(f,[30,.45],[32,14],[34,64],[36,113],[39.5,165]);
  // Once the tip clears the crest the right end follows the tail itself.
  const tail=length(path);
  const stop=mix(lead+11+end,tail,ramp(36,39,f));
  const left=mix(start,lead+11,release);
  const right=mix(Math.min(tail,stop),lead+11.45,ramp(88,120,frame));
  return {path,left,right};
}
export function organic(frame:number,amount=0) {
  const {path,left,right}=growth(frame,amount);
  return stroke(trim(path,left,right));
}

// Start on the upper lip, circle the waist clockwise in screen space and
// follow the lower arc out. Keep the waist in the same two cubics throughout.
const coil=[114,84, 95,68,52,76,52,100, 52,126,105,131,105,111,
  105,93,53,96,53,127, 53,149,89,158,115,141];
const hinge=[74,54, 58,61,44,76,44,94, 44,124,79,127,96,113,
  77,127,73,137,78,151, 85,170,116,172,133,155];
const open=[70,31, 48,35,31,60,31,85, 31,111,52,126,84,117,
  110,110,102,137,111,151, 122,169,147,168,162,153];
const wind=[78,45, 49,43,30,63,30,89, 30,120,61,136,86,115,
  111,94,98,130,105,149, 114,177,154,178,163,143];
const snap=[92,64, 63,53,43,79,43,97, 43,128,79,131,99,108,
  82,119,74,132,78,148, 84,170,124,165,134,138];
export function reentry(frame:number) {return ramp(160,185,frame);}
export function stretchy(frame:number,amount=0) {
  // The reference cuts after the exit. In solo playback a new stroke grows
  // from the inner end of the curl, meeting the next lap at its entry speed.
  if(frame>160) {
    const path=measurePath(coil);
    const offset=channel(frame,[160,136],[176,136],[185,111],[190,59]);
    return stroke(trim(path,offset,mix(offset,length(path),reentry(frame))));
  }
  const f=source(frame)+64;
  const unwind=channel(f,...lineKeys.unwind);
  const reach=channel(f,...lineKeys.reach);
  const tension=channel(f,...lineKeys.tension);
  const drawn=blend(blend(coil,hinge,unwind),blend(open,wind,tension),reach);
  const gather=channel(f,...lineKeys.gather);
  const close=channel(f,...lineKeys.close);
  const body=blend(blend(drawn,snap,gather),coil,close);
  // Rotate the little cusp into a round shoulder rather than dragging a
  // pre-existing hole through it. Pull the free end behind the upper lip.
  const recoil=channel(f,...lineKeys.recoil);
  const strain=amount*.09*reach*(1-gather);
  body[1]-=strain; body[3]-=strain; body[24]+=strain*.65;
  const squash=channel(f,...lineKeys.squash);
  for(let i=1;i<body.length;i+=2) body[i]+=(111-body[i])*squash*.19;
  const exit=channel(f,...lineKeys.exit);
  body[22]+=exit*31; body[23]+=exit*21;
  body[24]+=exit*110; body[25]-=exit*76;
  const path=measurePath(body), total=length(path);
  const start=channel(f,[63,126],[64,111],[66,90],[68,44],[71,0],
    [111,0],[114,37],[116,78],[118,111],[121,211],[124,269],[128,total+6]);
  const ink=stroke(trim(path,start,total));
  if(ink.length && recoil) ink[0].transform+=` rotate(${-16*recoil} 88 113)`;
  return ink;
}

// A pulse moves along the line. Its derivative pulls the two slopes across
// each other. No translated ring, duplicate path, or swap at the crossing.
export function travelling(frame:number,amount=0) {
  const u=frame/180;
  const centre=channel(u,...lineKeys.centre);
  const curl=channel(u,...lineKeys.curl);
  const height=channel(u,...lineKeys.height);
  const point=(x:number):XY=>{
    const z=(x-centre)/15, bell=Math.exp(-.5*z*z);
    const edge=ramp(15,44,x)*(1-ramp(132,161,x));
    const echo=(x-centre+42)/19;
    return [x-edge*curl*bell*(z*(49+amount*.13)-9),
      116+11*Math.sin((x-15)*Math.PI/146)+edge*(curl*10*Math.exp(-echo*echo)-height*bell)];
  };
  // Hermite pieces approximate the continuous field, not animation keys.
  let d=`M${point(15)}`;
  function handle(x:number,dir:number):XY {
    const p=point(x),a=point(x-.1),b=point(x+.1);
    return [p[0]+dir*(b[0]-a[0]),p[1]+dir*(b[1]-a[1])];
  }
  const segments=12, step=146/segments;
  for(let i=0;i<segments;i++) {
    const x=15+i*step;
    d+=` C${handle(x,step/.6)} ${handle(x+step,-step/.6)} ${point(x+step)}`;
  }
  return stroke(d);
}

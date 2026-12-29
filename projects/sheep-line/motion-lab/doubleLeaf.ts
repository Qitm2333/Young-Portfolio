import { measure, split, type Cubic } from '../playground/lineFlow';
import type { XY } from '../playground/idleShape';
import { channel } from './channel';
import type { TimingTrack } from './studies';

type Key=[number,number];
// Distance along the resting drawing, in poster units. The tips of the
// leaves are at 140 and 305, the crossing at 376 and the low turn at 640.
const full=734;
export const leafRelease=79;
// Local beats: the o receives the stroke first; P carries the last few frames.
export const leafFold=189, leafIn=201;
const upperTip=195.5;
export const leafTuck=leafIn+7, pCatch=leafTuck+5, leafEnd=pCatch+20;
const write:Key[]=[
  [0,0],[4,0],[11,99],[15,132],[21,146],
  [26,190],[30,222],[33,234],[39,293],[44,305],[48,312],
  // One sweep: peak on the lower-left bend (~73f), coast up through release.
  [55,349],[65,456],[71,552],[75,645],[leafRelease-1,705],[leafRelease+1,730],[leafRelease+2,full],
  // The folded tips are much closer together. Pass both on the same pull.
  [157,full],[160,725],[166,652],[171,607],[178,510],[185,394],
  [leafFold,305],[193,207],[upperTip,140],[leafIn,0],[leafEnd,0],
];
// Reactions belong to particular turns, not the entire drawing. The first
// valley carries through the upstroke, then the elbow through the second.
const dip:Key[]=[[4,0],[10,1],[22,0]];
const wind:Key[]=[[0,0],[4,1],[10,0]];
const uncoil:Key[]=[[4,0],[11,1],[23,0]];
const elbow:Key[]=[[23,0],[34,1],[45,0]];
const drawDown:Key[]=[[48,0],[61,.44],[71,1],[76,.75],[89,0]];
const bowl:Key[]=[[65,0],[73,1],[84,.18],[93,0]];
// Steer the outgoing tangent toward the dot without a second push.
const steer:Key[]=[[70,0],[76,1],[83,.25],[89,0]];
// Rise before turning in: at release the end is still travelling upwards.
const rise:Key[]=[[leafRelease+.5,0],[81,.15],[82.5,.54],[86,1],[94,-.22],[104,0]];
const recoil:Key[]=[[leafRelease+1,0],[82,.28],[87,1],[95,-.18],[104,0]];
// The loop is still travelling up-left when the free stroke disappears.
const absorb:Key[]=[[leafIn-3,0],[leafIn+2,.68],[leafTuck,1.08],[leafTuck+21,0]];
const gather:Key[]=[[157,0],[171,.22],[184,.77],[upperTip,1]];
const liftArc:Key[]=[[158,0],[171,1],[184,0]];
const gain=(amount=0)=>1+amount*.006;

// The initial o and its wind-up are common to all posters.
// The last point is also the start of the growing stroke, never a second path.
const rest:XY[]=[[48,47],[28,34],[14,71],[36,76],[55,81],[64,53],[51,52],[44,51],[44,56],[50,62]];
const tucked:XY[]=[[38,41],[15,35],[13,68],[35,68],[54,68],[58,44],[44,45],[37,45.5],[36,48.65],[42,56]];
const drawn:XY[]=[[54,54],[30,41],[16,83],[43,84],[69,85],[76,55],[58,54],[47,53.4],[50,53.8],[60,70]];
function loop(points:XY[]) {
  let d=`M${points[0].join(' ')}`;
  for(let i=1;i<points.length;i+=3) d+=` C${points[i].join(' ')} ${points[i+1].join(' ')} ${points[i+2].join(' ')}`;
  return {root:points.at(-1)!,d};
}
export const posterEye=loop(rest);
export function eyeAt(f:number) {
  const a=channel(f,...wind)+channel(f,...absorb),b=channel(f,...uncoil);
  if(!a && !b) return posterEye;
  return loop(rest.map(([x,y],i)=>[x+a*(tucked[i][0]-x)+b*(drawn[i][0]-x),
    y+a*(tucked[i][1]-y)+b*(drawn[i][1]-y)]));
}

export function doubleLeaf(spans:number[][]) {
  const {root}=posterEye;
  let prev=root,total=0;
  const lengths=spans.map(([a,b,c,d,x,y])=>{
    const end:XY=[x,y];
    const length=measure([prev,[a,b],[c,d],end]).length;
    prev=end;total+=length;
    return length;
  });
  // Encode each beat as a landmark on a span. Remap those landmarks into
  // the moving path's lengths *before* interpolation. Normalizing separately
  // on either side of a shrinking leaf causes a speed step at the join.
  const beats=write.map(([frame,distance])=>{
    let remaining=total*(distance/full),i=0;
    while(i<lengths.length-1 && remaining>lengths[i]) remaining-=lengths[i++];
    return {frame,i,u:distance===full?1:remaining/lengths[i]};
  });
  function pathAt(f:number,amount=0) {
    const eye=eyeAt(f);
    const pull=channel(f,...drawDown)*gain(amount),lag=channel(f-4,...drawDown)*gain(amount);
    const dipY=channel(f,...dip), turn=channel(f,...elbow),low=channel(f,...bowl);
    const aim=channel(f,...steer);
    const fold=channel(f,...gather),lift=channel(f,...liftArc);
    // The lower leaf is tugged along the diagonal first. The upper leaf
    // follows four frames later. On the way home the two leaves fold in,
    // shortening the return instead of reversing the downward throw.
    const offsets:XY[]=[
      [eye.root[0]-root[0],eye.root[1]-root[1]+17*dipY+5*lag-12*fold],
      [-10*lag-46*fold,10*lag+20*fold],
      [-9*pull-32*fold,6*turn+10*pull-12*fold],
      [-17*pull-55*fold,10*pull+4*fold],
      [4*low+16*lift,8*low-33*lift],
      [0,0],
    ];
    const starts=[0];
    const path=spans.map(([a,b,c,e,x,y],i)=>{
      const [dx,dy]=offsets[i+1], [px,py]=offsets[i];
      const [sx,sy]=i?[spans[i-1][4],spans[i-1][5]]:root;
      // Shorten both handles at a shared anchor together as it folds.
      const k=i>0&&i<=3?1-fold*.62:1, h=i<3?1-fold*.62:1;
      const curve:Cubic=[i?[sx+px,sy+py]:eye.root,[sx+px+(a-sx)*k,sy+py+(b-sy)*k],
        [x+dx+(c-x)*h,y+dy+(e-y)*h],[x+dx,y+dy]];
      if(i===4) curve[2][0]+=9*aim;
      const arc=measure(curve);
      starts.push(starts[i]+arc.length);
      return arc;
    });
    const cut=channel(f,...beats.map(({frame,i,u}):Key=>[frame,starts[i]+path[i].length*u]));
    return {cut,starts,path,eye};
  }
  function stroke(f:number,amount=0) {
    const {cut,starts,path,eye}=pathAt(f,amount);
    let {root:tip,d}=eye;
    const up=channel(f,...rise),kick=channel(f,...recoil);
    for(const [i,arc] of path.entries()) {
      if(cut<=starts[i]) break;
      const visible=cut>=starts[i+1]?arc.curve:split(arc.curve,arc.parameter(cut-starts[i]))[0];
      // Bend only the free half of the visible bowl, after trimming. The
      // lower half and the tangent at the split stay on the original arc.
      if(i===4 && (up || kick)) {
        const [base,tail]=split(visible,.45);
        d+=` C${base[1].join(' ')} ${base[2].join(' ')} ${base[3].join(' ')}`;
        tip=[tail[3][0]-27*kick,tail[3][1]-20*up];
        d+=` C${tail[1].join(' ')} ${tail[2][0]+8*kick} ${tail[2][1]-23*up} ${tip.join(' ')}`;
      } else {
        tip=visible[3];
        d+=` C${visible[1].join(' ')} ${visible[2].join(' ')} ${tip.join(' ')}`;
      }
    }
    return {d,tip};
  }
  function progress(f:number,amount=0) {
    const {cut,starts}=pathAt(f,amount);
    return cut/starts.at(-1)!;
  }
  return {stroke,travel:write,progress};
}

export function eyeTracks(zh:boolean) {
  const track=(cn:string,en:string,keys:Key[]):TimingTrack=>({
    title:zh?cn:en,part:'ribbon',frames:keys.map(([f])=>f),value:f=>channel(f,...keys),
  });
  return {coil:track('o · 蓄力','o · Wind',wind),open:track('o · 放线','o · Uncoil',uncoil),
    settle:track('收笔余势','Absorb',absorb)};
}

export function leafTracks(zh:boolean) {
  const track=(cn:string,en:string,keys:Key[],delay=0):TimingTrack=>({
    title:zh?cn:en,part:'ribbon',frames:keys.map(([f])=>f+delay),
    value:(f,a)=>channel(f-delay,...keys)*(keys===drawDown?gain(a):1),
  });
  const lower=track('下叶牵引','Lower leaf',drawDown),upper=track('上叶跟随','Upper leaf',drawDown,4);
  const {coil,open,settle}=eyeTracks(zh);
  const tip=track('笔尖回弹','Tip recoil',recoil);
  return {
    overview:[coil,lower,tip,settle],
    all:[coil,open,track('起挑','First sweep',dip),track('折腕','Elbow',elbow),lower,upper,
      track('弧底下沉','Low turn',bowl),track('上挑方向','Tip direction',steer),track('笔尖上送','Follow through',rise),tip,
      track('提弧','Lift',liftArc),track('收叶','Fold',gather),settle],
  };
}

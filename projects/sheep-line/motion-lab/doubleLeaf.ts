import { measure, split, type Cubic } from '../playground/lineFlow';
import type { XY } from '../playground/idleShape';
import { channel } from './channel';
import type { TimingTrack } from './studies';

type Key=[number,number];
// Distance along the resting drawing, in poster units. The tips of the
// leaves are at 140 and 305, the crossing at 376 and the low turn at 640.
const full=734;
export const leafRelease=79;
const write:Key[]=[
  [0,0],[3,12],[10,101],[15,132],[21,146],
  [26,190],[30,222],[33,234],[39,293],[44,305],[48,312],
  // One sweep: peak on the lower-left bend (~73f), coast up through release.
  [55,349],[65,456],[71,552],[75,645],[leafRelease-1,705],[leafRelease+1,730],[leafRelease+2,full],
  [157,full],[160,725],[166,652],[171,607],[175,543],[182,376],
  [186,313],[189,298],[194,238],[198,188],[202,145],[205,131],[211,36],[218,0],
];
// Reactions belong to particular turns, not the entire drawing. The first
// valley carries through the upstroke, then the elbow through the second.
const dip:Key[]=[[0,0],[10,1],[22,0]];
const elbow:Key[]=[[23,0],[34,1],[45,0]];
const drawDown:Key[]=[[48,0],[61,.44],[71,1],[76,.75],[89,0]];
const bowl:Key[]=[[65,0],[73,1],[84,.18],[93,0]];
// Steer the outgoing tangent toward the dot without a second push.
const steer:Key[]=[[70,0],[76,1],[83,.25],[89,0]];
// Only the free end yields after release, then settles along its tangent.
const recoil:Key[]=[[leafRelease+1,0],[leafRelease+8,1],[leafRelease+16,-.18],[leafRelease+25,0]];
const gather:Key[]=[[157,0],[171,.22],[184,.77],[198,1],[218,1]];
const liftArc:Key[]=[[158,0],[171,1],[184,0]];
const gain=(amount=0)=>1+amount*.006;

export function doubleLeaf(root:XY,eye:string,spans:number[][]) {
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
    const pull=channel(f,...drawDown)*gain(amount),lag=channel(f-4,...drawDown)*gain(amount);
    const dipY=channel(f,...dip), turn=channel(f,...elbow),low=channel(f,...bowl);
    const aim=channel(f,...steer),kick=channel(f,...recoil);
    const fold=channel(f,...gather),lift=channel(f,...liftArc);
    // The lower leaf is tugged along the diagonal first. The upper leaf
    // follows four frames later. On the way home the two leaves fold in,
    // shortening the return instead of reversing the downward throw.
    const offsets:XY[]=[
      [0,17*dipY+5*lag-12*fold],
      [-10*lag-46*fold,10*lag+20*fold],
      [-9*pull-32*fold,6*turn+10*pull-12*fold],
      [-17*pull-55*fold,10*pull+4*fold],
      [4*low+16*lift,8*low-33*lift],
      [-2*kick,8*kick],
    ];
    const starts=[0];
    const path=spans.map(([a,b,c,e,x,y],i)=>{
      const [dx,dy]=offsets[i+1], [px,py]=offsets[i];
      const [sx,sy]=i?[spans[i-1][4],spans[i-1][5]]:root;
      // Shorten both handles at a shared anchor together as it folds.
      const k=i>0&&i<=3?1-fold*.62:1, h=i<3?1-fold*.62:1;
      const curve:Cubic=[i?[sx+px,sy+py]:root,[sx+px+(a-sx)*k,sy+py+(b-sy)*k],
        [x+dx+(c-x)*h,y+dy+(e-y)*h],[x+dx,y+dy]];
      if(i===4) curve[2][0]+=9*aim;
      const arc=measure(curve);
      starts.push(starts[i]+arc.length);
      return arc;
    });
    const cut=channel(f,...beats.map(({frame,i,u}):Key=>[frame,starts[i]+path[i].length*u]));
    return {cut,starts,path};
  }
  function stroke(f:number,amount=0) {
    const {cut,starts,path}=pathAt(f,amount);
    let tip=root,d=eye;
    for(const [i,arc] of path.entries()) {
      if(cut<=starts[i]) break;
      const visible=cut>=starts[i+1]?arc.curve:split(arc.curve,arc.parameter(cut-starts[i]))[0];
      tip=visible[3];
      d+=` C${visible[1].join(' ')} ${visible[2].join(' ')} ${tip.join(' ')}`;
    }
    return {d,tip};
  }
  function progress(f:number,amount=0) {
    const {cut,starts}=pathAt(f,amount);
    return cut/starts.at(-1)!;
  }
  return {stroke,travel:write,progress};
}

export function leafTracks(zh:boolean):TimingTrack[] {
  const track=(cn:string,en:string,keys:Key[],delay=0):TimingTrack=>({
    title:zh?cn:en,part:'ribbon',frames:keys.map(([f])=>f+delay),
    value:(f,a)=>channel(f-delay,...keys)*(keys===drawDown?gain(a):1),
  });
  return [track('起挑','First sweep',dip),track('折腕','Elbow',elbow),track('下叶牵引','Lower leaf',drawDown),
    track('上叶跟随','Upper leaf',drawDown,4),track('弧底下沉','Low turn',bowl),track('上挑方向','Tip direction',steer),
    track('笔尖回弹','Tip recoil',recoil),track('提弧','Lift',liftArc),track('收叶','Fold',gather)];
}

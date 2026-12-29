import { ball, cues, curve, deformPair, duetPose, glance, type Pair } from './duetMotion';
import { channel } from './channel';

type XY=[number,number];
type Arc=[out:XY,incoming:XY,end:XY];
// Each unit of progress is one cubic, not one frame. Adjacent handles
// share a tangent at the crests. Floor contacts turn much more sharply.
function path(origin:XY,...arcs:Arc[]) {
  return (progress:number):XY=>{
    const s=Math.max(0,Math.min(arcs.length,progress)),i=Math.min(arcs.length-1,Math.floor(s));
    const u=s-i,v=1-u, a=i?arcs[i-1][2]:origin,[b,c,d]=arcs[i];
    const at=(k:0|1)=>v*v*v*a[k]+3*v*v*u*b[k]+3*v*u*u*c[k]+u*u*u*d[k];
    return [at(0),at(1)];
  };
}
// Flight and rebound can be retimed without touching their spatial handles.
export const progress={
  left:curve([42,-.19],[43,0],[45,.49],[48.8,1],[51,1.43],[52.7,2],[54,3],[55,3.55]),
  right:curve([42,-.21],[43,0],[44.7,.55],[47,1],[49,1.32],[51.65,2],[54,3],[55,4]),
  vault:curve([53,-.55],[54,0],[55.7,1],[59.85,2],[64.6,3],[68.8,4],[74,5],[75,5.15]),
  hook:curve([113,0],[117,1],[118.7,1.55],[120,2],[122,3],[123,3.25]),
};
// Keep the gaze on A's independent axes: the eyes arrive horizontally
// before opening all the way. Only the last dip feeds a different launch.
function liftAxis(source:ReturnType<typeof curve>,exitSpeed:number) {
  const dip=40.85, lift=43, span=lift-dip;
  const a=source(dip), b=source(lift);
  const entrySpeed=(a-source(dip-.0001))/.0001;
  const read=(t:number)=>{
    if(t<=dip) return source(t);
    if(t>=lift) return b;
    const u=(t-dip)/span,v=1-u;
    return a+(b-a)*u*u*(3-2*u)+span*u*v*(v*entrySpeed-u*exitSpeed);
  };
  const keys=source.keys.filter(([t])=>t<dip);
  keys.push([dip,a],[lift,b]);
  return Object.assign(read,{keys});
}
// Centre velocity in stage units per source frame, before eye spacing.
export const lookAxes={x:liftAxis(cues.gaze.x,1.9),y:liftAxis(cues.gaze.y,-73.2)};
const look=(t:number)=>glance(t,lookAxes.x(t),lookAxes.y(t));
const flip=path([325.35,603.3],[[325,611],[347,638],[332,638]],
  [[306,638],[293,553],[341,553]],[[369,553],[365.3,589],[365.3,608]]);
// One take advances by one stage. At the loop seam both the lens and
// the seed have travelled this far; neither flies backwards to reset.
export const stage=960;
const merge:XY=[500,644.6];
// Wait for the second crest. Only the long crossing calls for a pan.
export const pan=curve([49,0],[54,122],[56,224],[60,538],[64.6,886],[68.8,stage-3],[74,stage]);
export type Direction={camera:boolean;leap:number};
export function direct({camera:follow,leap}:Direction) {
  const lift=leap*.56;
  // The two actors use the same three beats (throw, fall, return) with
  // different clocks and lanes. Only the top handles move with jump height.
  function chase(right:boolean) {
    const x=right?412:338,y=(right?458:483)-lift,bottom=right?464:407;
    // Transfer the incoming velocity of each eye (including gap and
    // slant) to its first cubic. The two progress clocks run at different
    // rates; the same handle length would not give the same velocity.
    const clock=right?progress.right:progress.left;
    const i=right?1:0, start=43, before=start-.0001;
    const eye=look(start)[i], prev=look(before)[i];
    const step=3*(clock(start)-clock(before));
    const handle:XY=[eye.x+(eye.x-prev.x)/step,eye.y+(eye.y-prev.y)/step];
    const route=path([eye.x,eye.y],
      [handle,[x-31,y],[x,y]],
      [[x+31,y],[bottom-21,718],[bottom,741]],
      [right?[474,752]:[430,764],right?[482,686]:[478,672],merge]);
    return (t:number)=>{
      const u=clock(t),[x,y]=route(u);
      // The opening eyelid becomes the long axis. Preserve the silhouette
      // at lift-off and let both ends trail in the same direction.
      const length=channel(u,[-.2,eye.h-3],[0,eye.h],[.33,right?84:78],[1,45],[1.73,100],[2,39],[2.52,67],[3,61]);
      const width=channel(u,[-.2,eye.w+6],[0,eye.w],[.33,26],[1,35],[1.73,27],[2,45],[2.52,31],[3,38]);
      const angle=channel(u,[0,90+eye.angle],[.32,right?99:96],[.66,right?117:110],[1,180],[1.73,253],[2,276],[2.6,307],[3,315]);
      const bend=channel(u,[0,0],[.36,1.1],[1,0],[1.82,right?3:-3],[2.4,0]);
      return ball(x,y,length,width,angle,bend,channel(u,[0,0],[.35,.93],[3,.87]));
    };
  }
  const left=chase(false),right=chase(true);
  const high=443-lift*.68;
  // Travel through the floor impact and the apex. As the lens overtakes
  // the ball it can move left on screen, but never reverses on the stage.
  const bounce=path(merge,[[525,619],[535,616],[590,616]],
    [[645,616],[794,682],[895,773]],[[996,565-lift*.56],[1066,high],[1110,high]],
    [[1154,high],[stage+215,502-lift*.25],[stage+238,548]],
    [[stage+261,506],[stage+290,468.4],[stage+306.5,468.4]]);
  function vault(t:number):Pair {
    const u=progress.vault(t),[x,y]=bounce(u);
    const length=channel(u,[0,61],[1,57],[1.77,96],[2,34],[2.25,129],[3,52],[3.78,68],[4,37],[4.36,68],[5,46]);
    const width=channel(u,[0,38],[1,51],[1.77,43],[2,66],[2.25,39],[3,48],[4,44],[4.4,34],[5,35]);
    const angle=channel(u,[0,-45],[1,4],[1.77,55],[2,92],[2.39,117],[3,177],[3.8,245],[4,284],[4.5,300],[5,292]);
    const dot=ball(x,y,length,width,angle,0,.87,channel(u,[3.6,0],[3.83,-.23],[4,0]));
    return [dot,dot];
  }
  function world(t:number):Pair {
    if(t>=20 && t<43) return look(t);
    if(t>=43 && t<54) return [left(t),right(t)];
    if(t>=54 && t<74) return vault(t);
    // Reuse the orbit rig, the letter-synchronised landing response and
    // the eyelids. During the flip only the left dot leaves its socket.
    const pair=duetPose(t);
    if(t>=113 && t<122) {
      const [x,y]=flip(progress.hook(t));
      pair[0]={...pair[0],x,y};
    }
    if(t>=74) {
      pair[0].x+=stage;
      if(pair[1]!==pair[0]) pair[1].x+=stage;
    }
    return pair;
  }
  return {
    pose:(t:number,amount=0)=>deformPair(world(t),amount),
    lens:(t:number)=>({x:follow?pan(t):0,y:0,zoom:1}),
  };
}
export type Design=ReturnType<typeof direct>;

import { ball, curve, deformPair, duetPose, glance, type Pair } from './duetMotion';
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
// Keep time, world paths and the lens independent. The look, chase and
// rebound can all be retimed without touching their spatial handles.
export const progress={
  gaze:curve([20,0],[24.4,1],[27.7,2],[30.85,3],[35.9,4],[38,4.17],[40.9,5],[43,6],[44,6.5]),
  left:curve([42,-.19],[43,0],[45,.49],[48.8,1],[51,1.43],[52.7,2],[54,3],[55,3.55]),
  right:curve([42,-.21],[43,0],[44.7,.55],[47,1],[49,1.32],[51.65,2],[54,3],[55,4]),
  vault:curve([53,-.55],[54,0],[55.7,1],[59.85,2],[64.6,3],[68.8,4],[74,5],[75,5.15]),
  hook:curve([113,0],[117,1],[118.7,1.55],[120,2],[122,3],[123,3.25]),
};
const aim=path([370.2,637.5],
  [[384,624],[385,674],[365,674]],[[345,674],[335,617],[313,617]],
  [[291,617],[319,704],[379,704]],[[439,704],[414,609],[453,609]],
  [[492,609],[444,747],[382,747]],[[344,747],[344,717],[328,667]]);
const flip=path([325.35,603.3],[[325,611],[347,638],[332,638]],
  [[306,638],[293,553],[341,553]],[[369,553],[365.3,589],[365.3,608]]);
// One take advances by one stage. At the loop seam both the lens and
// the seed have travelled this far; neither flies backwards to reset.
export const stage=960;
const merge:XY=[500,644.6];
export const cameraKeys={
  x:curve([0,0],[19,1],[28,-14],[37,26],[44,-10],[49,7],[54,122],[56,224],[60,538],[64.6,886],[68.8,stage-3],[74,stage],[106,stage],[117,stage-7],[129,stage]),
  y:curve([0,0],[19,8],[28,5],[36,0],[41,25],[47.9,-49],[53,29],[56,14],[60,38],[64.9,-47],[69,-20],[74,-39],[81,4],[86,0],[106,0],[116,9],[121,-11],[129,0]),
  zoom:curve([0,1],[12,1.12],[22,1.23],[36,1.16],[41,1.03],[48,.96],[55,1.04],[60,.96],[67,1.09],[73,1.04],[84,1],[106,1],[116,1.24],[122,1.15],[131,1]),
};
export type Direction={camera:boolean;leap:number};
export function direct({camera:follow,leap}:Direction) {
  const lift=leap*.56;
  // The two actors use the same three beats (throw, fall, return) with
  // different clocks and lanes. Only the top handles move with jump height.
  function chase(right:boolean) {
    const x=right?402:322,y=(right?458:483)-lift,bottom=right?449:407;
    const route=path(right?[358.4,659.7]:[297.6,674.3],
      [right?[363,552-lift*.5]:[300,569-lift*.5],[x-18,y],[x,y]],
      [[x+18,y],[bottom-23,718],[bottom,741]],
      [right?[460,752]:[430,764],right?[467,686]:[478,672],merge]);
    const clock=right?progress.right:progress.left;
    return (t:number)=>{
      const u=clock(t),[x,y]=route(u);
      // Stretch trails the launch, reverses at impact and resolves to a
      // shared silhouette before switching to a single body.
      const length=channel(u,[0,right?40.1:37.9],[.28,right?88:81],[1,45],[1.73,100],[2,39],[2.52,67],[3,61]);
      const width=channel(u,[0,right?33.7:35.5],[.28,25],[1,35],[1.73,27],[2,45],[2.52,31],[3,38]);
      const angle=channel(u,[0,right?103:95],[.34,104],[1,180],[1.73,253],[2,276],[2.6,307],[3,315]);
      const bend=(right?1:-1)*channel(u,[0,0],[.31,5],[1,0],[1.82,3],[2.4,0]);
      return ball(x,y,length,width,angle,bend,channel(u,[0,0],[.35,.95],[3,.87]));
    };
  }
  const left=chase(false),right=chase(true);
  const high=443-lift*.85;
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
    if(t>=20 && t<43) return glance(t,...aim(progress.gaze(t)));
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
    lens:(t:number)=>follow?{x:cameraKeys.x(t),y:cameraKeys.y(t),zoom:cameraKeys.zoom(t)}:{x:0,y:0,zoom:1},
  };
}
export type Design=ReturnType<typeof direct>;

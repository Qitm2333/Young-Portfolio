import { channel } from './channel';

// Authored in the reference field (720 × 1280, 15 Hz). Time is continuous:
// the same rig is sampled at 60 Hz, at partial frames and at the loop seam.
type Key = [number,number];
export function curve(...keys:Key[]) {
  return Object.assign((t:number)=>channel(t,...keys),{keys});
}
export const period=134;
const rad=Math.PI/180;
export type Ball={x:number;y:number;w:number;h:number;angle:number;bend:number;round:number;taper:number;pinch:number};
export function ball(x:number,y:number,w:number,h=w,angle=0,bend=0,round=0,taper=0,pinch=0):Ball {
  return {x,y,w,h,angle,bend,round,taper,pinch};
}
export type Pair=[Ball,Ball];
const together=(p:Ball):Pair=>[p,p];
const pair=(read:(side:number)=>Ball):Pair=>[read(-1),read(1)];

// Spin the axis, not two cartesian positions. The long axes trail the orbit;
// the small inward curl peaks after the balls first separate.
const spin={
  phase:curve([3,510],[5,360],[7,250],[9,180],[11,113.6],[12,83],[15,25],[18,4],[20,-1]),
  radius:curve([3,0],[5,11],[7,27.5],[8,36],[10,49.3],[10.9,51.15],[12,46.6],[15,32],[16,27.4],[17,16.2],[18,12.5],[20,17.5]),
  size:curve([-2,9.5],[0,16],[1,23.5],[3,39.5],[6,61],[8,61],[9,57.5],[10.2,60],[12,53],[14,39.5],[16,33.5],[18,39],[20,32.5]),
  trail:curve([5,0],[7,15],[9.9,39],[11,28],[12,13],[14,0],[16,0],[18,-10],[20,1]),
  bearing:curve([4,0],[6,-52],[8,-69],[10,-79],[11,-102],[12,-106],[14,-128],[16,-190],[18,-180],[20,-179]),
  bow:curve([6,0],[8,5],[9,8],[10,17],[11,6],[12,3],[14,0]),
};
function unwind(t:number):Pair {
  const phase=spin.phase(t), a=phase*rad, r=spin.radius(t), d=spin.size(t);
  const x=channel(t,[0,365.5],[5,366.5],[10,365],[17,366.3],[18,366.7],[20,370.2]);
  const y=channel(t,[0,640.3],[7,639.3],[18,640.6],[20,637.5]);
  if(!r) return together(ball(x,y,d));
  return pair(s=>ball(x+s*r*Math.cos(a),y+s*r*Math.sin(a),d+spin.trail(t)+s*channel(t,[18,0],[20,1]),d,
    phase+spin.bearing(t),-s*spin.bow(t),channel(t,[7,.65],[9.8,.94],[12,.65],[17,.17]),0,channel(t,[7,0],[9,1],[11,1],[13,0])));
}

// The gaze lands before the lids fully open. The second blink is lower,
// broader and faster than the first. Left and right share an aim, not a scale.
const gaze={
  x:curve([20,370.2],[22.65,374.3],[24,369],[26,323],[27,317],[28.6,315],[29.8,332],[31,379.5],[32,424.8],[34,445],[37.5,450.6],[39,445],[40,422],[41,376],[42,341],[43,328],[44,314]),
  y:curve([20,637.5],[21.5,635.5],[23,643.6],[24.5,673],[26,637.6],[27,622.7],[27.8,620.5],[29,641],[30,688.8],[30.85,703],[32,651.6],[33,628],[35.9,610.1],[37,612],[38,630],[39,681.5],[40,731.5],[40.85,745.5],[42,699.1],[43,667],[44,616.9]),
  gap:curve([20,35],[23,41],[25,52],[26,42.6],[27.5,38],[29,48.5],[31,79.5],[33.5,65],[37,71],[41,65.2],[43,60.8],[44,54.6]),
  slant:curve([20,-.6],[23.6,-4.2],[27,0],[30,8.3],[31,5.4],[32,-7.3],[35,-15.5],[38,-18.3],[41,-2.6],[43,-14.6],[44,-29.2]),
  width:curve([20,33.5],[22,34],[24,40],[25,40.5],[26.5,34],[29,38],[30,55],[31,69],[32,63],[33,61],[37.5,68],[39,71],[41,60],[42,43.4],[43,34.6],[44,26]),
  height:curve([20,32.5],[21.7,31.5],[23,21],[24,11.6],[25,27.8],[26,52],[27.6,55],[29,51],[30,20],[30.98,8.8],[32,57.5],[33,77.5],[35.5,92],[38,83],[39,49],[40,28],[41,21.4],[42,36.1],[43,39],[44,86]),
  lean:curve([20,0],[24,-4],[25,3],[26,-24],[27.6,-17],[29,-18],[30,9],[31,4],[33,3],[37,4],[38,8],[39,-15],[40,-4],[41,5],[42,4],[43,9]),
  lid:curve([22,0],[24,-2],[26,0],[29,0],[30,-3],[31,-4.8],[32,0],[38,0],[40,-5],[41,-6],[42,0]),
};
export function glance(t:number,x=gaze.x(t),y=gaze.y(t)):Pair {
  const size=channel(t,[20,1],[23,1],[25,1.4],[27,0],[31,0],[32,-3],[36,-5],[39,-4],[41,0],[43,-.9]);
  const rise=channel(t,[24,0],[27,3],[29,2],[30,0],[32,0],[35,-1.6],[38,-1.5],[41,0],[43,1.1],[44,5]);
  const skew=channel(t,[25,0],[26,-5],[27,-6],[29,-8],[30,-2],[31,2],[33,0],[41,0],[43,4]);
  return pair(s=>ball(x+s*gaze.gap(t)/2,y+s*gaze.slant(t)/2,
    gaze.width(t)+s*size,gaze.height(t)+s*rise,gaze.lean(t)+s*skew,gaze.lid(t),channel(t,[42,.17],[43,0])));
}

// Two different flight paths. The right dot reaches its apex and strikes
// first. Both bend back into a single travelling mark on the rebound.
const flight=[{
  x:curve([42,310.5],[43,297.6],[44,286.7],[45,300.3],[47,315.8],[49,317],[50,320.6],[51,337.7],[52,368.5],[53,406],[54,426.8]),
  y:curve([42,703.2],[43,674.3],[44,631.5],[45,575.5],[46,536],[47,513],[49,497.8],[50,508],[51,553.4],[52,668],[52.78,738],[53,719],[54,644.6],[55,624.7]),
  length:curve([42,36.1],[43,37.9],[44,81],[45,65],[47,49],[49,47],[50,52],[51,70],[52,107],[52.7,41],[53,63],[54,61]),
  width:curve([42,44],[43,35.5],[45,24],[46.5,32],[51,33],[52,30],[52.75,25],[53,32],[54,38]),
  angle:curve([43,95],[44,127],[46,143],[47,157],[48.7,174],[50,199],[51,225],[52,240],[52.76,304],[53,311],[54,326],[55,347]),
},{
  x:curve([42,371.8],[43,358.4],[44,341.3],[45,355.8],[47,382],[49,408],[51,444],[52,466.5],[53,448],[54,426.8],[55,411.8]),
  y:curve([42,695.1],[43,659.7],[44,602],[45,525],[46,488.6],[47,477],[48,485.4],[49,518],[50,578.7],[51,680],[51.74,745],[52,732],[53,677],[54,644.6],[55,624.7]),
  length:curve([42,35.3],[43,40.1],[44,91],[45,61],[47,47],[48,50],[49,55],[50,69],[51,96],[51.74,38],[52,49],[53,54],[54,61]),
  width:curve([42,42.8],[43,33.7],[45,25],[46.4,34],[50,33],[51.75,25],[53,33],[54,38]),
  angle:curve([43,103],[44,116],[45,135],[46,152],[47,177],[48,202],[50,230],[51,237],[52,303],[53,312],[54,326],[55,347]),
}];
function fly(t:number):Pair {
  return pair(s=>{
    const p=flight[s<0?0:1];
    return ball(p.x(t),p.y(t),p.length(t),p.width(t),p.angle(t),
      s*channel(t,[43,0],[44,2],[46,0],[50,0],[51.5,1.5],[53,0]),channel(t,[43,0],[44,.97],[53,.97],[54,.87]));
  });
}

// The single body compresses twice: first against an implied floor, then
// against the rising stem of the k. Its leading end is heavier on contact.
const vault={
  x:curve([53,448],[54,426.8],[55,411.8],[56,391.7],[58,354],[59,340.4],[60,310.4],[61.7,291],[63,260.7],[64,229.5],[65.5,205.5],[67,214.6],[68,237.5],[69,247],[70,260],[71,276.8],[73,298.4],[74,306.5],[76,322]),
  y:curve([53,692],[54,644.6],[55,624.7],[55.6,621],[57,638],[58,672],[59,734],[59.68,771],[60,757.1],[61,636.2],[62,528.2],[63,473],[64.3,457],[65,461.5],[66,466.7],[67,491],[68,540],[68.86,552],[70,526],[71,494],[72,479],[74,468.4]),
  length:curve([54,61],[55,59],[56,61],[58,76],[59,94],[60,39.6],[61,136],[62,94],[63,61],[64,52],[66,54],[68,68],[69,41],[70,66],[71,54],[73.45,44.7],[74,46]),
  width:curve([54,38],[55,48],[56,52],[59,47],[60,57.5],[61,40],[62,47],[63,48],[66,44],[68,39],[69,39],[70,34.5],[71,35],[74,35]),
  angle:curve([53,-49],[54,-34],[56,12],[58,48],[59,59],[60,93],[61,110],[62,119],[63,138],[64,182],[66,216],[68,244],[69,300],[71,293],[74,292]),
  taper:curve([67,0],[68,-.28],[69,0]),
};
function spring(t:number):Pair {
  return together(ball(vault.x(t),vault.y(t),vault.length(t),vault.width(t),vault.angle(t),0,.87,vault.taper(t)));
}

// A common squash / stretch response, with different strike times. The
// planted edge moves with the letter until it lets go.
const land={
  strikes:[79.35,80.7],
  compression:curve([-1.32,0],[0,1],[.85,.99],[2.36,-.48],[4.55,0]),
  leftY:curve([74,468.4],[75,484],[76,510],[77,559.3],[78,612.6],[79.7,619],[81,611],[82.5,599.4],[84.4,603.3]),
  rightY:curve([74,468.4],[75,464],[76,469.7],[77,490],[78,530],[79,596.7],[80,615.6],[81.4,618.5],[82,617],[83,605.8],[84,599.6],[86,603.3]),
};
function settle(t:number):Pair {
  return pair(s=>{
    const right=s>0, strike=land.strikes[right?1:0], push=land.compression(t-strike);
    const x=right?channel(t,[73,298.4],[74,306.5],[76,329],[78,354.5],[79,363],[80,365.35]):channel(t,[73,298.4],[74,306.5],[76,318],[78.5,325.35]);
    const y=(right?land.rightY:land.leftY)(t);
    const end=right?80:78;
    const long=channel(t,[74,46],[75,36],[76,38],[end-1,44],[end,33.3]);
    const thin=channel(t,[74,35],[76,33],[end-1,30],[end,33.3]);
    const angle=channel(t,[74,112],[76,right?58:82],[end-1,85],[end,90]);
    return ball(x,y,long-8*push,thin+6.5*push,angle,0,channel(t,[74,.87],[76,.2]));
  });
}

// One eyelid closes to a shallow arc. The other dot dips, hooks around
// the stationary eye, then the two contract together into the opening seed.
const coda={
  wink:curve([105,0],[106,.035],[107,.22],[108,1],[109,.99],[110,.4],[111,.13],[113,0]),
  x:curve([113,325.35],[115,325.7],[117,335.3],[118.5,324],[120,344.8],[121,362],[122,365.3]),
  y:curve([113,603.3],[114,606.3],[115,617],[116,632.3],[117,635],[118,620],[119,583],[120,563],[121,580],[122,608],[125,626.6],[127,638.1],[129,640.1],[132,639.45],[134,640.3]),
  reach:curve([113,33.3],[117,41.8],[118,51],[119,66],[120,37.7],[121,35],[122,42]),
  thickness:curve([113,33.3],[117,24.8],[118,34],[119,30],[120,34],[122,42]),
  angle:curve([117,0],[118,62],[119,105],[120,185],[121,242],[122,270]),
  bend:curve([117,0],[118,-9],[119,-8],[120,0]),
  size:curve([122,42],[123,54.4],[125,67.8],[126,63.3],[127,41],[128,22],[129,12.5],[130.5,8.3],[132,9.5],[134,16],[135,23.5]),
};
function finish(t:number):Pair {
  if(t>=122) return together(ball(channel(t,[122,365.3],[125,366.7],[134,365.5]),
    coda.y(t),coda.size(t)));
  const wink=coda.wink(t);
  const right=ball(365.35-channel(t,[121,0],[122,.05]),603.3+16.1*wink+channel(t,[108,0],[109,1],[110,0],[121,0],[122,4.7],[123,11]),
    33.3+6*wink+channel(t,[120,0],[122,8.7]),33.3-30.4*wink+channel(t,[120,0],[122,8.7]),0,-2.4*wink);
  const left=ball(coda.x(t),coda.y(t),coda.reach(t),coda.thickness(t),coda.angle(t),coda.bend(t),.62);
  return [left,right];
}
export const cues={spin,gaze,flight,vault,land,coda};
export function duetPose(t:number,amount=0):Pair {
  const pose=t<20?unwind(t):t<43?glance(t):t<54?fly(t):t<74?spring(t):t<86?settle(t):finish(t);
  return deformPair(pose,amount);
}
export function deformPair([a,b]:Pair,amount:number):Pair {
  if(!amount) return [a,b];
  // Vary eccentricity, not position, phase or nominal area.
  const deform=(p:Ball)=>{
    if(amount===-100) return ball(p.x,p.y,Math.sqrt(p.w*p.h));
    const scale=Math.pow(p.w/p.h,amount*(amount<0 ? .005 : .0015));
    return {...p,w:p.w*scale,h:p.h/scale,bend:p.bend*(1+amount*.01),taper:p.taper*(1+amount*.01)};
  };
  const first=deform(a);
  return [first,a===b?first:deform(b)];
}

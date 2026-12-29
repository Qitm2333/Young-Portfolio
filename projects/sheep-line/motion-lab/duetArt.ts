import { stage, type Design } from './duetDesign';
import type { Ink } from '../playground/lineFlow';
import { curve, duetPose, type Ball } from './duetMotion';

// A single closed contour. Stretch adds straight waist, not scaled end caps.
// Carry both derivatives through the bend so adjacent handles stay tangent.
export function outline({w,h,bend,round,taper,pinch}:Ball) {
  const a=w/2,b=h/2,waist=Math.max(0,a-b)*round;
  const k=4/3*Math.tan(Math.PI/24),unit=Math.tanh(3);
  const node=(i:number)=>{
    const u=i*Math.PI/6,c=Math.cos(u),s=Math.sin(u),q=Math.tanh(3*c);
    const x=(a-waist)*c+waist*q/unit, dx=-s*(a-waist+3*waist*(1-q*q)/unit);
    const r=x/a, dr=dx/a;
    // An inward dimple on the two rotating beans, not an ellipse skew.
    const lip=.38+.24*s*Math.sign(bend);
    const arch=(r*r-.26)*(1-pinch)-pinch*(s**22*lip-.095);
    const slope=2*r*dr*(1-pinch)-pinch*c*s**21*(22*lip+.24*s*Math.sign(bend));
    const y=b*s*(1+taper*r)+bend*arch;
    const dy=b*(c*(1+taper*r)+s*taper*dr)+bend*slope;
    const handle=1-.95*pinch*s**16*lip;
    return (v:number)=>`${x+v*dx*handle} ${y+v*dy*handle}`;
  };
  const points=Array.from({length:12},(_,i)=>node(i));
  let d=`M${points[0](0)}`;
  points.forEach((p,i)=>{
    const next=points[(i+1)%12];
    d+=` C${p(k)} ${next(-k)} ${next(0)}`;
  });
  return d+' Z';
}

// In A the four letters enter separately. K's ascender pushes up against the
// merged dot; i and d absorb the two landings a beat apart.
export const typeCues={
  k:curve([58,770],[59,691],[60,612],[62,454.6],[63,374.5],[64,308],[65,258.5],[66,247],[67,226],[68,214.6],[69.4,212]),
  i:curve([60,800],[61,712],[62,618],[63,499.5],[64,417],[65,361],[66,347],[67,324],[68,311.5],[69.5,308.8]),
  d:curve([62,742],[63,600],[64,483],[65,413],[66,397],[67,370],[68,355],[70,348.8]),
  z:curve([63,742],[64,632],[65,528],[66,506],[67,471],[68,450.5],[69,443],[71,439.3]),
  stem:curve([58,104],[60,84],[62,66],[65,78],[66,82],[67,98],[68.7,126],[71,111],[75,101],[79,106]),
  bend:curve([62,0],[66,2],[68.5,5],[71,1.5],[76,0]),
  pressI:curve([77,0],[78,.73],[79.6,1],[81,.8],[83,0]),
  pressD:curve([79,0],[80,1],[82,1],[84,0]),
  exit:curve([105,0],[106,.05],[107,1],[108,3]),
};
type Letter='k'|'i'|'d'|'z';
// B uses the settled lockup, not A's four separate screen-space entrances.
export const letterX=(id:Letter)=>stage+typeCues[id](90);
function type(t:number,camera:string,rightEdge?:number):Ink[] {
  if(t>=108 || (rightEdge===undefined?t<=58:rightEdge<letterX('k'))) return [];
  const c=typeCues,e=c.exit(t),ink:Ink[]=[];
  function glyph(id:Letter,path:string,centre:number) {
    const x=rightEdge===undefined?c[id](t):letterX(id);
    if(rightEdge===undefined && x>=720) return;
    ink.push({id,d:path,transform:`${camera} translate(${x+centre} 693) scale(${1-.075*e} ${1-.043*e}) translate(${-centre} 0)`});
  }
  const h=c.stem(t),lean=c.bend(t),rise=Math.max(0,h-66);
  glyph('k',`M0 0 Q0 ${-66-rise*.5} ${lean} ${-h} L${33.2+lean} ${-h+lean*.07}
    Q33.2 ${-54-rise*.5} 33.2 -36 L53 -66 L90.7 -66 L65 -33 L90.7 0 L53 0 L33.2 -25 L33.2 0 Z`,45.4);
  const press=c.pressI(t),top=-66+8*press,puff=press*3.5;
  glyph('i',`M0 0 Q${-puff} -31 0 ${top} L33.3 ${top} Q${33.3+puff} -31 33.3 0 Z`,16.6);
  const squash=c.pressD(t),left=-2*squash,y=-66+6*squash;
  glyph('d',`M50 -106 L83.4 -106 L83.4 0 L50 0 L50 -6.4
    C31 9 0 -1 ${left} -33 C${left} ${y+7} 28 ${y-9} 50 ${y+7.5} Z
    M50 -33 C50 -38 46 -41.8 41 -41.8 C36 -41.8 32.2 -38 32.2 -33 C32.2 -28 36 -24.2 41 -24.2 C46 -24.2 50 -28 50 -33 Z`,41.7);
  glyph('z','M3.3 -68.6 L75.8 -68.6 L51.3 -29 L72.8 -29 L72.8 0 L0 0 L24 -39.5 L3.3 -39.5 Z',38);
  return ink;
}

// Source coordinates are preserved for every take. Only the inspection
// window changes, never a moving auto-fit to the bounding box.
export type Framing=[x:number,y:number,span:number];
export const field:Framing=[360,606,720];
// Equivalent pan/zoom in the inspection SVG, so a whole trajectory can
// ride the current camera instead of baking a different lens into each point.
export function projection([x,y,span]:Framing,{x:dx,y:dy,zoom}:ReturnType<Design['lens']>) {
  const k=268/span;
  return {zoom,x:(134+(360-x)*k)*(1-zoom)-dx*zoom*k,y:(134+(606-y)*k)*(1-zoom)-dy*zoom*k};
}
export function duetDrawing(t:number,amount=0,[x,y,span]:Framing=field,design?:Design):Ink[] {
  let camera=`translate(134 134) scale(${268/span}) translate(${-x} ${-y})`;
  const lens=design?.lens(t);
  if(lens) {
    camera+=` translate(360 606) scale(${lens.zoom}) translate(${-360-lens.x} ${-606-lens.y})`;
  }
  // Keep the lockup offstage until just before the lens reaches it.
  const rightEdge=lens && 360+lens.x+(x+span/2-360)/lens.zoom+10;
  const ink=type(t,camera,rightEdge);
  const [left,right]=(design?.pose??duetPose)(t,amount);
  const mark=(id:string,p:Ball)=>ink.push({id,d:outline(p),
    transform:`${camera} translate(${p.x} ${p.y}) rotate(${p.angle})`});
  if(left===right) mark('core',left);
  else {mark('left',left);mark('right',right);}
  return ink;
}

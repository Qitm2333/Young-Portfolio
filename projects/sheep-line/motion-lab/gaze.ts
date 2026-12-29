import { drawEye, eyes } from '../playground/blink';
import { drawPart, type XY } from '../playground/idleShape';
import type { Ink } from '../playground/lineFlow';
import { channel } from './channel';
import type { BreakdownStudy, Take, TimingTrack } from './studies';

// Compose in a 180-unit tile with a 162-unit disc. Times here are exposure
// numbers in the 24 Hz cut. Never quantize the 60 Hz clock to an exposure.
const scale=60/24, duration=216*scale;
const space=`scale(${268/162}) translate(-9 -9)`;
type Key=[number,number];
type Arc=[number,number,number,number,number,number,number,number];
type Foot=[number,number,number,number]; // heel x/y, length, angle
function curve<T extends number[]>(...keys:[number,T][]) {
  keys.sort(([a],[b])=>a-b);
  const axes=keys[0][1].map((_,i)=>keys.map(([at,v]):Key=>[at,v[i]]));
  return (t:number)=>axes.map(k=>channel(t,...k)) as T;
}
const restL:Arc=[56,58,66,46,81,44,90,57];
const restR:Arc=[129,63,117,47,101,51,93,66];
const restFoot:Foot=[60,131,30,6];
const leftL:Arc=[14,41,25,36,37,44,45,55];
const leftR:Arc=[89,57,77,69,65,67,53,62];
const leftFoot:Foot=[43,145,31,-22];
const rightL:Arc=[77,72,87,71,97,63,100,52];
const rightR:Arc=[139,34,127,29,111,34,111,47];
const rightFoot:Foot=[113,137,22,-26];
const highL:Arc=[63,34,75,20,90,20,98,32];
const highR:Arc=[136,46,130,25,111,26,103,45];

// A glance to the left and back is repeated 72 exposures later. The
// approach from neutral and the final nod have their own choreography.
function twice<T>(...keys:[number,T][]):[number,T][] {
  return [...keys,...keys.map(([f,v]):[number,T]=>[f+72,v])];
}
const blueL=curve<Arc>([10,restL],[14,[36,65,44,52,60,49,70,59]],
  [18,[18,50,31,45,45,49,52,58]],
  [84,rightL],[88,[55,78,67,79,75,64,88,66]],[90,[44,68,53,62,68,61,78,71]],
  [20,[18,43,29,44,37,58,48,63]],[92,[36,56,49,58,54,69,66,73]],
  ...twice<Arc>([22,[15,47,23,58,34,66,46,63]],
    [24,[13,57,22,64,36,63,47,52]],[27,[15,46,24,43,35,30,46,37]],[30,[14,43,23,36,35,39,46,50]],[40,leftL],[48,leftL],
    [52,[33,83,43,81,54,66,65,68]],[54,[46,94,60,96,70,91,79,81]],[58,[63,61,74,61,84,72,94,74]],
    [60,[69,56,79,47,91,49,99,57]],[66,[75,71,84,62,92,52,99,45]],[72,[77,72,87,68,96,61,100,49]],[81,rightL]),
  [156,rightL],[162,[61,76,70,79,80,82,90,79]],[164,[60,72,69,76,79,80,89,81]],[168,[61,65,71,70,79,73,90,74]],[170,[61,43,70,35,86,36,92,46]],[174,highL],[179,highL],[188,restL]);
const blueR=curve<Arc>([10,restR],[14,[112,71,101,71,89,65,78,62]],
  [18,[96,63,84,71,73,73,59,64]],
  [84,rightR],[88,[135,75,119,76,107,62,96,66]],[90,[123,71,108,84,99,81,87,76]],
  [20,[92,53,77,56,75,67,55,67]],[92,[111,62,97,65,96,77,75,77]],
  ...twice<Arc>(
    [22,[91,55,76,45,64,51,55,64]],[24,[89,64,78,53,66,45,56,48]],[30,[87,65,73,72,65,63,55,53]],[40,leftR],[48,leftR],
    [52,[104,93,91,90,86,75,73,71]],[54,[119,90,109,80,98,73,87,75]],[56,[129,65,118,58,104,62,97,74]],[58,[131,49,119,54,117,66,103,71]],
    [60,[139,45,130,58,122,62,109,60]],[66,[140,47,128,47,119,37,110,40]],[72,rightR],[81,rightR]),
  [156,rightR],[162,[135,79,120,70,102,75,100,85]],[165,[133,84,121,85,111,86,99,84]],
  [168,[134,78,121,76,108,72,100,76]],[170,[134,54,125,43,110,42,101,50]],[174,highR],[179,highR],[188,restR]);
const blueFoot=curve<Foot>([10,restFoot],[14,[54,145,30,-8]],
  [84,rightFoot],[88,[94,153,31,-29]],[90,[80,156,31,-19]],
  [20,[44,145,31,-20]],[92,[66,156,31,-19]],[94,[49,148,31,-21]],
  ...twice<Foot>([24,leftFoot],[40,leftFoot],[48,leftFoot],[52,[63,156,30,-21]],[54,[80,158,30,-21]],
    [57,[102,151,24,-25]],[62,[111,137,23,-26]],[81,rightFoot]),
  [156,rightFoot],[162,[87,148,21,-13]],[168,[80,142,23,-5]],[170,[76,123,26,-2]],[173,[73,117,27,0]],[180,[70,117,28,3]],[188,restFoot]);
function ordered(...keys:Key[]) {return keys.sort(([a],[b])=>a-b);}
const blueX=ordered([10,90],[15,65],[84,117],[88,95],[92,70],[94,54],
  [20,53],...twice([24,50],[40,47],[48,47],[54,84],[59,107],[67,116],[81,117]),[156,117],[162,96],[168,94],[177,96],[189,90]);
const blueY=ordered([10,75],[15,82],[84,74],[88,99],[92,94],[94,86],
  [20,84],...twice([24,84],[48,84],[54,105],[60,80],[66,75],[81,74]),[156,74],[163,102],[168,93],[170,65],[178,54],[182,57],[188,75]);
const blueTilt=ordered([10,9],[84,-20],[88,1],...twice([20,11],[52,11],[54,0],[59,-16],[81,-20]),[156,-20],[162,5],[165,11],[188,9]);
const blueBlink=ordered(...twice([49,0],[52,100],[54,100],[57,0]),[86,0],[88,100],[90,100],[92,0],
  [159,0],[162,100],[172,100],[174.5,0]);
const rebound:Key[]=twice([17,0],[23,1],[28,0],[55,0],[60,-1],[65,0]);

// Yellow turns the upper face round a nearly stationary heel. The long
// second hold and the small half-blink are not part of a metronomic loop.
const lean:Key[]=[[4,0],[6,-.2],[8,.67],[14,1],[201,1],[204,.38],[212,0]];
const glance:Key[]=[[42,0],[44,.76],[50,1],[67,1],[70,.19],[74,0],
  [90,0],[92,.76],[98,1],[131,1],[134,.19],[138,0],
  [154,0],[156,.76],[162,1],[179,1],[182,.19],[186,0]];
const goldBlink:Key[]=[[4,0],[6,100],[8,0],[28,0],[30,65],[32,0],[202,0],[204,100],[208,0]];
const goldL=curve<Arc>([-.2,[53,66,62,58,77,56,87,64]],[0,restL],[1,[62,39,75,25,92,23,95,37]]);
const goldR=curve<Arc>([-.2,[132,71,123,56,102,56,93,70]],[0,restR],[1,[130,67,121,47,104,43,89,60]]);
const goldFoot=curve<Foot>([-.2,[59,137,30,-2]],[0,restFoot],[.66,[52,119,30,19]],[1,[49,110,30,26]]);
function blend<T extends number[]>(a:T,b:NoInfer<T>,k:number):T {return a.map((v,i)=>v+(b[i]-v)*k) as T;}
function yellowFoot(t:number) {
  const a=channel(t,...lean),g=channel(t,...glance);
  const foot=blend(goldFoot(a),[52,110,30,22],g);
  // The return folds toward the nose before the head is upright again.
  const fold=channel(t,[201,0],[204,1],[208,0]);
  foot[0]+=4*fold;foot[1]-=6*fold;foot[3]-=6*fold;
  return foot;
}
function yellowBrow(t:number) {
  return blend(goldL(channel(t,...lean)),[54,51,65,40,79,37,87,47],channel(t,...glance));
}
function blueBrows(t:number,amount:number) {
  const l=blueL(t),r=blueR(t),roll=channel(t,...rebound)*amount/100;
  // Opposed outer corners; keep the bridge root and both eyes in place.
  for(let i=1;i<8;i+=2) {l[i]+=roll*(7-i)*1.75;r[i]-=roll*(7-i)*1.75;}
  return {l,r};
}
function face(l:Arc,r:Arc,[x,y,len,degrees]:Foot,cx:number,cy:number,angle:number,eyeAngle:number,lid:number,width:number,height:number):Ink[] {
  const arch=(a:Arc)=>[{at:[a[0],a[1]] as XY,outgoing:[a[2],a[3]] as XY},
    {at:[a[6],a[7]] as XY,incoming:[a[4],a[5]] as XY}];
  const rad=angle*Math.PI/180;
  const brow=drawPart('brow',arch(l),space,undefined,6.4);
  const main=drawPart('main',[...arch(r),{at:[x,y]}],space,undefined,6.4);
  // Rounded inside heel and flat cut at the free end. No detached nose cap.
  const tip={id:'tip',transform:`${space} translate(${x} ${y}) rotate(${degrees})`,
    d:`M0 -3.1 L${len} -4.4 L${len} 4.4 L0 3.1 Q-5.8 0 0 -3.1 Z`};
  const dots=eyes.map((id,i)=>{
    const d=(i?1:-1)*15.9;
    const px=cx+d*Math.cos(rad),py=cy+d*Math.sin(rad);
    const sx=(width+(13.8-width)*lid/100)/20.8,sy=(height+(14.4-height)*lid/100)/20.8;
    // The authored centres already include the drop of a closing lid.
    const local=`${space} translate(${px} ${py}) rotate(${eyeAngle+(angle-eyeAngle)*lid/100}) scale(${sx} ${sy})`;
    const eye=drawEye(id,lid,0,'');
    return {...eye,transform:local};
  });
  return [brow,main,tip,...dots];
}
function blue(t:number,amount:number) {
  const {l,r}=blueBrows(t,amount);
  const angle=channel(t,...blueTilt);
  // The long axes of the two ovals counter-rotate against the line of sight.
  const side=channel(t,[10,0],[20,1],[156,1],[162,0]);
  const eyeAngle=9-side*(1.15*angle+19);
  return face(l,r,blueFoot(t),channel(t,...blueX),channel(t,...blueY),angle,eyeAngle,channel(t,...blueBlink),
    13.5-Math.abs(angle)*.055,14+Math.max(0,-angle)*.12);
}
function yellow(t:number,amount:number) {
  const a=channel(t,...lean),g=channel(t,...glance),look=g*(1+amount*.0035),lid=channel(t,...goldBlink);
  const l=yellowBrow(t);
  const r=blend(goldR(a),[135,47,126,31,112,31,99,46],g);
  const foot=yellowFoot(t);
  const cx=90-27*Math.max(0,-a)-2*a+8*look,cy=75-18*a+2*look+lid*.036-channel(t,[201,0],[204,9],[212,0]);
  return face(l,r,foot,cx,cy,9+21*a-25*look,9+22*a-28*look,lid,13.5+1.4*a-1.2*g,14+2*a+g);
}

type Beat=[number,string,string];
export function gazeStudy(zh:boolean):BreakdownStudy {
  const label=(cn:string,en:string)=>zh?cn:en;
  function take(id:'blue'|'yellow',title:string,beats:Beat[]):Take {
    const isBlue=id==='blue',render=isBlue?blue:yellow;
    const draw=(f:number,amount=0)=>render(f/scale,amount);
    function track(title:string,keys:Key[],adjust=0):TimingTrack {
      return {title,frames:keys.map(([at])=>at*scale),range:[0,duration],
        value:(f,amount=0)=>channel(f/scale,...keys)*(1+amount*adjust)};
    }
    function result(title:string,fn:(t:number,amount:number)=>number):TimingTrack {
      return {title,computed:true,frames:[],range:[0,duration],value:(f,amount=0)=>fn(f/scale,amount)};
    }
    const foot=(t:number)=>isBlue?blueFoot(t):yellowFoot(t);
    const nose=[result(label('鼻尖横移','Heel X'),t=>foot(t)[0]),result(label('鼻尖升降','Heel Y'),t=>-foot(t)[1]),
      result(label('鼻尖转角','Tip angle'),t=>foot(t)[3])];
    const lids=track(label('闭眼','Closure'),isBlue?blueBlink:goldBlink);
    const gaze=isBlue?[track(label('视线横移','Gaze X'),blueX),track(label('视线纵移','Gaze Y'),blueY),track(label('双眼倾角','Eye axis'),blueTilt)]:
      [track(label('侧倾','Lean'),lean),track(label('视线偏转','Gaze shift'),glance,.0035)];
    const brows=isBlue?[track(label('眉梢回摆','Brow recoil'),rebound,.01)]:[gaze[0],track(label('眉弓换向','Brow turn'),glance)];
    const eyeTracks=[...gaze,lids];
    const browHeight=result(label('眉梢高度','Brow height'),(t,a)=>-(isBlue?blueBrows(t,a).l:yellowBrow(t))[1]);
    return {id,title,group:'loop',duration,draw,poses:beats.map(([t,cn,en])=>({frame:t*scale,title:label(cn,en)})),
      variation:{label:isBlue?label('眉梢回摆','Brow recoil'):label('视线偏转','Gaze shift'),draw},
      timing:[...eyeTracks,brows.at(-1)!,browHeight,nose[1]],partTiming:{
        'eye-left':{title:label('左眼','Left eye'),tracks:eyeTracks},'eye-right':{title:label('右眼','Right eye'),tracks:eyeTracks},
        brow:{title:label('左眉','Left brow'),tracks:[...brows,browHeight]},
        main:{title:label('右眉与鼻梁','Brow & bridge'),tracks:[...brows,...nose]},tip:{title:label('鼻尖','Nose tip'),tracks:nose},
      }};
  }
  const rest:Beat=[0,'常规','Rest'],end:Beat=[216,'回环','Loop'];
  return {id:'gaze',isolate:{id:'eye-left',also:['eye-right'],label:label('只看双眼','Eyes only')},title:label('侧目与探看','Glance & tilt'),clips:[
    take('blue',label('蓝 · 左右侧目','Blue · Side to side'),[rest,[24,'翻眉','Flip'],[40,'左看','Left'],[54,'沉下','Dip'],[76,'右看','Right'],[89,'闭眼','Blink'],[112,'再左看','Left'],[148,'再右看','Right'],[165,'下压','Press'],[178,'抬头','Lift'],end]),
    take('yellow',label('黄 · 歪头探看','Yellow · Peeking'),[rest,[6,'预备','Dip'],[16,'歪头','Tilt'],[30,'眯眼','Squint'],[50,'探看','Peek'],[74,'收回','Back'],[98,'长看','Hold'],[138,'收回','Back'],[162,'再看','Peek'],[186,'收回','Back'],[204,'眨眼','Blink'],end]),
  ]};
}

import { cameraKeys, direct, progress, stage, type Direction } from './duetDesign';
import { PREVIEW_FPS } from '../playground/animation';
import type { BreakdownStudy, Take, TimingTrack } from './studies';
import { duetDrawing, field, type Framing, letterX, projection, typeCues } from './duetArt';
import { cues, duetPose, period, type curve } from './duetMotion';

const ratio=PREVIEW_FPS/15;
type Beat=[number,string,string];
type Cut=[string,string,string,Framing,Beat[]];
// Cuts are inspection windows on one performance, not new looping states.
const cuts:Cut[]=[
  ['full','完整演绎','Full take',field,[[0,'种子','Seed'],[10,'旋开','Spin'],[27,'左望','Left'],[36,'瞪大','Wide'],[48,'错峰','Apex'],[61,'弹起','Leap'],[69,'借力','Push'],[80,'落位','Land'],[109,'眨眼','Wink'],[120,'翻身','Flip'],[period,'回环','Loop']]],
  ['spin','旋开 · 相碰','Spin & touch',[366,640,350],[[0,'种子','Seed'],[5,'分开','Split'],[8,'甩出','Cast'],[10,'卷弯','Curl'],[13,'回旋','Turn'],[16,'靠近','Approach'],[18,'碰挤','Squash'],[20,'睁开','Open']]],
  ['gaze','左望 · 瞪大','Look & widen',[390,660,415],[[20,'平视','Rest'],[24,'眯起','Narrow'],[27,'左望','Left'],[31,'合眼','Close'],[36,'瞪大','Wide'],[39,'下压','Dip'],[41,'蓄力','Load'],[43,'抬起','Lift']]],
  ['flight','错峰 · 追赶','Chase',[378,615,522],[[43,'抬起','Lift'],[44,'拉长','Stretch'],[47,'右峰','Right high'],[49,'左峰','Left high'],[51,'落下','Drop'],[52,'折返','Reverse'],[53,'追上','Catch'],[54,'合球','Merge']]],
  ['vault','落地 · 借力','Vault',[360,606,720],[[54,'合球','Merge'],[56,'悬停','Hang'],[60,'落地','Impact'],[61,'弹起','Rebound'],[64,'转向','Turn'],[68,'触碰','Touch'],[69,'借力','Push'],[74,'抛出','Toss']]],
  ['land','分落 · 回弹','Land & settle',[360,578,480],[[74,'抛出','Toss'],[76,'分落','Split'],[78,'左落','Left down'],[80,'右落','Right down'],[82,'左弹','Left up'],[84,'右弹','Right up'],[86,'落稳','Settle']]],
  ['wink','眨眼 · 归一','Wink & fold',[360,622,362],[[105,'静止','Still'],[108,'眨眼','Wink'],[113,'睁眼','Open'],[117,'下蹲','Dip'],[119,'绕上','Hook'],[121,'相碰','Touch'],[125,'鼓起','Inflate'],[131,'收小','Shrink'],[period,'回环','Loop']]],
];

const wide:Record<string,Framing>={spin:[366,640,394],gaze:[390,650,445],flight:[378,597,680],vault:[360,587,800]};
// Fixed inspection windows with the lens disabled. Leave the whole run
// in view, including the waiting word, instead of tracking the actors.
const overview:Record<string,Framing>={...wide,full:[360+stage/2,606,stage+470],
  flight:[398,604,688],vault:[stage/2+480,592,stage+190],land:[stage+360,578,480],wink:[stage+360,622,362]};
export function duetStudy(zh:boolean,direction?:Direction):BreakdownStudy {
  const design=direction&&direct(direction),world=design?.pose??duetPose;
  const l=(cn:string,en:string)=>zh?cn:en;
  function take([id,cn,en,camera,beats]:Cut):Take {
    const start=beats[0][0],end=beats.at(-1)![0],duration=(end-start)*ratio;
    const time=(f:number)=>start+f/ratio;
    const local=(t:number)=>Number(((t-start)*ratio).toFixed(5));
    const framing=direction?(direction.camera?wide:overview)[id]??camera:camera;
    const project=design && direction?.camera?(f:number)=>projection(framing,design.lens(time(f))):undefined;
    const draw=(f:number,amount=0)=>duetDrawing(time(f),amount,framing,design);
    const result=(title:string,value:TimingTrack['value'],part?:string):TimingTrack=>
      ({title,frames:[],range:[0,duration],computed:true,value,part});
    function key(title:string,c:ReturnType<typeof curve>,part?:string,offset=0,invert=false):TimingTrack {
      const frames=c.keys.map(([t])=>local(t+offset)).filter(f=>f>=0&&f<=duration);
      const range:[number,number]=[Math.max(0,local(c.keys[0][0]+offset)),Math.min(duration,local(c.keys.at(-1)![0]+offset))];
      return {title,frames,range,part,value:f=>(invert?-1:1)*c(time(f)-offset)};
    }
    const spacing=result(l('双点间距','Separation'),f=>{
      const [a,b]=world(time(f));return Math.hypot(a.x-b.x,a.y-b.y);
    });
    const lens=direction?.camera?[
      key(l('镜头横移','Camera X'),cameraKeys.x),
      key(l('镜头高度','Camera Y'),cameraKeys.y,undefined,0,true),
      key(l('镜头推拉','Zoom'),cameraKeys.zoom),
    ]:[];
    const chase=design && (id==='full'||id==='flight')?[progress.left,progress.right].map((p,i)=>{
      const track=key(i?l('右点进度','Right path'):l('左点进度','Left path'),p,i?'right':'left');
      // Do not display the neighbouring tangent handles in the full take.
      track.frames=track.frames.filter(f=>f>=local(43)&&f<=local(54));
      track.range=[local(43),local(54)];
      return track;
    }):[];
    const parts:NonNullable<Take['partTiming']>={};
    const {spin,gaze,flight,vault,land,coda}=cues;
    const heights:TimingTrack[]=[], shapes:TimingTrack[]=[];
    for(const [i,part] of ['left','right'].entries()) {
      const name=i?l('右','Right'):l('左','Left');
      const pose=(f:number,a?:number)=>world(time(f),a)[i];
      const x=result(l('横向位置','Position X'),f=>pose(f).x);
      const y=result(l(`${name}点高度`,`${name} Y`),f=>-pose(f).y,part);
      const stretch=result(l(`${name}点拉伸`,`${name} stretch`),(f,a)=>{
        const {w,h}=pose(f,a);return Math.max(w/h,h/w);
      },part);
      const curl=result(l('弯曲','Bend'),(f,a)=>pose(f,a).bend);
      heights.push(y); shapes.push(stretch);
      const tracks=[x,y,stretch,spacing];
      if(design && id==='flight') {
        tracks.unshift(chase[i]);
        tracks.push(result(l('转角','Angle'),f=>pose(f).angle+(f===duration?360:0)),curl);
      } else if(id==='flight') {
        const p=flight[i];
        tracks.splice(0,2,key(x.title,p.x),key(y.title,p.y,part,0,true));
        tracks.push(key(l('轴长','Length'),p.length),key(l('转角','Angle'),p.angle),curl);
      } else if(id==='land') {
        tracks[1]=key(y.title,i?land.rightY:land.leftY,part,0,true);
        tracks.push(key(l('受压','Squash'),land.compression,part,land.strikes[i]));
      } else if(id==='wink') {
        if(i) tracks.push(key(l('眨眼','Wink'),coda.wink,part));
        else tracks.push(key(l('翻转','Flip'),coda.angle,part),curl);
      } else tracks.push(curl);
      if(design && id==='gaze') tracks.unshift(key(l('视线进度','Gaze path'),progress.gaze));
      if(design && id==='wink' && !i) tracks.unshift(key(l('翻跃进度','Flip path'),progress.hook));
      if(design && id==='full') tracks.unshift(chase[i]);
      tracks.push(...lens);
      parts[part]={title:l(`${name}点`,`${name} dot`),tracks,also:['core']};
    }
    // A merged dot belongs to both tracks. Follow their midpoint through
    // separation, rather than silently picking one trajectory at the split.
    function centre(f:number,axis:'x'|'y') {
      const [a,b]=world(time(f));
      return (a[axis]+b[axis])/2;
    }
    const centres=[result(l('中心横移','Centre X'),f=>centre(f,'x')),
      result(l('中心高度','Centre Y'),f=>-centre(f,'y'))];
    let merged=[...centres,spacing,...shapes];
    const letters:TimingTrack[]=[];
    for(const glyph of ['k','i','d','z'] as const) {
      const tracks=[key(l('退场','Exit'),typeCues.exit,glyph)];
      if(!design) tracks.unshift(key(`${glyph} · X`,typeCues[glyph],glyph));
      if(glyph==='k') tracks.push(key(l('竖笔伸展','Ascender'),typeCues.stem,glyph),key(l('倾弯','Lean'),typeCues.bend,glyph));
      if(glyph==='i'||glyph==='d') tracks.push(key(`${glyph} · ${l('受压','Squash')}`,glyph==='i'?typeCues.pressI:typeCues.pressD,glyph));
      const active=tracks.filter(t=>t.range![0]<t.range![1]);
      if(design && end>54 && start<108) {
        const fixed=result(`${glyph} · X`,()=>letterX(glyph),glyph);
        parts[glyph]={title:glyph,tracks:[fixed,...active,...lens]};
      } else if(active.length) {parts[glyph]={title:glyph,tracks:[...active,...lens]};letters.push(active[0]);}
      else if(start>=74&&start<108) parts[glyph]={title:glyph,tracks:[result(l('横向位置','Position X'),f=>typeCues[glyph](time(f))),...lens]};
    }
    const stem=key(l('竖笔伸展','Ascender'),typeCues.stem,'k');
    const wink=key(l('右眼眨动','Wink'),coda.wink,'right');
    let timing:TimingTrack[];
    switch(id) {
      case 'spin': timing=[key(l('公转','Orbit'),spin.phase),key(l('半径','Radius'),spin.radius),
        key(l('球径','Size'),spin.size),key(l('拖长','Trail'),spin.trail),key(l('弯曲','Bend'),spin.bow),spacing];break;
      case 'gaze': {
        const gazeMotion=design?[key(l('视线进度','Gaze path'),progress.gaze),...centres]:
          [key(l('视线横移','Aim X'),gaze.x),key(l('视线高度','Aim Y'),gaze.y,undefined,0,true)];
        timing=[...gazeMotion,key(l('开合','Open'),gaze.height),key(l('横向舒展','Width'),gaze.width),key(l('眼距','Gap'),gaze.gap)];
        if(!design) timing.push(key(l('高低差','Offset Y'),gaze.slant));
        timing.push(key(l('眼睑弧度','Lid arc'),gaze.lid));break;
      }
      case 'flight': {
        const travel=design?[...chase,...heights]:flight.map((p,i)=>key(heights[i].title,p.y,heights[i].part,0,true));
        timing=[...travel,...shapes,spacing];break;
      }
      case 'vault': {
        // At the split the same oval switches ends. Keep the graph unwrapped.
        merged=design?[key(l('弹跳进度','Bounce path'),progress.vault,'core'),...centres,
          result(l('轴长','Length'),(f,a)=>world(time(f),a)[0].w,'core'),
          result(l('转角','Angle'),f=>world(time(f))[0].angle+(f===duration?180:0),'core')]:
          [key(l('球心高度','Height'),vault.y,'core',0,true),key(l('横向位置','Position X'),vault.x,'core'),
            key(l('轴长','Length'),vault.length,'core'),key(l('转角','Angle'),vault.angle,'core')];
        timing=[...merged,stem,...(design?[]:letters)];break;
      }
      case 'land': timing=[parts.left.tracks[1],parts.right.tracks[1],...shapes,spacing,
        key(l('i · 受压','i · Squash'),typeCues.pressI,'i'),key(l('d · 受压','d · Squash'),typeCues.pressD,'d')];break;
      case 'wink': {
        const flip=design?[key(l('翻跃进度','Flip path'),progress.hook,'left'),heights[0]]:
          [key(l('左点高度','Left Y'),coda.y,'left',0,true)];
        timing=[wink,key(l('字标退场','Exit'),typeCues.exit),...flip,key(l('翻转','Flip'),coda.angle,'left'),
          spacing,key(l('球径','Size'),coda.size,'core')];break;
      }
      default: timing=[...chase,...heights,spacing,...(design?[]:shapes),stem,wink];
    }
    parts.core={title:l('合球','Merged'),also:['left','right'],tracks:[...merged,...lens]};
    timing.push(...lens);
    return {id,title:l(cn,en),group:id==='full'?'loop':'transition',duration,draw,camera:project,timing,partTiming:parts,
      poses:beats.map(([t,c,e])=>({frame:local(t),title:l(c,e)})),variation:{label:l('形变幅度','Deformation'),draw}};
  }
  return {id:'duet',version:design?'b':undefined,title:l('双点表演','Dot duet'),clips:cuts.map(take),
    headings:{loop:design?l('运动设计','Motion design'):l('原片节奏','Reference'),transition:l('动作拆解','Phrases')},
    isolate:{id:'core',also:['left','right'],label:l('只看双点','Dots only')}};
}

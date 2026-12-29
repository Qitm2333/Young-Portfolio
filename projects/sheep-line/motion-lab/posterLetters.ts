import type { Ink } from '../playground/lineFlow';
import { channel } from './channel';
import { leafEnd, leafIn, leafRelease, pCatch } from './doubleLeaf';
import type { Touch } from './posterScores';
import { glyphs } from './pollinate';
import type { Take, TimingTrack } from './studies';

const rest={P:[25,33],n:[76,282],a:[108,282],t:[138,282],e:[169,282]} as const;
type Key=[number,number];
type Motion={id:keyof typeof rest; x:Key[]; y:Key[]; angle:Key[]};

// Offsets from the printed letters. The scoop follows the release beat;
// the small return tug follows the catch, not a reversed copy of the throw.
function leafFlights(catchFrame:number):Motion[] {
  const keys=(out:Key[],back:Key[]=[]):Key[]=>[
    ...out.map(([t,v]):Key=>[leafRelease+t,v]),...back.map(([t,v]):Key=>[catchFrame+t,v]),
  ];
  return [
    {id:'n',
      x:keys([[-5,0],[1,-19],[7,-23],[15,-16],[21,-1],[28,0]],[[1,0],[9,-11],[17,0]]),
      y:keys([[-5,0],[-3,-19],[1,-52],[6,-63],[14,-46],[19,-4],[21,4],[28,0]],[[1,0],[8,-16],[15,1.4],[20,0]]),
      angle:keys([[-5,0],[-1,-19],[7,-8],[17,7],[23,-2],[28,0]],[[1,0],[7,-11],[18,0]])},
    {id:'a',
      x:keys([[-3.5,0],[-2,3],[2,-12],[10,-18],[18,-16],[22,-10],[25,1],[28,1.5],[34,0]],[[0,0],[6,-2],[15,0]]),
      y:keys([[-3.5,0],[-1,-45],[3,-85],[10,-104],[18,-85],[23,-46],[26,-2],[27.5,5],[34,0]],[[0,0],[4,-8],[12,0]]),
      angle:keys([[-3.5,0],[-1,7],[5,-11],[12,-14],[23,6],[29,-2],[34,0]],[[0,0],[4,-4],[13,0]])},
    // Outside the arc the a nudges the t into the e. They land first.
    {id:'t',
      x:keys([[-2.5,0],[1,5],[6,5.5],[15,-1],[21,0]]),
      y:keys([[-2.5,0],[1,-9],[6,-19],[15,2],[21,0]]),
      angle:keys([[-2.5,0],[2,9],[8,4],[15,-3],[21,0]])},
    {id:'e',
      x:keys([[-.5,0],[3,10],[9,11],[18,-1],[24,0]]),
      y:keys([[-.5,0],[4,-22],[9,-30],[18,3],[24,0]]),
      angle:keys([[-.5,0],[5,16],[11,12],[18,-4],[24,0]])},
  ];
}

// One push per actual pass of the nib. Height leads lateral drift, rotation
// unwinds on descent. A glancing return should not replay a full jump.
function flights(touches:Touch[]):Motion[] {
  return (['n','a','t','e'] as const).map(id=>{
    const x:Key[]=[],y:Key[]=[],angle:Key[]=[];
    for(const [letter,start,h,dx,roll] of touches) {
      if(letter!==id) continue;
      const up=4+Math.sqrt(h),land=up*1.95;
      const key=(t:number,v:number):Key=>[start+Math.round(t*2)/2,v];
      x.push(key(0,0),key(up*.55,dx*.78),key(up*1.1,dx),key(land+(id==='n'?6:2),0));
      y.push(key(0,0),key(up*.42,-h*.73),key(up,-h),key(land*.8,-h*.58),
        key(land,Math.min(4,h*.075)),key(land+6,0));
      angle.push(key(0,0),key(up*.52,roll),key(up*1.22,roll*.52),key(land,-roll*.23),key(land+5,0));
    }
    return {id,x,y,angle};
  });
}

export function posterLetters(field:string,zh:boolean,catchFrame:number,touches?:Touch[]) {
  function place(id:keyof typeof rest,dx=0,dy=0,angle=0):Ink {
    const [x,y]=rest[id];
    const turn=angle?` rotate(${angle})`:'';
    return {id,d:glyphs[id],stroke:3.85,transform:`${field} translate(${x+dx} ${y+dy})${turn} scale(1.68)`};
  }
  // The loop presses up first. P tips out of its way, then follows the pull.
  // On return let the lift crest before the tilt, then unroll on the way down.
  const p:Motion={id:'P',
    x:[[0,0],[5,-.5],[14,5],[27,0],[leafIn-1,0],[leafIn+5,-2.1],[pCatch,-1.7],[leafEnd-4,0]],
    y:[[0,0],[6,-4],[15,2.5],[28,0],[leafIn-1,0],[leafIn+5,-5.1],[pCatch-2,-6.6],[pCatch+6,-5.3],[leafEnd,0]],
    angle:[[0,0],[6,-8],[15,5],[28,0],[leafIn-1,0],[leafIn+6,-7],[pCatch,-8.5],[pCatch+12,-1.2],[leafEnd,0]]};
  const parts:NonNullable<Take['partTiming']>={};
  const overview:TimingTrack[]=[];
  const motions=touches?flights(touches):leafFlights(catchFrame);
  const actors=[p,...motions].map(({id,x,y,angle})=>{
    function track(title:string,keys:Key[],sign=1):TimingTrack {
      return {title,part:id,frames:keys.map(([f])=>f),value:f=>sign*channel(f,...keys)};
    }
    const horizontal=track(zh?'X · 位移':'X · Offset',x);
    const height=track(zh?'Y · 高度':'Y · Height',y,-1);
    const turn=track(zh?'旋转':'Rotation',angle);
    parts[id]={title:id,tracks:[horizontal,height,turn]};
    overview.push({...height,title:`${id} · ${zh?'高度':'Height'}`});
    return (f:number)=>place(id,horizontal.value(f),-height.value(f),turn.value(f));
  });
  function draw(f:number) {
    return actors.map(at=>at(f));
  }
  return {parts,overview,draw};
}

import type { ReactNode } from 'react';
import { Block, Mark, Track, seq, far, mid, near, pine, red, gold } from './RailType';
import { set } from './fold';

export type Excursion = 'alpine' | 'fair' | 'whale';
export function isExcursion(scene: string): scene is Excursion {
  return scene === 'alpine' || scene === 'fair' || scene === 'whale';
}

const fir = ['    *    ','   /\\    ','  /..\\   ',' /_  _\\  ','  / *\\   ',' /    \\  ','/______\\ ','   ||   '];
const peaks = [
  '                        /\\                         ',
  '           /\\          /  \\           _            ',
  '          /  \\     ___/ /\\ \\         / \\_    /\\    ',
  '     /\\  / /\\ \\   /   /  \\ \\__     /    \\__/  \\   ',
  '____/  \\/    \\_\\_/         \\   \\___/          \\_\\__',
];
function Peaks({sea=false}: {sea?:boolean}) {
  return <Track span={1836} speed={12}>
    {[-459,459].map(x=><Block key={x} x={x} y={sea ? -116 : -69} size={30} rows={peaks} ink={far}/>)}
  </Track>;
}

// Cables and cars share a periodic height function. Both directions loop offstage.
const heightAt = (x:number) => -133 + 43*Math.sin(x*Math.PI/900);
function Alpine(){
  return <>
    <Peaks />
    <Track span={1930} speed={49}>
      {[-820,-709,-496,-180,-107,76,174,521,734,851].map((x,i)=>{
        const size = 13 + (i*13)%15;
        return <Block key={x} x={x} y={178-size*6.5} size={size} ink={i%3 ? mid : pine} rows={fir}/>;
      })}
    </Track>
    <Track span={1800} speed={31}>
      {seq(90).map(i=>{
        const x=i*20-900;
        const angle = 8.54*Math.cos(x*Math.PI/900);
        return <g key={i}>
          <Mark x={x} y={heightAt(x)} angle={angle} ink={near} size={22}>—</Mark>
          <Mark x={x} y={heightAt(x)-124} angle={angle} ink={mid} size={22}>—</Mark>
        </g>;
      })}
      {[-450,450].map(x=><Block key={x} x={x} y={heightAt(x)-124} size={24} ink={mid}
        rows={['--+--',...Array(5).fill('  |  '),'--+--',...Array(x<0 ? 16 : 11).fill('  |  '),' _|_ ']}/>)}
      {[-1,1].map(dir=><g key={dir} data-cable={dir}>
        <Block x={0} y={1} size={24} ink={dir===1 ? red : pine}
          rows={['    o    ',' ___|___ ','/_______\\','| # | # |','|_______|',dir===1?' \\_01__/ ':' \\_02__/ ']}/>
      </g>)}
    </Track>
  </>;
}

function Wheel(){
  return <g transform="translate(0 -66)">
    {[-1,1].map(sign=><g key={sign} transform={'rotate('+(sign*21)+')'}>
      <Block x={0} y={15} size={23} ink={near} rows={Array(14).fill('||')}/>
    </g>)}
    <g data-wheel="">
      {seq(12).map(i=><g key={i} transform={'rotate('+i*30+')'}>
        <Block x={0} y={-177} size={20} rows={['·','|','|','·','|','|','·','|','|']} />
        {seq(5).map(j=><g key={j} transform={'rotate('+j*6+')'}>
          <Mark x={0} y={-206} size={23} ink={j===0 ? gold : near}>{j===0 ? '*' : '—'}</Mark>
        </g>)}
        <g transform="translate(0 -206)"><g data-basket={i}>
          <Block x={0} y={4} size={19} ink={[red,pine,near][i%3]} rows={['  o  ','/___\\','| # |','\\___/']}/>
        </g></g>
      </g>)}
    </g>
    <Mark x={0} y={0} ink={gold} size={61}>*</Mark>
  </g>;
}
const tent = ['      |>     ', '     /|\\     ', '    / | \\    ', '   /  |  \\   ', '  /___|___\\  ', ' (v)(v)(v)(v)', '  |  # #  |  ', '  |  ___  |  ', '__|_|   |_|__'];
function Fair(){
  return <>
    <Track span={1550} speed={24}>
      <Wheel/>
      <Block x={-540} y={-73} size={33} ink={red} rows={tent}/>
      <Block x={494} y={10} size={24} ink={pine} rows={tent}/>
      <Block x={686} y={56} size={18} ink={mid} rows={tent}/>
    </Track>
    <Track span={1400} speed={82}>
      {seq(42).map(i=><Mark key={i} x={i*1400/42-700} y={130+39*Math.sin(i*Math.PI/14)**2}
        size={i%2 ? 16 : 27} ink={i%2 ? mid : i%4 ? gold : red}>{i%2?'·':'*'}</Mark>)}
    </Track>
  </>;
}
const whaleBody = [
  '        .-----------------.               ',
  '     .-´                   ´-.       _   _',
  '   .´                          ´-._  \\V/ ',
  '  (    o                            ¯¯ /  ',
  '   \\____,      \\__/-.___    ________.-´   ',
  '    ´---._______________.-´              ',
];
function Bay(){
  return <>
    <Peaks sea/>
    <defs><clipPath id="tideline"><rect x="-1200" y="-440" width="2400" height="558"/></clipPath></defs>
    <g clipPath="url(#tideline)">
      <g data-whale="">
        <Block x={0} y={0} size={25} rows={whaleBody} ink={near}/>
        <g transform="translate(-110 -10)">
          {seq(19).map(i=><g key={i} data-spray={i}><Mark x={0} y={0} size={i%3===0?28:21} ink={i%4?pine:gold}>{['·','˚','*','+'][i%4]}</Mark></g>)}
        </g>
      </g>
    </g>
    <Track span={1440} speed={46}>
      {[-360,360].map(x=><Block key={x} x={x} y={122} size={20} ink={mid} rows={[
        '~~  ~~~~~~   ~~~~     ~~~    ~~~~~~    ~~~~      ~~~~~~   ~~',
        '       ~~             ~~~~~         ~~~         ~~',
        '   ~~~~~      ~~~             ~~~        ~~~      ~~~~~~',
      ]}/>)}
    </Track>
    <Track span={1600} speed={18}>
      <Block x={-413} y={58} size={23} rows={['   /\\___    ','  /  \\  \\__ ','_/____\\____\\']} ink={mid}/>
      <Block x={420} y={40} size={21} rows={['    |>  ','   /|   ','  /_|__ ',' \\____/ ']} ink={red}/>
    </Track>
  </>;
}
export function ScenicView({scene,children}:{scene:Excursion;children:ReactNode}) {
  return <>{children}{scene==='fair'? <Fair/> : scene==='whale'? <Bay/> : <Alpine/>}</>;
}
export function ScenicFront({scene,solid}:{scene:Excursion;solid:boolean}) {
  return <Track span={1710} speed={151}>
    {scene==='alpine' ? [-554,560].map((x,i)=><g key={x} transform={'translate('+x+' '+(i?94:29)+') scale('+(i?.84:1)+')'}>
      {solid ? <path fill="black" d="M-15 39L-98 161H-44L-111 320H82L17 161H68Z M-38 315H-2V369H-38Z"/> : <Block x={0} y={0} size={55} rows={fir} ink={pine}/>}
    </g>) : scene==='fair' ? <g transform="translate(-408 25)">
      {solid ? <path fill="black" d="M-92 100H92V381H-92Z M-90 30H90L130 90H-130Z"/> :
        <Block x={0} y={0} size={31} ink={red} rows={['       *       ','  ___________  ',' /  TICKETS  \\ ','/_____________\\','  |  _____  |  ','  | |     | |  ','  | |  #  | |  ','  | |_____| |  ','  |         |  ','  |  12 25  |  ','  |_________|  ','  | | | | | |  ','  | | | | | |  ','  |_________|  ']}/>}
    </g> : <g transform="translate(458 0)">
      {solid ? <rect x="-19" y="163" width="38" height="284" fill="black"/> : <Block x={0} y={74} size={29} ink={near} rows={[' _   _ ', '  \\_/  ', '   |   ','  _|_  ','  |@|  ','  | |  ','  |@|  ','  | |  ','  |@|  ','  | |  ','  | |  ','  | |  ','  | |  ',' _|_|_ ']}/>}
    </g>}
  </Track>;
}
export function ScenicBase({scene}:{scene:Excursion}) {
  return <Track span={1512} speed={166}>
    {[-504,0,504].map(x=><Block key={x} x={x} y={401} size={24} ink={scene==='fair'?red:mid} rows={scene==='alpine' ?
      ['  .         .       __     .     ','_/ \\____..-´ ¯¯¯¯¯¯´  ´-..______/¯¯'] : scene==='fair' ?
      ['  *---*---*---*---*---*---*---*  ','  |   |   |   |   |   |   |   |  ','__|___|___|___|___|___|___|___|__'] :
      ['----+-------------------------+----','    |    ~~~~         ~~      |    ','~~~~|~~~~~~~    ~~~~     ~~~~~|~~~~']}/>)}
  </Track>;
}

// All motion is sampled from the plate clock, including paused captures and scrubbing.
export function railDetails(host: Element) {
  const all = (selector:string) => Array.from(host.querySelectorAll<SVGGElement>(selector));
  const wheels=all('[data-wheel]'), baskets=all('[data-basket]'), cars=all('[data-cable]');
  const boats=all('[data-bob]'), beacons=all('[data-beacon]'), hands=all('[data-hand]');
  const whale=host.querySelector('[data-whale]'), spray=all('[data-spray]');
  const lights=all('[data-lit-window],.cabin .window,.coach .window,.station .window').map(g=>({
    g, phase:Number(g.dataset.litWindow ?? g.parentElement?.getAttribute('y') ?? 0),
  }));
  const shift=(x:number,y:number)=>'translate('+x.toFixed(2)+' '+y.toFixed(2)+')';
  const turn=(a:number)=>'rotate('+a.toFixed(2)+')';
  return (ms:number)=>{
    const t=ms/1000;
    const angle=t*7;
    wheels.forEach(w=>set(w,'transform',turn(angle)));
    baskets.forEach(g=>set(g,'transform',turn(-angle-30*Number(g.dataset.basket))));
    cars.forEach(g=>{
      const d=Number(g.dataset.cable);
      const x=d*((t*63+458)%1800-900);
      set(g,'transform',shift(x,heightAt(x)-(d===1?124:0))+turn(2*Math.sin(t*1.6+d)));
    });
    boats.forEach(g=>set(g,'transform',shift(0,4*Math.sin(t*1.4+Number(g.dataset.bob)))));
    beacons.forEach(g=>set(g,'opacity',(.12+.88*Math.cos(t*.86)**8).toFixed(2)));
    hands.forEach(g=>set(g,'transform',turn(t*6-12)));
    lights.forEach(({g,phase})=>{
      const speed=phase%2 ? .85 : 1.16;
      set(g,'opacity',(.74+.26*(.5+.5*Math.sin(speed*t+phase))).toFixed(2));
    });
    if(whale){
      const u=((t+2.4)%13)/13;
      set(whale,'transform',shift(240-496*u,144-153*Math.sin(Math.PI*u)**1.4));
      spray.forEach((drop,i)=>{
        const f=Math.max(0,Math.min(1,(u-.27-i%4*.036)/.32));
        const side=i%2?1:-1;
        set(drop,'opacity',Math.sin(f*Math.PI).toFixed(3));
        set(drop,'transform',shift(side*(62+i*7)*f**1.5,-(650+i%5*70)*f*(1-f)+63*f));
      });
    }
  };
}

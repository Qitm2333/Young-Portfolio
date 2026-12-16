import type { ReactNode } from 'react';
import { set } from './fold';

export function Track({ span, speed, children }: { span: number; speed: number; children: ReactNode }) {
  if (!speed) return <>{children}</>;
  return <g data-span={span} data-speed={speed}>
    {[-1,0,1].map(tile => <g key={tile} transform={'translate(' + tile * span + ' 0)'}>{children}</g>)}
  </g>;
}

export type NewRoute = 'arches' | 'suspension' | 'midnight' | 'windows';
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const far = 'var(--far-ink)', mid = 'var(--mid-ink)', near = 'var(--near-ink)';
const pine = 'var(--tree-ink)', red = 'var(--coach-ink)', gold = 'var(--star-ink)';

// Mark the centre of each block, rather than a left margin, so differently
// sized pieces of type can share a roofline, a clock face or a pier.
function Block({ x, y, size, rows, ink = mid }: {
  x: number; y: number; size: number; rows: string[]; ink?: string;
}) {
  const width = Math.max(...rows.map(line => line.length));
  return <g transform={'translate(' + x + ' ' + y + ')'} color={ink}>
    {rows.map((line, i) => <text key={i} y={i * size * .93} x={-width * size * .3} style={{fontSize: size}}>
      {line.split(/([#@*]+)/).map((run, j) => <tspan key={j} fill={run[0] === '#' ? 'var(--window-ink)' : run[0] === '@' ? red : run[0] === '*' ? gold : undefined}>{run}</tspan>)}
    </text>)}
  </g>;
}

function Mark({ x, y, size, children, ink = mid, angle = 0 }: {
  x: number; y: number; size: number; children: string; ink?: string; angle?: number;
}) {
  return <text transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
    style={{fontSize: size, textAnchor:'middle', fill:ink}}>{children}</text>;
}

const skiff = ['    |>  ', '   /|   ', '  /_|__ ', ' \\____/ '];
const liner = ['         |>       ', '     __  |  __    ', '    |@@|___|@@|   ', '  __| # # # # |__ ', ' \\  o   o   o  / ', '~~\\___________/~~'];
const lantern = ['     *     ', '    /_\\    ', '   |###|   ', '  -+---+-  ', '   |   |   ', '   |@@@|   ', '   | o |   ', '  /     \\  ', '  |@@@@@|  ', '  |  _  |  ', '__|_|@|_|__'];
function Tide({ low = false }: { low?: boolean }) {
  return <>
    <Track span={1850} speed={9}>
      <Block x={-165} y={low ? 47 : -106} size={21} ink={far} rows={[
        '                        .--.            /\\                 __',
        '         __        _.--´    \\_   __..-´  \\__        __..--´  \\__',
        '  __..--´  \\____.-´           ¯¯¯           ¯¯¯¯¯¯¯¯           ¯¯¯',
      ]} />
      <Mark x={-249} y={-180} size={28} ink={mid}>˅</Mark><Mark x={-203} y={-156} size={20} ink={mid}>˅</Mark>
    </Track>
    <Track span={1440} speed={23}>
      <Block x={low ? 295 : -354} y={low ? -162 : -228} size={low ? 25 : 24} rows={lantern} />
      <Block x={low ? -325 : 350} y={low ? 60 : -43} size={17} ink={far} rows={skiff} />
    </Track>
    <Track span={1272} speed={34}>
      <Block x={low ? -145 : 45} y={low ? 92 : -83} size={low ? 22 : 26} rows={liner} />
      <Block x={0} y={low ? 212 : 98} size={20} ink={far} rows={[
        ' ~~     ~~~        ~~~~~        ~~~      ~~~                   ~~~    ~~     ~~~~      ~~~~~        ~~~',
        '             ~~          ~~~~                   ~~~~     ~~               ~~~           ~~',
      ]} />
    </Track>
  </>;
}

// The parapet is a separate railway, in front of the shipping lane. Its cutouts
// move on the same track as the type so a hull passes *through* each arch.
function Arcade({ solid = false }: { solid?: boolean }) {
  return <Track span={1440} speed={71}>
    {[-720,-360,0,360].map(x => <g key={x} transform={'translate(' + x + ' 0)'}>
      {solid ? <path fill="black" d="M0-26H360V298H330V147A150 150 0 0 0 30 147V298H0Z" /> : <>
        <Block x={180} y={-39} size={20} ink={near} rows={['|  |  |  |  |  |  |  |  |  |  ','------------------------------','===+=========+==+=========+===']} />
        {seq(27).map(i => {
          const a = (i + .5) * Math.PI / 27;
          return <Mark key={i} x={180 - 150*Math.cos(a)} y={147 - 150*Math.sin(a)} size={29} angle={a*180/Math.PI - 90} ink={near}>–</Mark>;
        })}
        {seq(11).map(i => {
          const a = (i + .5) * Math.PI / 11;
          return <Mark key={i} x={180-164*Math.cos(a)} y={147-164*Math.sin(a)} size={19} angle={a*180/Math.PI - 90}>|</Mark>;
        })}
        <Block x={0} y={39} size={20} rows={['  o  ',' ___ ','  :  ','     ',' ___ ']} />
        <Block x={0} y={145} size={25} ink={near} rows={['+---+','|  .|','|:  |','|  -|','| . |','|   |','|:  |']} />
      </>}
    </g>)}
  </Track>;
}

function Viaduct() {
  return <>
    <defs><mask id="sea-arches" maskUnits="userSpaceOnUse" x="-1100" y="-510" width="2200" height="1100">
      <rect x="-1100" y="-510" width="2200" height="1100" fill="white" /><Arcade solid />
    </mask></defs>
    <g mask="url(#sea-arches)"><Tide low /></g>
    <Arcade />
  </>;
}

// A catenary drawn with individual tangent dashes. Hangers meet a common deck.
function Cables() {
  return <Track span={2200} speed={107}>
    {[-1100,0].map(x => <g key={x} transform={'translate('+(x+198)+' 0)'}>
      {seq(69).map(i => {
        const u = (i - 34) / 34;
        const y = 109 - 361*u*u;
        return <g key={i}>
          <Mark x={550*u} y={y} size={25} angle={Math.atan(-722*u/550)*180/Math.PI} ink={near}>—</Mark>
          {i % 6 === 4 && <>
            <Mark x={550*u} y={y} size={24} ink={gold}>*</Mark>
            <Block x={550*u} y={y+24} size={20} ink={mid} rows={Array(Math.floor((335-y)/19)).fill('|')} />
          </>}
        </g>;
      })}
    </g>)}
  </Track>;
}

const tower = ['   *   ','  _|_  ',' |@@@| ',' |   | ',' | + | ',' |___| ',' |   | ',' |   | ',' |___| ',' |   | ',' |   | ',' | o | ',' |   | ',' |___| ',' |   | ',' |   | ',' |   | ',' |___| ',' |   | ',' |   | ',' |   | ',' |___| ',' |   | ',' |   | ',' |   | ','_|___|_','|     |','|     |','|     |','|     |'];

// Each shell is made of small rings of type. Animate the rings, not hundreds
// of individual letters; their phase comes from the same clock as the wheels.
function Bloom({x, y, size, phase, ink, petals}: {x:number; y:number; size:number; phase:number; ink:string; petals:number}) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'} data-bloom={phase}>
    <g className="comet"><Block x={0} y={0} size={26} ink={ink} rows={['*','·',':','.']} /></g>
    {[.23,.47,.71,.89,1].map((r,k) => <g key={r} className="shell-ring">
      {seq(k ? petals : Math.floor(petals/2)).map(i=>{
        const a = (i * (k ? 1 : 2) + (k===3 ? .5 : 0)) * 2*Math.PI/petals;
        const radius = r*(1-.09*(i%2));
        const willow = petals === 15;
        const tip = willow ? Math.PI*(1.07+i*.86/(petals-1)) : a;
        const dy = willow ? Math.sin(tip)*radius*207 + r**3*134 : radius*185*Math.sin(a);
        return <Mark key={i} x={radius*185*Math.cos(tip)} y={dy} angle={k===2 ? tip*180/Math.PI : 0}
          ink={k===1 || k===3 ? gold : ink} size={[29,24,25,23,33][k]}>{['+','·','–','˚','*'][k]}</Mark>;
      })}
    </g>)}
  </g>;
}
export function festivalClock(host: Element) {
  const paints = Array.from(host.querySelectorAll<SVGGElement>('[data-bloom]'), node=>{
    const phase=Number(node.dataset.bloom);
    const comet=node.querySelector('.comet')!;
    const rings=Array.from(node.querySelectorAll('.shell-ring'));
    return (ms:number)=>{
      const t=(ms/5750+phase)%1;
      const fly=Math.min(1,t/.21);
      set(comet,'opacity',t<.21 ? String(Math.min(1,fly*8)) : '0');
      set(comet,'transform','translate('+(-62*(1-fly))+' '+(290*(1-fly)**1.4)+')');
      rings.forEach((ring,k)=>{
        const u=Math.min(1,Math.max(0,(t-.20-k*.014)/(.46+k*.052)));
        const alpha=Math.min(1,u*10)*(1-Math.max(0,(u-.51)/.49)**1.3);
        set(ring,'opacity',alpha.toFixed(3));
        if(!alpha)return;
        const r=1-(1-u)**3;
        set(ring,'transform','translate('+(-26*u*u).toFixed(2)+' '+((48+19*k)*u**3).toFixed(2)+') scale('+r.toFixed(3)+')');
      });
    };
  });
  return (ms:number,still:boolean)=>paints.forEach(paint=>paint(still?3100:ms));
}
const clocktower=[
  '      *      ', '      |      ', '     / \\     ', '    / + \\    ', '   /_____\\   ',
  '   | .-. |   ', '   |( L )|   ', '   | ´-´ |   ', '  _|_____|_  ', '   | : : |   ',
  '   | # # |   ', '   |_____|   ', '   |  .  |   ', '   | / \\ |   ', '___|_|@|_|___',
];
const stalls=[
  '    *        *    ', '   /_\\______/__\\  ', '  /____________\\  ',
  '  |# # #  # # #|  ', '  |------------|  ', '  | HOT  COCOA |  ', '  |__|@@|______|  ',
];
function Bells(){
  return <>
    <defs><mask id="belfry-cut" maskUnits="userSpaceOnUse" x="-1100" y="-510" width="2200" height="1100">
      <rect x="-1100" y="-510" width="2200" height="1100" fill="white" />
      <Track speed={64} span={1800}>
        <path fill="black" d="M-195 -148L-144 -56V204H-246V-56Z M-851 83H-649V198H-851Z M259 83H461V198H259Z" />
      </Track>
    </mask></defs>
    <g mask="url(#belfry-cut)">
    <Bloom x={46} y={-208} size={1.1} phase={0} petals={18} ink={red}/>
    <Bloom x={-370} y={-222} size={.59} phase={.34} petals={12} ink={pine}/>
    <Bloom x={362} y={-176} size={.91} phase={.63} petals={15} ink={gold}/>
    <Track speed={28} span={1550}>
      <Block x={-395} y={40} size={17} ink={far} rows={skyline}/>
      <Block x={392} y={27} size={19} ink={far} rows={skyline}/>
    </Track>
    </g>
    <Track speed={64} span={1800}>
      {[-750,-195,360].map((x,i)=><g key={x}>
        {i===1?<Block x={x} y={-154} rows={clocktower} size={27} ink={near}/> : <Block x={x} y={54} rows={stalls} size={24} ink={pine}/>}
        {seq(16).map(j=> <Mark key={j} x={x+100+j*(i===2?33:23.5)} y={47+63*Math.sin(j/15*Math.PI)} size={j%2?19:25} ink={j%2?mid:j%4?red:gold}>{j%2?'·':'*'}</Mark>)}
      </g>)}
    </Track>
  </>;
}

const skyline=[
  '        |                          ', '      __|_        __      __       ',
  '  ___|  . |    __|  |  __|  |__    ', '__|  |    |___|  |  |_|  | .|  |___',
  '  | .|  : |   | .| .| |  |  |: |   ', ' :|  |    | : |  |  | |: | .|  | : ',
];
const spire=['      *      ','      |      ','      |      ','     _|_     ','    | # |    ','   _|___|_   ','  |:  |  :|  ',' _|:  |  :|_ ','|  .  .  .  |','| []  #  [] |','| .   .   . |','| []  #  ## |','|___________|','|  |  |  |  |','|  |  |  |  |','|  |  |  |  |','|  |  |  |  |','|__|__|__|__|'];
const bookstore=['    __            ', ' __|__|__________ ', '|  []  ##   []   |','|  ==  ==   ==   |','|  ##  []   ##   |','|----------------|','|    B O O K S   |','|_/¯\\_/¯\\_/¯\\_/¯\\_|','| ||||| |  | ||| |','|_______|@@|_____|'];
const plaza=['       __      ','    .-´  ´-.   ','   /   *    \\  ','  /__________\\ ',' |   CINEMA   |',' | *-------*  |',' | | NOËL  |  |',' | *-------*  |',' | #  __   #  |','_|___|@@|_____|'];
const flats=['   +--|-     __ ', '  -+--|    _|__|', '______|_________', '|    #   []   #|','| /\\    _   __  |','|_||___|_|__||_|','|              |','| []    []   ##|','| ------+----- |','|   *    *   * |','| ##    []   []|','|______________|','|  C A F É   # |','|__|@@|________|'];
const waterTank=['    _____    ','  .´_____´.  ','  | | | | |  ','  |_______|  ','   |  X  |   ','___|_____|___'];
const blocks: [number,number,string[]][] = [
  [-998,27,flats], [-617,24,plaza], [-285,28,bookstore], [18,30,spire], [367,27,flats], [832,28,plaza],
];
function Street({solid=false}:{solid?:boolean}) {
  return <Track span={2370} speed={74}>
    {blocks.map(([x,size,rows],i)=>{
      const top=208-(rows.length-1)*size*.93;
      // Trace the occupied cells of each line. A solid background rectangle would
      // punch a flat-colour hole in the gradient at the roof and water tank.
      if (solid) return <g key={x} fill="black">
        {rows.map((row,j)=>{
          const cell=size*.6;
          const width=Math.max(...rows.map(s=>s.length));
          return <rect key={j} x={x+cell*(row.search(/\S/)-width/2)} y={top+size*(j*.93-.46)}
            width={row.trim().length*cell} height={size*.94}/>;
        })}
        {i===4 && <rect x={x-72} y={top-103} width="104" height="109"/>}
      </g>;
      return <g key={x}>
        {i===4 && <Block x={x-20} y={top-102} size={21} ink={near} rows={waterTank}/>}
        <Block x={x} y={top} rows={rows} size={size} ink={[mid,pine,near,mid,near,pine][i]} />
      </g>;
    })}
  </Track>;
}
function Skyline({children}:{children: ReactNode}){
  return <>
    <defs><mask id="block-cut" maskUnits="userSpaceOnUse" x="-1100" y="-510" width="2200" height="1100">
      <rect x="-1100" y="-510" width="2200" height="1100" fill="white" />
      <Street solid />
    </mask></defs>
    <g mask="url(#block-cut)">
    {children}
    <Track span={1750} speed={13}>
      {[-660,-285,275,611].map((x,i)=><Block key={x} x={x} y={[-206,-358,-278,-180][i]} size={[21,24,22,19][i]} ink={far} rows={i%2 ? spire : [...skyline,...skyline.slice(4)]} />)}
    </Track>
    <Track span={2320} speed={43}>
      {[-958,-428,83,638,960].map((x,i)=><g key={x}>
        <Block x={x} y={-106+i%2*33} size={22} ink={far} rows={skyline} />
        <Block x={x} y={19+i%2*33} size={22} ink={far} rows={skyline.slice(4)} />
      </g>)}
    </Track>
    </g>
    <Street />
  </>;
}
export function NewBackdrop({scene,children}:{scene: NewRoute; children:ReactNode}) {
  if(scene==='arches')return <>{children}<Viaduct/></>;
  if(scene==='suspension')return <>{children}<Tide/><Cables/></>;
  if(scene==='midnight')return <>{children}<Bells/></>;
  return <Skyline>{children}</Skyline>;
}
const sign=['.----.','|    |','| H  |','| O  |','| T  |','| E  |','| L  |','|    |','| ** |',"'----'"];
function Lamp({x,solid}:{x:number;solid:boolean}){
  return solid ? <rect x={x-8} y={105} width={16} height={329} fill="black"/> : <Block x={x} y={34} ink={near} size={30} rows={['   *   ','  /_\\  ',' | # | ','  \\_/  ','   |   ','   |   ','   |   ','   |   ','   |   ','   |   ','   |   ','   |   ','   |   ','  _|_  ','_|___|_']}/>;
}
export function NewFront({scene,solid=false}:{scene:NewRoute;solid?:boolean}){
  if(scene==='suspension')return <Track span={2200} speed={107}>
    {[-352,748].map(x=>solid ? <rect key={x} x={x-31} width="62" y={-270} height="800" fill="black"/> : <Block key={x} x={x} y={-308} size={30} rows={tower} ink={red}/>)}
  </Track>;
  if(scene==='windows')return <Track span={2170} speed={144}>
    {solid ? <path fill="black" d="M-596 -128h160v608h-160Z M-439 -70h100v255h-100Z M571 142h226v340H571Z"/> : <>
      <Block x={-516} y={-132} size={30} ink={near} rows={['__________','|  []  []|','|  ==  ==|','|  ##  []|','|  ==  ==|','|  []  ##|','|  ==  ==|','|  []  []|','|  ==  ==|','|  ##  []|','|  ==  ==|','|  []  ##|','|  ==  ==|','|________|','|        |','|  LOBBY |','|________|','|  ____  |','| |    | |','| |    | |','|_|____|_|']}/>
      <Block x={-383} y={-71} size={30} ink={red} rows={sign}/>
      <Block x={684} y={135} size={26} ink={near} rows={flats}/>
    </>}
  </Track>;
  if(scene==='midnight')return <Track speed={128} span={1900}><Lamp x={-482} solid={solid}/><Lamp x={592} solid={solid}/></Track>;
  return <Track speed={148} span={1690}>{solid ? <rect x="-488" y="211" width="68" height="221" fill="black"/> : <Block x={-454} y={186} size={27} ink={near} rows={['  ___  ',' | @ | ',' |___| ','   |   ','   |   ','   |   ','   |   ','   |   ','   |   ','___|___']}/>}</Track>;
}
export function NewBase({scene}:{scene:NewRoute}){
  return <Track span={1440} speed={134}>
    {scene==='midnight' ? [-630,-180,270].map(x=><Block key={x} x={x} y={408} size={25} ink={pine} rows={[' ---*---*---*---*---*--- ',' |  |   |   |   |   |  | ','_|__|___|___|___|___|__|_']} />) :
      [-540,-180,180,540].map(x=><Block key={x} x={x} y={377} size={25} ink={near} rows={scene==='arches'?
        ['========================','  ___              ___  ',".'   '-.________.-'   '.",'        |  :   |        ','        |      |        ','        |   .  |        ']:
        scene==='windows'?['------------------------','  [ ]              [ ]  ','  | |              | |  ','  | |              | |  ','  | |              | |  ']:
        ['========================','  .    .    .    .    . ','------------------------','     ~~           ~~    ']} />)}
  </Track>;
}

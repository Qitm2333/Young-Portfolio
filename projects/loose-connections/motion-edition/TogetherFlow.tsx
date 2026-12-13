import React, {useLayoutEffect, useRef} from 'react';
import {FORMATS, hangingX, PALETTES} from '../score';
import {pieces} from './Board';
import {advanceFlow, exciteFlow, flowMark, stillFlow} from './waveMotion';

const {width, height} = FORMATS.portrait;
export const topInset = 270;
export const folioTop = 86, folioBottom = 1351;
const bottomInset = 212;
const length = hangingX(width,4,5)-hangingX(width,0,5);
const {colors,ink} = PALETTES[0];
const spectrum = [colors[0],colors[4],colors[1],colors[2],colors[3],'#aca0df',colors[0]];
const marks = [pieces[1], pieces[3], pieces[5]];
const positions = [.046, .16, .295, .455, .62, .832];
const limits = [88, 126, 184];

// The top line borrows the actual distance between the pins, including spring overshoot.
export function useTogetherFlow(words: string[], speed: number, enabled: boolean, railY?: number, footMotion?: 'center' | 'exit' | 'footer', apexY = topInset) {
  const apex = useRef<SVGCircleElement>(null);
  const foot = useRef<SVGCircleElement>(null);
  const footY = footMotion ? folioBottom : height - bottomInset;
  function moveFoot(progress: number) {
    const target = footMotion === 'center' ? height / 2 : height + 48;
    const y = footY + (target - footY) * progress;
    foot.current?.setAttribute('cy', String(y));
  }
  const suspension = useRef<SVGLineElement>(null);
  const line = useRef<SVGLineElement>(null);
  const bottom = useRef<SVGLineElement>(null);
  const gradient = useRef<SVGLinearGradientElement>(null);
  const bottomLeft = useRef<SVGCircleElement>(null);
  const bottomRight = useRef<SVGCircleElement>(null);
  const forms = useRef<SVGGElement>(null);
  const holes = useRef<SVGGElement>(null);
  const bounds = useRef<DOMRect[]>([]);
  const clock = useRef({time:0, phase:0, span:1, direction:0, impulse:stillFlow});
  useLayoutEffect(() => {
    if (!forms.current) return;
    const nodes = Array.from(forms.current.querySelectorAll('text'));
    const measure = () => { bounds.current = nodes.map(node => node.getBBox()); };
    const observer = new ResizeObserver(measure);
    nodes.forEach(node => observer.observe(node));
    measure();
    return () => observer.disconnect();
  }, [words,enabled]);

  function draw(time: number, span: number) {
    if (!line.current || !forms.current || !holes.current || !bottom.current || !gradient.current || !bottomLeft.current || !bottomRight.current) return;
    const c = clock.current;
    const dt = Math.min(.08,Math.max(0,time-c.time));
    const direction = Math.sign(span-c.span);
    if (direction && direction!==c.direction && span<.98) {
      c.impulse = exciteFlow(c.impulse,.21);
      c.direction = direction;
    }
    c.time = time;
    c.span = span;
    const motion = advanceFlow(c.impulse,dt,c.direction>0,1050);
    c.impulse = motion;
    if (span>0) c.phase = (c.phase+speed*(dt/11+motion.markStep))%1;
    const half = length*span/2;
    for (const rail of [line.current, bottom.current]) {
      rail.setAttribute('x1',String(-half));
      rail.setAttribute('x2',String(half));
    }
    suspension.current?.setAttribute('x1', String(width/2 - half));
    const split = Math.min(1,span*12);
    bottomLeft.current.setAttribute('cx',String(-half));
    bottomRight.current.setAttribute('cx',String(half));
    bottomLeft.current.setAttribute('r',String(8*split));
    bottomRight.current.setAttribute('r',String(7-2*split));
    gradient.current.setAttribute('gradientTransform','translate('+length*((time/9)%1)+' 0)');
    const pins = line.current.parentElement!.querySelectorAll('circle');
    pins[0].setAttribute('cx',String(-half));
    pins[1].setAttribute('cx',String(half));
    pins[1].setAttribute('r',String(5*split));
    positions.forEach((position,i) => {
      const k = Math.floor(i/2);
      const moving = flowMark(position,c.phase, i%2 ? limits[k]/115 : .75);
      const x = (moving.u-.5)*2*half;
      const amount = moving.size*Math.min(1,span);
      const transform = 'translate('+x+' 0) scale('+amount+')';
      if (i%2) {
        const b = bounds.current[k];
        if (!b) return;
        const scale = b.width ? Math.min(1,limits[k]/b.width) : 0;
        const mid = -b.x-b.width/2;
        forms.current!.children[i].setAttribute('transform',transform+' scale('+scale+') translate('+mid+' '+(-b.y-b.height/2)+')');
        const hole = holes.current!.children[k];
        const gap = scale ? b.width*scale+16 : 0;
        hole.setAttribute('transform',transform);
        hole.setAttribute('x',String(-gap/2));
        hole.setAttribute('width',String(gap));
      } else {
        const mark = marks[k];
        const turn = mark.angle+moving.remainingTurn*(k===1?-38:46);
        forms.current!.children[i].setAttribute('transform',transform+' rotate('+turn+') scale('+(mark.size*.56)+') translate(0 '+(-mark.center)+')');
      }
    });
  }
  const element = !enabled ? <>
    {footMotion !== 'footer' && <circle ref={foot} cx={width/2} cy={footY} r="7" fill={colors[2]}/>}
    <circle ref={apex} cx={width/2} cy={apexY} r="8" fill={colors[0]}/>
  </> : <>
  <g transform={'translate(540 '+topInset+')'} fill={ink}>
    <defs><mask id="together-gaps" maskUnits="userSpaceOnUse" x="-540" y="-70" width="1080" height="140">
      <rect x="-540" y="-70" width="1080" height="140" fill="white"/>
      <g ref={holes} fill="black">{words.map((_,i)=><rect key={i} y="-50" height="100"/>)}</g>
    </mask></defs>
    <line ref={line} stroke={ink} strokeWidth="1.4" mask="url(#together-gaps)"/>
    <circle r="8" fill={colors[0]}/><circle r="5" fill={colors[2]}/>
    <g ref={forms}>{marks.map((mark,i)=><React.Fragment key={i}>
      <g fill={colors[mark.color]}>{mark.paths.map((path,j)=><path key={j} {...path}/>)}</g>
      <text className="word-pendant" style={{fontSize:61}}>{words[i]}</text>
    </React.Fragment>)}</g>
  </g>
  <g transform={'translate(540 '+(height-bottomInset)+')'}>
    <defs>
      <linearGradient id="together-rainbow" ref={gradient} gradientUnits="userSpaceOnUse" x1={-length/2} x2={length/2} spreadMethod="repeat">
        {spectrum.map((color,i)=><stop key={i} offset={i/(spectrum.length-1)} stopColor={color}/>)}
      </linearGradient>
    </defs>
    <line ref={bottom} stroke="url(#together-rainbow)" strokeWidth="3" strokeLinecap="round"/>
    <circle ref={bottomLeft} r="0" fill={colors[0]}/>
    <circle ref={bottomRight} r="7" fill={colors[2]}/>
  </g>
  </>;
  const thread = railY !== undefined && <line ref={suspension} key={String(enabled)}
    x1={width/2} y1={topInset} x2={width/2} y2={height*railY-9}
    stroke={ink} strokeWidth="1.6" opacity=".56"/>;
  return {element:<>{thread}{element}</>,draw,apex,moveFoot};
}

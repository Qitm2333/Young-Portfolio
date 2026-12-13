import type { StrandFont } from '../strands/fonts';

type Voice = 'main' | 'script' | 'roman' | 'sans';
export type Line = {
  text: string; d: string | ((time:number)=>string); size: number; voice: Voice;
  anchor: number; tone: number; marks: number;
};
function line(text:string, d:Line['d'], size:number, voice:Voice='main', anchor=.5, marks=0, tone=1): Line {
  return {text,d,size,voice,anchor,marks,tone};
}
function arc(r:number, from:number, to:number) {
  const at = (angle:number) => {
    const a=angle*Math.PI/180;
    return (540+r*Math.cos(a))+' '+(720+r*Math.sin(a));
  };
  return 'M'+at(from)+' A'+r+' '+r+' 0 0 '+Number(to>from)+' '+at(to);
}
// A travelling displacement shared by neighbouring baselines. Start on the printed plate.
function wave(t:number, delay:number) {
  const u=Math.min(1,t/1.2);
  return u*u*(3-2*u) * Math.sin(t*1.32-delay);
}
export const plates = [
  {id:'passage', en:'Passage', zh:'接续', font:'cormorant', lines:[
    line('A little room', t=>`M116 1127 Q${135+61*wave(t,0)} 955 ${245+31*wave(t,1)} ${791+24*wave(t,1)}`, 59,'roman',.1,1),
    line('to grow in the space between us.', t=>`M${222+31*wave(t,1)} ${889+24*wave(t,1)} C${366+56*wave(t,1.9)} ${642+48*wave(t,1.9)} 580 ${470+62*wave(t,2.7)} 877 ${444+28*wave(t,3.6)}`, 47,'main',.35),
    line('A letter from here', t=>`M565 ${577+51*wave(t,2.75)+16*wave(t,1.35)**2} Q765 ${470+37*wave(t,3.1)} 989 ${521+34*wave(t,3.86)}`, 36,'roman',.35,0,.85),
    line('to wherever you are.', t=>`M700 ${578+45*wave(t,3.04)+14*wave(t,1.35)**2} Q859 ${528+36*wave(t,3.57)} 1010 ${604+47*wave(t,4.45)}`, 43,'script',.5,1),
  ]},
  {id:'orbit',en:'Orbit',zh:'断环',font:'inter',lines:[
    line('THE DISTANCE',arc(349,-108,-39),42,'main',.85,1),
    line('BETWEEN US',arc(298,-98,-45),37,'main',.25,0,.72),
    line('A SMALL TURN',arc(350,-34,29),42,'main',.5,0,.58),
    line('BRINGS YOU',arc(292,-41,23),37,'main',.1,1),
    line('CLOSER',arc(321,27,70),39,'main',.32),
    line('AND BACK',arc(394,75,111),35,'main',.5,0,.64),
    line('TO THE PLACE',arc(331,122,192),42,'main',.8,1),
    line('WE BEGAN',arc(281,116,169),39,'main',.1,0,.65),
  ]},
  {id:'ligature',en:'Ligature',zh:'拼接',font:'bodoni',lines:[
    line('come', 'M76 568 C276 310 549 302 758 418', 227,'main',.46),
    line('a little', 'M235 762 C392 594 727 488 952 626', 165,'script',.62,1),
    line('closer.', 'M127 1055 C385 807 765 981 1003 733', 234,'main',.5),
  ]},
  {id:'interleave',en:'Interleave',zh:'交错',font:'cormorant',lines:[
    line('I was on my way', t=>`M60 ${443+96*wave(t,0)} C215 ${443+110*wave(t,.7)} 279 631 472 671`, 58,'main',.9,1),
    line('to meet you.', t=>`M489 674 C702 716 704 ${415-105*wave(t,2.1)} 1017 ${403-97*wave(t,2.8)}`, 73,'script',.05,1),
    line('I was already', t=>`M56 ${1086-98*wave(t,2.8)} C299 ${1011-108*wave(t,2.1)} 224 741 486 744`, 72,'script',.96,1),
    line('on my way to you.', t=>`M497 744 C713 755 755 ${995+112*wave(t,.7)} 1024 ${992+102*wave(t,0)}`, 57,'main',.06,1),
  ]},
  {id:'constellation',en:'Constellation',zh:'星图',font:'cormorant',lines:[
    line('When I move,', 'M104 567 Q208 324 476 263', 64,'main',.2,1),
    line('what moves', 'M566 268 Q779 293 902 492', 62,'script',.6,1),
    line('with me?', 'M476 754 Q771 688 946 552', 79,'main',.72,1),
    line('A thread,', 'M129 912 Q244 733 398 762', 47,'roman',.56,1),
    line('a breath,', 'M173 977 Q337 1151 521 1111', 50,'main',.23,1),
    line('a small change of light.', 'M567 1132 Q798 1098 963 889', 39,'main',.3,1),
  ]},
] as const satisfies readonly {id:string;en:string;zh:string;font:StrandFont;lines:Line[]}[];

export function lineMotion(plate:typeof plates[number]['id'], i:number, t:number) {
  if (plate==='orbit') {
    const inner=i===1 || i===3 || i===7;
    // Clear the adjacent track before the two sets of arcs pass one another.
    const scale=inner ? 1-.12*(1-Math.cos(Math.min(Math.PI,t*2.6)))/2 : 1;
    const turn=inner ? -9*t : i===5 ? 6*t : 12*t;
    return `translate(540 720) rotate(${turn}) scale(${scale}) translate(-540 -720)`;
  }
  if (plate==='ligature') {
    const pull=(1-Math.cos(1.21*t))*.5;
    if (i===1) return `translate(${52*wave(t,.85)} 0) rotate(${-4*wave(t,.5)} 580 615)`;
    const sign=i===0 ? 1 : -1;
    return `translate(${sign*68*pull} ${sign*45*pull}) rotate(${sign*5*pull} 540 680)`;
  }
  if (plate==='constellation') {
    const phase=i*Math.PI/3;
    const reach=wave(t,phase);
    const turn=wave(t,phase+.8);
    return `translate(${-46*reach*Math.cos(phase)} ${-56*reach*Math.sin(phase)}) rotate(${6.5*turn} 540 720)`;
  }
}

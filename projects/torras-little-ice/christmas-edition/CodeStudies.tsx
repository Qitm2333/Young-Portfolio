import type { ReactNode } from 'react';
import { CodeLine } from '../motion-edition/WeekdayField';
import type { weekdayDelays } from '../inline-notes/weekdayTiming';

export const codeLayouts = [
  { id: 'switch', key: 'G', en: 'Switch', zh: '圣诞开关' },
  { id: 'class', key: 'H', en: 'Class', zh: '冬日类' },
  { id: 'async', key: 'I', en: 'Async / Await', zh: '异步雪夜' },
] as const;
export type CodeLayout = typeof codeLayouts[number]['id'];

// Each column is one reading, in order from Christmas Eve to the trip home.
const sounds = {
  bell: ['"ding dong"', '"rustle"', '"toot toot"'],
  first: ['"the door"', '"the gift"', '"the gate"'],
  steps: ['"tiptoe"', '"pitter patter"', '"footsteps"'],
  whisper: ['"ho ho ho"', '"morning!"', '"goodbye"'],
  reply: ['"come in"', '"five more minutes"', '"see you soon"'],
  treat: ['🍪', '🥛', '💌'],
  face: ['(˶>﹏<˶)', '(っ˘ᵕ˘)っ', '(づ◡‿◡)づ'],
};
const wishes = {
  tree: ['"fir"', '"pine"', '"evergreen"'],
  light: ['"candlelight"', '"warm gold"', '"starlight"'],
  ribbon: ['"red velvet"', '"gold thread"', '"a shoelace"'],
  gift: ['🎁', '🧸', '💌'],
  note: ['"gather close"', '"stay awhile"', '"come home"'],
  hug: ['(っ˘ᵕ˘)っ', '(づ◡‿◡)づ', '(˶>﹏<˶)'],
};
const journeys = {
  time: ['"23:59"', '"08:00"', '"17:25"'],
  arrival: ['"first snow"', '"daybreak"', '"the train"'],
  light: ['🕯️', '☀️', '🏮'],
  path: ['"the bells"', '"tiny feet"', '"the tracks"'],
  place: ['"by the fire"', '"downstairs"', '"at your door"'],
  words: ['"make a wish"', '"it’s yours"', '"i’m home"'],
  face: ['(づ◡‿◡)づ', '(˶>﹏<˶)', '(っ˘ᵕ˘)っ'],
};
export function codeLabel(layout: CodeLayout, index: number) {
  const copy = { switch: sounds, class: wishes, async: journeys }[layout];
  return [layout, ...Object.values(copy).map(values => values[index])].join(' ');
}

type StudyProps = {
  layout: CodeLayout;
  field: (cue: keyof typeof weekdayDelays, labels: string[]) => ReactNode;
  output: (role: 'mood' | 'gift' | 'snow' | 'extra', delay: number, values?: string[], kind?: 'face' | 'emoji' | 'text') => ReactNode;
};

// The upper lines push their neighbours right, the replies push left. Keep
// punctuation inside CodeLine so it travels with the measured fold edge.
export function CodeStudy({ layout, field, output }: StudyProps) {
  const keyword = (text: string) => <span className="code-keyword">{text}</span>;
  const value = (cue: Parameters<typeof field>[0], words: string[], italic = false) =>
    <span className={italic ? 'weekday-plans' : 'code-value'}>{field(cue, words)}</span>;
  const snowfall = (left: string, right: string) => <div className="weekday-paper weekday-program">
    <div className="tiny-tree"><span>{left}</span>{output('snow', 460)}<span>{right}</span></div>
  </div>;
  switch (layout) {
    case 'switch': return <>
      <div className="weekday-primary weekday-program">
        <CodeLine before="listen();" after={<>// a sound at the <em className="print-aside">window</em>, just past twelve, listen</>}>{keyword('switch ')}(<span className="weekday-today">sound</span>{') {'}</CodeLine>
        <CodeLine className="weekday-indent" before="bell.ring();" after="// once, twice, then once again in the distance">{keyword('case ')}{value('day', sounds.bell)}:</CodeLine>
        <CodeLine className="code-nested" before="// who's there?" after="// a little wider, just in case someone is there">{keyword('return ')}<span className="weekday-action">open</span>{output('mood', 0, sounds.first, 'text')};</CodeLine>
        <CodeLine className="weekday-indent" before="on the roof" after="// as quiet as a mouse on the stairs tonight">{keyword('case ')}{value('energy', sounds.steps)}:</CodeLine>
        <CodeLine className="code-nested" before="// hold still" after="// don't wake the whole house before dawn">{keyword('return ')}<span className="weekday-action">hush</span>{output('extra', 210, sounds.face, 'face')};</CodeLine>
      </div>
      {snowfall('// outside, the snow goes ', ';  // shh, listen again, can you hear it?')}
      <div className="weekday-reply weekday-program">
        <CodeLine className="code-inset" before="// somewhere, a familiar voice on the other side of the door" after="break;">{keyword('case ')}{value('pace', sounds.whisper)}:</CodeLine>
        <CodeLine before="// with a mouthful of gingerbread and a smile" after="// xo">{keyword('return ')}say({value('take', sounds.reply, true)});</CodeLine>
        <CodeLine className="code-inset" before={<>// and if all you can hear from here is the <em className="print-aside">falling snow</em></>} after="// still">{keyword('default')}:</CodeLine>
        <CodeLine before="// leave a little something sweet by the empty glass" after="// here">{keyword('return ')}<span className="weekday-action">leave</span>{output('gift', 680, sounds.treat)};</CodeLine>
        <CodeLine className="code-outdent" before="// somewhere beyond the rooftops, a little bell rings again" after="listen();">{'}'}</CodeLine>
      </div>
    </>;
    case 'class': return <>
      <div className="weekday-primary weekday-program">
        <CodeLine before="export" after="// a small box for the longest night">{keyword('class ')}<span className="weekday-today">ChristmasWish</span>{' {'}</CodeLine>
        <CodeLine className="weekday-indent" before="evergreen;" after={<>// the smell of the <em className="print-aside">forest</em> in our living room</>}><span className="weekday-field-name">tree</span> = {value('day', wishes.tree)};</CodeLine>
        <CodeLine className="weekday-indent" before="glow();" after="// one for every window along the street"><span className="weekday-field-name">light</span> = {value('energy', wishes.light, true)};</CodeLine>
        <CodeLine className="weekday-indent" before="tie a bow;" after="// twice around the lid, then a little bow"><span className="weekday-field-name">ribbon</span> = {value('plans', wishes.ribbon)};</CodeLine>
        <CodeLine className="weekday-indent" before="for you;" after="// no peeking until tomorrow morning"><span className="weekday-field-name">inside</span> = {output('mood', 0, wishes.gift, 'emoji')};</CodeLine>
      </div>
      {snowfall('// wrap it in a layer of ', ';  // fold along the edge of the paper')}
      <div className="weekday-reply weekday-program">
        <CodeLine className="code-inset" before="// pull the loose end of the ribbon and watch the knot disappear" after="// slowly"><span className="weekday-action">share</span>{'() {'}</CodeLine>
        <CodeLine before="// a note tucked between two sheets of paper" after="// dear">say({value('pace', wishes.note, true)});</CodeLine>
        <CodeLine before={<>// the part of a present that never quite <em className="print-aside">fits in a box</em></>} after="// xo">{keyword('return ')}{output('gift', 490, wishes.hug, 'face')};</CodeLine>
        <CodeLine className="code-inset" before="// leave the wrapping paper on the floor for the cat to find" after="// again">{'}'}</CodeLine>
        <CodeLine className="code-outdent" before="// fold this note away and open it again next christmas" after="new ChristmasWish();">{'}'}</CodeLine>
      </div>
    </>;
    case 'async': return <>
      <div className="weekday-primary weekday-program">
        <CodeLine before="start();" after="// the night before christmas, all is still">{keyword('async ')}function <span className="weekday-today">christmasEve</span>{'() {'}</CodeLine>
        <CodeLine className="weekday-indent" before="tick();" after="// the small hand holds still for a moment">{keyword('const ')}time = {value('day', journeys.time)};</CodeLine>
        <CodeLine className="weekday-indent" before="// almost" after="// outside the window, the softest glow">{keyword('await ')}<span className="weekday-action">waitFor</span>{output('mood', 0, journeys.arrival, 'text')};</CodeLine>
        <CodeLine className="weekday-indent" before="dusk();" after={<>// a little <em className="print-aside">light</em> to find the way through the dark</>}>{keyword('await ')}<span className="weekday-action">light</span>{output('extra', 205, journeys.light, 'emoji')};</CodeLine>
        <CodeLine className="weekday-indent" before="// hurry" after="// one step at a time, then another">{keyword('await ')}follow({value('plans', journeys.path, true)});</CodeLine>
      </div>
      {snowfall('// time passes, snow += ', ';  // a little more slowly than before')}
      <div className="weekday-reply weekday-program">
        <CodeLine before="// not far now, a warm square of light by the door" after="// here">{keyword('await ')}meet({value('pace', journeys.place)});</CodeLine>
        <CodeLine before="// the smallest voice in the room says it first" after="// softly">{keyword('await ')}say({value('take', journeys.words, true)});</CodeLine>
        <CodeLine before={<>// stay with me, hold that thought for <em className="print-aside">one more second</em></>} after="// 00:00">{keyword('return ')}{output('gift', 630, journeys.face, 'face')};</CodeLine>
        <CodeLine className="code-inset" before="// after a moment the clock starts ticking again, very quietly" after="// done">{'}'}</CodeLine>
        <CodeLine before="// while the rest of the world is still fast asleep" after="// replay"><span className="weekday-action">christmasEve</span>();</CodeLine>
      </div>
    </>;
  }
}

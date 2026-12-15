import { type ReactNode } from 'react';
import { cabin, pine, Print, ridge } from './Winter';
import { set } from './fold';

// Identical tiles on either side keep the scenery moving as the camera follows the train.
function Track({ span, speed, children }: { span: number; speed: number; children: ReactNode }) {
  return <g data-span={span} data-speed={speed}>
    {[-1,0,1].map(tile => <g key={tile} transform={'translate(' + tile * span + ' 0)'}>{children}</g>)}
  </g>;
}
const carriage = [
  ' .------------------. ',
  ' | ##  ##  ##  ##   | ',
  '=|__________________|=',
  '   (o)          (o)   ',
];
const engine = [
  '  ______        _     ',
  ' | ____ |      [_]    ',
  ' || ## ||_______|_    ',
  '=|______|========|#>  ',
  '   (O)   (O)  (o) \\_ ',
];
const smoke = ['.', '°', 'o', 'O', '˚', '·'];
// Thin lines of cloud part around the moon. Keep the punctuation on a
// fixed grid so that the edge of the moon stays round at mobile sizes.
function WinterSky() {
  const stars = [[-484,-403,26],[-420,-286,17],[-342,-330,32],[-45,-341,20],[59,-434,32],
    [162,-299,23],[252,-377,16],[331,-424,26],[406,-334,36],[480,-395,15],[600,-287,28],[-645,-412,23]];
  return <g className="winter-sky">
    <g transform="translate(-185 -378)">
      <Print x={-75} y={-65} size={25} tone="full-moon" lines={[
        '   .--.   ', '  /    \\  ', ' |      | ', ' |      | ', '  \\    /  ', '   ‘--’   ',
      ]} />
      {[-48,-33,-18,-3,12,27,42].map((y,i) => {
        const edge = 15 + Math.sqrt(67 ** 2 - y ** 2);
        return <g key={y} className="clouds">
          <text x={-edge} y={y} style={{textAnchor: 'end'}}>{'·'.repeat([28,37,40,32,21,28,15][i])}</text>
          <text x={edge} y={y}>{'·'.repeat([38,64,71,51,39,18,23][i])}</text>
        </g>;
      })}
    </g>
    {stars.map(([x,y,size],i) => <text key={i} x={x} y={y} style={{fontSize:size}}>{['☆','°','✧','+'][i%4]}</text>)}
  </g>;
}

const station = [
  '      /\\______',
  '     /  \\     \\',
  '    /_()_\\_____\\',
  '     |   |     |',
  '     | # | # # |',
  '     |___|_____|',
  '     | _ |     |',
  '     ||@|| # # |',
  ' ____||_||_____|_',
];

function Platform() {
  return <g className="platform" transform="translate(605 53)">
    <path className="paper" d="M57 54L95 -6H180L222 54H211V185H69V54Z" />
    <Print x={0} y={0} size={23} tone="station" lines={station} />
  </g>;
}

export function Train() {
  return <g className="village rail-scene" aria-hidden="true">
    <WinterSky />
    <Track speed={12} span={1100}>
      <Print x={-550} y={-268} size={32} tone="ridge" lines={ridge} />
    </Track>
    <Track speed={43} span={1370}>
      <Print x={-575} y={-206} size={23} tone="distant" lines={pine} />
      <Print x={-410} y={-138} size={16} tone="distant" lines={pine} />
      <Print x={-226} y={-173} size={20} tone="cabin" lines={cabin} />
      <Print x={103} y={-185} size={21} tone="fir" lines={pine} />
      <Print x={253} y={-136} size={15} tone="distant" lines={pine} />
      <Print x={404} y={-178} size={21} tone="distant" lines={pine} />
    </Track>
    <Track speed={86} span={1840}>
      <g transform="translate(-82 -10)">
        <path className="paper" d="M65 104L145 38H275V-2H315V38H371L423 105V201H81V105Z" />
        <Print x={0} y={0} size={27} tone="cabin" lines={cabin} />
      </g>
      <Print x={621} y={-20} size={21} tone="fir" lines={pine} />
      <Print x={-527} y={-39} size={23} tone="fir" lines={pine} />
    </Track>
    <g className="locomotive">
      <path className="paper" d="M-578 143H97V120H218V158H321V120H355V158H389V229H-578Z" />
      <Print x={-589} y={147} size={26} tone="coach" lines={carriage} />
      <Print x={-246} y={147} size={26} tone="coach" lines={carriage} />
      <Print x={97} y={123} size={26} tone="engine" lines={engine} />
      <g className="steam">{smoke.map((mark,i) => <text key={i} style={{fontSize: 19 + i * 3}}>{mark}</text>)}</g>
    </g>
    <Track speed={157} span={1080}>
      <Print x={-540} y={232} size={25} tone="tracks" lines={['='.repeat(72), ' |  '.repeat(18)]} />
    </Track>
    <Track speed={179} span={2130}><Platform /></Track>
    <Track speed={218} span={1590}>
      <Print x={-608} y={311} size={31} tone="fence" lines={[' | | | | | | | | |', '-+-+-+-+-+-+-+-+-+', ' | | | | | | | | |']} />
      <Print x={-135} y={343} size={26} tone="fir" lines={['    /\\    /\\', '   /..\\  /  \\',' _/_  _\\/ *  \\__','/   \\/    \\    \\']} />
      <Print x={491} y={328} size={34} tone="fence" lines={[' | | | | | | |', '-+-+-+-+-+-+-+', ' | | | | | | |']} />
    </Track>
  </g>;
}
export function trainClock(host: Element) {
  const layers = Array.from(host.querySelectorAll<SVGGElement>('[data-speed]'), group => ({
    group, speed: Number(group.dataset.speed), span: Number(group.dataset.span),
  }));
  const loco = host.querySelector('.locomotive')!;
  const puffs = Array.from(host.querySelectorAll('.steam text'));
  return (time: number) => {
    const seconds = time / 1000;
    for (const { group, speed, span } of layers) {
      set(group,'transform','translate(' + (span / 2 - ((seconds * speed + span / 2) % span)).toFixed(2) + ' 0)');
    }
    // Most of the travel is apparent motion. Let the nose lead the camera a little.
    const lead = -65 + 131 * (1 - Math.exp(-seconds / 6));
    set(loco, 'transform', 'translate(' + lead.toFixed(2) + ' ' + (1.45 * Math.sin(seconds * 17)).toFixed(2) + ')');
    puffs.forEach((node,i) => {
      const t = (seconds / 2.5 + i / puffs.length) % 1;
      const x = 331 - 243 * t;
      const y = 93 - 82 * Math.sqrt(t) + 6 * Math.sin(t * 12);
      set(node, 'transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      set(node, 'opacity', String(Math.sin(t * Math.PI) ** .55));
    });
  };
}

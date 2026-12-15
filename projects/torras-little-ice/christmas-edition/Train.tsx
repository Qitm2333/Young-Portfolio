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
export function Train() {
  return <g className="village rail-scene" aria-hidden="true">
    <Print x={-336} y={-383} size={29} tone="moon" lines={['  .--.'," /  .’", '|  (  ', ' \\  ’.', '  ‘--’']} />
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
    <g className="locomotive">
      <Print x={-589} y={147} size={26} tone="coach" lines={carriage} />
      <Print x={-246} y={147} size={26} tone="coach" lines={carriage} />
      <Print x={97} y={123} size={26} tone="engine" lines={engine} />
      <g className="steam">{smoke.map((mark,i) => <text key={i} style={{fontSize: 19 + i * 3}}>{mark}</text>)}</g>
    </g>
    <Track speed={157} span={1080}>
      <Print x={-540} y={232} size={25} tone="tracks" lines={['='.repeat(72), ' |  '.repeat(18)]} />
    </Track>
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

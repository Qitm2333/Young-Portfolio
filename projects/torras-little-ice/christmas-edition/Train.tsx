import { cabin, pine, Print, ridge, Track, Village } from './Winter';
import { set } from './fold';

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
function WinterSky() {
  const stars = [[-408,-324,25],[-104,-425,18],[139,-360,31],[382,-298,17],[311,-407,22],[640,-326,27]];
  return <g className="winter-sky">
    <path className="crescent" transform="translate(-233 -368) rotate(-24)"
      d="M10 -43 A44 44 0 1 0 10 43 A44 44 0 0 1 10 -43 Z" />
    {stars.map(([x,y,size],i) => <text key={i} x={x} y={y} style={{fontSize:size}}>{['☆','°','✧'][i%3]}</text>)}
  </g>;
}

type RailStyle = 'train' | 'town' | 'midnight';
const bakery = [
  '    _____________',
  '   /____________/|',
  '   | #   #   # | |',
  '   |___________| |',
  '  / / / / / / /| |',
  '  ¯¯¯¯¯¯¯¯¯¯¯¯¯| |',
  '   | ### |@@|  | /',
  '___|_____|__|__|/ ',
];
const steeple = [
  '     +', '    /|\\', '   /_|_\\', '   | o |', '   |___|______',
  '   |   |\\     \\', '   | # | \\_____\\', '   |   | | # # |', '___|_@_|_|_____|',
];
const birch = ['  \\ | /', ' \\ \\|/ /', '  \\ | /', '   \\|/', '    |', '    |', '   _|_'];
const spruce = ['   /\\','  //\\\\',' ///\\\\\\','  //\\\\',' ///\\\\\\','////\\\\\\\\','   ||'];
function Streets({ variant }: { variant: Exclude<RailStyle, 'train'> }) {
  if (variant === 'town') return <Track speed={89} span={1850}>
    <Print x={-595} y={-104} size={30} tone="station" lines={steeple} />
    <Print x={-252} y={-26} size={24} tone="fir" lines={birch} />
    <Print x={-107} y={-50} size={27} tone="cabin" lines={bakery} />
    <Print x={245} y={-21} size={25} tone="fir" lines={spruce} />
    <Print x={386} y={-69} size={24} tone="cabin" lines={cabin} />
  </Track>;
  return <Track speed={77} span={1700}>
    <Print x={-625} y={-63} size={32} tone="fir" lines={spruce} />
    <Print x={-381} y={-100} size={29} tone="cabin" lines={steeple} />
    <Print x={16} y={-79} size={25} tone="fir" lines={pine} />
    <Print x={196} y={-9} size={23} tone="fir" lines={spruce} />
    <Print x={397} y={-128} size={32} tone="cabin" lines={cabin} />
  </Track>;
}

function Locomotive() {
  return <g className="locomotive">
    <path className="paper" d="M-578 143H97V120H218V158H321V120H355V158H389V229H-578Z" />
    <Print x={-589} y={147} size={26} tone="coach" lines={carriage} />
    <Print x={-246} y={147} size={26} tone="coach" lines={carriage} />
    <Print x={97} y={123} size={26} tone="engine" lines={engine} />
    <g className="steam">{smoke.map((mark,i) => <text key={i} style={{fontSize: 19 + i * 3}}>{mark}</text>)}</g>
  </g>;
}

export function Train({ variant, landscape }: { variant: RailStyle; landscape: boolean }) {
  if (variant === 'train') return <Village landscape={landscape}>
    {/* Scale around the engine tip and wheel baseline so the framing and rail stay fixed. */}
    <g className="rail-scene local-train" transform="translate(355 356) scale(1.32) translate(-409 -229)">
      <Locomotive />
    </g>
    <Track speed={132} span={1140}>
      <Print x={-570} y={348} size={19} tone="rail" lines={['_'.repeat(100), '  |  '.repeat(20)]} />
    </Track>
  </Village>;
  return <g className="village rail-scene" aria-hidden="true">
    <WinterSky />
    <Track speed={12} span={1100}>
      <Print x={-550} y={-268} size={32} tone="ridge" lines={ridge} />
    </Track>
    <Track speed={43} span={1520}>
      <Print x={-511} y={-162} size={16} tone="distant" lines={pine} />
      <Print x={-407} y={-192} size={19} tone="distant" lines={pine} />
      <Print x={344} y={-148} size={15} tone="distant" lines={pine} />
    </Track>
    <Streets variant={variant} />
    <Locomotive />
    <Track speed={157} span={1080}>
      <Print x={-540} y={232} size={25} tone="tracks" lines={['='.repeat(72), ' |  '.repeat(18)]} />
    </Track>
    <Track speed={201} span={1470}>
      {variant === 'midnight' && <Print x={-34} y={291} size={32} tone="bridge" lines={['  ___     ___     ___     ___     ___     ___     ___    ', ' /   \\   /   \\   /   \\   /   \\   /   \\   /   \\   /   \\   ', '|     | |     | |     | |     | |     | |     | |     |']} />}
      <Print x={-405} y={320} size={26} tone="fence" lines={[' | | | | | | | |', '-+-+-+-+-+-+-+-+', ' | | | | | | | |']} />
    </Track>
  </g>;
}
export function trainClock(host: Element) {
  const layers = Array.from(host.querySelectorAll<SVGGElement>('[data-speed]'), group => ({
    group, speed: Number(group.dataset.speed), span: Number(group.dataset.span),
  }));
  const loco = host.querySelector('.locomotive')!;
  const local = !!host.querySelector('.local-train');
  const puffs = Array.from(host.querySelectorAll('.steam text'));
  return (time: number) => {
    const seconds = time / 1000;
    const camera = local ? seconds - 4.4 : seconds;
    for (const { group, speed, span } of layers) {
      set(group,'transform','translate(' + (span / 2 - ((camera * speed + span * 1.5) % span)).toFixed(2) + ' 0)');
    }
    // Track the engine continuously, with a small change in framing as the camera catches up.
    const x = local ? 16 * Math.sin(seconds * .52) : -31;
    set(loco, 'transform', 'translate(' + x.toFixed(2) + ' ' + (1.15 * Math.sin(seconds * 17)).toFixed(2) + ')');
    puffs.forEach((node,i) => {
      const t = (seconds / 2.5 + i / puffs.length) % 1;
      const x = 331 - 243 * t;
      const y = 93 - 82 * Math.sqrt(t) + 6 * Math.sin(t * 12);
      set(node, 'transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      set(node, 'opacity', String(Math.sin(t * Math.PI) ** .55));
    });
  };
}

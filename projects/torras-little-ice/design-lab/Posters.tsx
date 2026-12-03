import React, { useId } from 'react';
import flowers from './assets/flowers.webp';
import leaves from './assets/leaves.webp';
import { ACID, INK, PAPER, RED, LOOP_MS, clamp, shapeFrame, openFrame, smooth } from './motion';

type ShapeProps = { time: number; x: number; y: number; spread: number; scale?: number; color?: string; stroke?: number; offset?: number; staticOpen?: boolean };
function Shape({ time, x, y, spread, scale = 1, color = INK, stroke = 5, offset = 0, staticOpen = false }: ShapeProps) {
  const frame = staticOpen ? openFrame(spread) : shapeFrame(time, spread, offset);
  return <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={frame.path} /><path d={frame.path} transform="rotate(180)" />
  </g>;
}
function Folio({ number, light = false }: { number: string; light?: boolean }) {
  return <g fill={light ? PAPER : INK} className="folio">
    <text x="64" y="88">LITTLE ICE / LAB</text><text x="1016" y="88" textAnchor="end">FORM STUDIES — {number}</text>
    <path d="M64 1289 H1016" stroke={light ? PAPER : INK} strokeWidth="1" opacity=".4" />
    <text x="64" y="1343">YOUNG / 2026</text><text x="1016" y="1343" textAnchor="end">IN BETWEEN.</text>
  </g>;
}
function Flower({ x, y, r = 56, rotation = 0, color = RED }: { x: number; y: number; r?: number; rotation?: number; color?: string }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotation})`} fill={color}>
    {[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cy={-r * .46} rx={r * .25} ry={r * .54} transform={`rotate(${a})`} />)}
    <circle r={r * .17} fill={PAPER} />
  </g>;
}
function Typography({ time }: { time: number }) {
  const frame = shapeFrame(time, 254);
  const width = clamp(frame.extension / 254);
  const label = smooth((frame.extension - 65) / 145);
  const shift = width * 108;
  return <>
    <rect width="1080" height="1440" fill={PAPER} />
    <Folio number="01" />
    <text className="display-heavy" x="54" y="421" fontSize="337" letterSpacing="-22">make</text>
    <g transform={`translate(${51 + shift} 0)`}>
      <text className="display-heavy" x="0" y="1020" fontSize="329" letterSpacing="-20">room.</text>
    </g>
    <g transform={`translate(${540 - shift * .25} 665)`}>
      <Shape time={time} x={0} y={0} spread={254} scale={1.49} stroke={8.6} color={RED} />
      <g opacity={label}>
        <text x="0" y="34" textAnchor="middle" fontSize="113" letterSpacing="-6" className="display-medium">for more</text>
        <Flower x={377} y={4} r={47} rotation={width * 30} />
      </g>
    </g>
    <g transform={`translate(${68 + width * 35} 1177)`}>
      <text x="0" y="0" fontSize="30" className="display-medium">留一点，余地。</text>
      <path d={`M330 -10 H${702 + width * 45} m-18 -12 18 12 -18 12`} fill="none" stroke={INK} strokeWidth="2.5" />
      <Shape time={0} staticOpen x={868} y={-12} spread={5} scale={.34} stroke={8} />
    </g>
  </>;
}
function PhotoPoem({ time }: { time: number }) {
  const id = useId().replace(/:/g, '');
  const frame = shapeFrame(time, 230, 1350);
  const open = clamp(frame.extension / 230);
  const reveal = smooth((open - .13) / .6);
  const photoWidth = 216 + open * 666;
  const photoHeight = 246 + open * 394;
  const photoX = 540 - photoWidth / 2;
  const photoY = 834 - photoHeight / 2;
  const shoulder = photoHeight * .25 * (1 - open);
  const photoClip = `M540 ${photoY} L${photoX + photoWidth - 8} ${photoY + shoulder - 4} Q${photoX + photoWidth} ${photoY + shoulder} ${photoX + photoWidth} ${photoY + shoulder + 8} V${photoY + photoHeight - shoulder - 8} Q${photoX + photoWidth} ${photoY + photoHeight - shoulder} ${photoX + photoWidth - 8} ${photoY + photoHeight - shoulder + 4} L540 ${photoY + photoHeight} L${photoX + 8} ${photoY + photoHeight - shoulder + 4} Q${photoX} ${photoY + photoHeight - shoulder} ${photoX} ${photoY + photoHeight - shoulder - 8} V${photoY + shoulder + 8} Q${photoX} ${photoY + shoulder} ${photoX + 8} ${photoY + shoulder - 4}Z`;
  const drift = Math.sin(time / LOOP_MS * Math.PI * 2) * 14;
  return <>
    <defs>
      <clipPath id={`${id}-photo`}><path d={photoClip} /></clipPath>
      <clipPath id={`${id}-leaf`}><rect x="350" y="227" width="152" height="112" /></clipPath>
      <clipPath id={`${id}-flower`}><rect x="350" y="362" width="105" height="85" /></clipPath>
    </defs>
    <rect width="1080" height="1440" fill={PAPER} />
    <Folio number="02" />
    <text x="65" y="303" className="display-medium" fontSize="84" letterSpacing="-4">a little</text>
    <image href={leaves} x="350" y="178" width="152" height="216" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-leaf)`} />
    <text x="535" y="303" className="display-medium" fontSize="84" letterSpacing="-4">wild.</text>
    <text x="65" y="431" className="display-medium" fontSize="84" letterSpacing="-4">a little</text>
    <image href={flowers} x="350" y="312" width="105" height="170" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-flower)`} />
    <text x="487" y="431" className="display-medium" fontSize="84" letterSpacing="-4">out of line.</text>
    <g clipPath={`url(#${id}-photo)`}>
      <image href={flowers} x="76" y={475 + drift} width="928" height="760" preserveAspectRatio="xMidYMid slice" />
      <rect x="76" y="514" width="928" height="640" fill="#b34320" opacity=".06" />
      <text x="100" y="1068" className="display-heavy" fontSize="250" letterSpacing="-15" fill={PAPER}>bloom.</text>
    </g>
    <Shape time={time} x={540} y={834} spread={230} offset={1350} scale={1.62} color={RED} stroke={5.5} />
    <g opacity={reveal}>
      <Flower x={936} y={567} r={68} rotation={-open * 35} color={RED} />
      <text x="82" y="1226" fontSize="29" letterSpacing="-.6">在缝隙里，自由生长。</text>
      <text x="1000" y="1226" textAnchor="end" fontSize="23" className="mono">↗ FIG. 02</text>
    </g>
  </>;
}

type BandCell = { label: string; width: number; color: string; photo?: string; flower?: boolean; outline?: boolean };
const rows: { y: number; phase: number; cells: BandCell[] }[] = [
  { y: 334, phase: 0, cells: [
    { label: 'PLAY', width: 330, color: RED }, { label: 'MORE', width: 300, color: ACID }, { label: '', width: 174, color: PAPER, flower: true }, { label: '↗', width: 200, color: '#b8b7f1' },
  ] },
  { y: 491, phase: 1.6, cells: [
    { label: 'a little', width: 330, color: PAPER, outline: true }, { label: 'wild', width: 270, color: '#b8b7f1' }, { label: '', width: 210, color: PAPER, photo: leaves }, { label: '↔', width: 300, color: RED },
  ] },
  { y: 648, phase: 3.1, cells: [
    { label: '', width: 185, color: PAPER, flower: true }, { label: 'IN', width: 225, color: ACID }, { label: 'BETWEEN', width: 550, color: RED }, { label: '', width: 190, color: PAPER, photo: flowers },
  ] },
  { y: 983, phase: 4.2, cells: [
    { label: 'MAKE', width: 330, color: '#b8b7f1' }, { label: 'ROOM', width: 400, color: ACID }, { label: '', width: 184, color: PAPER, photo: leaves }, { label: '+', width: 210, color: PAPER },
  ] },
  { y: 1140, phase: 5.7, cells: [
    { label: '留白', width: 270, color: RED }, { label: '', width: 210, color: PAPER, flower: true }, { label: '…', width: 220, color: PAPER, outline: true }, { label: 'and more.', width: 410, color: '#b8b7f1' },
  ] },
];
function Band({ row, time, index }: { row: typeof rows[number]; time: number; index: number }) {
  const id = useId().replace(/:/g, '');
  const travel = Math.sin(time / LOOP_MS * Math.PI * 2 + row.phase);
  let cursor = -75 + travel * 47;
  return <g>
    {row.cells.map((cell, i) => {
      const delta = Math.sin(time / LOOP_MS * Math.PI * 2 + row.phase + i * 1.7) * 25;
      const width = cell.width + delta;
      const x = cursor;
      cursor += width + 6;
      const halfWidth = width / 2;
      const h = 132, r = 27;
      // A filled enclosure uses the same six-sided vocabulary. Its top and
      // bottom remain horizontal while neighboring words redistribute width.
      const path = `M${x + r} ${row.y - h / 2} H${x + width - r} Q${x + width - 14} ${row.y - h / 2} ${x + width - 7} ${row.y - h / 2 + 15} L${x + width + 12} ${row.y - 12} Q${x + width + 18} ${row.y} ${x + width + 12} ${row.y + 12} L${x + width - 7} ${row.y + h / 2 - 15} Q${x + width - 14} ${row.y + h / 2} ${x + width - r} ${row.y + h / 2} H${x + r} Q${x + 14} ${row.y + h / 2} ${x + 7} ${row.y + h / 2 - 15} L${x - 12} ${row.y + 12} Q${x - 18} ${row.y} ${x - 12} ${row.y - 12} L${x + 7} ${row.y - h / 2 + 15} Q${x + 14} ${row.y - h / 2} ${x + r} ${row.y - h / 2}Z`;
      return <g key={i}>
        <defs><clipPath id={`${id}-${i}`}><path d={path} /></clipPath></defs>
        {cell.outline ? <g stroke={PAPER} strokeWidth="4" fill="none" strokeLinecap="round"><path d={`M${x + 29} ${row.y - 56} Q${x + 7} ${row.y - 50} ${x + 7} ${row.y - 25} V${row.y + 25} Q${x + 7} ${row.y + 50} ${x + 29} ${row.y + 56}`} /><path d={`M${x + width - 29} ${row.y - 56} Q${x + width - 7} ${row.y - 50} ${x + width - 7} ${row.y - 25} V${row.y + 25} Q${x + width - 7} ${row.y + 50} ${x + width - 29} ${row.y + 56}`} /></g> : <path d={path} fill={cell.color} stroke={cell.color} strokeWidth="2" />}
        {cell.photo ? <image href={cell.photo} x={x - 18} y={row.y - h / 2} width={width + 36} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-${i})`} />
          : cell.flower ? <Flower x={x + halfWidth} y={row.y} r={60} rotation={travel * 20 + i * 10} />
          : <text x={x + halfWidth} y={row.y + 23} textAnchor="middle" className="display-medium" fontSize={cell.label.length > 6 ? 66 : 77} letterSpacing="-4" fill={cell.outline ? PAPER : INK}>{cell.label}</text>}
      </g>;
    })}
    {index === 2 && <Shape time={time} x={996 + travel * 15} y={row.y} spread={15} scale={.6} color={PAPER} stroke={5} />}
  </g>;
}
function GraphicBands({ time }: { time: number }) {
  return <>
    <rect width="1080" height="1440" fill={INK} />
    <Folio number="03" light />
    <text x="64" y="197" fill={PAPER} fontSize="31" letterSpacing="-.8">Space is a moving thing.</text>
    {rows.map((row, index) => <Band key={index} row={row} index={index} time={time} />)}
    <g fill={PAPER}><text x="64" y="833" className="display-medium" fontSize="71" letterSpacing="-3">不必，排得太满。</text>
      <text x="1016" y="831" fontSize="33" textAnchor="end">↙</text></g>
  </>;
}

export const STUDIES = [
  { id: 'type', name: 'Make room.', label: '字与符号', section: 'TYPE / SPACE', component: Typography },
  { id: 'image', name: 'A little wild.', label: '图像嵌句', section: 'IMAGE / POEM', component: PhotoPoem },
  { id: 'rhythm', name: 'In between.', label: '疏密与节奏', section: 'FORM / RHYTHM', component: GraphicBands },
];
export function Poster({ index, time }: { index: number; time: number }) {
  const Study = STUDIES[index].component;
  return <svg className={`design-poster poster-${STUDIES[index].id}`} viewBox="0 0 1080 1440" role="img" aria-label={`${STUDIES[index].name} ${STUDIES[index].label}`}><Study time={time} /></svg>;
}

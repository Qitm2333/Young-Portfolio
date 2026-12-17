import type { ReactNode } from 'react';


export function Track({ span, speed, children }: { span: number; speed: number; children: ReactNode }) {
  if (!speed) return <>{children}</>;
  return <g data-span={span} data-speed={speed}>
    {[-1,0,1].map(tile => <g key={tile} transform={'translate(' + tile * span + ' 0)'}>{children}</g>)}
  </g>;
}

export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const far = 'var(--far-ink)', mid = 'var(--mid-ink)', near = 'var(--near-ink)';
export const pine = 'var(--tree-ink)', red = 'var(--coach-ink)', gold = 'var(--star-ink)';

// Mark the centre of each block, rather than a left margin, so differently
// sized pieces of type can share a roofline, a clock face or a pier.
export function Block({ x, y, size, rows, ink = mid }: {
  x: number; y: number; size: number; rows: string[]; ink?: string;
}) {
  const width = Math.max(...rows.map(line => line.length));
  return <g transform={'translate(' + x + ' ' + y + ')'} color={ink}>
    {rows.map((line, i) => <text key={i} y={i * size * .93} x={-width * size * .3} style={{fontSize: size}}>
      {line.split(/([#@*]+)/).map((run, j) => <tspan key={j} data-lit-window={run[0] === '#' ? i * 13 + j : undefined} fill={run[0] === '#' ? 'var(--window-ink)' : run[0] === '@' ? red : run[0] === '*' ? gold : undefined}>{run}</tspan>)}
    </text>)}
  </g>;
}

export function Mark({ x, y, size, children, ink = mid, angle = 0 }: {
  x: number; y: number; size: number; children: string; ink?: string; angle?: number;
}) {
  return <text transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
    style={{fontSize: size, textAnchor:'middle', fill:ink}}>{children}</text>;
}

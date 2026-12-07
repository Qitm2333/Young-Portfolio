import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Run from any directory: node projects/loose-connections/render-cover.mjs
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom' });
try {
  const { ORIGINAL, PALETTES, pieceHeight, waveY } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
  const { Glyph } = await server.ssrLoadModule('/projects/loose-connections/Glyph.tsx');
  const { PrintDefinitions, Paper } = await server.ssrLoadModule('/projects/loose-connections/Print.tsx');
  const h = React.createElement;
  const palette = PALETTES[0], width = 1200, height = 900;
  const curve = Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${i * 10} ${waveY(i * 10, width, 0, 67, 'breeze') + 150}`).join(' ');
  const strands = ORIGINAL.map((strand, i) => {
    const x = width * (i + .7) / 5.4;
    let y = waveY(x, width, 0, 67, 'breeze') + 150;
    const marks = [h('circle', { key: 'node', cx: x, cy: y, r: 10, fill: palette.colors[[1, 3, 0, 1, 3][i]] }),
      h('path', { key: 'link', d: `M${x} ${y + 15}v29`, stroke: palette.ink, strokeWidth: 1 })];
    y += 44;
    strand.pieces.forEach((piece, j) => {
      marks.push(h('g', { key: j, transform: `translate(${x} ${y})` }, h(Glyph, { piece, color: palette.colors[piece.color] })));
      y += pieceHeight(piece) + 14;
    });
    marks.push(h('path', { key: 'tail', d: `M${x} ${y}v30`, stroke: palette.ink }),
      h('circle', { key: 'end', cx: x, cy: y + 40, r: 5, fill: palette.colors[i % 4] }));
    return h('g', { key: i }, marks);
  });
  const cover = renderToStaticMarkup(h('svg', { xmlns: 'http://www.w3.org/2000/svg', width, height, viewBox: `0 0 ${width} ${height}`, fontFamily: 'Arial,sans-serif' },
    h('defs', {}, h(PrintDefinitions, { paper: palette.paper }), h('linearGradient', { id: 'thread' },
      h('stop', { stopColor: palette.colors[3] }), h('stop', { offset: '.5', stopColor: palette.colors[1] }), h('stop', { offset: '1', stopColor: palette.colors[0] }))),
    h(Paper, { width, height, color: palette.paper }),
    h('text', { x: 62, y: 70, fill: palette.ink, fontSize: 10, letterSpacing: 2 }, 'GENERATIVE STUDY / 001'),
    h('text', { x: 60, y: 145, fill: palette.ink, fontFamily: 'Georgia,serif', fontSize: 67, letterSpacing: -3 }, 'Loose ', h('tspan', { fontStyle: 'italic' }, 'connections.')),
    h('path', { d: 'M1090 103V145M1069 124H1111M1075 109 1105 139M1105 109 1075 139', stroke: palette.colors[0], strokeWidth: 2 }),
    h('path', { d: curve, stroke: 'url(#thread)', strokeWidth: 2.5, fill: 'none' }),
    ...strands,
    h('path', { d: 'M62 808H1138', stroke: palette.ink, opacity: .2 }),
    h('text', { x: 62, y: 842, fontSize: 10, letterSpacing: 1.5, fill: palette.ink }, 'A LITTLE STRUCTURE. A LITTLE FREEDOM.'),
    h('text', { x: 1138, y: 842, textAnchor: 'end', fontSize: 10, fill: palette.ink }, 'COMPOSITION 001'),
  ));
  const output = path.join(root, 'public/project-assets/loose-connections');
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'cover.svg'), cover);
  await sharp(Buffer.from(cover)).webp({ quality: 92 }).toFile(path.join(output, 'cover.webp'));
  console.log('Updated print-textured vector cover and 1200 × 900 WebP');
} finally {
  await server.close();
}

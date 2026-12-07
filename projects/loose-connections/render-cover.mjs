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
  const { ORIGINAL, PALETTES, FORMATS, compositionScale, pieceHeight, waveY, hangingX } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
  const { Glyph } = await server.ssrLoadModule('/projects/loose-connections/Glyph.tsx');
  const { PrintDefinitions, Paper } = await server.ssrLoadModule('/projects/loose-connections/Print.tsx');
  const h = React.createElement;
  const palette = PALETTES[0], { width, height } = FORMATS.landscape;
  const curve = Array.from({ length: 121 }, (_, i) => {
    const x = i * width / 120;
    return `${i ? 'L' : 'M'}${x} ${waveY(x, width, height, 0, 62, 0, 'breeze')}`;
  }).join(' ');
  const strands = ORIGINAL.map((strand, i) => {
    const x = hangingX(width, i, ORIGINAL.length);
    const scale = compositionScale('landscape', strand);
    let y = 44;
    const marks = [h('circle', { key: 'node', r: 9.5, fill: palette.colors[[1, 3, 0, 1, 3][i]] }),
      h('path', { key: 'link', d: 'M0 15V43', stroke: palette.ink, strokeWidth: .85 })];
    strand.pieces.forEach((piece, j) => {
      marks.push(h('g', { key: j, transform: `translate(0 ${y})` }, h(Glyph, { piece, color: palette.colors[piece.color] })));
      y += pieceHeight(piece) + 14;
    });
    y -= 14;
    marks.push(h('path', { key: 'tail', d: `M0 ${y + 13}v30`, stroke: palette.ink, strokeWidth: .85 }),
      h('circle', { key: 'end', cy: y + 54, r: 5.5, fill: palette.colors[i % 4] }));
    return h('g', { key: i, transform: `translate(${x} ${waveY(x, width, height, 0, 62, 0, 'breeze')}) scale(${scale})` }, marks);
  });
  const cover = renderToStaticMarkup(h('svg', { xmlns: 'http://www.w3.org/2000/svg', width, height, viewBox: `0 0 ${width} ${height}` },
    h('defs', {}, h(PrintDefinitions, { palette }), h('linearGradient', { id: 'thread', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: width, y2: 0 },
      h('stop', { stopColor: palette.colors[3] }), h('stop', { offset: '.5', stopColor: palette.colors[1] }), h('stop', { offset: '1', stopColor: palette.colors[0] }))),
    h(Paper, { width, height }),
    h('path', { d: curve, stroke: 'url(#thread)', strokeWidth: 2.3, fill: 'none' }),
    ...strands,
  ));
  const output = path.join(root, 'public/project-assets/loose-connections');
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'cover.svg'), cover);
  await sharp(Buffer.from(cover)).webp({ quality: 92 }).toFile(path.join(output, 'cover.webp'));
  console.log('Updated text-free landscape cover: 1440 × 1080 SVG and WebP');
} finally {
  await server.close();
}

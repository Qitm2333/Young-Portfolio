import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// User-supplied photographs stay outside public; only the small derivatives ship.
const source = fileURLToPath(new URL('../../design-sources/torras-products/', import.meta.url));
const output = fileURLToPath(new URL('../../public/project-assets/torras-products/', import.meta.url));
await mkdir(output, { recursive: true });
const contours = {
  'big-eye': 'M294 1417 C289 1290 294 1109 328 1000 C359 886 446 847 554 844 C665 842 729 893 763 998 C803 1116 811 1288 811 1483 C815 1537 705 1569 567 1571 C434 1572 332 1553 296 1520 Z',
  'little-ice': 'M53 251 C51 192 52 159 78 140 C106 122 203 109 260 97 C278 90 298 90 327 94 L574 107 C613 110 631 129 637 170 C646 246 641 422 638 482 C635 518 616 535 578 537 L286 541 L96 530 C65 527 54 505 53 477 Z',
  bubble: 'M676 42 C697 31 727 40 735 68 C740 99 736 128 721 150 C712 163 702 169 692 171 L673 364 C685 384 687 419 686 444 C721 452 735 476 733 511 L680 1010 C677 1053 538 1049 542 1010 L579 565 C570 560 563 540 566 520 C568 481 598 446 635 445 L656 356 L679 171 C660 154 652 128 650 101 C649 77 660 51 676 42 Z',
};
const mask = (width, height, path) => Buffer.from(`<svg width="${width}" height="${height}"><path fill="white" d="${path}"/></svg>`);

// Sample the masking curves at equal distances before drawing ink. The mask
// stays exact; a fine ink line sits just outside it, with restrained variation.
function silhouettePoints(path) {
  const tokens = path.match(/[MCLZ]|-?\d*\.?\d+/g);
  const dense = [];
  let index = 0, current, start;
  const point = () => [Number(tokens[index++]), Number(tokens[index++])];
  while (index < tokens.length) {
    const command = tokens[index++];
    if (command === 'M') { current = start = point(); dense.push(current); }
    else if (command === 'C') {
      const from = current, a = point(), b = point(), end = point();
      for (let step = 1; step <= 80; step++) {
        const t = step / 80, s = 1 - t;
        dense.push([0, 1].map(axis => s ** 3 * from[axis] + 3 * s ** 2 * t * a[axis] + 3 * s * t ** 2 * b[axis] + t ** 3 * end[axis]));
      }
      current = end;
    } else if (command === 'L' || command === 'Z') {
      current = command === 'Z' ? start : point(); dense.push(current);
    } else throw new Error(`Unsupported silhouette command: ${command}`);
  }
  const lengths = [0];
  for (let i = 1; i < dense.length; i++) lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = lengths.at(-1), count = Math.ceil(total / 8), points = [];
  let segment = 1;
  for (let i = 0; i < count; i++) {
    const distance = i * total / count;
    while (lengths[segment] < distance) segment++;
    const t = (distance - lengths[segment - 1]) / (lengths[segment] - lengths[segment - 1]);
    points.push([0, 1].map(axis => dense[segment - 1][axis] * (1 - t) + dense[segment][axis] * t));
  }
  return points;
}

function smoothLoop(points) {
  const p = i => points[(i + points.length) % points.length];
  const xy = point => point.map(value => value.toFixed(2)).join(' ');
  return `M${xy(p(0))} ` + points.map((_, i) => {
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    return `C${xy(b.map((value, axis) => value + (c[axis] - a[axis]) / 6))} ${xy(c.map((value, axis) => value - (d[axis] - b[axis]) / 6))} ${xy(c)}`;
  }).join(' ') + ' Z';
}

function inkFrames(name, width, projectPoint) {
  const points = silhouettePoints(contours[name]);
  const unit = width / 120;
  const signedArea = points.reduce((sum, point, i) => {
    const next = points[(i + 1) % points.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0);
  const direction = Math.sign(signedArea);
  return [0, 1, 2].map(frame => {
    const phase = frame * .42 + name.length;
    const edges = [-1, 1].map(side => points.map((point, i) => {
      const before = points[(i + points.length - 1) % points.length], after = points[(i + 1) % points.length];
      const dx = after[0] - before[0], dy = after[1] - before[1], length = Math.hypot(dx, dy);
      const angle = i / points.length * Math.PI * 2;
      const wobble = unit * (.18 * Math.sin(angle * 3 + phase) + .10 * Math.sin(angle * 7 - phase) + .04 * Math.sin(angle * 13 + phase));
      const pressure = unit * (.42 + .035 * Math.sin(angle * 5 + phase) + .02 * Math.sin(angle * 11 - phase));
      const offset = unit * 1.3 + wobble + side * pressure;
      return projectPoint([point[0] + direction * dy / length * offset, point[1] - direction * dx / length * offset]);
    }));
    return `<g data-ink-frame="${frame}"><path d="${edges.map(smoothLoop).join(' ')}" fill="#3c4037" fill-rule="evenodd" stroke="none"/></g>`;
  }).join('');
}

async function exportCutout(name, raw, width, height, crop, rotation = 0) {
  const clipped = await sharp(raw, { raw: { width, height, channels: 3 } }).ensureAlpha()
    .composite([{ input: mask(width, height, contours[name]), blend: 'dest-in' }]).png().toBuffer();
  const rotated = await sharp(clipped).extract(crop).rotate(rotation, { background: '#00000000' }).png().toBuffer({ resolveWithObject: true });
  const w = rotated.info.width, h = rotated.info.height;
  await sharp(rotated.data).resize({ height: name === 'little-ice' ? 470 : 800 }).webp({ quality: 94, alphaQuality: 100 }).toFile(output + name + '.webp');
  // A fine contour sits slightly outside the cutout rather than covering its edge.
  // Bake placement into coordinates: reduced-motion CSS can reset animation
  // transforms without accidentally resetting the crop or toothbrush rotation.
  const angle = rotation * Math.PI / 180;
  const projectPoint = ([x, y]) => {
    const dx = x - crop.left - crop.width / 2, dy = y - crop.top - crop.height / 2;
    return [w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle), h / 2 + dx * Math.sin(angle) + dy * Math.cos(angle)];
  };
  await writeFile(output + name + '-edge.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inkFrames(name, w, projectPoint)}</svg>\n`);
}

// Clone the neighboring, unmarked blue shell where another charger overlaps it.
const big = await sharp(source + 'big-eye.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let y = 1395; y < 1563; y++) {
  const boundary = 290 + (y - 1395) * .575;
  for (let x = 290; x < boundary + 4; x++) {
    const sampleX = Math.ceil(boundary + 8);
    const mix = Math.min(1, Math.max(0, (boundary + 4 - x) / 4));
    for (let c = 0; c < 3; c++) {
      const index = (y * big.info.width + x) * 3 + c;
      big.data[index] = Math.round(big.data[index] * (1 - mix) + big.data[(y * big.info.width + sampleX) * 3 + c] * mix);
    }
  }
}
await exportCutout('big-eye', big.data, big.info.width, big.info.height, { left: 285, top: 836, width: 536, height: 744 });

// Preserve the translucent surface and pale highlights, using a contour rather than color-keying.
const ice = await sharp(source + 'little-ice.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
await exportCutout('little-ice', ice.data, ice.info.width, ice.info.height, { left: 42, top: 82, width: 610, height: 470 });

// Isolate the white brush. The supplied poster cuts off its lower handle and overlays
// a ribbon. Continue only the unmarked shell texture to a rounded collage edge;
// this is an editorial cutout, not a reconstruction of the unseen product base.
const brush = await sharp(source + 'bubble.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
const original = Buffer.from(brush.data);
for (let y = 790; y < 1060; y++) {
  const sampleY = 750 + (y - 790) % 20;
  for (let x = 530; x < 730; x++) {
    const sampleX = Math.round(x + (y - sampleY) * .10);
    for (let c = 0; c < 3; c++) {
      const index = (y * brush.info.width + x) * 3 + c;
      const mix = Math.min(1, (y - 790) / 25);
      brush.data[index] = Math.round(original[index] * (1 - mix) + original[(sampleY * brush.info.width + sampleX) * 3 + c] * mix);
    }
  }
}
await exportCutout('bubble', brush.data, brush.info.width, brush.info.height, { left: 520, top: 22, width: 232, height: 1045 }, -23);
console.log('Prepared three natural product cutouts and silhouette edges.');

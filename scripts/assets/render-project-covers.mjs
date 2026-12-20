import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Run from any directory: node scripts/assets/render-project-covers.mjs
// Screenshots remain unretouched. SVGs embed their images so each is portable.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/project-assets');
const image = async (relative) => `data:image/png;base64,${(await sharp(path.join(root, relative)).png().toBuffer()).toString('base64')}`;
const frame = (body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="white"/><g fill="#080808" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="300">${body}</g></svg>`;

const motion = frame(`
  <text x="55" y="126" font-size="124" letter-spacing="-6">Motion</text>
  <text x="55" y="253" font-size="124" letter-spacing="-6">Workbench</text>
  <path d="M-25 663C84 713 274 702 276 576C278 474 119 464 117 562C115 679 243 429 380 407" fill="none" stroke="#080808" stroke-width="3"/>
  <image xlink:href="${await image('motion-workbench/workspace-curve.webp')}" x="380" y="330" width="760" height="528" preserveAspectRatio="xMidYMid meet"/>
`);

// Preserve the author's actual phone and editor imagery from the supplied cover.
const authorCover = path.join(root, 'op-embedded-studio/author-cover.png');
const editor = await sharp(authorCover).extract({ left: 228, top: 789, width: 632, height: 370 }).png().toBuffer();
const phone = await sharp(authorCover).extract({ left: 41, top: 789, width: 174, height: 370 }).png().toBuffer();
const embedded = frame(`
  <text x="55" y="116" font-size="108" letter-spacing="-5">OP</text>
  <text x="55" y="224" font-size="108" letter-spacing="-5">Embedded</text>
  <text x="55" y="332" font-size="108" letter-spacing="-5">Studio</text>
  <path d="M-20 457C118 510 325 508 345 423C365 343 211 350 224 423C250 571 818 318 1230 428" fill="none" stroke="#080808" stroke-width="3"/>
  <image xlink:href="data:image/png;base64,${phone.toString('base64')}" x="65" y="530" width="148" height="315"/>
  <image xlink:href="data:image/png;base64,${editor.toString('base64')}" x="380" y="400" width="760" height="445"/>
`);

for (const [name, svg] of [['motion-workbench', motion], ['op-embedded-studio', embedded]]) {
  await fs.writeFile(path.join(root, name, 'cover.svg'), svg);
  await sharp(Buffer.from(svg)).webp({ quality: 92 }).toFile(path.join(root, name, 'cover.webp'));
  console.log(`Updated ${name} cover (SVG + WebP).`);
}

/** Rebuild the three case covers from tracked, local product assets. No network at build time. */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url);
const file = path => fileURLToPath(new URL(path, root));
const svg = (name, brand) => Buffer.from(`<svg width="1440" height="1080" xmlns="http://www.w3.org/2000/svg"><rect width="1440" height="1080" fill="white"/><text x="92" y="122" font-family="Helvetica,Arial,sans-serif" font-size="24" letter-spacing="3" fill="#777b72">${brand}</text><text x="88" y="200" font-family="Helvetica,Arial,sans-serif" font-size="60" font-weight="500" letter-spacing="-2" fill="#252922">${name}</text></svg>`);
for (const [id, cutout, name] of [['torras-big-eye','big-eye','Big Eye'],['torras-little-ice','little-ice','Little Ice · Vision']]) {
  await mkdir(file(`public/project-assets/${id}`), { recursive: true });
  const image = await sharp(file(`public/project-assets/torras-products/${cutout}.webp`)).resize(780,760,{fit:'inside',withoutEnlargement:false}).toBuffer();
  const m=await sharp(image).metadata();
  await sharp(svg(name,'TORRAS')).composite([{input:image,left:Math.round((1440-m.width)/2+110),top:280}]).webp({quality:92}).toFile(file(`public/project-assets/${id}/cover.webp`));
  const hero=await sharp(file(`public/project-assets/torras-products/${cutout}.webp`)).resize(900,850,{fit:'inside'}).toBuffer();const hm=await sharp(hero).metadata();
  await sharp({create:{width:1600,height:1000,channels:3,background:'white'}}).composite([{input:hero,left:Math.round((1600-hm.width)/2),top:Math.round((1000-hm.height)/2)}]).webp({quality:92}).toFile(file(`public/project-assets/${id}/hero.webp`));
}
const scene=await sharp(file('public/project-assets/ranvoo-bubble/collection.webp')).resize(1440,750,{fit:'cover'}).toBuffer();
await sharp(svg('Bubble · SPA3','RANVOO')).composite([{input:scene,left:0,top:280}]).webp({quality:92}).toFile(file('public/project-assets/ranvoo-bubble/cover.webp'));

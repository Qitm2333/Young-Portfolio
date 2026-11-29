import { mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const { VIBE_DESIGN_EPISODE: episode } = await import(pathToFileURL(join(root, 'src/data/vibeDesign.ts')));
const args = process.argv.slice(2);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const base = option('--base', 'http://127.0.0.1:4173/Young-Portfolio/projects/young-25/vibe-design/');
const cdp = option('--cdp', 'http://127.0.0.1:9224');
const destination = option('--output', null);
if (!destination) throw Error('Pass --output <new output directory>');
const output = resolve(destination);
const pages = option('--pages', episode.slides.map((_, i) => i + 1).join(',')).split(',').map(Number);
if (pages.some(page => !Number.isInteger(page) || page < 1 || page > episode.slides.length)) throw Error('Invalid page list');
const fps = 30;
const frameCount = Math.round(episode.loopMs * fps / 1000);
const stillFrame = Math.round(frameCount * .7);
const nativeTool = option('--native', join(output, '.tools/LivePhoto'));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function run(command, arguments_) {
  await new Promise((resolve, reject) => {
    const child = spawn(command, arguments_, { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(Error(`${command} exited ${code}`)));
  });
}
await mkdir(join(output, '.tools'), { recursive: true });
try { await access(nativeTool); }
catch { await run('swiftc', ['-parse-as-library', '-O', join(here, 'LivePhoto.swift'), '-o', nativeTool]); }

const targetResponse = await fetch(`${cdp}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' });
if (!targetResponse.ok) throw Error('Cannot create capture browser tab');
const target = await targetResponse.json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
let nextID = 0;
const pending = new Map();
const errors = [];
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
  if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) errors.push({ url: message.params.response.url, status: message.params.response.status });
  const request = pending.get(message.id);
  if (request) {
    clearTimeout(request.timeout); pending.delete(message.id);
    message.error ? request.reject(Error(JSON.stringify(message.error))) : request.resolve(message.result);
  }
});
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextID;
    const timeout = setTimeout(() => { pending.delete(id); reject(Error(`CDP timeout: ${method}`)); }, 30000);
    pending.set(id, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
  return result.result?.value;
}
async function until(expression) {
  for (let i = 0; i < 300; i++) {
    try { if (await evaluate(expression)) return; } catch (error) { if (!error.message.includes('context')) throw error; }
    await wait(100);
  }
  throw Error(`Capture readiness timed out: ${expression}`);
}
let manifest = { episode: episode.id, title: episode.title, width: episode.width, height: episode.height, fps, duration: episode.loopMs / 1000, keyFrameSeconds: stillFrame / fps, pages: [] };
try { manifest = JSON.parse(await readFile(join(output, 'manifest.json'), 'utf8')); } catch {}
try {
  await call('Runtime.enable'); await call('Page.enable'); await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: episode.width, height: episode.height, deviceScaleFactor: 1, mobile: false });
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  for (const page of pages) {
    const slide = episode.slides[page - 1];
    const name = `${String(page).padStart(2, '0')}-${slide.id}`;
    const stem = join(output, name);
    const frames = join(output, '.frames', name);
    let exists = false;
    try { await access(stem + '.MOV'); exists = true; } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (exists) {
      if (!args.includes('--resume')) throw Error(`Output exists: ${stem}.MOV. Use --resume to verify and keep existing pairs.`);
      await run(nativeTool, ['verify', stem]);
      manifest.pages = manifest.pages.filter(item => item.page !== page);
      manifest.pages.push({ page, id: slide.id, label: slide.label, image: name + '.JPG', video: name + '.MOV', verified: true });
      manifest.pages.sort((a, b) => a.page - b.page);
      await writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
      continue;
    }
    await mkdir(frames, { recursive: true });
    errors.length = 0;
    const url = new URL(base); url.searchParams.set('page', page); url.searchParams.set('capture', '1');
    await call('Page.navigate', { url: url.href });
    await wait(200);
    await until(`document.querySelector('[data-ready=true]') && document.querySelector('[data-slide="${slide.id}"]') && document.fonts.status==='loaded' && [...document.images].every(image=>image.complete && image.naturalWidth>0)`);
    await call('Page.bringToFront');
    await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
    const bounds = await evaluate('document.querySelector(".poster-frame").getBoundingClientRect().toJSON()');
    if (bounds.x !== 0 || bounds.y !== 0 || bounds.width !== episode.width || bounds.height !== episode.height) throw Error('Capture dimensions changed');
    await evaluate('document.getAnimations().forEach(a=>a.pause())');
    console.log(`CAPTURE ${page}/${episode.slides.length}: ${slide.label}`);
    for (let frame = 0; frame < frameCount; frame++) {
      const inkLayers = await evaluate(`document.getAnimations().forEach(a=>{a.pause();a.currentTime=${frame * 1000 / fps}}); document.body.getBoundingClientRect(); [...document.querySelectorAll('.hand-motion-art')].map(art=>[...art.querySelectorAll('.hand-ink-frame')].filter(g=>Number(getComputedStyle(g).opacity)>.5).length)`);
      if (inkLayers.some(count => count !== 1)) throw Error(`Ink frame gap/overlap on page ${page}, frame ${frame}: ${inkLayers}`);
      const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true });
      await writeFile(join(frames, `${String(frame).padStart(4, '0')}.png`), Buffer.from(screenshot.data, 'base64'));
      if (frame % 30 === 29) console.log(`  ${frame + 1}/${frameCount} frames`);
    }
    if (errors.length) throw Error(`Capture errors: ${JSON.stringify(errors)}`);
    await run(nativeTool, ['encode', frames, stem, String(fps), String(stillFrame)]);
    await run(nativeTool, ['verify', stem]);
    manifest.pages = manifest.pages.filter(item => item.page !== page);
    manifest.pages.push({ page, id: slide.id, label: slide.label, image: name + '.JPG', video: name + '.MOV', verified: true });
    manifest.pages.sort((a, b) => a.page - b.page);
    await writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    if (!args.includes('--keep-frames')) await rm(frames, { recursive: true });
  }
} finally {
  socket.close();
  await fetch(`${cdp}/json/close/${target.id}`);
}
if (args.includes('--import-photos')) {
  await run('osascript', [join(here, 'import-photos.applescript'), output, option('--album', 'VibeDesign · Day 01')]);
}
console.log(`DONE: ${output}`);

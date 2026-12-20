import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Requires a running site and Chromium with --remote-debugging-port=9224.
// node scripts/capture/capture-young25.mjs --url=http://localhost:3001/
const args = Object.fromEntries(process.argv.slice(2).map(arg => arg.replace(/^--/, '').split('=')));
const base = new URL(args.url || 'http://127.0.0.1:4173/Young-Portfolio/');
const debuggerUrl = args.cdp || 'http://127.0.0.1:9224';
const output = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/project-assets/young-visual-refresh');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function openPage(width, height, mobile = false) {
  const target = await (await fetch(`${debuggerUrl}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
  let serial = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
  });
  const call = async (method, params = {}) => {
    const id = ++serial;
    const response = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(Error(`Timed out: ${method}`)); }, 30000);
      pending.set(id, result => { clearTimeout(timer); resolve(result); });
      socket.send(JSON.stringify({ id, method, params }));
    });
    if (response.error) throw Error(JSON.stringify(response.error));
    return response.result;
  };
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const until = async expression => {
    for (let attempt = 0; attempt < 200; attempt++) {
      try { if (await evaluate(`Boolean(${expression})`)) return; }
      catch (error) { if (!/context.*(destroy|found)|navigation/i.test(error.message)) throw error; }
      await wait(100);
    }
    throw Error(`Page did not become ready: ${expression}`);
  };
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  // Dedicated capture tabs always render the same edition and character cast.
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('young.visualStyle', 'handwritten'); sessionStorage.removeItem('young-home-character-cast'); } catch {} let captureSeed = 25; Math.random = () => ((captureSeed = (Math.imul(captureSeed, 1664525) + 1013904223) >>> 0) / 4294967296);` });
  const ready = async () => {
    await evaluate('document.fonts.ready.then(() => true)');
    await evaluate(`Promise.all([...document.images].filter(img => { const r = img.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).map(img => img.decode())).then(() => true)`);
    await wait(200);
    if (errors.length) throw Error(JSON.stringify(errors));
  };
  return {
    call, evaluate, until, ready,
    navigate: relative => call('Page.navigate', { url: new URL(relative, base).href }),
    screenshot: async selector => {
      const clip = selector ? await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height, scale: 1 }; })()`) : undefined;
      const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: Boolean(clip), ...(clip ? { clip } : {}) });
      return Buffer.from(shot.data, 'base64');
    },
    close: async () => { socket.close(); await fetch(`${debuggerUrl}/json/close/${target.id}`); },
  };
}

async function save(name, buffer, width) {
  const image = sharp(buffer);
  await (width ? image.resize({ width }) : image).webp({ quality: 92 }).toFile(path.join(output, `${name}.webp`));
  console.log(`Updated ${name}.webp`);
}

// Capture the authored panel, excluding the standalone research navigation.
for (const [panel, name, lang] of [['overview', 'cover', 'zh'], ['typography', 'typography', 'en'], ['characters', 'characters', 'en'], ['widgets', 'widgets', 'en']]) {
  const page = await openPage(948, 1200);
  try {
    await page.navigate(`projects/young-25/visual-language/index.html?panel=${panel}&lang=${lang}`);
    await page.until(`document.querySelector('.study-${panel}')`);
    await page.evaluate(`document.querySelector('.study-directory').style.display = 'none'`);
    await page.ready();
    await save(name, await page.screenshot(panel === 'overview' ? '.study-poster' : '.design-study'), panel === 'overview' ? 1200 : undefined);
  } finally { await page.close(); }
}

async function chinese(page, route) {
  await page.navigate(`#/${route}`);
  await page.until(`document.querySelector('.hand-site')`);
  await page.evaluate(`document.querySelector('button[aria-label="切换为中文"]')?.click()`);
  await page.until(`document.querySelector('.hand-site[lang="zh-CN"]')`);
  await page.until(`document.querySelector('.hand-panorama svg')`);
  await page.evaluate('window.scrollTo(0, 0)');
  await page.ready();
}

const desktop = await openPage(1440, 1000);
try {
  await chinese(desktop, 'home');
  await save('desktop-zh', await desktop.screenshot());
} finally { await desktop.close(); }

const mobileScreens = [];
for (const route of ['home', 'portfolio', 'contact']) {
  const page = await openPage(390, 844, true);
  try {
    await chinese(page, route);
    mobileScreens.push({ input: await page.screenshot(), left: 24 + mobileScreens.length * 418, top: 24 });
  } finally { await page.close(); }
}
await save('mobile-zh', await sharp({ create: { width: 1274, height: 892, channels: 3, background: '#ffffff' } }).composite(mobileScreens).png().toBuffer());
console.log('Captured the current Chinese display font after document.fonts.ready.');

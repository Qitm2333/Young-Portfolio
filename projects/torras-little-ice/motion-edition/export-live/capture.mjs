import fs from 'node:fs/promises';

// Run from the supported computer-use REPL; pass its existing tab and viewport handles.
// Browser interactions stay on that API. This module only uses Node for local files.
export async function createCapture({ tab, viewport, framesRoot, baseUrl, numbers }) {
  const spec = JSON.parse(await fs.readFile(new URL('./series.json', import.meta.url), 'utf8'));
  const plans = spec.plans.filter(plan => !numbers || numbers.includes(plan.number));
  let planIndex = 0;
  let frame = 0;
  let loaded = false;
  let tile = 'top';
  const exists = path => fs.access(path).then(() => true).catch(() => false);
  const folder = plan => `${framesRoot}/${plan.number}`;
  const nextMissing = async (plan, suffix) => {
    const files = new Set(await fs.readdir(`${folder(plan)}/full`));
    let index = 0;
    while (index < spec.frameCount && files.has(`${String(index).padStart(4, '0')}${suffix}.jpg`)) index++;
    return index;
  };

  await viewport.set(spec.viewport);

  async function loadNext() {
    while (planIndex < plans.length && await exists(`${folder(plans[planIndex])}/ready`)) planIndex++;
    if (planIndex === plans.length) return false;
    const plan = plans[planIndex];
    // Large full-page screenshots can omit offscreen SVG cells. This artwork
    // is captured as two real viewport tiles, keeping every cell on screen.
    await viewport.set(plan.number === '05' ? { width: 2880, height: 1440 } : spec.viewport);
    await fs.mkdir(`${folder(plan)}/full`, { recursive: true });
    tile = 'top';
    frame = await nextMissing(plan, plan.number === '05' ? '-top' : '');
    if (plan.number === '05' && frame === spec.frameCount) {
      tile = 'bottom';
      frame = await nextMissing(plan, '-bottom');
    }
    const url = new URL(baseUrl);
    Object.entries({ page: plan.page, palette: spec.palette, export: 'frames', paused: 1, time: 0, ...plan.params })
      .forEach(([key, value]) => url.searchParams.set(key, String(value)));
    await tab.goto(url.href);
    await tab.playwright.getByRole('spinbutton', { name: '导出时间（毫秒）', exact: true }).waitFor({ state: 'visible' });
    await tab.playwright.locator('main[data-ready="true"] article').waitFor({ state: 'visible' });
    if (plan.number === '05') await tab.playwright.getByRole('button', { name: tile === 'top' ? '导出上半帧' : '导出下半帧', exact: true }).click();
    loaded = true;
    return true;
  }

  return {
    // Small batches prevent tool timeouts; call repeatedly until done is true.
    async batch({ budgetMs = 25000, maxFrames = 120 } = {}) {
      if (!loaded && !await loadNext()) return { done: true };
      const plan = plans[planIndex];
      const start = Date.now();
      let count = 0;
      while (frame < spec.frameCount && count < maxFrames && Date.now() - start < budgetMs) {
        const time = String(frame * 1000 / spec.fps);
        await tab.playwright.getByRole('spinbutton', { name: '导出时间（毫秒）', exact: true }).fill(time);
        if (plan.number === '05') {
          // Input updates and React's paint effect are separate steps. Observe
          // the actual SVG clock before capturing.
          await tab.playwright.locator(`.edition-array[data-time="${time}"]`).waitFor({ state: 'attached' });
          await fs.writeFile(`${folder(plan)}/full/${String(frame).padStart(4, '0')}-${tile}.jpg`, await tab.screenshot({ fullPage: false }));
        } else {
          // Other pages retain their existing full-page capture.
          await fs.writeFile(`${folder(plan)}/full/${String(frame).padStart(4, '0')}.jpg`, await tab.screenshot({ fullPage: true }));
        }
        frame++;
        count++;
      }
      const result = { done: false, number: plan.number, tile: plan.number === '05' ? tile : undefined, frame, total: spec.frameCount };
      if (frame === spec.frameCount && plan.number === '05' && tile === 'top') {
        // One pass per tile avoids hundreds of scrolls. Both passes seek the
        // exact same paused animation clock before the encoder joins them.
        tile = 'bottom';
        frame = await nextMissing(plan, '-bottom');
        await tab.playwright.getByRole('button', { name: '导出下半帧', exact: true }).click();
        return result;
      }
      if (frame === spec.frameCount) {
        await fs.writeFile(`${folder(plan)}/ready`, String(spec.frameCount));
        planIndex++;
        loaded = false;
        result.done = planIndex === plans.length;
      }
      return result;
    },
    async finish() {
      await viewport.reset();
    },
  };
}

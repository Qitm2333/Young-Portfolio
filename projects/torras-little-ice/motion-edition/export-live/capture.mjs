import fs from 'node:fs/promises';

// Run from the supported computer-use REPL; pass its existing tab and viewport handles.
// Browser interactions stay on that API. This module only uses Node for local files.
export async function createCapture({ tab, viewport, framesRoot, baseUrl, numbers }) {
  const spec = JSON.parse(await fs.readFile(new URL('./series.json', import.meta.url), 'utf8'));
  const plans = spec.plans.filter(plan => !numbers || numbers.includes(plan.number));
  let planIndex = 0;
  let frame = 0;
  let loaded = false;
  const exists = path => fs.access(path).then(() => true).catch(() => false);
  const folder = plan => `${framesRoot}/${plan.number}`;

  await viewport.set(spec.viewport);

  async function loadNext() {
    while (planIndex < plans.length && await exists(`${folder(plans[planIndex])}/ready`)) planIndex++;
    if (planIndex === plans.length) return false;
    const plan = plans[planIndex];
    await fs.mkdir(`${folder(plan)}/full`, { recursive: true });
    const files = new Set(await fs.readdir(`${folder(plan)}/full`));
    frame = 0;
    while (files.has(`${String(frame).padStart(4, '0')}.jpg`) && frame < spec.frameCount) frame++;
    const url = new URL(baseUrl);
    Object.entries({ page: plan.page, palette: spec.palette, export: 'frames', paused: 1, time: 0, ...plan.params })
      .forEach(([key, value]) => url.searchParams.set(key, String(value)));
    await tab.goto(url.href);
    await tab.playwright.getByRole('spinbutton', { name: '导出时间（毫秒）', exact: true }).waitFor({ state: 'visible' });
    await tab.playwright.locator('main[data-ready="true"] article').waitFor({ state: 'visible' });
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
        await tab.playwright.getByRole('spinbutton', { name: '导出时间（毫秒）', exact: true })
          .fill(String(frame * 1000 / spec.fps));
        // Capture the full page. Direct screenshot clipping previously shifted isolated frames.
        await fs.writeFile(`${folder(plan)}/full/${String(frame).padStart(4, '0')}.jpg`,
          await tab.screenshot({ fullPage: true }));
        frame++;
        count++;
      }
      const result = { done: false, number: plan.number, frame, total: spec.frameCount };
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

import type { Visual } from './player';

/** Development-only recording of the layers actually painted in each frame. */
export function createCubeReview(root: HTMLElement) {
  const stage = root.parentElement!;
  const panel = document.createElement('section');
  panel.style.cssText = 'margin:24px auto;padding:20px;max-width:1100px;background:white;color:#294338;font:14px system-ui';
  panel.innerHTML = `<h2 style="font-size:18px">Cube frame review</h2>
    <button type="button">Record interaction</button>
    <label style="display:block;margin:16px 0">Recorded frame <input aria-label="Recorded frame" type="range" min="0" max="0" value="0" style="width:75%"></label>
    <output></output><img alt="Recorded cube frame" style="display:block;width:100%;height:280px;object-fit:contain">
    <div data-contact-sheet style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px"></div>`;
  document.body.append(panel);
  const button = panel.querySelector('button')!;
  const slider = panel.querySelector('input')!;
  const output = panel.querySelector('output')!;
  const preview = panel.querySelector('img')!;
  const sheet = panel.querySelector<HTMLElement>('[data-contact-sheet]')!;
  type Frame = { t: number; label: string; image: string; angle: number; speed: number; edgeVelocity: number; edgeAcceleration: number; contactSpeed: number; inheritedSpeed: number; cube: number; ink: number };
  let frames: Frame[] = [], recording = false, started = 0, last = -Infinity, closedAt = 0;
  let destination: Visual['phase'] = 'open';
  const copy = document.createElement('canvas');
  copy.width = 720; copy.height = 360;
  const context = copy.getContext('2d')!;
  const show = () => {
    const index = Number(slider.value), frame = frames[index];
    if (!frame) return;
    preview.src = frame.image;
    const spin = frame.cube ? ` · ${frame.angle.toFixed(2)}rad · ${frame.speed.toFixed(2)}rad/s` : '';
    const dynamics = frame.label.startsWith('closing') || frame.label.includes('/close')
      ? ` · edge v ${frame.edgeVelocity.toFixed(0)} px/s · a ${frame.edgeAcceleration.toFixed(0)} px/s² · contact ${frame.contactSpeed.toFixed(0)} → inherit ${frame.inheritedSpeed.toFixed(0)} px/s` : '';
    output.textContent = `${index + 1}/${frames.length} · ${frame.t}ms · ${frame.label}${dynamics}${spin} · cube ${frame.cube} / contour ${frame.ink}`;
  };
  slider.oninput = show;
  button.onclick = () => {
    frames = []; sheet.replaceChildren();
    started = performance.now(); last = -Infinity; closedAt = 0; recording = true;
    destination = stage.dataset.phase === 'open' ? 'rest' : 'open';
    button.disabled = true;
    stage.scrollIntoView({block: 'center'});
    stage.querySelector<HTMLButtonElement>('.stage-hit')!.click();
  };
  const finish = () => {
    recording = false; button.disabled = false;
    slider.max = String(frames.length - 1); slider.value = '0';
    // Include every frame around both layer swaps and a sample of the travel.
    const transitions = frames.flatMap((frame, i) => i && frame.cube !== frames[i - 1].cube ? [i] : []);
    const picks = frames.map((_, i) => i).filter(i => i % 10 === 0 || transitions.some(at => Math.abs(at - i) <= 4));
    sheet.replaceChildren(...picks.map(index => {
      const figure = document.createElement('figure'); figure.style.margin = '0';
      const image = document.createElement('img'); image.src = frames[index].image; image.style.width = '100%';
      const caption = document.createElement('figcaption');
      caption.textContent = `#${index} ${frames[index].t}ms · ${frames[index].label}`;
      caption.style.fontSize = '10px'; figure.append(image, caption);
      figure.onclick = () => { slider.value = String(index); show(); };
      return figure;
    }));
    show();
  };
  return {
    capture(state: Visual, angle: number, speed: number, canvas: HTMLCanvasElement, cube: SVGPathElement) {
      if (!recording) return;
      const now = performance.now();
      if (now - last < 10) return;
      last = now;
      const contour = stage.querySelector('.outline defs path')?.getAttribute('d') ?? '';
      const transform = stage.querySelector('.outline > g')?.getAttribute('transform') ?? '';
      const ink = Number(stage.style.getPropertyValue('--contour-ink'));
      context.clearRect(0, 0, copy.width, copy.height);
      context.drawImage(canvas, 0, 0, copy.width, copy.height);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${state.width / 2 - 300} ${state.height / 2 - 110} 600 220">
        <rect x="0" y="0" width="${state.width}" height="${state.height}" fill="white"/>
        <image href="${copy.toDataURL()}" width="${state.width}" height="${state.height}"/>
        <path d="${cube.getAttribute('d')}" fill="none" stroke="#294338" stroke-width="${3.35 * state.scale}" stroke-linejoin="round" opacity="${state.cube}"/>
        <g transform="${transform}" fill="none" stroke="#294338" stroke-width="3.35" stroke-linejoin="round" stroke-linecap="round" opacity="${ink}"><path d="${contour}"/><path d="${contour}" transform="rotate(180)"/></g></svg>`;
      frames.push({t:Math.round(now - started),label:`${state.phase}${state.handoff ? '/' + state.handoff : ''}`,
        angle, speed, edgeVelocity:state.bracketVelocityPx, edgeAcceleration:state.bracketAccelerationPx,
        contactSpeed:state.contactSpeedPx, inheritedSpeed:state.inheritedSpeedPx,
        cube:state.cube, ink, image:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`});
      if (state.phase === 'rest' && !closedAt) closedAt = now;
      if ((frames.length > 2 && (destination === 'open' ? state.phase === 'open' : closedAt && now - closedAt >= 1700)) || now - started > 7000) finish();
    },
    destroy() { panel.remove(); },
  };
}

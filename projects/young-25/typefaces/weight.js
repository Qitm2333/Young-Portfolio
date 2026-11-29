import { projectCaseUrl, YOUNG25_PROJECT_ID } from '../../../src/data/projectResources';
document.querySelector('[data-project-back]').href = projectCaseUrl(YOUNG25_PROJECT_ID);
import { HANDWRITTEN_DESIGN } from '../../../src/data/handwrittenDesign.ts';

const targets = Object.keys(HANDWRITTEN_DESIGN.displayGlyphStrokeEm);
const references = [...'你好'];
const baseline = -parseFloat(HANDWRITTEN_DESIGN.displayStrokeTrim);
const min = -0.04;
const max = 0.025;
const storageKey = 'young-fulu-glyph-weights-v2';
const $ = selector => document.querySelector(selector);
const defaults = () => ({ ...HANDWRITTEN_DESIGN.displayGlyphStrokeEm });
const validWeight = value => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
let weights = defaults();
let comparing = false;
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
  for (const char of targets) if (validWeight(stored[char])) weights[char] = stored[char];
} catch { /* Calibration remains usable without browser storage. */ }

document.documentElement.style.setProperty('--display-font', HANDWRITTEN_DESIGN.fonts.display);
$('#baseline').textContent = `${baseline.toFixed(3)} em`;
const json = () => JSON.stringify({ font: 'FuluHecha', baselineStrokeEm: baseline, glyphStrokeEm: weights }, null, 2);

function ink(char, weight = baseline) {
  const span = document.createElement('span');
  span.className = 'glyph-ink';
  span.textContent = char;
  paint(span, weight);
  return span;
}

function paint(element, weight) {
  element.style.setProperty('--glyph-stroke-width', `${Math.abs(weight).toFixed(3)}em`);
  element.style.setProperty('--glyph-stroke-color', weight > 0 ? 'currentColor' : 'var(--hand-paper)');
}

function preview(container, text) {
  container.replaceChildren(...Array.from(text, char => {
    // Keep the English lettering untouched, just as on the real website.
    if (!/[\p{Script=Han}\u3000-\u303f\uff01-\uff60]/u.test(char)) return document.createTextNode(char);
    return ink(char, comparing ? baseline : (weights[char] ?? baseline));
  }));
}

function render() {
  for (const char of targets) {
    const column = document.querySelector(`[data-char="${char}"]`);
    paint(column.querySelector('.glyph-ink'), comparing ? baseline : weights[char]);
    column.querySelector('input[type="range"]').value = weights[char];
    const number = column.querySelector('input[type="number"]');
    if (document.activeElement !== number) number.value = weights[char].toFixed(3);
  }
  preview($('#title-sample'), $('#sample-text').value);
  preview($('#nav-sample'), '主页　作品　探索　联系');
  preview($('#extra-sample'), '动效，是没有走过的方向。欢迎点开，看看新的镜头。');
  $('#parameters').textContent = json();
  $('#compare').setAttribute('aria-pressed', String(comparing));
  $('#view-label').textContent = comparing ? '正在查看统一减薄，暂不使用逐字校准' : '正在查看调整后的效果';
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(weights));
    $('#save-status').textContent = '已在本机保存，可下载或复制这组参数。';
  } catch {
    $('#save-status').textContent = '本机存储不可用，请下载参数保存调整。';
  }
}

for (const char of [...references, ...targets]) {
  const reference = references.includes(char);
  const column = document.createElement('div');
  column.className = `glyph-column${reference ? ' reference' : ''}`;
  column.dataset.char = char;
  const sample = document.createElement('div');
  sample.className = 'glyph font-sample';
  sample.append(ink(char, reference ? baseline : weights[char]));
  const caption = document.createElement('span');
  caption.className = 'caption';
  caption.textContent = reference ? '固定参照' : '细 ← → 粗';
  column.append(sample, caption);
  if (reference) {
    const value = document.createElement('span');
    value.className = 'reference-value';
    value.textContent = baseline.toFixed(3);
    column.append(value);
  } else {
    for (const type of ['range', 'number']) {
      const input = document.createElement('input');
      input.type = type;
      input.min = min;
      input.max = max;
      input.step = 0.001;
      input.value = weights[char].toFixed(3);
      input.setAttribute('aria-label', `${char}字的视觉粗细${type === 'number' ? '数值，单位 em' : '滑块'}`);
      input.addEventListener('input', () => {
        if (input.value.trim() === '') return;
        const value = input.valueAsNumber;
        if (!validWeight(value)) return;
        weights[char] = value;
        comparing = false;
        render();
        save();
      });
      input.addEventListener('change', () => { input.value = weights[char].toFixed(3); });
      column.append(input);
    }
  }
  $('#glyph-row').append(column);
}

$('#sample-size').addEventListener('input', event => {
  document.documentElement.style.setProperty('--sample-size', `${event.target.value}px`);
  $('#size-value').value = `${event.target.value} px`;
});
$('#sample-text').addEventListener('input', render);
$('#compare').addEventListener('click', () => { comparing = !comparing; render(); });
$('#reset').addEventListener('click', () => { weights = defaults(); comparing = false; render(); save(); });
$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(json());
    $('#save-status').textContent = '参数已复制。';
  } catch {
    $('#save-status').textContent = '浏览器未允许复制，请点击「下载参数」保存。';
  }
});
$('#download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([json() + '\n'], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'young-fulu-glyph-weights.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('#save-status').textContent = '已导出参数文件。';
});
render();

// The same page is a registered case-study module; the host owns vertical scrolling.
const embedId = new URLSearchParams(location.search).get('embedId');
if (embedId && window.parent !== window) {
  document.documentElement.classList.add('embedded');
  let measureTask = 0;
  const measure = () => {
    cancelAnimationFrame(measureTask);
    measureTask = requestAnimationFrame(() => window.parent.postMessage({
      type: 'young:embed-size', embedId,
      height: Math.ceil(document.querySelector('main').getBoundingClientRect().height),
    }, location.origin));
  };
  new ResizeObserver(measure).observe(document.querySelector('main'));
  window.addEventListener('message', event => {
    if (event.source === window.parent && event.origin === location.origin && event.data?.type === 'young:embed-measure') measure();
  });
  document.fonts.ready.then(measure);
  measure();
}

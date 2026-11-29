import sources from './sources.json';
import candidateFontStyles from './fonts.css?inline';
import baselineFontStyles from '../../../src/styles/chill-zhuo-subsets.css?inline';
import { projectCaseUrl, YOUNG25_PROJECT_ID } from '../../../src/data/projectResources';

document.querySelector('[data-project-back]').href = projectCaseUrl(YOUNG25_PROJECT_ID);
const preview = document.querySelector('[data-site-preview]');
// Start after the load handler is installed; include the production base path.
const previewUrl = `${import.meta.env.BASE_URL}#/home`;

const candidates = [
  { id: 'current', name: '寒蝉手拙体 · 早期基准', family: 'ChillZhuo', note: '原样留作对照。所有试样使用相同字号，没有逐词放大或缩小。', source: 'https://github.com/Warren2060/ChillShouZhuo', missing: '' },
  ...sources,
];
const comparison = document.getElementById('comparison');
const previousComparison = document.getElementById('previous-comparison');
const frame = document.getElementById('site');
const selection = document.getElementById('selection');
const status = document.getElementById('preview-status');
let selected = 'zatsu851';
let siteReady = false;
let preparing = false;


for (const item of candidates) {
  const card = document.createElement('article');
  card.className = 'candidate';
  card.style.setProperty('--candidate', `'${item.family}'`);
  card.dataset.id = item.id;
  const meta = document.createElement('div');
  meta.className = 'meta';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choose';
  button.innerHTML = '<span class="dot" aria-hidden="true"></span><span class="font-name"></span>';
  button.querySelector('.font-name').textContent = item.name;
  button.addEventListener('click', () => choose(item.id));
  const source = document.createElement('a');
  source.href = item.source;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = '作者项目 ↗';
  meta.append(button, source);
  card.append(meta);
  for (const [className, text] of [
    ['sample-nav', '主页 作品 探索 联系'],
    ['sample-title', '你好，我是 Young。'],
    ['sample-chapter', '动效，一直是我想做的事'],
  ]) {
    const sample = document.createElement('p');
    sample.className = 'sample ' + className;
    if (className === 'sample-nav') {
      for (const label of text.split(' ')) {
        const span = document.createElement('span');
        span.textContent = label;
        sample.append(span);
      }
    } else sample.textContent = text;
    card.append(sample);
  }
  const note = document.createElement('p');
  note.className = 'note';
  note.textContent = item.note;
  card.append(note);
  if (item.missing) {
    const coverage = document.createElement('details');
    coverage.className = 'note coverage';
    const summary = document.createElement('summary');
    summary.textContent = `当前实验字集中缺 ${item.missing.length} 字 · 展开查看`;
    const missing = document.createElement('p');
    missing.textContent = `以下文字在预览中由原字体补齐：${item.missing}`;
    coverage.append(summary, missing);
    card.append(coverage);
  }
  (item.round === 2 ? previousComparison : comparison).append(card);
}

async function applyToSite() {
  if (!siteReady) return;
  const doc = frame.contentDocument;
  let style = doc.getElementById('young-font-study');
  if (!style) {
    const faces = doc.createElement('style');
    faces.textContent = candidateFontStyles + baselineFontStyles;
    doc.head.append(faces);
    style = doc.createElement('style');
    style.id = 'young-font-study';
    doc.head.append(style);
  }
  const item = candidates.find(candidate => candidate.id === selected);
  style.textContent = `.hand-site { --hand-display: 'JaaamForHeytea', '${item.family}', 'ChillZhuo', sans-serif !important; }`;
  status.textContent = `正在加载 ${item.name}…`;
  await doc.fonts.load(`26px "${item.family}"`, '主页作品探索联系你好我是');
  // A later choice may have arrived while this font was loading.
  if (selected === item.id) status.textContent = `${item.name} · 已用于下方预览，可以滚动、切换页面查看。`;
}

function choose(id) {
  selected = id;
  for (const card of document.querySelectorAll('.candidate')) {
    const active = card.dataset.id === id;
    card.dataset.selected = String(active);
    card.querySelector('button').setAttribute('aria-pressed', String(active));
  }
  selection.textContent = candidates.find(item => item.id === id).name;
  applyToSite().catch(() => { status.textContent = '预览字体加载失败，可以先看上方试样或刷新重试。'; });
}

async function prepareSite() {
  if (preparing) return;
  preparing = true;
  try {
    for (let tries = 0; tries < 150; tries++) {
      const doc = frame.contentDocument;
      const switcher = doc?.querySelector('[data-style-toggle]:not([data-mobile-style-toggle])');
      if (switcher && !doc.querySelector('.hand-site')) switcher.click();
      if (doc?.querySelector('.hand-controls')) {
        if (doc.querySelector('.hand-nav a span')?.textContent === 'Home') doc.querySelector('.hand-controls button').click();
        siteReady = true;
        await applyToSite();
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    status.textContent = '首页预览暂未就绪；请先启动网站开发服务，再刷新此页。';
  } finally { preparing = false; }
}

for (const button of document.querySelectorAll('button[data-device]')) {
  button.addEventListener('click', () => {
    document.querySelector('.frame-stage').dataset.device = button.dataset.device;
    for (const option of document.querySelectorAll('button[data-device]')) option.setAttribute('aria-pressed', String(option === button));
  });
}
frame.addEventListener('load', () => { siteReady = false; prepareSite().catch(() => { status.textContent = '预览暂未就绪，请刷新重试。'; }); });
preview.src = previewUrl;
choose(selected);
// The iframe may have loaded while the candidate metadata was being fetched.
if (frame.contentDocument?.readyState === 'complete') prepareSite().catch(() => {});

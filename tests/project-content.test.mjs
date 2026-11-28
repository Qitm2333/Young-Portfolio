import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { createServer } from 'vite';

// Load the real project data with the production deployment base.
const server = await createServer({ mode: 'production', logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { PROJECT_DATA } = await server.ssrLoadModule('/src/data/projects.ts');
const { PROJECTS } = await server.ssrLoadModule('/constants.ts');
const { PROJECT_EMBEDS, getProjectEmbed, projectEmbedUrl } = await server.ssrLoadModule('/src/data/projectEmbeds.ts');
const { toJsDelivr } = await server.ssrLoadModule('/src/utils/cdn.ts');

test('all source projects preserve their identity and bilingual content after normalization', () => {
  assert.equal(new Set(PROJECT_DATA.map(project => project.id)).size, PROJECT_DATA.length);
  for (const language of ['zh', 'en']) {
    assert.equal(PROJECTS[language].length, PROJECT_DATA.length);
    for (const source of PROJECT_DATA) {
      const project = PROJECTS[language].find(item => item.id === source.id);
      assert.equal(project.category, source.common.category);
      assert.equal(project.title, source[language].title);
      assert.deepEqual(project.sections, source[language].sections);
    }
  }
});

test('the new graphic case has matching bilingual modules and existing local snapshots', () => {
  const project = PROJECT_DATA.find(item => item.id === 'young-visual-refresh');
  assert.equal(project.common.category, 'Graphic Design');
  const ids = language => project[language].sections.filter(section => section.type === 'embed').map(section => section.embedId);
  assert.deepEqual(ids('zh'), ids('en'));
  assert.equal(ids('zh').length, 5);
  for (const id of ids('zh')) assert.ok(getProjectEmbed(id));
  for (const section of project.zh.sections.filter(section => section.type === 'gallery')) {
    for (const image of section.images) assert.ok(existsSync(path.join('public', image)), image);
  }
  assert.ok(existsSync(path.join('public', project.common.image)));
});

test('module registry resolves only own IDs and each entry has a buildable HTML file', () => {
  for (const [id, entry] of Object.entries(PROJECT_EMBEDS)) {
    assert.ok(existsSync(entry.entry), entry.entry);
    assert.ok(existsSync(path.join('public', entry.preview)), entry.preview);
    const url = new URL(projectEmbedUrl(id, 'zh', 'original'), 'https://example.test');
    assert.equal(url.pathname, `/Young-Portfolio/${entry.entry}`);
    assert.equal(url.searchParams.get('lang'), entry.language ?? 'zh');
    assert.equal(url.searchParams.get('theme'), 'original');
    assert.equal(url.searchParams.get('panel'), entry.panel);
  }
  for (const id of ['missing-study', '__proto__', 'constructor', 'toString']) {
    assert.equal(getProjectEmbed(id), undefined);
    assert.equal(projectEmbedUrl(id, 'en'), null);
  }
});

test('local project assets keep the production base and remote images keep their URL', () => {
  const local = 'project-assets/young-visual-refresh/cover.webp';
  assert.equal(toJsDelivr(local), `/Young-Portfolio/${local}`);
  assert.equal(toJsDelivr(`/${local}`), `/Young-Portfolio/${local}`);
  assert.equal(toJsDelivr(`./${local}`), `/Young-Portfolio/${local}`);
  assert.equal(toJsDelivr(`/Young-Portfolio/${local}`), `/Young-Portfolio/${local}`);
  const remote = 'https://i0.hdslb.com/example.webp';
  assert.equal(toJsDelivr(remote), remote);
  assert.equal(toJsDelivr(''), '');
});

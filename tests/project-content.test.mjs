import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ mode: 'production', logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { PROJECT_DATA } = await server.ssrLoadModule('/src/data/projects/index.ts');
const { PROJECTS } = await server.ssrLoadModule('/constants.ts');
const { PROJECT_EMBEDS, getProjectEmbed, projectEmbedUrl } = await server.ssrLoadModule('/src/data/projectEmbeds.ts');
const { PROJECT_TAGS, PROJECT_DIRECTION_TAGS, isProjectTagId, matchesProjectFilter, projectTagLabels } = await server.ssrLoadModule('/src/data/projectTags.ts');
const { projectPath, portfolioListPath, parsePortfolioLocation } = await server.ssrLoadModule('/src/data/portfolioNavigation.ts');
const { toJsDelivr } = await server.ssrLoadModule('/src/utils/cdn.ts');
const { HANDWRITTEN_HOME_DATA } = await server.ssrLoadModule('/src/data/handwrittenHome.ts');

const previousIds = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'ux1', 'ux2', 'g1', 'g2', 'dev1', 'dev2', 'young-visual-refresh'];

test('independent records retain existing identities and bilingual content through normalization', () => {
  assert.equal(new Set(PROJECT_DATA.map(project => project.id)).size, PROJECT_DATA.length);
  for (const id of previousIds) assert.ok(PROJECT_DATA.some(project => project.id === id), id);
  for (const language of ['zh', 'en']) {
    assert.equal(PROJECTS[language].length, PROJECT_DATA.length);
    for (const source of PROJECT_DATA) {
      const project = PROJECTS[language].find(item => item.id === source.id);
      assert.deepEqual(project.tagIds, source.common.tagIds);
      assert.equal(project.title, source[language].title);
      assert.deepEqual(project.sections, source[language].sections);
      assert.deepEqual(project.tags, projectTagLabels(source.common, language, 'topic'));
      assert.ok(!Object.hasOwn(source[language], 'tags'));
    }
    for (const chapter of HANDWRITTEN_HOME_DATA[language].chapters) {
      for (const part of chapter.paragraphs.flat().filter(part => part.type === 'project')) {
        assert.ok(PROJECTS[language].some(project => project.id === part.projectId), part.projectId);
      }
    }
  }
});

test('every project uses registered, unique shared tags and at least one direction', () => {
  for (const source of PROJECT_DATA) {
    const { tagIds } = source.common;
    assert.ok(!Object.hasOwn(source.common, 'category'));
    assert.ok(tagIds.length > 0, source.id);
    assert.equal(new Set(tagIds).size, tagIds.length, source.id);
    assert.ok(tagIds.some(id => PROJECT_DIRECTION_TAGS.includes(id)), source.id);
    for (const id of tagIds) {
      assert.ok(isProjectTagId(id), id);
      assert.ok(PROJECT_TAGS[id].zh && PROJECT_TAGS[id].en, id);
    }
  }
  for (const id of ['missing-tag', '__proto__', 'constructor']) assert.equal(isProjectTagId(id), false);
});

test('one project appears in multiple direction lists without duplication in All', () => {
  const young25 = PROJECT_DATA.find(project => project.id === 'young-visual-refresh').common;
  const young24 = PROJECT_DATA.find(project => project.id === 'young-24').common;
  for (const filter of ['UI Design', 'Graphic Design', 'Development']) {
    assert.equal(matchesProjectFilter(young25, filter), true);
    assert.equal(matchesProjectFilter(young24, filter), true);
  }
  assert.equal(matchesProjectFilter(young25, 'Motion'), true);
  assert.equal(matchesProjectFilter(young24, 'Motion'), false);
  assert.equal(matchesProjectFilter(young25, 'Photography'), false);
  const all = PROJECT_DATA.filter(project => matchesProjectFilter(project.common, 'All'));
  assert.equal(all.length, PROJECT_DATA.length);
  assert.equal(all.filter(project => project.id === 'young-visual-refresh').length, 1);
  assert.deepEqual(projectTagLabels(young25, 'en', 'direction'), ['UI/UX', 'Graphic', 'Motion', 'Dev']);
});

test('project addresses ignore tags while legacy routes retain their list context', () => {
  assert.equal(projectPath({ id: 'young-visual-refresh' }), '/portfolio/project/young-visual-refresh');
  assert.equal(projectPath({ id: 'name with spaces' }), '/portfolio/project/name%20with%20spaces');
  assert.equal(parsePortfolioLocation('/portfolio/project/name%20with%20spaces').projectId, 'name with spaces');
  assert.deepEqual(parsePortfolioLocation('/portfolio/graphic/young-visual-refresh'), { projectId: 'young-visual-refresh', filter: 'Graphic Design', legacy: true });
  assert.deepEqual(parsePortfolioLocation('/portfolio/project/young-visual-refresh', { portfolioFilter: 'Graphic Design' }), { projectId: 'young-visual-refresh', filter: 'Graphic Design', legacy: false });
  assert.equal(parsePortfolioLocation('/portfolio/project/young-24', { portfolioFilter: 'unregistered' }).filter, 'All');
  assert.equal(parsePortfolioLocation('/portfolio/uiux').filter, 'UI Design');
  assert.equal(portfolioListPath('Graphic Design'), '/portfolio/graphic');
  assert.equal(portfolioListPath('All'), '/portfolio');
  assert.equal(portfolioListPath('unregistered'), '/portfolio');
  assert.equal(portfolioListPath('__proto__'), '/portfolio');
  assert.equal(parsePortfolioLocation('/portfolio/constructor').filter, 'All');
});

test('case studies have matching bilingual modules and complete local assets', () => {
  for (const [id, count] of [['young-24', 3], ['young-visual-refresh', 5], ['ux1', 1], ['ux2', 2], ['motion-workbench', 2], ['op-embedded-studio', 1]]) {
    const project = PROJECT_DATA.find(item => item.id === id);
    const ids = language => project[language].sections.filter(section => section.type === 'embed').map(section => section.embedId);
    assert.deepEqual(ids('zh'), ids('en'));
    assert.equal(ids('zh').length, count);
    for (const id of ids('zh')) assert.ok(getProjectEmbed(id));
    for (const language of ['zh', 'en']) {
      for (const section of project[language].sections.filter(section => section.type === 'gallery')) {
        for (const image of section.images.filter(image => !/^https?:\/\//.test(image))) assert.ok(existsSync(path.join('public', image)), image);
      }
    }
    if (!/^https?:\/\//.test(project.common.image)) assert.ok(existsSync(path.join('public', project.common.image)));
  }
});

test('embed registry resolves only its own IDs and every production entry and preview exists', () => {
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

test('local assets retain the production base and remote URLs remain unchanged', () => {
  const local = 'project-assets/young-visual-refresh/cover.webp';
  assert.equal(toJsDelivr(local), `/Young-Portfolio/${local}`);
  assert.equal(toJsDelivr(`/${local}`), `/Young-Portfolio/${local}`);
  assert.equal(toJsDelivr(`./${local}`), `/Young-Portfolio/${local}`);
  assert.equal(toJsDelivr(`/Young-Portfolio/${local}`), `/Young-Portfolio/${local}`);
  const remote = 'https://i0.hdslb.com/example.webp';
  assert.equal(toJsDelivr(remote), remote);
  assert.equal(toJsDelivr(''), '');
});

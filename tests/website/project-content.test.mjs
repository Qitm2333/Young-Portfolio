import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import path from 'node:path';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ mode: 'production', logLevel: 'silent', server: { middlewareMode: true }, appType: 'mpa', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { studyPages } = await server.ssrLoadModule('/server/projectStudyPages.ts');
const { PROJECT_DATA } = await server.ssrLoadModule('/src/data/projects/index.ts');
const { PROJECTS } = await server.ssrLoadModule('/src/constants.ts');
const { PROJECT_EMBEDS, getProjectEmbed, projectEmbedUrl } = await server.ssrLoadModule('/src/data/projectEmbeds.ts');
const { PROJECT_RESOURCES, getProjectResource, projectResourceUrl, projectCaseUrl } = await server.ssrLoadModule('/src/data/projectResources.ts');
const { PROJECT_TAGS, PROJECT_DIRECTION_TAGS, isProjectTagId, matchesProjectFilter, projectTagLabels } = await server.ssrLoadModule('/src/data/projectTags.ts');
const { projectPath, portfolioListPath, parsePortfolioLocation } = await server.ssrLoadModule('/src/data/portfolioNavigation.ts');
const { toJsDelivr } = await server.ssrLoadModule('/src/utils/cdn.ts');
const { HANDWRITTEN_HOME_DATA, homeCharacterTargets } = await server.ssrLoadModule('/src/data/handwrittenHome.ts');
const { HAND_CHARACTER_POSES, characterSlot, createCharacterCast } = await server.ssrLoadModule('/src/data/handwrittenCharacters.ts');
const { STUDY_CHARACTER_POSES, STUDY_CHARACTER_LABELS, STUDY_STANDALONE_ILLUSTRATIONS, STUDY_WIDGET_EXAMPLES, STUDY_INTERACTIONS } = await server.ssrLoadModule('/src/data/youngVisualStudy.ts');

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
      for (const widget of chapter.widgets ?? []) {
        for (const item of widget.items) {
          const project = PROJECTS[language].find(project => project.id === item.projectId);
          assert.ok(project, item.projectId);
          if (item.imageIndex !== undefined) {
            const images = project.sections.flatMap(section => section.type === 'gallery' ? section.images : []);
            assert.ok(Number.isInteger(item.imageIndex) && item.imageIndex >= 0 && item.imageIndex < images.length, `${item.projectId} gallery selection`);
          }
        }
      }
    }
  }
  assert.deepEqual(HANDWRITTEN_HOME_DATA.zh.chapters.map(chapter => [chapter.id, chapter.widgets]), HANDWRITTEN_HOME_DATA.en.chapters.map(chapter => [chapter.id, chapter.widgets]));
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

test('homepage casts use compatible, unique poses and change at every position on return', () => {
  const items = homeCharacterTargets(HANDWRITTEN_HOME_DATA.zh);
  const slots = items.flatMap(item => (item.figures ?? []).map((figure, i) => ({ key: characterSlot(item.id, i), candidates: [figure.pose, ...(figure.alternates ?? [])] })));
  for (const pose of HAND_CHARACTER_POSES) assert.ok(existsSync(`public/illustration-studies/widget-${pose}.svg`), pose);
  for (const slot of slots) for (const pose of slot.candidates) assert.ok(HAND_CHARACTER_POSES.includes(pose), pose);
  let previous = {};
  let seed = 53;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const combinations = new Set();
  for (let visit = 0; visit < 100; visit++) {
    const cast = createCharacterCast(items, random, previous);
    assert.equal(Object.keys(cast).length, slots.length);
    assert.equal(new Set(Object.values(cast)).size, slots.length, `visit ${visit} repeats a pose`);
    for (const slot of slots) {
      assert.ok(slot.candidates.includes(cast[slot.key]), slot.key);
      assert.notEqual(cast[slot.key], previous[slot.key], `visit ${visit} repeats ${slot.key}`);
    }
    combinations.add(JSON.stringify(cast));
    previous = cast;
  }
  assert.ok(combinations.size > 90);
  assert.deepEqual(createCharacterCast([]), {});
  const fixed = [{ id: 'fixed', figures: [{ pose: 'peek', anchor: 'top-left' }] }];
  assert.deepEqual(createCharacterCast(fixed, random, { 'fixed:0': 'peek' }), { 'fixed:0': 'peek' });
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

test('Young 25 documents every current pose and uses compatible live collage references', () => {
  assert.ok(STUDY_STANDALONE_ILLUSTRATIONS.some(drawing => drawing.id === 'closer-look'));
  for (const drawing of STUDY_STANDALONE_ILLUSTRATIONS) {
    assert.ok(existsSync(`public/illustration-studies/${drawing.id}.svg`), drawing.id);
    assert.ok(drawing.labels.zh && drawing.labels.en);
  }
  assert.deepEqual([...STUDY_CHARACTER_POSES].sort(), [...HAND_CHARACTER_POSES].sort());
  for (const pose of STUDY_CHARACTER_POSES) assert.ok(STUDY_CHARACTER_LABELS[pose].zh && STUDY_CHARACTER_LABELS[pose].en);
  for (const language of ['zh', 'en']) {
    for (const example of STUDY_WIDGET_EXAMPLES) {
      const chapter = HANDWRITTEN_HOME_DATA[language].chapters.find(chapter => chapter.id === example.chapterId);
      assert.ok(chapter?.widgets?.length, example.chapterId);
      const slots = chapter.widgets.flatMap(widget => widget.items.flatMap(item => (item.figures ?? []).map((figure, i) => ({ key: characterSlot(item.projectId, i), poses: [figure.pose, ...(figure.alternates ?? [])] }))));
      assert.deepEqual(Object.keys(example.cast).sort(), slots.map(slot => slot.key).sort());
      for (const slot of slots) assert.ok(slot.poses.includes(example.cast[slot.key]), slot.key);
    }
  }
});

test('Young 25 interaction studies cover the current destinations in both languages', async () => {
  const { NAV_ITEMS } = await server.ssrLoadModule('/src/data/navigation.ts');
  assert.deepEqual(STUDY_INTERACTIONS.map(scene => scene.page), NAV_ITEMS.en.map(item => item.id));
  for (const scene of STUDY_INTERACTIONS) {
    assert.ok(scene.label);
    assert.ok(scene.action.zh && scene.action.en);
  }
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
  for (const [id, count] of [['young-24', 3], ['young-visual-refresh', 6], ['ux1', 1], ['ux2', 2], ['motion-workbench', 2], ['op-embedded-studio', 1], ['torras-big-eye', 3], ['torras-little-ice', 3], ['ranvoo-bubble', 3]]) {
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
    const source = studyPages.get(entry.entry);
    assert.ok(source && existsSync(source), entry.entry);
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

test('published embed URLs still serve the study HTML and its relative module without redirects', async () => {
  const http = createHttpServer(server.middlewares);
  await new Promise(resolve => http.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${http.address().port}/Young-Portfolio/`;
  try {
    for (const name of ['hardware-products', 'project-studies', 'young24']) {
      const entry = `project-embeds/${name}/index.html`;
      assert.equal(studyPages.get(entry), `src/embeds/${name}/index.html`);
      const page = await fetch(`${base}${entry}?lang=zh`, { redirect: 'error' });
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.match(html, /id="study-root"/);
      const script = html.match(/<script[^>]*src="([^"]*main\.tsx)"/);
      assert.ok(script, name);
      const module = await fetch(new URL(script[1], page.url), { redirect: 'error' });
      assert.equal(module.status, 200);
      assert.match(module.headers.get('content-type'), /javascript/);
    }
  } finally {
    await new Promise(resolve => http.close(resolve));
  }
});

test('standalone studies belong to one case and share canonical entries with embedded studies', () => {
  const referenced = new Set();
  const legacyPaths = new Set();
  for (const project of PROJECT_DATA) {
    const ids = project.common.resourceIds ?? [];
    assert.equal(new Set(ids).size, ids.length, `${project.id} repeats a study`);
    for (const id of ids) {
      const resource = getProjectResource(id);
      assert.ok(resource, `${project.id}: ${id}`);
      assert.equal(resource.projectId, project.id);
      assert.ok(!referenced.has(id), `${id} belongs to two projects`);
      referenced.add(id);
      assert.ok(existsSync(resource.entry), resource.entry);
      assert.match(resource.entry, /^projects\/[^/]+\//);
      for (const language of ['zh', 'en']) {
        assert.ok(resource.title[language]);
        const url = new URL(projectResourceUrl(id, language), 'https://example.test');
        assert.equal(url.pathname, `/Young-Portfolio/${resource.entry}`);
        assert.equal(url.searchParams.get('lang'), language);
        assert.deepEqual(PROJECTS[language].find(item => item.id === project.id).resourceIds, ids);
      }
      for (const legacyPath of resource.legacyEntries) {
        assert.ok(!legacyPaths.has(legacyPath), legacyPath);
        assert.notEqual(legacyPath, resource.entry);
        legacyPaths.add(legacyPath);
      }
    }
  }
  assert.deepEqual([...referenced].sort(), Object.keys(PROJECT_RESOURCES).sort(), 'orphaned studies');
  assert.equal(PROJECT_EMBEDS['young-type-calibration'].entry, PROJECT_RESOURCES['young-type-calibration'].entry);
  assert.equal(PROJECT_EMBEDS['young-motion'].entry, PROJECT_RESOURCES['young-visual-language'].entry);
  assert.equal(projectCaseUrl('young-visual-refresh'), '/Young-Portfolio/#/portfolio/project/young-visual-refresh');
  for (const id of ['missing-study', '__proto__', 'constructor']) {
    assert.equal(getProjectResource(id), undefined);
    assert.equal(projectResourceUrl(id, 'en'), null);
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

test('selected work preserves project identities and all projects remain reachable through disciplines', async () => {
  const { FEATURED_PROJECT_IDS, selectFeaturedProjects } = await server.ssrLoadModule('/src/data/projectCuration.ts');
  const { FILTER_ITEMS } = await server.ssrLoadModule('/src/data/portfolioNavigation.ts');
  assert.equal(new Set(FEATURED_PROJECT_IDS).size, 6);
  assert.equal(FILTER_ITEMS[0].labelEn, 'Selected');
  assert.equal(FILTER_ITEMS[0].id, 'All');
  for (const language of ['zh', 'en']) {
    const featured = selectFeaturedProjects(PROJECTS[language]);
    assert.deepEqual(featured.map(project => project.id), [...FEATURED_PROJECT_IDS]);
    for (const project of featured) assert.ok(PROJECTS[language].includes(project));
    for (const project of PROJECTS[language]) {
      assert.ok(FILTER_ITEMS.slice(1).some(filter => matchesProjectFilter(project, filter.id)), project.id);
    }
  }
});

test('Explore resolves project covers and standalone experiments in both languages', async () => {
  const { EXPLORATIONS, EXPLORATION_KINDS } = await server.ssrLoadModule('/src/data/explorations.ts');
  assert.equal(new Set(EXPLORATIONS.map(item => item.id)).size, EXPLORATIONS.length);
  for (const kind of Object.keys(EXPLORATION_KINDS)) assert.ok(EXPLORATIONS.some(item => item.kind === kind), kind);
  for (const item of EXPLORATIONS) {
    assert.ok(EXPLORATION_KINDS[item.kind]);
    for (const language of ['zh', 'en']) {
      assert.ok(item.copy[language].title && item.copy[language].caption);
      if (item.source.type === 'experiment') {
        assert.equal(item.source.path, '/explore/' + item.id);
        assert.ok(existsSync(path.join('public', item.source.image)));
        continue;
      }
      assert.equal(item.source.type, 'project');
      const project = PROJECTS[language].find(project => project.id === item.source.projectId);
      assert.ok(project, item.id);
      assert.ok(project.image, item.id);
    }
  }
});

test('Connection is an independent experiment with playable media and both studio entries', async () => {
  const { connectionStudies, connectionPath, connectionStudio, connectionPlayground } = await server.ssrLoadModule('/src/data/connection.ts');
  const { EXPLORATIONS } = await server.ssrLoadModule('/src/data/explorations.ts');
  assert.equal(EXPLORATIONS.find(item => item.source.path === connectionPath)?.source.type, 'experiment');
  assert.ok(!PROJECT_DATA.some(p => p.id === 'loose-connections'));
  assert.ok(existsSync(connectionStudio) && existsSync(connectionPlayground));
  assert.equal(new Set(connectionStudies.map(study => study.query)).size, 6);
  for (const study of connectionStudies) {
    for (const ext of ['mp4', 'webp']) assert.ok(existsSync('public/experiments/connection/' + study.id + '.' + ext), study.id);
  }
});

test('handwritten Home uses the same three local product images in both languages', () => {
  const zh = HANDWRITTEN_HOME_DATA.zh.products;
  const en = HANDWRITTEN_HOME_DATA.en.products;
  assert.deepEqual(zh.map(item => [item.id, item.media.src]), en.map(item => [item.id, item.media.src]));
  assert.deepEqual(zh.map(item => item.id), ['big-eye', 'little-ice', 'bubble']);
  assert.deepEqual(homeCharacterTargets(HANDWRITTEN_HOME_DATA.zh), homeCharacterTargets(HANDWRITTEN_HOME_DATA.en));
  for (const language of ['zh', 'en']) for (const product of HANDWRITTEN_HOME_DATA[language].products) {
    assert.ok(PROJECTS[language].some(project => project.id === product.projectId), product.projectId);
    assert.ok(product.media.alt);
    assert.ok(existsSync(path.join('public', product.media.src)), product.media.src);
    assert.ok(existsSync(path.join('public', product.media.outlineSrc)), product.media.outlineSrc);
  }
});

test('hardware cases preserve evidence scope and resolve their sources, panels and media', async () => {
  const { HARDWARE_PRODUCTS } = await server.ssrLoadModule('/src/data/hardwareProducts.ts');
  for (const [id, study] of Object.entries(HARDWARE_PRODUCTS)) {
    const project = PROJECT_DATA.find(item => item.id === id);
    assert.ok(project, id);
    const sourceIds = study.sources.map(source => source.id);
    assert.equal(new Set(sourceIds).size, sourceIds.length, id);
    for (const item of [...study.metrics, ...study.comparisons]) assert.ok(sourceIds.includes(item.sourceId), `${id}: ${item.sourceId}`);
    for (const source of study.sources) {
      assert.equal(new URL(source.url).protocol, 'https:');
      assert.ok(source.title.zh && source.title.en && source.scope.zh && source.scope.en);
    }
    for (const panel of ['market', 'interaction', 'sources']) {
      const embedId = `${id}-${panel}`;
      assert.equal(getProjectEmbed(embedId).panel, embedId);
      for (const language of ['zh', 'en']) assert.ok(project[language].sections.some(section => section.type === 'embed' && section.embedId === embedId));
    }
    assert.deepEqual(project.zh.sections.map(section => [section.type, section.hideTitle]), project.en.sections.map(section => [section.type, section.hideTitle]));
  }
});

test('chapter anchors remain stable across editions and languages and omit continuations', async () => {
  const { getProjectChapters, projectSectionId } = await server.ssrLoadModule('/src/data/projectChapters.ts');
  for (const id of ['young-visual-refresh', 'young-24', 'ux1', 'ux2', 'motion-workbench', 'op-embedded-studio']) {
    const source = PROJECT_DATA.find(project => project.id === id);
    const zh = getProjectChapters(id, source.zh.sections);
    const en = getProjectChapters(id, source.en.sections);
    assert.deepEqual(zh.map(chapter => chapter.id), en.map(chapter => chapter.id));
    assert.equal(new Set(zh.map(chapter => chapter.id)).size, zh.length);
    for (const chapter of zh) {
      assert.equal(chapter.id, projectSectionId(id, chapter.index));
      assert.equal(source.zh.sections[chapter.index].hideTitle, undefined);
    }
  }
  assert.deepEqual(getProjectChapters('empty'), []);
  assert.deepEqual(getProjectChapters('test', [
    { type: 'text', title: '01 / Start', content: '' },
    { type: 'text', title: 'Continued', hideTitle: true, content: '' },
    { type: 'text', title: ' ', content: '' },
    { type: 'text', title: '02 · End', content: '' },
  ]).map(chapter => [chapter.id, chapter.title]), [['project-test-section-0', 'Start'], ['project-test-section-3', 'End']]);
});

test('both editions share four destinations with an independent exploration address', async () => {
  const { NAV_ITEMS, TAB_PATHS } = await server.ssrLoadModule('/src/data/navigation.ts');
  for (const language of ['zh', 'en']) {
    assert.deepEqual(NAV_ITEMS[language].map(item => item.id), ['dashboard', 'portfolio', 'explore', 'contact']);
    for (const item of NAV_ITEMS[language]) assert.ok(TAB_PATHS[item.id]);
  }
  assert.equal(TAB_PATHS.explore, '/explore');
  assert.equal(TAB_PATHS.articles, '/articles');
});

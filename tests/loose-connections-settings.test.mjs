import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { loadRopeSettings, loadWindStudies, normalizeWindStudies, WIND_STORAGE_KEY, defaultStudyWind } = await server.ssrLoadModule('/projects/loose-connections/hanging/settings.ts');
const { PHYSICS_STORAGE_KEY } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const { HANGING_VARIATIONS } = await server.ssrLoadModule('/projects/loose-connections/hanging/variations.ts');
const storage = values => ({ getItem: key => values[key] ?? null });
const defaults = { inertia: 1, stiffness: 18.5, damping: .5, gravity: 1.25, elasticity: 0, endMass: 8, tailDamping: .4 };

test('latest rope preset upgrades old cached mechanics, honors explicit overrides, and retains subsequent tuning', () => {
  const old = storage({ 'loose-connections-physics-v2': JSON.stringify({ inertia: 4, stiffness: 15, damping: 1.5, gravity: 2 }) });
  assert.deepEqual(loadRopeSettings(old, new URLSearchParams()), defaults);
  assert.deepEqual(loadRopeSettings(old, new URLSearchParams('physics.gravity=1&physics.windDirect=80')), { ...defaults, gravity: 1 });
  const edited = { ...defaults, stiffness: 8 };
  assert.deepEqual(loadRopeSettings(storage({ [PHYSICS_STORAGE_KEY]: JSON.stringify(edited) }), new URLSearchParams()), edited);
  assert.deepEqual(loadRopeSettings(storage({ [PHYSICS_STORAGE_KEY]: '{bad' }), new URLSearchParams()), defaults);
});

test('every page has independent complete wind settings, and URL wind applies only to the active page', () => {
  const settings = loadWindStudies(storage({}), new URLSearchParams('wind=73&physics.windDirect=80&physics.windAzimuth=-90&physics.windRate=3'), 'depth');
  assert.equal(settings.depth.strength, 73); assert.equal(settings.depth.windDirect, 80); assert.equal(settings.depth.windRate, 3);
  for (const { id } of HANGING_VARIATIONS) if (id !== 'depth') assert.deepEqual(settings[id], defaultStudyWind(id), id);
  settings.depth.windDirect = 10;
  assert.notEqual(settings.below.windDirect, 10, 'editing 02 must not mutate 03');
  assert.notEqual(settings.depth, settings.below);
  const restored = loadWindStudies(storage({ [WIND_STORAGE_KEY]: JSON.stringify(settings) }), new URLSearchParams(), 'below');
  assert.deepEqual(restored, settings, 'all pages survive reload independently');
  assert.equal(restored.below.windRadial, 100);
  assert.equal(restored.oblique.windRadial, 0);
  const legacyLink = loadWindStudies(storage({}), new URLSearchParams('spread=180'), 'below');
  assert.equal(legacyLink.below.windRadial, 180);
  const explicit = loadWindStudies(storage({}), new URLSearchParams('spread=180&physics.windRadial=35'), 'below');
  assert.equal(explicit.below.windRadial, 35, 'explicit radial air overrides the old spread link');
});

test('legacy global wind migrates only into the open page and never contaminates shared rope settings', () => {
  const old = storage({ 'loose-connections-physics-v2': JSON.stringify({ inertia: 4, windDirect: 45, windTurbulence: 25, windRate: 3 }) });
  const settings = loadWindStudies(old, new URLSearchParams(), 'playground');
  assert.equal(settings.playground.windRate, 3); assert.equal(settings.playground.windDirect, 45);
  assert.deepEqual(settings.original, defaultStudyWind('original'));
  assert.deepEqual(loadRopeSettings(old, new URLSearchParams()), defaults);
  const malformed = normalizeWindStudies({ depth: { strength: 200, windDirect: -1, windScale: Infinity }, below: null });
  assert.equal(malformed.depth.strength, 100); assert.equal(malformed.depth.windDirect, 0);
  assert.equal(malformed.depth.windScale, 1); assert.deepEqual(malformed.below, defaultStudyWind('below'));
});

test('all study defaults use turbulence rate 3, migrating previous page tuning while preserving new edits', () => {
  for (const { id } of HANGING_VARIATIONS) assert.equal(defaultStudyWind(id).windRate, 3, id);
  const old = storage({ 'loose-connections-wind-studies-v1': JSON.stringify({ below: { windDirect: 27, windRate: .7, windRadial: 175 } }) });
  const upgraded = loadWindStudies(old, new URLSearchParams(), 'below');
  assert.equal(upgraded.below.windRate, 3); assert.equal(upgraded.below.windDirect, 27); assert.equal(upgraded.below.windRadial, 175);
  const saved = storage({ [WIND_STORAGE_KEY]: JSON.stringify({ below: { windRate: 1.2 } }) });
  assert.equal(loadWindStudies(saved, new URLSearchParams(), 'below').below.windRate, 1.2, 'subsequent deliberate tuning remains editable');
});

import { DEFAULT_PHYSICS, PHYSICS_CONTROLS, WIND_CONTROLS, PHYSICS_STORAGE_KEY, ropeSettings, windSettings, type RopeSettings, type WindSettings } from './physics';
import { HANGING_VARIATIONS, defaultWind, type HangingVariation } from './variations';

export type StudyWind = WindSettings & { strength: number };
export type WindByStudy = Record<HangingVariation, StudyWind>;
export const WIND_STORAGE_KEY = 'loose-connections-wind-studies-v2';
export const WILLOW_ENDPOINT_MASS = .25;
export const WILLOW_MASS_STORAGE_KEY = 'loose-connections-willow-end-mass-v1';
export const WILLOW_WIND_SCALE = { min: .25, max: 6 } as const;
type StorageReader = Pick<Storage, 'getItem'>;

function read(storage: StorageReader, key: string): unknown {
  try { return JSON.parse(storage.getItem(key) ?? 'null'); } catch { return null; }
}

export function defaultStudyWind(id: HangingVariation): StudyWind {
  // These are visible starting points, not hidden multipliers in the simulation.
  const profiles: Record<HangingVariation, Partial<StudyWind>> = {
    playground: {},
    original: { windTurbulence: 80, windScale: 1.35 },
    depth: { windTurbulence: 65, windDirect: 12, windAzimuth: 15, windScale: 1.8 },
    below: { windRadial: 100, windTurbulence: 65, windDirect: 8, windAzimuth: -30, windScale: 1.6 },
    oblique: { windTurbulence: 70, windDirect: 10, windAzimuth: 30, windScale: 1.6 },
    balance: { windTurbulence: 65, windDirect: 12, windAzimuth: -20, windScale: 1.8 },
    close: { windTurbulence: 55, windDirect: 10, windAzimuth: 20, windScale: 2.2 },
    grow: { windTurbulence: 45, windDirect: 8, windAzimuth: 0, windScale: 1.7 },
    entrance: { windTurbulence: 40, windDirect: 8, windAzimuth: -15, windScale: 2 },
    willow: { windTurbulence: 45, windDirect: 100, windAzimuth: -175, windElevation: 60, windScale: 3, windRate: 2 },
  };
  return { ...windSettings(DEFAULT_PHYSICS), strength: defaultWind(id), ...profiles[id] };
}

export function normalizeStudyWind(value: unknown, id: HangingVariation): StudyWind {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const defaults = defaultStudyWind(id);
  return {
    ...windSettings({ ...defaults, ...source }),
    ...(id === 'willow' && typeof source.windScale === 'number' && Number.isFinite(source.windScale)
      ? { windScale: Math.max(WILLOW_WIND_SCALE.min, Math.min(WILLOW_WIND_SCALE.max, source.windScale)) } : {}),
    strength: typeof source.strength === 'number' && Number.isFinite(source.strength) ? Math.max(0, Math.min(100, source.strength)) : defaults.strength,
  };
}

export function normalizeWindStudies(value: unknown): WindByStudy {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(HANGING_VARIATIONS.map(({ id }) => [id, normalizeStudyWind(source[id], id)])) as WindByStudy;
}

function urlNumber(params: URLSearchParams, key: string): number | undefined {
  const raw = params.get(key);
  return raw !== null && raw.trim() && Number.isFinite(Number(raw)) ? Number(raw) : undefined;
}

/** Mechanical defaults upgrade once; explicit URL settings remain deliberate overrides. */
export function loadRopeSettings(storage: StorageReader, params: URLSearchParams): RopeSettings {
  const settings = ropeSettings(read(storage, PHYSICS_STORAGE_KEY));
  for (const control of PHYSICS_CONTROLS) {
    // Willow's lighter tip is local; opening its link must not rewrite 00.
    if (control.key === 'endMass' && params.get('hanging') === 'willow') continue;
    const value = urlNumber(params, `physics.${control.key}`);
    if (value !== undefined) settings[control.key] = value;
  }
  return ropeSettings(settings);
}

export function normalizeWillowMass(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? ropeSettings({ endMass: value }).endMass : WILLOW_ENDPOINT_MASS;
}

export function loadWillowMass(storage: StorageReader, params: URLSearchParams): number {
  const override = params.get('hanging') === 'willow' ? urlNumber(params, 'physics.endMass') : undefined;
  return normalizeWillowMass(override ?? read(storage, WILLOW_MASS_STORAGE_KEY));
}

/** Old global wind migrates only into the page that was open, never into every study. */
export function loadWindStudies(storage: StorageReader, params: URLSearchParams, active: HangingVariation): WindByStudy {
  const saved = read(storage, WIND_STORAGE_KEY);
  const previous = saved ? null : read(storage, 'loose-connections-wind-studies-v1');
  const migrated = previous && typeof previous === 'object' ? Object.fromEntries(Object.entries(previous).map(([id, value]) => [id, { ...(value && typeof value === 'object' ? value : {}), windRate: 3 }])) : null;
  const studies = normalizeWindStudies(saved ?? migrated);
  if (!saved && !migrated) {
    const legacy = read(storage, 'loose-connections-physics-v2') ?? read(storage, 'loose-connections-physics-v1');
    if (legacy && typeof legacy === 'object') {
      const fields = Object.fromEntries(WIND_CONTROLS.filter(control => control.key in legacy).map(control => [control.key, (legacy as Record<string, unknown>)[control.key]]));
      studies[active] = normalizeStudyWind({ ...studies[active], ...fields }, active);
    }
  }
  const current = studies[active];
  // Old 03 links used spread for a direct force; retain their tuning as air gain.
  const spread = urlNumber(params, 'spread');
  if (active === 'below' && spread !== undefined) current.windRadial = spread;
  for (const control of WIND_CONTROLS) {
    const value = urlNumber(params, `physics.${control.key}`);
    if (value !== undefined) current[control.key] = value;
  }
  const strength = urlNumber(params, 'wind');
  if (strength !== undefined) current.strength = strength;
  studies[active] = normalizeStudyWind(current, active);
  return studies;
}

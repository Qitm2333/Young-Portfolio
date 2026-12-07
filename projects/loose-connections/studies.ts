export const STUDIES = [
  { id: 'hanging', number: '01', zh: '悬挂练习', en: 'Hanging forms' },
  { id: 'free', number: '02', zh: '自由构成', en: 'Free compositions' },
  { id: 'network', number: '03', zh: '线与色块', en: 'Threads & color' },
  { id: 'orbit', number: '06', zh: '轨道派对', en: 'Orbital party' },
] as const;
export type Study = typeof STUDIES[number]['id'];
export type ExperimentalStudy = Exclude<Study, 'hanging' | 'free' | 'network'>;
export function initialStudy(value: string | null): Study {
  if (value === 'type' || value === 'echo' || value === 'slices') return 'free';
  return STUDIES.find(study => study.id === value)?.id ?? 'hanging';
}

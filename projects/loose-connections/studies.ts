export const STUDIES = [
  { id: 'hanging', number: '01', zh: '悬挂练习', en: 'Hanging forms' },
  { id: 'free', number: '02', zh: '自由构成', en: 'Free compositions' },
  { id: 'network', number: '03', zh: '符号长串', en: 'Symbol strands' },
  { id: 'orbit', number: '04', zh: '轨道派对', en: 'Orbital party' },
  { id: 'cradle', number: '05', zh: '翻花绳', en: 'Cat’s cradle' },
  { id: 'wrap', preview: true, number: '06', zh: '包裹', en: 'Wrapped forms' },
  { id: 'unwind', preview: true, number: '07', zh: '拆线', en: 'Unravelling' },
] as const;
export type Study = typeof STUDIES[number]['id'];
export type ExperimentalStudy = Exclude<Study, 'hanging' | 'free' | 'network' | 'cradle' | 'wrap' | 'unwind'>;
export function initialStudy(value: string | null): Study {
  if (value === 'type' || value === 'echo' || value === 'slices') return 'free';
  return STUDIES.find(study => study.id === value)?.id ?? 'hanging';
}

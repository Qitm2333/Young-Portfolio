export const trainColors = [
  { id: 'snow', zh: '雪纸', en: 'Snow paper', swatch: '#fafaf7' },
  { id: 'pine', zh: '松针', en: 'Pine', swatch: '#102b26' },
  { id: 'apricot', zh: '杏霞', en: 'Apricot', swatch: '#f3d2b7' },
  { id: 'glacier', zh: '冰川', en: 'Glacier', swatch: '#c2e4e1' },
  { id: 'velvet', zh: '紫夜', en: 'Velvet night', swatch: '#472036' },
  { id: 'cobalt', zh: '蓝暮', en: 'Cobalt dusk', swatch: '#152d58' },
] as const;

export function TrainPaper() {
  return <g className="train-paper" aria-hidden="true">
    <defs><linearGradient id="train-sky-wash" gradientUnits="userSpaceOnUse" x1="0" y1="-720" x2="0" y2="110">
      <stop stopColor="var(--sky-top)" />
      <stop offset=".42" stopColor="var(--sky-mid)" />
      <stop offset=".75" stopColor="var(--sky-low)" />
      <stop offset="1" stopColor="var(--edition-paper)" />
    </linearGradient></defs>
    <rect x="-800" y="-720" width="1600" height="1440" fill="var(--edition-paper)" />
    <rect x="-800" y="-720" width="1600" height="830" fill="url(#train-sky-wash)" />
    <path className="winter-horizon" d="M-800 110H800" />
  </g>;
}

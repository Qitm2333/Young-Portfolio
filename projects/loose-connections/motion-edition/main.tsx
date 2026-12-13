import React from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpLeft } from 'lucide-react';
import { PROJECT_RESOURCES, projectCaseUrl } from '../../../src/data/projectResources';
import { Cover } from './Cover';
import { Wave } from './Wave.tsx';
import './style.css';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'zh';
document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
document.title = PROJECT_RESOURCES['loose-connections-motion-edition'].title[lang];

const Hang = React.lazy(() => import('./Hang'));
const Grow = React.lazy(() => import('./Grow'));
const Strand = React.lazy(() => import('./Strand'));
const pages = [
  { id: '00', en: 'Cover', zh: '封面', component: Cover },
  { id: '01', en: 'Wave', zh: 'Wave', component: Wave },
  { id: '02', en: 'Hang', zh: 'Hang', component: Hang },
  { id: '03', en: 'Grow', zh: 'Grow', component: Grow },
  { id: '04', en: 'Strand', zh: 'Strand', component: Strand },
];
const current = pages.find(page => page.id === params.get('page')) ?? pages[0];
const waveStudies = [
  {id: 'canopy', letter: 'B', en: 'Canopy', zh: '流苏'},
  {id: 'counterflow', letter: 'C', en: 'Counterflow', zh: '交织'},
] as const;
const study = current.id === '01' ? waveStudies.find(item=>item.id === params.get('study')) : undefined;
const typesetting = current.id === '04' && params.get('study') === 'typesetting';
const typography = current.id === '02' && params.get('study') === 'typography';
const filament = current.id === '04' && params.get('study') === 'filament';
const motion = current.id === '02' && params.get('study') === 'motion';
const playground = !study && !typesetting && !typography && !filament && !motion;
const HangMotion = React.lazy(() => import('./HangMotion'));
const HangType = React.lazy(() => import('./HangType'));
const Typesetting = React.lazy(() => import('./Typesetting'));
const WaveDuets = React.lazy(() => import('./WaveDuets'));
const Page = current.component;

createRoot(document.getElementById('root')!).render(<>
  <header>
    <a href={projectCaseUrl('loose-connections')}><ArrowUpLeft size={16} strokeWidth={1.5} />
      {lang === 'en' ? 'Loose Connections' : '松散的联结'}
    </a>
    <span>{lang === 'en' ? 'Motion edition' : '动态图版'}</span>
  </header>
  <nav aria-label={document.title}>
    {pages.map(page => <a key={page.id} href={'?' + new URLSearchParams({lang, page: page.id})}
      aria-current={page === current ? 'page' : undefined}
      onClick={event => { if (page === current) event.preventDefault(); }}>
      <span>{page.id}</span>{page[lang]}
    </a>)}
  </nav>
  {current.id !== '00' && <nav className="wave-studies" aria-label={current.en}>
    <a href={study ? '?' + new URLSearchParams({lang, page:'01', wave:'flow'}) : filament ? '?' + new URLSearchParams({lang,page:'04',strand:'spool'}) : !playground ? '?' + new URLSearchParams({lang, page:current.id}) : location.search}
      aria-current={playground ? 'page' : undefined} onClick={event => { if (playground) event.preventDefault(); }}><span>A</span>Playground</a>
    {current.id === '01' && waveStudies.map(item => <a key={item.id} href={'?' + new URLSearchParams({lang,page:'01',study:item.id})}
      aria-current={study === item ? 'page' : undefined} onClick={event => { if (study === item) event.preventDefault(); }}>
      <span>{item.letter}</span>{item[lang]}
    </a>)}
    {current.id === '02' && <a href={'?' + new URLSearchParams({lang,page:'02',study:'typography'})}
      aria-current={typography ? 'page' : undefined} onClick={event => { if (typography) event.preventDefault(); }}>
      <span>B</span>{lang === 'en' ? 'Typography' : '文字挂饰'}
    </a>}
    {current.id === '02' && <a href={'?' + new URLSearchParams({lang,page:'02',study:'motion'})}
      aria-current={motion ? 'page' : undefined} onClick={event => { if (motion) event.preventDefault(); }}>
      <span>C</span>{lang === 'en' ? 'Motion' : '动态形态'}
    </a>}
    {current.id === '04' && <a href={'?' + new URLSearchParams({lang,page:'04',study:'typesetting'})}
      aria-current={typesetting ? 'page' : undefined} onClick={event => { if (typesetting) event.preventDefault(); }}>
      <span>B</span>{lang === 'en' ? 'Typesetting' : '曲线排版'}
    </a>}
    {current.id === '04' && <a href={'?' + new URLSearchParams({lang,page:'04',study:'filament',strand:'spool'})}
      aria-current={filament ? 'page' : undefined} onClick={event => { if (filament) event.preventDefault(); }}>
      <span>C</span>{lang === 'en' ? 'Filament' : '细丝'}
    </a>}
  </nav>}
  <main><React.Suspense fallback={null}>
    {motion ? <HangMotion lang={lang} /> : filament ? <Strand lang={lang} filament /> : typesetting ? <Typesetting lang={lang} /> : study ? <WaveDuets lang={lang} study={study.id} /> : typography ? <HangType lang={lang} /> : <Page lang={lang} />}
  </React.Suspense></main>
</>);

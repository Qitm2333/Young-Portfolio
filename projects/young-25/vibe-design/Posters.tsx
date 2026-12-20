import React, { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { HandDisplayText } from '../../../src/components/handwritten/HandDisplayText';
import { HandDrawnMotion } from '../../../src/components/handwritten/HandDrawnMotion';
import { performPanorama } from '../../../src/components/handwritten/panoramaActions';
import { HandIcon, type HandIconName } from '../../../src/components/handwritten/HandDrawnArt';
import map from '../../../public/illustration-studies/panorama-explore.svg?raw';
import oldObserver from '../../../public/illustration-studies/closer-look-v1.svg?raw';
import { VIBE_DESIGN_EPISODE, type VibeSlide } from '../../../src/data/vibeDesign';
import '../../../src/styles/hand-drawn-base.css';
import '../../../src/styles/hand-drawn-panorama.css';

type FigureName = React.ComponentProps<typeof HandDrawnMotion>['name'];
const at = (left: number, top: number, width?: number, rotate = 0): CSSProperties => ({ left, top, width, rotate: `${rotate}deg` });
function Figure({ name, x, y, w, rotate = 0, className = '' }: { name: FigureName; x: number; y: number; w: number; rotate?: number; className?: string }) {
  return <div className={`poster-figure ${className}`} style={at(x, y, w, rotate)}><HandDrawnMotion name={name} /></div>;
}
function Words({ children, x, y, size, className = '', rotate = 0 }: { children: string; x: number; y: number; size: number; className?: string; rotate?: number }) {
  return <div className={`poster-words ${className}`} style={{ ...at(x, y, undefined, rotate), fontSize: size }}><HandDisplayText text={children} /></div>;
}
function Raw({ source, x, y, w, className = '', rotate = 0 }: { source: string; x: number; y: number; w: number; className?: string; rotate?: number }) {
  return <div aria-hidden="true" className={`poster-raw ${className}`} style={at(x, y, w, rotate)} dangerouslySetInnerHTML={{ __html: source.replace(/<(title|desc)\b[^>]*>[\s\S]*?<\/\1>/g, '') }} />;
}
function Spark({ x, y, size = 66, color = '#eee1b5' }: { x: number; y: number; size?: number; color?: string }) {
  return <svg className="poster-spark" style={at(x, y, size)} viewBox="0 0 64 74" fill="none" aria-hidden="true"><path d="M31 5 Q34 24 42 29 Q50 34 59 35 Q42 39 38 48 Q34 57 32 69 Q28 48 20 44 Q13 39 5 37 Q23 32 26 24 Q30 16 31 5Z" stroke="#35372f" strokeWidth="1.6" strokeLinejoin="round" fill={color} /></svg>;
}
function Lines({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <svg className={`poster-lines ${className}`} viewBox="0 0 1080 1440" fill="none" stroke="#35372f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}
function Folio({ index }: { index: number }) {
  return <div className="poster-folio"><span>Young / VibeDesign</span><span>{String(index + 1).padStart(2, '0')}</span></div>;
}

function CoverMap() {
  const ref = useRef<HTMLButtonElement>(null);
  // Font readiness and playback controls rerender the page. Keep the SVG nodes
  // attached so their Web Animations survive those updates.
  const drawing = useMemo(() => <span className="cover-map-art" dangerouslySetInnerHTML={{ __html: map }} />, []);
  useEffect(() => {
    const element = ref.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const scene = performPanorama(element, 'dashboard');
    scene.animations.forEach(animation => animation.effect?.updateTiming({ iterations: Infinity }));
    const edition = element.closest('.vibe-edition')!;
    const frame = element.closest('.poster-frame')!;
    const sync = () => {
      const paused = edition.classList.contains('is-paused') || edition.getAttribute('data-ready') !== 'true' || frame.getAttribute('data-visible') === 'false' || document.hidden;
      scene.animations.forEach(animation => paused ? animation.pause() : animation.play());
    };
    const observer = new MutationObserver(sync);
    observer.observe(edition, { attributes: true, attributeFilter: ['class', 'data-ready'] });
    observer.observe(frame, { attributes: true, attributeFilter: ['data-visible'] });
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync); scene.release(); };
  }, []);
  return <button ref={ref} className="cover-map" aria-label="重播地图探索" onClick={() => ref.current?.getAnimations({ subtree: true }).forEach(animation => { animation.currentTime = 0; })} style={at(-360, 851, 1800)}>{drawing}</button>;
}

function Cover() {
  return <>
    <div className="poster-eyebrow" style={at(92, 88)}>A VISUAL EXPLORATION</div>
    <Words x={92} y={173} size={202} rotate={-4}>Vibe</Words>
    <Words x={105} y={376} size={202} rotate={-2}>Design</Words>
    <Words x={113} y={639} size={86}>第一天</Words>
    <Figure name="widget-float" x={742} y={380} w={250} rotate={-8} />
    <Lines><path className="draw-loop cover-trail" pathLength="1" d="M889 635 C879 710 779 720 799 783 C815 830 930 805 948 858 C959 898 935 926 894 943" stroke="#9aaca9" strokeDasharray="1" strokeWidth="3" /><path className="paper-wash" d="M115 718 Q231 708 374 718 L372 734 Q231 727 117 737Z" fill="#eee1b5" stroke="none" /></Lines>
    <CoverMap />
    <Spark x={881} y={126} size={54} />
    <div className="cover-day">01</div>
  </>;
}
function Language() {
  return <>
    <Words x={87} y={92} size={57}>不太规整</Words>
    <Words x={70} y={230} size={620} className="giant-glyph">拙</Words>
    <Figure name="widget-hang" x={646} y={135} w={280} />
    <Spark x={128} y={870} size={73} color="#b7caca" />
    <Lines><path className="draw-loop" pathLength="1" d="M267 930 Q452 951 756 919" stroke="#89b541" strokeWidth="8" /><path d="M116 999 Q505 1017 958 996" stroke="#d1cebf" strokeWidth="2" /></Lines>
    <div className="language-icons">{(['flower', 'camera', 'tea', 'compass'] as HandIconName[]).map((name, index) => <div className={`language-icon language-icon-${index}`} key={name}><HandIcon name={name} /></div>)}</div>
    <div className="language-palette">{['#eee1b5', '#b7caca', '#cc8d76', '#89b541'].map(color => <svg key={color} viewBox="0 0 70 70"><path d="M35 6 C57 4 68 21 63 42 C60 58 46 67 27 63 C9 62 3 47 6 29 C10 13 19 6 35 6Z" fill={color} /></svg>)}</div>
    <Words x={92} y={1230} size={67}>刚刚好。</Words>
  </>;
}
function Type() {
  return <>
    <div className="poster-eyebrow" style={at(92, 88)}>TYPE & PERSONALITY</div>
    <Words x={82} y={190} size={194}>你好，</Words>
    <Words x={84} y={440} size={164}>有点意思。</Words>
    <Lines><path className="draw-loop type-underline" pathLength="1" d="M109 688 Q295 671 468 686 T827 679" stroke="#b8a16b" strokeWidth="4" /><path className="type-dot" d="M306 1054 Q318 1046 322 1056 Q324 1068 311 1069 Q300 1066 306 1054" fill="#cc8d76" stroke="none" /></Lines>
    <Figure name="widget-stitch" x={674} y={639} w={280} />
    <Words x={87} y={835} size={157}>{'Aa Bb\n0123'}</Words>
    <Words x={92} y={1243} size={58}>字，也有表情。</Words>
  </>;
}
function Characters() {
  return <>
    <Words x={88} y={105} size={96}>{'在叶子上，\n发会儿呆。'}</Words>
    <Lines className="leaf-scene">
      <path className="leaf-lamp-stem" d="M947 1174 C880 1076 875 943 855 822 C838 730 868 656 803 612" stroke="#8a9d69" strokeWidth="4" />
      <g className="leaf-lamp-flower">
        <path d="M792 651 C751 684 706 647 721 611 C675 614 659 568 696 542 C667 504 701 469 736 489 C738 443 786 435 808 474 C841 443 883 473 865 510 C911 513 917 563 875 578 C907 612 876 655 841 636 C830 671 802 674 792 651Z" fill="#f3e9c5" stroke="#b8a16b" strokeWidth="3" />
        <path d="M762 541 C777 526 802 530 811 547 C822 568 805 588 786 586 C764 588 749 559 762 541Z" fill="#cc8d76" stroke="none" />
      </g>
      <path d="M149 1042 C245 1001 300 977 401 1002 C537 1007 672 1104 918 936 C872 1111 731 1213 523 1191 C337 1180 240 1100 149 1042Z" fill="#edf1e4" stroke="#91a36c" strokeWidth="4" />
      <path className="draw-loop leaf-vein" pathLength="1" d="M184 1055 C386 1147 620 1192 883 979 M417 1132 Q399 1086 363 1028 M557 1144 Q572 1095 621 1062 M718 1101 Q728 1060 760 1026" stroke="#a8b98a" strokeWidth="2" />
      <path d="M876 980 Q929 954 965 919" stroke="#91a36c" strokeWidth="3" />
    </Lines>
    <Figure name="widget-nap" x={182} y={808} w={510} className="leaf-dreamer" />
    <Lines><path className="dream-line draw-loop" pathLength="1" d="M294 834 C269 798 278 756 315 743 C345 732 367 714 353 687" stroke="#b7caca" strokeWidth="3" /></Lines>
  </>;
}
function Iteration() {
  return <>
    <Words x={87} y={96} size={90}>{'一点点，\n找到分寸。'}</Words>
    <Raw source={oldObserver} x={650} y={171} w={320} className="earlier-drawing" />
    <div className="iteration-number iteration-origin" style={at(718, 370)}>01</div>
    <Lines><path className="draw-loop iteration-arrow" pathLength="1" d="M870 402 C918 440 892 506 818 536 M818 536 Q829 517 826 509 M818 536 Q838 534 853 543" stroke="#b8a16b" strokeWidth="3" /></Lines>
    <Figure name="closer-look" x={-275} y={455} w={1440} />
    <div className="iteration-number iteration-final" style={at(94, 1246)}>02</div>
  </>;
}
function GardenArt() {
  return <svg className="garden-art" viewBox="0 0 1080 1440" fill="none" stroke="#35372f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path className="motion-ground" d="M107 1161 Q390 1143 674 1162 T984 1155" stroke="#b9b3a2" strokeWidth="2" />
    <g className="garden-stems" stroke="#849d60"><path className="draw-loop" pathLength="1" d="M515 1155 C474 1037 552 965 507 854 C469 759 471 658 498 572" /><path className="draw-loop stem-two" pathLength="1" d="M649 1158 C686 1048 664 944 722 848 C768 772 738 693 786 609" /><path className="draw-loop stem-three" pathLength="1" d="M384 1155 C366 1089 333 1015 310 927" /></g>
    <g className="leaf-wash" fill="#d3dbb6" stroke="#849d60"><path d="M510 917 C415 936 377 871 391 810 C448 799 504 842 510 917Z" /><path d="M514 820 C513 732 570 705 635 727 C627 791 570 827 514 820Z" /><path d="M692 996 C759 912 827 920 856 982 C814 1036 737 1047 692 996Z" /><path d="M366 1070 C305 1087 251 1045 261 996 C313 989 352 1024 366 1070Z" /></g>
    <g className="flower-wash"><path d="M495 609 C467 637 414 619 423 583 C380 587 363 542 394 516 C363 483 388 446 428 460 C424 416 468 401 493 432 C519 395 566 416 559 453 C606 442 628 484 595 513 C629 542 603 588 563 576 C569 620 523 639 495 609Z" fill="#eee1b5" stroke="#b8a16b" strokeWidth="3" /><path d="M480 503 C486 483 518 478 531 495 C546 513 529 539 511 540 C490 544 474 525 480 503Z" fill="#cc8d76" stroke="none" /></g>
    <g className="little-flower-wash" stroke="#8da5a5" fill="#b7caca" strokeWidth="3"><path d="M782 639 C741 652 721 616 739 592 C703 568 725 529 756 535 C755 496 800 491 814 519 C845 498 880 527 862 555 C896 574 882 616 849 615 C844 654 800 661 782 639Z" /><path d="M782 564 Q801 548 816 565 Q827 588 803 597 Q782 600 782 564Z" fill="#fff" /></g>
    <path className="draw-loop motion-orbit" pathLength="1" d="M240 720 C142 592 220 362 395 337 C564 310 726 313 884 393" stroke="#b7caca" strokeWidth="2" />
  </svg>;
}
function Motion() {
  return <>
    <Words x={85} y={96} size={95}>{'让线条，\n慢慢长出来。'}</Words>
    <GardenArt />
    <Figure name="widget-fish" x={70} y={930} w={350} />
    <Spark x={902} y={730} size={57} color="#cc8d76" />
  </>;
}
function Print() {
  return <>
    <Words x={91} y={156} size={252} rotate={-3}>stay</Words>
    <Words x={86} y={405} size={206} rotate={-2}>curious.</Words>
    <Lines>
      <path className="type-playground-line" d="M100 664 C326 648 576 655 958 625" stroke="#95ad6d" strokeWidth="4" />
      <path className="draw-loop" pathLength="1" d="M248 652 Q253 679 250 705 M484 649 Q487 682 488 705" stroke="#b7a16c" strokeWidth="3" />
      <path className="draw-loop playground-orbit" pathLength="1" d="M693 857 C827 861 893 1019 806 1108 C736 1178 624 1139 630 1057" stroke="#b7caca" strokeWidth="3" />
      <g className="playground-sun" stroke="#b8a16b" strokeWidth="3">
        <path d="M842 855 C871 847 900 872 893 899 C889 929 853 942 834 918 C813 897 821 866 842 855Z" fill="#eee1b5" />
        <path d="M850 823 Q849 808 852 796 M910 848 Q925 832 934 832 M925 895 Q946 893 955 897 M810 845 Q799 833 785 827" />
      </g>
    </Lines>
    <Figure name="widget-swing" x={130} y={686} w={480} className="letter-swing" />
  </>;
}
function Digital() {
  return <>
    <Words x={88} y={106} size={96}>{'跳进，\n另一种日常。'}</Words>
    <svg className="poster-lines pool-scene" viewBox="0 0 1080 1440" fill="none" stroke="#35372f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M156 776 Q530 765 922 778 L928 1172 Q529 1184 150 1171Z" fill="#fff" />
      <path d="M155 829 Q528 820 924 832" stroke="#b8b9ad" strokeWidth="2" />
      <path d="M182 803 Q187 799 190 803 Q194 808 188 810 Q181 811 182 803Z M209 803 Q213 800 216 804 Q219 809 213 810 Q207 810 209 803Z M236 803 Q241 800 244 804 Q247 809 241 810 Q235 810 236 803Z" stroke="#9ba58f" strokeWidth="2" />
      <path className="pool-water" d="M170 969 C222 952 259 982 310 968 S396 956 448 970 S538 981 592 968 S682 956 736 970 S839 978 907 961 L910 1153 Q528 1161 169 1152Z" fill="#e3eeee" stroke="none" />
      <path className="pool-ripple" d="M170 969 C222 952 259 982 310 968 S396 956 448 970 S538 981 592 968 S682 956 736 970 S839 978 907 961" stroke="#94b0ae" strokeWidth="3" />
      <path className="pool-ripple pool-ripple-two" d="M505 1050 Q550 1039 593 1051 M643 1089 Q714 1079 785 1088 M261 1104 Q291 1099 320 1105" stroke="#abc3c0" strokeWidth="2" />
      <path className="draw-loop dive-arc" pathLength="1" d="M249 685 C204 585 323 434 472 473 C569 500 587 581 580 636" stroke="#b5b79e" strokeWidth="2" />
      <g className="pool-splash" stroke="#91aca9" strokeWidth="3">
        <path d="M727 962 Q724 940 733 927 M752 966 Q770 949 786 949 M700 959 Q680 942 663 947" />
        <path d="M747 910 Q753 891 760 896 Q767 906 747 910Z M796 928 Q806 916 811 923 Q813 932 796 928Z" fill="#b7caca" strokeWidth="2" />
      </g>
    </svg>
    <div className="pool-young">Young</div>
    <div className="pool-hello">hello.</div>
    <Figure name="widget-dive" x={436} y={592} w={397} rotate={29} className="screen-diver" />
  </>;
}

const contents: Record<VibeSlide['kind'], () => React.JSX.Element> = { cover: Cover, language: Language, type: Type, characters: Characters, iteration: Iteration, motion: Motion, print: Print, digital: Digital };
export function Poster({ slide, index }: { slide: VibeSlide; index: number }) {
  const Content = contents[slide.kind];
  return <div className={`poster poster-${slide.kind}`} style={{ '--poster-loop': `${VIBE_DESIGN_EPISODE.loopMs}ms` } as CSSProperties} data-slide={slide.id} role="img" aria-label={`${VIBE_DESIGN_EPISODE.title} · ${slide.section} · ${slide.label}`}><Content /><Folio index={index} /></div>;
}

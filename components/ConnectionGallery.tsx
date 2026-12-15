import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { Language } from '../types';
import { connectionStudies as studies, connectionStudio, connectionPlayground } from '../src/data/connection';
import './connection-gallery.css';

const base = import.meta.env.BASE_URL;
const media = base + 'experiments/connection/';
const number = (i: number) => String(i + 1).padStart(2, '0');

function Loop({ id, playing }: { id: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const video = ref.current!;
    const sync = () => {
      if (playing && visible && !document.hidden) {
        if (!video.src) video.src = media + id + '.mp4';
        void video.play().catch(() => { /* The full-size player also offers manual playback. */ });
      } else video.pause();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [id, playing, visible]);
  return <video ref={ref} muted playsInline loop aria-hidden="true" poster={media + id + '.webp'} />;
}

function ProcessNotes({ zh }: { zh: boolean }) {
  const lang = zh ? 'zh' : 'en';
  const playground = base + connectionPlayground + '?lang=' + lang + '&study=hanging&format=portrait&palette=coral&glow=0&hanging=playground&baseline=1';
  const frames = [0.2, 1.5, 4.5, 5.1, 5.8];
  return <article className="connection-notes" aria-labelledby="notes-title" lang={lang}>
    <h3 id="notes-title">{zh ? '关于这次实验' : 'About the experiment'}</h3>
    <div className="connection-copy">
      {zh ? <>
        <p>这次我把以前工作中没用上的一组图形重新拿了出来，和 GPT 一起做了一轮动态视觉的探索。</p>
        <p>最开始其实没想那么多，只是觉得这几个图形串起来有点像挂饰，如果能像风铃一样被风吹起来，应该会很有意思。后来又尝试了图形的分裂、生长、沿着绳子不断滚动，以及把文字也作为挂饰的一部分，陆陆续续做了非常多的版本。</p>
        <p>这次花费时间最多的地方居然是调一根绳子。。。最开始 GPT 做出来的东西非常像一根钢筋，后来我们干脆单独开了一个 Playground，只留下一根绳子，用鼠标来回甩，反复调整绳子的弹性、空气阻力、挂饰的质量以及风力。甚至最底下那个几乎看不见的小球的质量，都会对整串挂饰的运动产生很大的影响。</p>
      </> : <>
        <p>I dug out a set of shapes that didn’t make it into a design at work and spent some time with GPT seeing what we could do with them in motion.</p>
        <p>My first thought was pretty simple. Strung together, the shapes looked a bit like a wind chime. I wanted to see them catch a breeze. Then I tried splitting them, growing them, sending them along the string and hanging letters alongside them. I ended up with a lot of versions.</p>
        <p>Somehow the thing I spent the most time on was a single string. GPT’s first attempt moved like a steel rod. We ended up building a whole playground just so I could grab one string with the mouse and fling it around. I kept adjusting the elasticity, air resistance, weight of the pendants and wind. Even the weight of that tiny bead you can barely see at the bottom made a huge difference to how the whole thing swung.</p>
      </>}
    </div>
    <figure className="connection-playground">
      <a href={playground}>
        <img loading="lazy" width="1360" height="900" alt="" src={media + 'playground-' + lang + '.webp'} />
        <span>A-00 Playground · {zh ? '拖动顶部的圆点，甩一下试试' : 'Grab the top dot and give it a swing'}<ArrowUpRight /></span>
      </a>
    </figure>
    <div className="connection-copy">
      {zh ? <>
        <p>中间其实有一段时间我非常迷茫，虽然已经做了非常多有意思的动态，但把它们放在一起看的时候，有的像插画，有的像平面设计，明明用的是同一套图形，却完全不像是一套东西。</p>
        <p>最后兜兜转转，发现自己最喜欢的还是最开始做的那几串挂饰，于是又以它为基础，重新调整了其他画面的构成、图形比例、文字以及动态的表现形式，逐渐有了现在看到的这组内容。</p>
        <p>这次主要使用的是 GPT 6.3 Astra。和之前几次 Vibe Design 的体验有一点不同，这次我发现自己可以让 AI 先帮我搭建一套设计工具，再通过这套工具去做设计。很多时候我也不知道一个动效应该是什么样子的，甚至很难通过语言准确地描述出来，但当它把影响画面的参数都暴露给我之后，我可以自己去寻找那个最舒服的状态。</p>
        <p>而且有些非常有意思的效果，是我来回拖动参数，或者上一个动画还没播完就又点了一下的时候偶然发现的。比如我非常喜欢的 Looking Up 收拢时的动态，就是有一次我没等它完全张开就点了收回，挂点已经在往中间走了，底下的挂饰还在往外甩。</p>
      </> : <>
        <p>At one point I was pretty lost. I liked a lot of the animations on their own, but side by side, some looked like illustrations and others like typography exercises. I’d used the same shapes throughout and somehow they didn’t look like a set at all.</p>
        <p>After all that, my favourites were still those first few strings of pendants. I went back to them as a starting point and reworked the composition, scale, type and movement of the other pieces. Little by little they started to look like the six you see here.</p>
        <p>I mostly used GPT 6.3 Astra this time. What felt different from my earlier attempts at Vibe Design was discovering that I could ask AI to build a design tool for me, then use it to do the designing myself. Half the time I don’t know how I want something to move, let alone how to describe it. Give me the controls, though, and I can play around until it feels right.</p>
        <p>Some of my favourite bits came from dragging a slider back and forth or clicking again before an animation had finished. That’s how I found the closing motion in Looking Up. I clicked to close the ring before it had fully opened. The anchors were already moving in while the pendants were still swinging out.</p>
      </>}
    </div>
    <figure className="connection-strip">
      <div>{frames.map(time => <div key={time}>
        <img loading="lazy" width="360" height="480" alt="" src={media + 'looking-up-' + time.toFixed(1) + '.webp'} />
        <time dateTime={'PT' + time + 'S'}>{time.toFixed(1)} s</time>
      </div>)}</div>
      <figcaption>{zh ? 'Looking Up · 最后这版六秒里只开合了一次，给挂饰多留了一点旋转的时间。' : 'Looking Up · I kept one opening and closing in the final six seconds to give the pendants a little more time to spin.'}</figcaption>
    </figure>
    <div className="connection-copy">
      <p>{zh ? '以前做设计的时候，经常会因为实现成本太高，很多想法在脑子里过一遍就算了。现在我可以把这些想法几乎都做出来看看，虽然最后发现绝大部分确实不好看。。。但这种可以非常低成本地去验证自己想法的感觉，真的非常爽。' : 'I used to run an idea through my head once and leave it there because it would take too long to make. Now I can try almost all of them. Turns out most of them really do look terrible… but being able to find that out for so little effort feels ridiculously good.'}</p>
    </div>
  </article>;
}

export function ConnectionGallery({ language }: { language: Language }) {
  const zh = language === 'zh';
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = index === null ? null : studies[index];
  const title = (study: typeof studies[number]) => zh ? study.zh : study.title;
  const studio = (query: string) => base + connectionStudio + '?lang=' + language + '&' + query + '&glow=1&paper=air&wash=spread&paperSpeed=0.65&paperDensity=80';
  const step = (delta: number) => setIndex(i => i === null ? null : (i + delta + studies.length) % studies.length);
  return <section className="connection" aria-labelledby="connection-title">
    <div className="connection-row">
      <Link to="/explore"><ArrowLeft />{zh ? '全部实验' : 'All experiments'}</Link>
      <button type="button" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}
        {playing ? (zh ? '暂停全部' : 'Pause all') : (zh ? '播放全部' : 'Play all')}</button>
    </div>
    <h2 id="connection-title">Connection</h2>
    <p>{zh ? '一根绳子，几枚挂饰。拉开、松手，让风把字母和图形串起来。' : 'Shapes and letters strung together. Six studies in wind, inertia and growth.'}</p>
    <div className="connection-grid">{studies.map((study, i) => (
      <figure key={study.id}>
        <button type="button" aria-label={(zh ? '放大观看：' : 'View ') + title(study)} onClick={() => {
          setIndex(i);
          dialog.current?.showModal();
        }}><Loop id={study.id} playing={playing && !current} /></button>
        <figcaption className="connection-row"><span><small>{number(i)}</small>{title(study)}</span>
          <a href={studio(study.query)} aria-label={(zh ? '调节参数：' : 'Experiment with ') + title(study)}>{zh ? '动手试试' : 'Try it'}<ArrowUpRight /></a>
        </figcaption>
      </figure>
    ))}</div>
    <ProcessNotes zh={zh} />
    <footer className="connection-row">
      <a href={base + connectionPlayground + '?lang=' + language}>{zh ? '早期实验' : 'Playground'}<ArrowUpRight /></a>
      <a href={base + connectionStudio + '?lang=' + language}>{zh ? '动态图版' : 'Motion edition'}<ArrowUpRight /></a>
    </footer>
    <dialog ref={dialog} aria-label={current ? title(current) : 'Connection'} onClose={() => setIndex(null)}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      }}>
      {current && index !== null && <>
        <div className="connection-row"><span>{number(index)} / {number(studies.length)}　{title(current)}</span>
          <button onClick={() => dialog.current?.close()} aria-label={zh ? '关闭' : 'Close'}><X /></button></div>
        <video key={current.id} controls muted loop playsInline autoPlay poster={media + current.id + '.webp'} src={media + current.id + '.mp4'} />
        <div className="connection-row">
          <button onClick={() => step(-1)} aria-label={zh ? '上一张' : 'Previous'}><ChevronLeft /></button>
          <a href={studio(current.query)}>{zh ? '动手试试' : 'Try it'}<ArrowUpRight /></a>
          <button onClick={() => step(1)} aria-label={zh ? '下一张' : 'Next'}><ChevronRight /></button>
        </div>
      </>}
    </dialog>
  </section>;
}

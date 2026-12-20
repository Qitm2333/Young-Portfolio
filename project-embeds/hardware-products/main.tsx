import React, { useRef, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { HARDWARE_PRODUCTS } from '../../src/data/hardwareProducts';
import type { Language } from '../../src/types';
import { useEmbedSize } from '../shared/useEmbedSize';
import './study.css';

const params = new URLSearchParams(location.search);
const language: Language = params.get('lang') === 'zh' ? 'zh' : 'en';
document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
const panel = params.get('panel') ?? '';
const productId = panel.replace(/-(market|interaction|sources)$/, '');
const product = Object.hasOwn(HARDWARE_PRODUCTS, productId) ? HARDWARE_PRODUCTS[productId] : undefined;
const view = panel.slice(productId.length + 1);
const zh = language === 'zh';

function Study() {
  const root = useRef<HTMLElement>(null);
  useEmbedSize(root);
  if (!product) return <main ref={root}>{zh ? '未找到产品资料。' : 'Product study unavailable.'}</main>;
  const source = (id: string) => product.sources.find(item => item.id === id);
  const citation = (id: string) => {
    const item = source(id);
    return item && <a className="evidence-link" href={item.url} target="_blank" rel="noreferrer">{item.publisher} ↗</a>;
  };
  return <main ref={root} className="hardware-study" style={{ '--accent': product.accent } as CSSProperties}>
    {view === 'market' && <>
      <div className="metrics">{product.metrics.map(metric => <article className="metric" key={metric.value}>
        <p className="metric-value">{metric.value}</p><h2>{metric.label[language]}</h2>
        <p>{metric.detail[language]}</p>{citation(metric.sourceId)}
      </article>)}</div>
      <div className="comparison-label">{zh ? '竞品桌面研究 · 从差异推导设计问题' : 'DESK RESEARCH · FROM DIFFERENCES TO DESIGN QUESTIONS'}</div>
      <div className="comparison">{product.comparisons.map(item => <article key={item.name}>
        <h2>{item.name}</h2><p>{item.observation[language]}</p><p className="implication">{item.implication[language]}</p>{citation(item.sourceId)}
      </article>)}</div>
      <p className="scope">{product.marketNote[language]}</p>
    </>}
    {view === 'interaction' && <>
      <p className="analysis-label">{product.journeyLabel[language]}</p>
      <ol className="journey" style={{ '--steps': product.journey.length } as CSSProperties}>
        {product.journey.map((step, index) => <li key={index}>
          <span className="step-index">0{index + 1}</span><h2>{step.title[language]}</h2>
          <p>{step.behavior[language]}</p><p className="implication">{step.priority[language]}</p>
        </li>)}
      </ol>
      <div className="principles">{product.principles.map(item => <article key={item.title.en}><h2>{item.title[language]}</h2><p>{item.content[language]}</p></article>)}</div>
    </>}
    {view === 'sources' && <>
      <p className="source-intro">{zh ? '资料核对：2026-11-29。产品信息来自下列公开来源；交互取舍与验证方向是本次案例整理的设计分析。Young 的参与范围为屏显交互、UI 与动效。' : 'Reviewed November 29, 2026. Product facts come from the sources below; design trade-offs and validation directions are case-study analysis. Young’s role covers screen interaction, UI and motion.'}</p>
      <ol className="sources">{product.sources.map((item, index) => <li key={item.id}>
        <span className="source-index">0{index + 1}</span><div>
          <a href={item.url} target="_blank" rel="noreferrer"><h2>{item.title[language]} ↗</h2></a>
          <p className="publisher">{item.publisher}{item.date && ` · ${item.date}`}</p><p>{item.scope[language]}</p>
        </div>
      </li>)}</ol>
    </>}
  </main>;
}
createRoot(document.getElementById('study-root')!).render(<Study />);

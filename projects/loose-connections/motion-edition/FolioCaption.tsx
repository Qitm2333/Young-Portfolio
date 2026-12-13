import React from 'react';
import { PALETTES } from '../score';
import { folioTop, folioBottom } from './TogetherFlow';

const palette = PALETTES[0];

export function FolioCaption({title, top = true, bottom = true}: {title: string; top?: boolean; bottom?: boolean}) {
  return <svg className="lc-canvas hang-caption" viewBox="0 0 1080 1440" pointerEvents="none" role="img" aria-label={`Connection, ${title}`}>
    <g fill={palette.ink} opacity=".58" fontSize="21">
      <text x="90" y="94" textAnchor="start">Connection</text>
      <text x="990" y="94" textAnchor="end">{title}</text>
    </g>
    {top && <circle cx="540" cy={folioTop} r="8" fill={palette.colors[0]}/>}
    <circle cx="90" cy={folioBottom} r="5" fill={palette.colors[0]}/>
    {bottom && <circle cx="540" cy={folioBottom} r="7" fill={palette.colors[2]}/>}
    <circle cx="990" cy={folioBottom} r="5" fill={palette.colors[2]}/>
  </svg>;
}

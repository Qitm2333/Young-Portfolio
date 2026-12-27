import React from 'react';
import { createRoot } from 'react-dom/client';
import { ExpressionMachine } from './ExpressionMachine';
import { LinePractice } from './LinePractice';
import { ReferenceWorkspace } from './ReferenceWorkspace';
import './style.css';
import './motionDesign.css';
import './expressionMachine.css';

const view = new URLSearchParams(location.search).get('study');
createRoot(document.getElementById('root')!).render(
  view === 'line' ? <LinePractice /> :
  !view || view === 'machine' ? <ExpressionMachine /> : <ReferenceWorkspace key="authored-3" />
);

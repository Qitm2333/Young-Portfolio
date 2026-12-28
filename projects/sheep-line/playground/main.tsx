import React from 'react';
import { createRoot } from 'react-dom/client';
import { ExpressionMachine } from './ExpressionMachine';
import { ExpressionMachine2 } from './ExpressionMachine2';
import { LinePractice } from './LinePractice';
import { ReferenceWorkspace } from './ReferenceWorkspace';
import './style.css';
import './motionDesign.css';
import './expressionMachine.css';

const view = new URLSearchParams(location.search).get('study');
createRoot(document.getElementById('root')!).render(
  view === 'line' ? <LinePractice /> :
  !view || view === 'machine' ? <ExpressionMachine /> :
  view === 'machine2' ? <ExpressionMachine2 /> : <ReferenceWorkspace key="authored-3" />
);

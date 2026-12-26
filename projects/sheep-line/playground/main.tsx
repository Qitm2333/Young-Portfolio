import React from 'react';
import { createRoot } from 'react-dom/client';
import { LinePractice } from './LinePractice';
import { ReferenceWorkspace } from './ReferenceWorkspace';
import './style.css';
import './motionDesign.css';

const view = new URLSearchParams(location.search).get('study');
createRoot(document.getElementById('root')!).render(view === 'line' ? <LinePractice /> : <ReferenceWorkspace key="authored-3" />);

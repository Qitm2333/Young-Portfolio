import type { ProjectRecord } from '../../types';

const project: ProjectRecord = {
  id: 'sheep-line',
  common: {
    tagIds: ['graphic', 'motion', 'dev'],
    image: '/experiments/sheep-line/cover.svg',
    resourceIds: ['sheep-line-test00', 'sheep-line-playground', 'sheep-line-motion-lab'],
  },
  zh: {
    title: '羊线',
    subtitle: '一根线的变化与表达',
    description: '以线条为主角，探索形态、动作与内容之间的关系。',
    role: '视觉概念与动态实验',
    sections: [],
  },
  en: {
    title: 'Sheep Line',
    subtitle: 'One line, many ways to speak',
    description: 'An ongoing visual study of line, form, movement and content.',
    role: 'Visual concept and motion study',
    sections: [],
  },
};

export default project;

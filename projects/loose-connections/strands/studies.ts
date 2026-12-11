/** Focused experiments built from the same symbol-strand language. */
export const SYMBOL_STUDIES = [
  {
    id: 'phrase', number: '01', zh: '图形短句', en: 'A small phrase',
    caption: ['文字占一段，图形接着生长。', 'Words take a length; shapes carry the strand onward.'],
  },
  {
    id: 'spool', number: '02', zh: '推出与抽离', en: 'Feed & unravel',
    caption: ['由下向上推出，松松堆积，再从顶端逐段抽开。', 'Feed from below, gather in loose folds, then pull apart from the leading end.'],
  },
  {
    id: 'slack', number: '03', zh: '松弛发射测试', en: 'Slack-feed test',
    caption: ['只看一条线：固定两端，持续送入长度，让松弛自己折叠。', 'One line only: hold both ends, feed in length, and let the slack buckle.'],
  },
] as const;
export type SymbolStudy = typeof SYMBOL_STUDIES[number]['id'];
export type StrandMode = 'scroll' | 'turbulence';
export function initialSymbolStudy(value: string | null): SymbolStudy { return value === 'spool' || value === 'slack' ? value : 'phrase'; }

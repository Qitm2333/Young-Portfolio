export interface Word {
  id: number;
  text: string;
  emoji?: string;
  label?: string;
  italic: boolean;
  breakBefore: boolean;
}

// Deliberately local: the generator needs neither a model nor a network request.
export const PASSAGES = [
  'Somewhere between coffee and daydreams, a little music finds its way home. The sun is out, the flowers are dancing, and the world can wait.',
  'Take the long way home. Pick a flower, follow a butterfly, and stay for the sunset. There is still time for ice cream and a little magic.',
  'Rain on the windows. Coffee on the table. A cat asleep beside a book, and a song that makes this ordinary afternoon feel like a small adventure.',
  'A pocket full of stars, a head full of dreams, and absolutely no plans. Just you, the ocean, and the moon keeping us company on the way home.',
  'We brought cherries, a camera, and a very bad map. The mountains brought the clouds. Somewhere along the way, we forgot to check the time.',
  'Let the music play. Leave the door open for sunshine. Put flowers in the kitchen and a little love into everything you make.',
  'One more page, one more cup of tea. Outside, the leaves are turning. Inside, a dog is dreaming of the park. Nothing much. Everything, really.',
  'Today is for slow mornings, fresh bread, and small ideas. For a bike ride to the sea, a letter to a friend, and a sky full of possibilities.',
];

const ASSOCIATIONS: [string[], string][] = [
  [['ice cream', 'icecream'], '🍦'], [['daydreams', 'daydream', 'dreams', 'dream', 'asleep', 'sleep'], '💭'],
  [['coffee', 'espresso', 'cappuccino'], '☕️'], [['tea'], '🍵'],
  [['sunshine', 'sunlight', 'sun', 'sunny'], '☀️'], [['sunset'], '🌅'],
  [['music', 'song', 'songs', 'melody'], '🎵'], [['home', 'house'], '🏡'],
  [['flower', 'flowers', 'bloom', 'blooms'], '🌷'], [['butterfly', 'butterflies'], '🦋'],
  [['moon', 'moonlight'], '🌙'], [['stars', 'star', 'starlight'], '✨'],
  [['rain', 'raining', 'rainy'], '🌧️'], [['cat', 'cats'], '🐈'], [['dog', 'dogs'], '🐕'],
  [['book', 'books', 'page'], '📖'], [['ocean', 'sea', 'waves'], '🌊'],
  [['cherry', 'cherries'], '🍒'], [['camera', 'photograph', 'photos'], '📷'],
  [['mountain', 'mountains'], '⛰️'], [['cloud', 'clouds', 'cloudy'], '☁️'],
  [['love', 'heart', 'hearts'], '❤️'], [['leaves', 'leaf'], '🍃'],
  [['bread', 'toast'], '🍞'], [['bike', 'bicycle'], '🚲'], [['letter', 'letters'], '💌'],
  [['magic', 'magical'], '🪄'], [['idea', 'ideas'], '💡'], [['gift', 'gifts', 'present'], '🎁'],
  [['pizza'], '🍕'], [['cake', 'birthday'], '🎂'], [['fire', 'flame'], '🔥'],
  [['smile', 'happy'], '☺️'], [['rocket', 'space'], '🚀'], [['snow', 'snowflake'], '❄️'],
  [['bird', 'birds', 'wings'], '🕊️'], [['lemon', 'lemons'], '🍋'],
];
const dictionary = ASSOCIATIONS.flatMap(([words, emoji]) => words.map(word => ({ word, emoji })))
  .sort((a, b) => b.word.length - a.word.length);
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const keywords = new RegExp(`(?<![a-z0-9])(?:${dictionary.map(item => escape(item.word)).join('|')})(?![a-z0-9])`, 'gi');
const emojiFor = new Map(dictionary.map(item => [item.word, item.emoji]));
const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' });
const isEmoji = (value: string) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(value);
const italicWords = new Set(['somewhere', 'daydreams', 'daydream', 'dreams', 'little', 'dancing', 'magic', 'slow', 'ordinary', 'adventure', 'love', 'nothing', 'everything', 'possibilities', 'sunset', 'absolutely', 'forgot', 'turning']);

export function parsePassage(text: string): Word[] {
  const matches = [...text.matchAll(keywords)];
  return [...text.matchAll(/\S+/g)].flatMap((match, id, words) => {
    const start = match.index!;
    const end = start + match[0].length;
    const previousEnd = id ? words[id - 1].index! + words[id - 1][0].length : 0;
    const pieces = [...graphemes.segment(match[0])].map(item => item.segment);
    const direct = pieces.filter(isEmoji);
    // Put a multiword association after its final word, e.g. ice cream [🍦].
    const association = matches.find(item => item.index! + item[0].length > start && item.index! + item[0].length <= end);
    const first = {
      id,
      text: direct.length ? pieces.filter(piece => !isEmoji(piece)).join('') : match[0],
      emoji: direct[0] ?? (association ? emojiFor.get(association[0].toLowerCase()) : undefined),
      label: direct[0] ?? association?.[0],
      italic: italicWords.has(match[0].toLowerCase().replace(/[^a-z]/g, '')),
      breakBefore: /\n/.test(text.slice(previousEnd, start)),
    };
    return [first, ...direct.slice(1).map(emoji => ({ id, text: '', emoji, label: emoji, italic: false, breakBefore: false }))];
  }).map((word, id) => ({ ...word, id }));
}

/** Use the widest state of an insert, then balance all lines together. Text
 * stays on its line while the open brackets make space within that line. */
export function balanceLines(words: Word[], available: number, space: number, widthOf: (word: Word) => number) {
  const paragraphs: Word[][] = [];
  for (const word of words) {
    if (!paragraphs.length || word.breakBefore) paragraphs.push([]);
    paragraphs.at(-1)!.push(word);
  }
  return paragraphs.flatMap(paragraph => {
    const widths = paragraph.map(word => Math.min(available, widthOf(word)));
    const prefix = [0];
    for (const width of widths) prefix.push(prefix.at(-1)! + width + space);
    const cost = Array<number>(paragraph.length + 1).fill(Infinity);
    const previous = Array<number>(paragraph.length + 1).fill(0);
    cost[0] = 0;
    for (let end = 1; end <= paragraph.length; end++) {
      for (let start = end - 1; start >= 0; start--) {
        const width = prefix[end] - prefix[start] - space;
        if (width > available + .01) break;
        const gap = (available - width) / available;
        const orphan = end - start === 1 && paragraph.length > 1 ? .22 : 0;
        const next = cost[start] + gap * gap + orphan;
        if (next < cost[end]) { cost[end] = next; previous[end] = start; }
      }
    }
    const lines: Word[][] = [];
    for (let end = paragraph.length; end > 0; end = previous[end]) lines.unshift(paragraph.slice(previous[end], end));
    return lines;
  });
}

export function random(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

export interface Cue { id: number; start: number; hold: number }
export function makeSequence(ids: number[], seed: number) {
  const next = random(seed);
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    period: Math.max(6200, order.length * 2200),
    cues: order.map((id, index): Cue => ({ id, start: 400 + index * 2200 + next() * 180, hold: 1050 + next() * 600 })),
  };
}

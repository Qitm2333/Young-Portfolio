import { FORMATS, type FlowComposition, type Format, type Motion, type Pose } from './score';

// Cut from the same flat planes as the symbols; counters are real vector cutouts.
export const LETTER_PATHS: Record<string, string> = {
  G: 'M27 0H100V35H37V115H65V92H52V61H100V150H27L0 123V27Z',
  P: 'M4 0H66L98 24V80L66 104H40V150H4Z M40 32V72H63V32Z',
  L: 'M4 0H42V111H99V150H4Z',
  A: 'M0 150L25 0H76L102 150H66L60 116H39L33 150Z M46 38L42 83H56L51 38Z',
  Y: 'M0 0H37L51 56L66 0H103L70 97V150H32V97Z',
  O: 'M27 0H75L100 26V123L74 150H26L0 123V27Z M36 34V116H65V34Z',
  S: 'M23 0H100V36H39V58H78L100 78V127L77 150H0V113H62V91H22L0 70V24Z',
  E: 'M0 0H96V35H37V57H84V91H37V114H99V150H0Z',
  F: 'M0 0H97V36H38V63H86V99H38V150H0Z',
  R: 'M4 0H66L98 24V78L74 99L104 150H62L40 105V150H4Z M40 32V71H63V32Z',
};
const WORDS: Record<FlowComposition, string> = { drift: 'LOOSE', gather: 'FREE', crop: 'PLAY' };
// x, y, width relative to the shorter canvas edge, angle.
const PLACEMENTS: Record<FlowComposition, [number, number, number, number][]> = {
  drift: [[.22, .76, .26, -22], [.36, .61, .25, 12], [.52, .48, .25, -12], [.67, .34, .25, 14], [.80, .19, .24, -16]],
  gather: [[.20, .51, .25, -12], [.41, .48, .27, 8], [.63, .54, .25, -9], [.83, .49, .24, 13]],
  crop: [[.15, .52, .29, -14], [.38, .43, .29, 8], [.61, .61, .32, -15], [.84, .49, .30, 13]],
};
export function letterFrame(composition: FlowComposition, format: Format, time: number, amount: number, motion: Motion) {
  const { width, height } = FORMATS[format], unit = Math.min(width, height), energy = amount / 100;
  return WORDS[composition].split('').map((letter, i) => {
    const [x, y, size, angle] = PLACEMENTS[composition][i];
    const sway = Math.sin(time * (motion === 'breathe' ? .6 : .42) + i * 1.8) * energy;
    const pose: Pose = {
      x: x * width + Math.cos(time * .32 + i * 1.4) * unit * .009 * energy,
      y: y * height + sway * unit * .012,
      size: size * unit / 100,
      angle: angle + sway * 4,
    };
    return { letter, pose };
  });
}

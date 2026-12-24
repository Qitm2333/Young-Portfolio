/**
 * Sheep Line's first content-led study: one hand-drawn sheep mark and three
 * continuations that leave its muzzle. The stroke is retracted to the same
 * anchor before the next scene begins; this intentionally avoids pointwise
 * morphing between unrelated silhouettes.
 */
export type GrowthState = 'stretch' | 'loop' | 'bounce';

type SceneText = {
  eyebrow: string;
  headline: string;
  line: string;
  layout: 'stretch' | 'loop' | 'bounce';
};

type Scene = {
  id: GrowthState;
  number: string;
  zh: string;
  en: string;
  text: { zh: SceneText; en: SceneText };
  extension: string;
};

export const SHEEP_ANCHOR = { x: 620, y: 700 } as const;

// One uninterrupted contour: muzzle → horn/forehead → wool → tail → legs → chest → muzzle.
export const SHEEP_PATH = [
  'M620 700',
  'C635 700 646 692 646 678',
  'C646 663 634 651 618 647',
  'C605 644 596 632 600 620',
  'C603 610 614 605 624 609',
  'C639 615 647 603 642 591',
  'C637 579 620 579 613 591',
  'C608 601 613 611 620 615',
  'C608 624 603 637 607 649',
  'C617 653 625 650 630 657',
  'C636 664 630 672 624 669',
  'C618 666 619 659 624 657',
  'C630 655 635 663 631 672',
  'C627 680 614 680 607 675',
  'C591 672 580 662 577 675',
  'C560 650 532 646 512 664',
  'C492 641 461 643 445 665',
  'C422 642 391 646 378 669',
  'C351 648 321 654 312 679',
  'C282 666 255 681 256 706',
  'C231 713 220 738 235 758',
  'C247 774 267 772 272 758',
  'C277 743 263 735 253 744',
  'C270 759 285 777 297 793',
  'C301 813 294 840 301 857',
  'C307 873 326 870 330 854',
  'C335 837 326 816 334 798',
  'C353 808 375 815 394 815',
  'C399 834 393 854 399 869',
  'C405 885 424 882 428 866',
  'C433 849 424 829 432 814',
  'C449 817 462 817 477 813',
  'C482 832 475 852 481 867',
  'C487 883 506 880 510 864',
  'C515 847 506 828 514 807',
  'C528 800 539 791 547 780',
  'C552 800 546 824 553 839',
  'C560 855 579 850 581 833',
  'C584 814 574 794 583 773',
  'C599 756 605 737 600 720',
  'C608 710 615 704 620 700',
].join(' ');

const sceneData: Scene[] = [
  {
    id: 'stretch', number: '01', zh: '伸懒腰', en: 'Long stretch',
    text: {
      zh: { eyebrow: '01 / 把步子放松一点', headline: '慢慢来嘛', line: '不赶路，也在往前走。', layout: 'stretch' },
      en: { eyebrow: '01 / TAKE THE LONG WAY', headline: 'Easy does it', line: 'No rush. Still getting there.', layout: 'stretch' },
    },
    extension: 'M620 700 C680 690 701 650 680 612 C650 566 665 515 710 498 C756 482 798 514 790 550 C782 582 740 588 720 560 C694 526 727 484 772 470 C824 454 868 486 862 522 C855 558 817 573 805 542 C795 515 815 489 838 490 C869 492 885 522 866 553 C850 581 827 590 829 566 C833 530 863 508 880 473 C903 426 879 395 842 408 C812 419 796 401 814 375 C839 340 850 318 832 291 C815 266 779 268 765 294 C749 324 769 350 795 347 C760 360 746 337 711 338 C680 339 668 368 636 365 C602 362 602 326 571 326 C538 326 526 360 495 359 C462 358 462 324 429 324 C396 324 386 355 353 354 C320 353 317 323 285 326 C252 328 235 357 201 357',
  },
  {
    id: 'loop', number: '02', zh: '绕一圈', en: 'Take a loop',
    text: {
      zh: { eyebrow: '02 / 好事会找到路', headline: '好事绕一圈', line: '绕远一点，也会遇见。', layout: 'loop' },
      en: { eyebrow: '02 / GOOD THINGS FIND A WAY', headline: 'Round we go', line: 'A little detour can be lovely.', layout: 'loop' },
    },
    extension: 'M620 700 C680 660 700 600 670 560 C640 520 665 470 710 470 C760 470 790 520 762 550 C733 578 697 560 705 527 C715 493 750 480 777 500 C810 520 814 560 790 578 C760 600 724 580 731 545 C742 510 786 490 820 518 C854 550 839 598 801 622 C760 652 764 690 806 706 C850 722 910 690 900 640 C890 590 930 550 943 500 C958 450 922 415 888 422 C850 427 840 400 850 365 C862 330 893 315 913 338 C934 360 918 389 890 391 C866 388 846 363 818 350 C790 337 770 363 742 357 C715 351 708 324 678 326 C650 328 639 360 610 360 C580 360 574 327 544 329 C514 331 502 362 471 360 C440 358 438 326 407 328 C376 330 365 360 334 359 C300 358 294 327 263 330',
  },
  {
    id: 'bounce', number: '03', zh: '弹回来', en: 'Bounce back',
    text: {
      zh: { eyebrow: '03 / 今天也要软乎乎', headline: '羊羊得意', line: '有点弹性，刚刚好。', layout: 'bounce' },
      en: { eyebrow: '03 / KEEP IT A LITTLE SOFT', headline: 'Wool you do', line: 'A little bounce goes a long way.', layout: 'bounce' },
    },
    extension: 'M620 700 C675 710 700 680 694 650 C687 620 660 610 653 635 C645 660 662 688 691 678 C721 666 735 620 714 585 C696 550 670 525 691 500 C712 475 757 484 760 516 C763 548 732 561 716 538 C693 515 710 478 750 465 C794 449 836 480 827 520 C817 556 780 565 772 534 C764 506 791 490 812 508 C831 530 810 564 784 584 C758 610 766 642 800 650 C834 660 868 630 866 596 C862 562 831 550 815 573 C796 598 822 620 846 607 C870 586 852 560 824 568 C796 578 786 600 803 620 C820 595 835 540 861 502 C890 460 908 410 873 382 C844 359 812 380 822 405 C831 429 867 421 875 397 C890 351 861 316 830 305 C802 310 789 346 758 349 C726 352 719 319 688 321 C657 323 648 357 618 356 C588 355 583 321 552 322 C521 323 510 355 479 354 C448 353 443 320 412 322 C381 324 371 355 340 353 C309 351 303 324 272 327 C241 330 231 353 202 356',
    },
];

export const GROWTH_STATES = sceneData;
export const GROWTH_CYCLE_SECONDS = 9;
const secondsPerScene = GROWTH_CYCLE_SECONDS / sceneData.length;
const smooth = (t: number) => t * t * (3 - 2 * t);

export function sceneIndexAt(time: number): number {
  const cycle = ((time % GROWTH_CYCLE_SECONDS) + GROWTH_CYCLE_SECONDS) % GROWTH_CYCLE_SECONDS;
  return Math.min(sceneData.length - 1, Math.floor(cycle / secondsPerScene));
}

export function sceneAt(time: number): Scene {
  return sceneData[sceneIndexAt(time)];
}

/** Draw, hold briefly, then pull the same stroke back to the sheep. */
export function extensionProgress(time: number): number {
  const cycle = ((time % GROWTH_CYCLE_SECONDS) + GROWTH_CYCLE_SECONDS) % GROWTH_CYCLE_SECONDS;
  const local = cycle % secondsPerScene;
  const drawEnd = 1.55;
  const retractStart = 2.24;
  if (local < drawEnd) return smooth(local / drawEnd);
  if (local < retractStart) return 1;
  return 1 - smooth((local - retractStart) / (secondsPerScene - retractStart));
}

export function growthPath(state: GrowthState): string {
  return sceneData.find(scene => scene.id === state)!.extension;
}

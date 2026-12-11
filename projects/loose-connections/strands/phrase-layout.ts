export type Point = { x: number; y: number };
export type TextMetrics = { width: number; height: number };
export type PhraseSlot = { kind: 'text' | 'symbol'; index: number; at: number; start: number; end: number; size: number };

/** Content occupies real lengths along the cord, not equally spaced bead indices. */
export function layoutPhrase(length: number, metrics: TextMetrics[], unit: number, seed = 0, symbolScale = 1): PhraseSlot[] {
  const padding = unit * .026;
  const textLength = metrics.reduce((sum, item) => sum + item.width + padding * 2, 0);
  // Never squeeze lettering to make it fit. The caller extends the path instead.
  const available = Math.max(length, textLength + unit * .10 * (metrics.length + 1));
  const gap = (available - textLength) / (metrics.length + 1);
  const slots: PhraseSlot[] = [];
  let cursor = 0, symbol = 0;
  for (let run = 0; run <= metrics.length; run++) {
    const end = cursor + gap;
    // Larger accents and small connecting marks have their own footprints.
    while (cursor + unit * .025 < end) {
      const size = unit * (.022 + (Math.sin(symbol * 2.17 + seed) + 1) * .009) * (symbol % 7 === 2 ? 1.35 : 1) * symbolScale;
      const footprint = size * 1.23;
      if (cursor + footprint > end) break;
      slots.push({ kind: 'symbol', index: symbol++, at: cursor + footprint / 2, start: cursor, end: cursor + footprint, size });
      cursor += footprint + unit * (.008 + (Math.sin(symbol * 1.37 + seed) + 1) * .004);
    }
    cursor = end;
    if (run < metrics.length) {
      const width = metrics[run].width + padding * 2;
      slots.push({ kind: 'text', index: run, at: cursor + width / 2, start: cursor, end: cursor + width, size: 1 });
      cursor += width;
    }
  }
  return slots;
}

export function pathLengths(points: Point[]) {
  const lengths = [0];
  for (let i=1;i<points.length;i++) lengths.push(lengths[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
  return lengths;
}
export function atDistance(points: Point[], lengths: number[], distance: number): Point {
  const d=Math.max(0,Math.min(lengths[lengths.length-1],distance));
  let lo=0,hi=lengths.length-1;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(lengths[mid]<d)lo=mid;else hi=mid;}
  const t=(d-lengths[lo])/(lengths[hi]-lengths[lo]||1);
  return {x:points[lo].x+(points[hi].x-points[lo].x)*t,y:points[lo].y+(points[hi].y-points[lo].y)*t};
}
/** Leave a real break in the cord under each word; no background-coloured masks. */
export function cordSegments(points: Point[], lengths: number[], slots: PhraseSlot[]) {
  const segments: Point[][]=[];let from=0;
  const slice=(a:number,b:number)=>[atDistance(points,lengths,a),...points.filter((_,i)=>lengths[i]>a&&lengths[i]<b),atDistance(points,lengths,b)];
  for(const slot of slots.filter(slot=>slot.kind==='text')){segments.push(slice(from,slot.start));from=slot.end;}
  segments.push(slice(from,lengths[lengths.length-1]));
  return segments;
}

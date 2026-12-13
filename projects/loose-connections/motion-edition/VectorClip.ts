import { useEffect, useRef, useState } from 'react';
import { clipFrames } from '../distanceClip';
import { store, type BakeRequest } from '../hanging/DistanceCache';

type Take<T> = { key: string; frames: T[] };

// Store the motion, not the SVG: type, pigment and line weight remain editable.
export function useVectorClip<T>(slot: string, key: string, request: BakeRequest | undefined,
  frame: number, bake: () => Generator<number, T[]>) {
  const [take, setTake] = useState<Take<T>>();
  const revision = request?.revision, report = request?.report;
  const previous = useRef(0);
  useEffect(() => {
    if (!report || revision === undefined) return;
    const force = previous.current !== revision;
    previous.current = revision;
    let cancelled = false;
    async function prepare() {
      report!({phase:'loading',count:0});
      let result = force ? undefined : await store<Take<T>>(slot).catch(() => undefined);
      if (cancelled) return;
      let persistent = true;
      if (result?.key !== key || result.frames.length !== clipFrames) {
        const generator = bake();
        let slice = performance.now();
        let step = generator.next();
        while (step.done === false) {
          if (performance.now() - slice >= 10) {
            report!({phase:'baking',count:step.value});
            await new Promise(resolve => setTimeout(resolve, 0));
            if (cancelled) return;
            slice = performance.now();
          }
          step = generator.next();
        }
        result = {key, frames:step.value};
        persistent = !!await store(slot,result).catch(() => undefined);
      }
      if (cancelled) return;
      setTake(result);
      report!({phase:persistent ? 'cached' : 'memory',count:clipFrames});
    }
    void prepare().catch(() => { if (!cancelled) report({phase:'failed',count:0}); });
    return () => { cancelled = true; };
  }, [slot,key,revision,report,bake]);
  return request && take?.key === key ? take.frames[Math.min(frame,clipFrames-1)] : undefined;
}

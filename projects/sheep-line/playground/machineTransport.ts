import { cycle } from './animation';
import { ramp } from './lineFlow';

export type Head = { time: number; solo: boolean; pickup?: number; extra: number };
export const initialHead:Head={time:0,solo:false,extra:0};
export type Shot<S extends string> = { from:S; to?:S; start:number; length:number };

// The two studies share one transport, not their timing or drawing recipes.
export function createTransport<S extends string>(shots:Shot<S>[],periods:Record<S,number>) {
  const totalFrames = shots.at(-1)!.start + shots.at(-1)!.length;
  // The two rulers use different units. Restore exact key frames after a
  // round trip (e.g. 75.99999999999 should start the next orbit).
  function snap(frame:number) {
    const whole=Math.round(frame);
    return Math.abs(whole-frame)<1e-8 ? whole : frame;
  }
  function locate(time: number) {
    const frame = cycle(snap(time),totalFrames);
    const shot = shots.find(s=>frame<s.start+s.length)!;
    return {shot, local:frame-shot.start};
  }
  // time always belongs to the sequence ruler. In solo the full node period
  // maps onto that node's block, while the detail ruler shows actual frames.
  function current(head: Head) {
    const {shot,local}=locate(head.time);
    const length=head.solo && !shot.to ? periods[shot.from] : shot.length;
    return {shot,local:snap(local*length/shot.length),length};
  }
  function atFrame(shot:Shot<S>,local:number,solo:boolean) {
    return shot.start+(solo && !shot.to ? local*shot.length/periods[shot.from] : local);
  }
  function seekLocal(head:Head, frame:number):Head {
    const {shot,length}=current(head);
    const f=cycle(frame,length);
    return {...head,time:atFrame(shot,f,head.solo),extra:head.extra+frame-f};
  }
  function setSolo(head:Head,solo:boolean): Head {
    if (head.solo===solo) return head;
    const {shot,local}=current(head);
    if (!solo && !shot.to && local>=shot.length) {
      // Already past the phrase: leave from the actual pose, never seek back.
      return {time:shot.start+shot.length,solo:false,pickup:local,extra:0};
    }
    return {...head,solo,time:atFrame(shot,local,solo),extra:0};
  }
  function previewPhase(head:Head, node:Shot<S>) {
    const {shot,local}=current(head);
    if (shot===node) return local;
    const period=periods[node.from];
    if (head.solo) return cycle(shot.start+head.extra+local-node.start,period);
    // Correct the off-stage speed gently to arrive on the entry beat next lap.
    const age=cycle(head.time-node.start,totalFrames);
    const correction=Math.round(totalFrames/period)*period-totalFrames;
    return cycle(age+correction*ramp(node.length,totalFrames,age),period);
  }
  function advanceHead(head: Head, delta: number): Head {
    const {shot,local,length} = current(head);
    const elapsed = snap(local+delta);
    if (!head.solo) return {...head,time:cycle(snap(head.time+delta),totalFrames),pickup:elapsed>=length ? undefined : head.pickup};
    if (shot.to && elapsed<length) return {...head,time:shot.start+elapsed};
    const target=shot.to ?? shot.from;
    const node=shot.to ? locate(shot.start+length).shot : shot;
    const phase=cycle(shot.to ? elapsed-length : elapsed,periods[target]);
    const extra=head.extra+Math.round(elapsed-phase)-(shot.to ? node.start-shot.start : 0);
    return {time:atFrame(node,phase,true),solo:true,extra};
  }
  function audition(head: Head, next: Shot<S>): Head {
    const {shot,local} = current(head);
    if (shot===next && !next.to) return setSolo(head,true);
    const pickup = next.to && !shot.to && shot.from===next.from ? local : undefined;
    return {time:next.start,solo:true,pickup,extra:0};
  }
  return {totalFrames,locate,current,seekLocal,setSolo,previewPhase,advanceHead,audition};
}

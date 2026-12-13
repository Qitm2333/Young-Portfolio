import { clipFrames } from '../distanceClip';

export type BakeStatus = {phase:'loading'|'baking'|'cached'|'memory'|'failed'; count:number};
export type BakeRequest = {revision:number; report:(status:BakeStatus)=>void};
export type ClipPose = number | [top: number, foot: number];
type Entry = {key:string; frames:Blob[]; poses?:ClipPose[]; tilts?:number[]};

// Each layout keeps its last complete take, even during a cancelled rebuild.
export async function store<T = Entry>(slot:string, entry?: T): Promise<T | undefined> {
  const db = await new Promise<IDBDatabase>((resolve,reject) => {
    const request = indexedDB.open('connection-distance',1);
    request.onupgradeneeded = () => request.result.createObjectStore('clips');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Cache blocked'));
  });
  try {
    return await new Promise<T | undefined>((resolve,reject) => {
      const tx = db.transaction('clips',entry ? 'readwrite' : 'readonly');
      const clips = tx.objectStore('clips');
      const request = entry ? clips.put(entry,slot) : clips.get(slot);
      tx.oncomplete = () => resolve(entry ?? request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

function capture(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve,reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob); else reject(new Error('Missing animation frame'));
  }, 'image/png'));
}

export function distanceCache(source: HTMLCanvasElement, screen: HTMLCanvasElement, slot: string, applyPose?: (pose:ClipPose)=>void) {
  let poses: ClipPose[] | undefined;
  let identity = '', generation = 0, target = -1;
  let frames: Blob[] = [];
  const decoded = new Map<number,Promise<ImageBitmap>>();
  const ctx = screen.getContext('2d')!;
  const release = (bitmap:Promise<ImageBitmap>) => { void bitmap.then(img => img.close(), () => {}); };
  function clear() {
    generation++; identity = ''; target = -1; frames = []; poses = undefined;
    decoded.forEach(release); decoded.clear();
    screen.hidden = true; source.style.opacity = '';
    delete screen.dataset.clipFrame;
  }
  async function bake(key:string, request:BakeRequest, force:boolean, draw:(frame:number)=>ClipPose) {
    const token = generation;
    const report = request.report;
    report({phase:'loading',count:0});
    try {
      const entry = force ? undefined : await store(slot).catch(() => undefined);
      if (token !== generation) return;
      let persistent = true;
      // Older Looking Up takes store just the camera tilt.
      const saved = entry?.poses ?? entry?.tilts;
      if (entry?.key === key && entry.frames.length === clipFrames && (!applyPose || saved?.length === clipFrames)) {
        frames = entry.frames;
        poses = saved;
      } else {
        const take:Blob[] = [];
        const metadata:ClipPose[] | undefined = applyPose ? [] : undefined;
        await document.fonts.ready;
        for (let i=0; i<clipFrames; i++) {
          if (token !== generation) return;
          const pose = draw(i);
          metadata?.push(pose);
          take.push(await capture(source));
          if (token !== generation) return;
          report({phase:'baking',count:i+1});
        }
        persistent = !!await store(slot,{key,frames:take,poses:metadata}).catch(() => undefined);
        if (token !== generation) return;
        frames = take;
        poses = metadata;
      }
      screen.width = source.width; screen.height = source.height;
      report({phase:persistent ? 'cached' : 'memory',count:clipFrames});
    } catch {
      if (token === generation) report({phase:'failed',count:0});
    }
  }
  function show(index:number, request:BakeRequest) {
    if (!frames.length || index === target) return;
    const token = generation;
    target = index;
    // Keep a short decoding window rather than 180 uncompressed retina images.
    for (const [i,bitmap] of decoded) if (i < index-1 || i > index+5) {
      release(bitmap); decoded.delete(i);
    }
    for (let i=index; i<=Math.min(index+5,clipFrames-1); i++) {
      if (!decoded.has(i)) {
        const bitmap = createImageBitmap(frames[i]);
        bitmap.catch(() => {});
        decoded.set(i,bitmap);
      }
    }
    void decoded.get(index)!.then(image => {
      if (token !== generation || index !== target) return;
      ctx.clearRect(0,0,screen.width,screen.height);
      ctx.drawImage(image,0,0);
      if (poses) applyPose?.(poses[index]);
      screen.dataset.clipFrame = String(index);
      screen.hidden = false; source.style.opacity = '0';
    }).catch(() => { if (token === generation) request.report({phase:'failed',count:0}); });
  }
  let revision = 0;
  function update(key:string, request:BakeRequest, frame:number, draw:(frame:number)=>ClipPose) {
    if (identity !== key || request.revision !== revision) {
      const force = request.revision !== revision;
      clear(); identity = key; revision = request.revision;
      void bake(key,request,force,draw);
    }
    show(Math.min(clipFrames-1,frame),request);
  }
  return {clear,update};
}

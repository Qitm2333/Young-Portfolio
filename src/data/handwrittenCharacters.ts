/** Reusable authored poses; placement belongs to the content that uses them. */
export const HAND_CHARACTER_POSES = ['peek', 'perch', 'inspect', 'tinker', 'camera', 'hang', 'hoist', 'balance', 'nap', 'climb', 'swing', 'dive', 'handstand', 'fish', 'stitch', 'float'] as const;
export type HandCharacterPose = typeof HAND_CHARACTER_POSES[number];

export interface HandCharacterPlacement {
  pose: HandCharacterPose;
  /** Refresh chooses a different performer without changing the layout or content. */
  alternates?: HandCharacterPose[];
  anchor: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

export interface HandCharacterTarget { projectId: string; figures?: HandCharacterPlacement[]; }
export type HandCharacterCast = Record<string, HandCharacterPose>;
export const characterSlot = (projectId: string, index: number) => `${projectId}:${index}`;

/** Assign constrained poses without repeats; the caller holds the cast for this visit. */
export function createCharacterCast(items: HandCharacterTarget[], random = Math.random, previous: HandCharacterCast = {}): HandCharacterCast {
  const slots = items.flatMap(item => (item.figures ?? []).map((figure, index) => ({
    key: characterSlot(item.projectId, index),
    poses: [...new Set([figure.pose, ...(figure.alternates ?? [])])],
  })));
  // Randomize candidate order, then match the most constrained slots first.
  const ordered = slots.map(slot => {
    const poses = [...slot.poses];
    for (let i = poses.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [poses[i], poses[j]] = [poses[j], poses[i]];
    }
    return { ...slot, poses };
  }).sort((a, b) => a.poses.length - b.poses.length);
  const byKey = new Map(ordered.map(slot => [slot.key, slot]));
  function match(avoidPrevious: boolean): { cast: HandCharacterCast; complete: boolean } {
    const owners = new Map<HandCharacterPose, string>();
    const cast: HandCharacterCast = {};
    function assign(key: string, seen: Set<HandCharacterPose>): boolean {
      for (const pose of byKey.get(key)!.poses) {
        if (seen.has(pose) || (avoidPrevious && pose === previous[key])) continue;
        seen.add(pose);
        const owner = owners.get(pose);
        if (owner && !assign(owner, seen)) continue;
        owners.set(pose, key);
        cast[key] = pose;
        return true;
      }
      return false;
    }
    const complete = ordered.map(slot => assign(slot.key, new Set())).every(Boolean);
    return { cast, complete };
  }
  // Prefer a completely new cast on return, retaining uniqueness when possible.
  const fresh = match(true);
  if (fresh.complete) return fresh.cast;
  const { cast } = match(false);
  for (const slot of ordered) {
    if (!cast[slot.key]) cast[slot.key] = slot.poses[0];
  }
  return cast;
}

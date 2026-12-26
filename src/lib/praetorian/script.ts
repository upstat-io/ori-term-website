// What happens when. The pictures, the sound and the words all read it here.
import type { Cue } from './sound';

export type ActName = 'swallow' | 'call' | 'street' | 'guard' | 'lock' | 'door' | 'answer' | 'legion' | 'expel' | 'shrink' | 'home' | 'duty';

export interface Moment {
  at: number;
  cue: Cue;
  step?: number;
  level?: number;
}

export interface Act {
  name: ActName;
  /** How long it lasts. The acts that wait for the visitor end by themselves. */
  seconds: number;
  /** For whoever wants less motion: the moment of the act that is shown as a still, and for how long. */
  still?: { at: number; seconds: number };
  /** Which of the texts says what is seen. */
  caption?: string;
  sounds: Moment[];
}

/** When the picture tips over, within the call. */
export const TIP = 4.3;

export const ACTS: readonly Act[] = [
  { name: 'swallow', seconds: 3.1, caption: 'swallow.caption', sounds: [{ at: 0, cue: 'press' }, { at: 0.08, cue: 'swallow' }] },
  { name: 'call', seconds: 6.2, still: { at: 4.2, seconds: 5 }, caption: 'call.caption', sounds: [{ at: 0, cue: 'call' }, { at: TIP + 0.3, cue: 'tip' }] },
  { name: 'street', seconds: 4.8, still: { at: 0.6, seconds: 4 }, caption: 'street.caption', sounds: [{ at: 0, cue: 'street' }, { at: 2.75, cue: 'bridge' }, { at: 3.8, cue: 'plaza' }] },
  { name: 'guard', seconds: 6.2, still: { at: 4, seconds: 5 }, caption: 'guard.caption', sounds: [{ at: 2.9, cue: 'notice' }, { at: 5, cue: 'notice' }] },
  { name: 'lock', seconds: 99, caption: 'lock.caption', sounds: [{ at: 0.2, cue: 'rings' }] },
  { name: 'door', seconds: 2.6, still: { at: 1.2, seconds: 2 }, caption: 'door.caption', sounds: [{ at: 0.05, cue: 'door' }] },
  { name: 'answer', seconds: 99, caption: 'answer.caption', sounds: [] },
  { name: 'legion', seconds: 5.6, still: { at: 3, seconds: 5 }, caption: 'legion.caption', sounds: [{ at: 3.5, cue: 'loom' }] },
  { name: 'expel', seconds: 4.1, still: { at: 2, seconds: 3 }, caption: 'expel.caption', sounds: [{ at: 0, cue: 'expel' }] },
  { name: 'shrink', seconds: 3.2, still: { at: 1.7, seconds: 3 }, caption: 'home.caption', sounds: [{ at: 0, cue: 'shrink' }, { at: 3, cue: 'hangup' }] },
  { name: 'home', seconds: 2.2, sounds: [{ at: 2.05, cue: 'press' }] },
  { name: 'duty', seconds: 0, sounds: [] },
];

/** The story where no pictures can be drawn: one sentence below the other, and how long until the next one. */
export const TOLD = {
  captions: ['told.caption', 'call.caption', 'street.caption', 'guard.caption', 'lock.caption', 'answer.caption', 'legion.caption', 'home.caption'],
  seconds: 2.2,
} as const;

/**
 * The lock: how long it waits before it goes on by itself. At first, after a strike of the visitor, who may be slow and
 * is not to lose the next one, and after a strike of its own.
 */
export const PATIENCE = { first: 5.5, visitor: 6, itself: 1.7 };
/** Before this the lock is not in reach yet. */
export const LOCK_READY = 0.9;
/** Two strikes in one breath are still two strikes. */
export const CLOSEST = 0.16;

/** The answer: silence before the first knock, and what comes after the last one. */
export const ANSWER = { silence: 0.9, turn: 0.95, rest: 2 };
/** The pause between two rounds of the rhythm when it has become a march. */
export const BREATH = 0.62;

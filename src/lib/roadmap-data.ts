import plan from '../data/roadmap.json';
import changes from '../data/changes.json';

export type Status = 'complete' | 'in-progress' | 'not-started';

export interface Section {
  num: string;
  text: string;
  status: Status;
}

export interface Tier {
  id: string;
  released: boolean;
  /** What every version works on, and none ends. */
  goals?: boolean;
  /** When it came out. */
  date?: string;
  sections: Section[];
}

const STATES: Record<string, Status> = { done: 'complete', doing: 'in-progress', planned: 'not-started' };

const numbered = (texts: { text: string; status: Status }[]): Section[] =>
  texts.map((one, i) => ({ num: String(i + 1).padStart(2, '0'), ...one }));

/** What a version brought. How one gets it and what to mind is nothing that was done. */
const done = (v: { points: string[]; notes?: number[] }) => v.points.filter((_, i) => !v.notes?.includes(i + 1));

/** Every version: those still to come, the next one first, and after them what the released ones brought, the newest first. */
export function loadRoadmapTiers(): Tier[] {
  const released = changes.map((v) => ({
    id: v.version,
    released: true,
    date: v.date,
    sections: numbered((v.points.length ? done(v) : [v.summary]).map((text) => ({ text, status: 'complete' }))),
  }));
  const planned = plan
    .filter((v) => !released.some((r) => r.id === v.version))
    .map((v): Tier => ({
      id: v.version === null ? 'goals' : v.until ? `${v.version}\u2013${v.until}` : v.version,
      goals: v.version === null,
      released: false,
      sections: numbered(v.entries.map((e) => ({ text: e.text, status: STATES[e.state] }))),
    }));
  return [...planned, ...released];
}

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
  /** What every version works on, and none ends. */
  goals?: boolean;
  sections: Section[];
}

export interface Release {
  id: string;
  date: string;
}

const STATES: Record<string, Status> = { done: 'complete', doing: 'in-progress', planned: 'not-started' };

/** The versions that are out, the newest first. What they brought is told by the list of changes alone. */
export const releases: Release[] = changes.map((v) => ({ id: v.version, date: v.date }));

/** The versions still to come, the next one first. */
export const tiers: Tier[] = plan
  .filter((v) => !releases.some((r) => r.id === v.version))
  .map((v) => ({
    id: v.version === null ? 'goals' : v.until ? `${v.version}\u2013${v.until}` : v.version,
    goals: v.version === null,
    sections: v.entries.map((e, i) => ({ num: String(i + 1).padStart(2, '0'), text: e.text, status: STATES[e.state] })),
  }));

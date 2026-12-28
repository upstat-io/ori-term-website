import plan from '../data/roadmap.json';
import changes from '../data/changes.json';
import { parts, standing } from './benchmarks';

export type Status = 'complete' | 'in-progress' | 'not-started';

export interface Section {
  num: string;
  text: string;
  status: Status;
}

export interface Tier {
  id: string;
  sections: Section[];
}

/** What every version works on, and none ends. */
export interface Goal {
  text: string;
  /** Where Oriterm stood in the tables that measure it: in one place, in others from test to test, or level with another
   *  terminal in the only one. And the part of the page where the first of them is. */
  kind: 'place' | 'span' | 'tie';
  best: number;
  worst: number;
  count: number;
  part: string;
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
  .filter((v) => v.version !== null && !releases.some((r) => r.id === v.version))
  .map((v) => ({
    id: v.until ? `${v.version}\u2013${v.until}` : v.version!,
    sections: v.entries.map((e, i) => ({ num: String(i + 1).padStart(2, '0'), text: e.text, status: STATES[e.state!] })),
  }));

export const goals: Goal[] = plan
  .filter((v) => v.version === null)
  .flatMap((v) => v.entries)
  .map(({ text, tables = [] }) => {
    const of = parts.filter(({ key }) => tables.includes(key)).flatMap(({ metrics }) => metrics);
    if (!of.length) throw new Error(`nothing was measured for the goal: ${text}`);
    const all = of.map(standing);
    // From the best place in any of the tables to the worst.
    const ends = all.flatMap(({ place }) => place.split('\u2013').map(Number));
    const [best, worst] = [Math.min(...ends), Math.max(...ends)];
    const kind = best === worst ? 'place' : new Set(all.map(({ place }) => place)).size > 1 ? 'span' : 'tie';
    return { text, kind, best, worst, count: Math.max(...all.map(({ count }) => count)), part: tables[0] };
  });

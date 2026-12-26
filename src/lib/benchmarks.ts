import data from '../data/benchmarks.json';

export interface Result {
  name: string;
  version: string;
  value: number;
  low: number;
  high: number;
  /** What system monitors show. It stands beside the figure of the memory tables, which do not rank by it. */
  rss?: number;
  /** As good as ours as far as can be told: the rounds lie further apart than the medians. */
  tie?: boolean;
  /** Its place where the measuring says it. Two that are level share one, so it is not the row's number. */
  place?: number;
  /** Another run that gave something else. Neither is shown without the other. */
  also?: { value: number; rounds: number };
}

export interface Metric {
  id: string;
  unit: string;
  better: string;
  rounds: number;
  /** What the figures are, where they are no medians. */
  statistic?: string;
  date: string;
  /** Nobody has checked yet that this way of measuring finds what is there and nothing else. */
  unproved?: boolean;
  results: Result[];
}

export const machine = data.machine;

/** Until the measuring itself has been put to the proof. */
export const provisional = data.provisional;

/** Only what has been measured is here, so only that is shown. */
export const metrics: Metric[] = (data.metrics as Metric[]).map((m) => ({
  ...m,
  results: [...m.results].sort((a, b) => (a.place ?? 0) - (b.place ?? 0) || (m.better === 'lower' ? a.value - b.value : b.value - a.value)),
}));

/** The parts of the page, and the measurements in each. Those of one part are read together. */
const PARTS: Record<string, string[]> = {
  launch: ['launch', 'launch-answer'],
  lag: ['lag'],
  output: ['output-ascii_lines', 'output-unicode', 'output-true_colour', 'output-cursor_motion', 'output-scroll_region'],
  vtebench: ['cursor_motion', 'dense_cells', 'light_cells', 'medium_cells', 'sync_medium_cells', 'unicode', 'scrolling', 'scrolling_fullscreen', 'scrolling_top_region', 'scrolling_top_small_region', 'scrolling_bottom_region', 'scrolling_bottom_small_region'].map((load) => `vtebench-${load}`),
  kitten: ['ascii', 'unicode', 'csi', 'long_escape_codes'].map((load) => `kitten-${load}`),
  rest: ['rest-cpu', 'rest-wakeups', 'aside-cpu', 'aside-wakeups'],
  memory: ['memory-start', 'memory-history'],
};

export const parts = Object.entries(PARTS)
  .map(([key, ids]) => ({ key, metrics: ids.flatMap((id) => metrics.filter((m) => m.id === id)) }))
  .filter((part) => part.metrics.length > 0);

/** Both tables on launch stand on the front page. The first alone would say too much, as that window may be empty. */
export const front = parts.filter(({ key }) => key === 'launch');

/** Where ours stands in the table, and which cannot be told apart from it. With those nobody can rank it, so its place
 *  is a span: from ahead of all that are level with it to behind them all. */
export function standing({ results, better }: Metric) {
  const ours = results.find((r) => r.name === 'ori-term')!.value;
  const level = results.filter((r) => r.name !== 'ori-term' && (r.tie || r.value === ours));
  const ahead = results.filter((r) => !level.includes(r) && (better === 'lower' ? r.value < ours : r.value > ours)).length;
  const place = level.length ? `${ahead + 1}\u2013${ahead + 1 + level.length}` : `${ahead + 1}`;
  return { place, count: results.length, level: level.map((r) => r.name) };
}

/** How long the bars are, in percent. Where the slowest would leave ours too short to be told from others, the scale
 *  ends early, and `cut` says which bars are longer than there is room for. */
export function bars({ results }: Metric) {
  const ours = results.find((r) => r.name === 'ori-term')!.value;
  const most = Math.max(...results.map((r) => r.value));
  const end = ours > 0 && ours < most / 20 ? 10 * ours : most;
  return results.map((r) => ({ wide: (100 * Math.min(r.value, end)) / (end || 1), cut: r.value > end }));
}

export const shown = (value: number, places = 1) => (value >= 100 ? value.toFixed(0) : value.toFixed(places));

/** Two figures below one that differ must not look the same. */
export const places = ({ results }: Metric) => (results.some((r) => r.value > 0 && r.value < 1) ? 2 : 1);

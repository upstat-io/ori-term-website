import reference from '../data/reference.json';
import { base } from './base';

const all = new Map([
  ...reference.commands.map(({ id }) => [id, `${base}/docs/all-commands/#${id}`] as const),
  ...reference.settings.map(({ id }) => [id, `${base}/docs/all-settings/#${id}`] as const),
  ...reference.events.map(({ id }) => [id, `${base}/docs/all-events/#${id}`] as const),
]);

/** Where the docs tell of a setting, an action or an event that a text names. */
export const entryOf = (name: string) => all.get(name);

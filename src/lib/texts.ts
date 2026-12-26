import pages from '../data/pages.json';
import { fill } from './texts-fill';

interface Page {
  texts: Record<string, string | string[]>;
  data: Record<string, string>;
  code: Record<string, string>;
  /** What the keys do that the texts name, with those of a Mac. */
  on_mac?: { id: string; title: string; keys: Key[]; mac: Key[] }[];
  /** The keys in its texts that are others on a Mac. */
  mac?: Record<string, string>;
}

interface Key {
  keys: string;
  /** It counts only while text is selected. */
  selected: boolean;
  /** It counts only in the search bar. */
  within?: boolean;
}

/** The texts of a page, with what is known when the site is built filled in. */
export function texts(name: string): Record<string, string> {
  const page = (pages as unknown as Record<string, Page>)[name];
  if (!page) throw new Error(`src/data/pages.json has no page ${name}`);
  return Object.fromEntries(
    Object.entries(page.texts).map(([key, one]) => [key, fill(Array.isArray(one) ? one.join('\n') : one, page.data)])
  );
}

/** The keys that the texts of a page name, as rows of a table that has those of a Mac too. */
export const keysOf = (name: string) =>
  ((pages as unknown as Record<string, Page>)[name].on_mac ?? []).map(({ id, title, keys, mac }) => ({ id, title, keys: [keys, mac] }));

/** The keys that count only in a part of the app, which are the same on all systems. The app's list of default keys has
 *  none of them, and a full table without them would say that there is no key. */
export const keysWithin = Object.values(pages as unknown as Record<string, Page>)
  .flatMap((page) => page.on_mac ?? [])
  .flatMap(({ id, title, keys }) => keys.filter((one) => one.within).map((one) => ({ ...one, id, title, arguments: {} as Record<string, string> })))
  .filter((one, n, all) => all.findIndex((other) => other.id === one.id && other.keys === one.keys) === n);

const onMac: Record<string, string> = Object.assign({}, ...Object.values(pages as unknown as Record<string, Page>).map((page) => page.mac ?? {}));

/** What stands on a Mac for a default key of the other systems. */
export const macKey = (keys: string): string | undefined => onMac[keys];

/** The samples of settings, code and commands that belong to a page, by name. */
export function samples(name: string): Record<string, string> {
  return (pages as unknown as Record<string, Page>)[name].code;
}

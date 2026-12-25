import pages from '../data/pages.json';
import { fill } from './texts-fill';

interface Page {
  texts: Record<string, string | string[]>;
  data: Record<string, string>;
  code: Record<string, string>;
}

/** The texts of a page, with what is known when the site is built filled in. */
export function texts(name: string): Record<string, string> {
  const page = (pages as unknown as Record<string, Page>)[name];
  if (!page) throw new Error(`src/data/pages.json has no page ${name}`);
  return Object.fromEntries(
    Object.entries(page.texts).map(([key, one]) => [key, fill(Array.isArray(one) ? one.join('\n') : one, page.data)])
  );
}

/** The samples of settings, code and commands that belong to a page, by name. */
export function samples(name: string): Record<string, string> {
  return (pages as unknown as Record<string, Page>)[name].code;
}

import { base } from './base';
import { texts } from './texts';

export interface DocPage {
  /** The end of its address. */
  page: string;
  title: string;
  href: string;
  desc: string;
}

export interface DocSection {
  label: string;
  pages: DocPage[];
}

/** The groups of the docs, and in each the end of a page's address and the name of its texts. */
const GROUPS: Record<string, [string, string][]> = {
  start: [['installation', 'installation'], ['quick-start', 'start'], ['configuration', 'settings']],
  use: [
    ['keybindings', 'keys'],
    ['mouse', 'mouse'],
    ['panes', 'panes'],
    ['tabs', 'tabs'],
    ['theming', 'theming'],
    ['search', 'search'],
    ['shell-integration', 'shell'],
  ],
  more: [
    ['daemon', 'sessions'],
    ['images', 'images'],
    ['url-patterns', 'links'],
    ['font-config', 'fonts'],
    ['plugins', 'plugins'],
    ['writing-plugins', 'writing'],
    ['command-line', 'scripts'],
  ],
};

export const LISTS = ['settings', 'commands', 'events'] as const;

const docs = texts('help');
const reference = texts('reference');

export const guides = Object.values(GROUPS).flat();

export const docSections: DocSection[] = [
  ...Object.entries(GROUPS).map(([key, pages]) => ({
    label: docs[`${key}.label`],
    pages: pages.map(([page, name]) => {
      const words = texts(`help_${name}`);
      return { page, title: words['page.heading'], href: `${base}/docs/${page}/`, desc: words['page.lead'] };
    }),
  })),
  {
    label: docs['lists.label'],
    pages: LISTS.map((name) => ({
      page: `all-${name}`,
      title: reference[`${name}.heading`],
      href: `${base}/docs/all-${name}/`,
      desc: reference[`${name}.lead`],
    })),
  },
];

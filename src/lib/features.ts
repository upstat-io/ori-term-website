import { docSections } from './docs-nav';
import { texts } from './texts';

/** The groups of the list of features, and the pages in each. Which picture goes with a page, if one does. */
const GROUPS: Record<string, [string, string?][]> = {
  core: [['gpu-rendering'], ['terminal-emulation'], ['fonts', 'fonts'], ['images', 'images']],
  panes: [['multiplexer', 'multiplexer'], ['floating-panes', 'floating'], ['tabs', 'tabs'], ['multi-window', 'torn'], ['remote']],
  input: [
    ['keyboard'],
    ['mouse-selection'],
    ['vi-mode', 'mark-mode'],
    ['hints'],
    ['search', 'search'],
    ['urls'],
    ['shell-integration'],
    ['power-features', 'palette'],
  ],
  looks: [['themes', 'themes'], ['window', 'window']],
  app: [['configuration', 'settings'], ['sessions'], ['daemon'], ['scripting'], ['platform']],
};

/** The page of the docs that tells how a feature is used, or what it needs. Those that work by themselves have only
 *  settings here and there. */
const GUIDES: Record<string, string> = {
  'gpu-rendering': 'all-settings',
  'terminal-emulation': 'all-settings',
  fonts: 'font-config',
  images: 'images',
  multiplexer: 'panes',
  'floating-panes': 'panes',
  tabs: 'tabs',
  'multi-window': 'tabs',
  remote: 'daemon',
  keyboard: 'keybindings',
  'mouse-selection': 'mouse',
  'vi-mode': 'search',
  hints: 'url-patterns',
  search: 'search',
  urls: 'url-patterns',
  'shell-integration': 'shell-integration',
  'power-features': 'quick-start',
  themes: 'theming',
  window: 'theming',
  configuration: 'configuration',
  sessions: 'daemon',
  daemon: 'daemon',
  scripting: 'command-line',
  platform: 'installation',
};

const docs = docSections.flatMap((section) => section.pages);

export function guideOf(page: string) {
  const found = docs.find((one) => one.page === GUIDES[page]);
  if (!found) throw new Error(`the feature ${page} has no page in the docs`);
  return found;
}

/** The features that a page of the docs tells how to use. */
export const featuresOf = (guide: string) => Object.keys(GUIDES).filter((page) => GUIDES[page] === guide);

const list = texts('features');

export const groups = Object.entries(GROUPS).map(([key, pages]) => ({
  label: list[`${key}.label`],
  pages: pages.map(([page, picture]) => ({ page, picture, words: texts(`feature_${page.replaceAll('-', '_')}`) })),
}));

import { docSections } from './docs-nav';
import { film, filmsOf } from './films';
import { pictures } from './pictures';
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
  app: [['sessions'], ['daemon'], ['configuration', 'settings'], ['scripting'], ['platform']],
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

/** The picture of a page as it is taken for a small window: its own one, or the still of its film. */
function still(page: string, picture?: string) {
  const shot = pictures.find((one) => one.name === picture)?.small;
  if (shot) return shot;
  const top = filmsOf(page).find(({ part }) => !part);
  if (!top) return undefined;
  const { files, width, height } = film(top.name).small;
  return { src: `${files}.webp`, srcset: undefined, width, height };
}

/** In the order in which the list shows them, so that whoever goes on from page to page comes by each. Those with a
 *  picture are first, in pairs; one that is left over is a line like those without. */
export const groups = Object.entries(GROUPS).map(([key, given]) => {
  const pages = given.map(([page, picture]) => ({ page, picture, still: still(page, picture), words: texts(`feature_${page.replaceAll('-', '_')}`) }));
  const shown = pages.filter((one) => one.still);
  const cards = shown.slice(0, shown.length - (shown.length % 2));
  return {
    label: list[`${key}.label`],
    pages: [...cards, ...pages.filter((one) => !cards.includes(one)).map((one) => ({ ...one, still: undefined }))],
  };
});

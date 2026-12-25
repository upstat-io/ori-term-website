import { texts } from './texts';

/** The groups of the list of features, and the pages in each. Which picture goes with a page, if one does. */
const GROUPS: Record<string, [string, string?][]> = {
  core: [['gpu-rendering'], ['terminal-emulation'], ['fonts', 'fonts'], ['images', 'images']],
  panes: [['multiplexer', 'multiplexer'], ['floating-panes', 'floating'], ['tabs', 'tabs'], ['multi-window'], ['remote']],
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
  looks: [['themes', 'themes'], ['window', 'light']],
  app: [['configuration', 'settings'], ['sessions'], ['daemon'], ['scripting'], ['platform']],
};

const list = texts('features');

export const groups = Object.entries(GROUPS).map(([key, pages]) => ({
  label: list[`${key}.label`],
  pages: pages.map(([page, picture]) => ({ page, picture, words: texts(`feature_${page.replaceAll('-', '_')}`) })),
}));

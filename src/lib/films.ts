import made from '../data/films.json';
import { base } from './base';
import { texts } from './texts';

const words = texts('films');

export type Size = keyof typeof made.sizes;

/** The page of a feature that each film belongs to, and the part of it where it stands. One without a part stands at the
 *  top, in the place of the picture, which would show the same once more. In this order they are offered. */
const PLACES: Record<string, [string, string?]> = {
  killed: ['daemon'],
  day: ['multiplexer'],
  groups: ['tabs', 'groups'],
  tear: ['multi-window'],
  search: ['search'],
  themes: ['themes'],
  titles: ['tabs', 'titles'],
  back: ['sessions'],
  tmux: ['multiplexer', 'tmux'],
  settings: ['configuration'],
  floating: ['floating-panes'],
  labels: ['hints'],
  duplicate: ['tabs', 'copy'],
  images: ['images'],
};

export const names = Object.keys(PLACES);
const lost = Object.keys(made.films).filter((name) => !PLACES[name]);
if (lost.length) throw new Error(`src/lib/films.ts gives no page to ${lost.join(', ')}`);

/** The films on the page of a feature, each with the part where it stands. */
export const filmsOf = (page: string) => names.filter((name) => PLACES[name][0] === page).map((name) => ({ name, part: PLACES[name][1] }));

export function film(name: string) {
  const told = (made.films as Record<string, { seconds: Record<Size, number> }>)[name];
  if (!told) throw new Error(`src/data/films.json has no film ${name}`);
  // The files have two pixels for each one of the page.
  const size = (one: Size) => ({ files: `/films/${name}-${one}`, width: made.sizes[one][0] / 2, height: made.sizes[one][1] / 2 });
  const [page, part] = PLACES[name];
  return {
    label: words[`${name}.label`],
    caption: words[`${name}.caption`],
    // Heard, never drawn, so the marks that set code apart have no place in it.
    alt: words[`${name}.alt`].replaceAll('`', ''),
    seconds: told.seconds,
    wide: size('wide'),
    small: size('small'),
    more: { title: texts(`feature_${page.replaceAll('-', '_')}`)['page.heading'], href: `${base}/features/${page}/${part ? `#${part}` : ''}` },
  };
}

import made from '../data/films.json';
import { texts } from './texts';

const words = texts('films');

export type Size = keyof typeof made.sizes;

export function film(name: string) {
  const told = (made.films as Record<string, { seconds: Record<Size, number> }>)[name];
  if (!told) throw new Error(`src/data/films.json has no film ${name}`);
  // The files have two pixels for each one of the page.
  const size = (one: Size) => ({ files: `/films/${name}-${one}`, width: made.sizes[one][0] / 2, height: made.sizes[one][1] / 2 });
  return {
    label: words[`${name}.label`],
    caption: words[`${name}.caption`],
    // Heard, never drawn, so the marks that set code apart have no place in it.
    alt: words[`${name}.alt`].replaceAll('`', ''),
    seconds: told.seconds.wide,
    wide: size('wide'),
    small: size('small'),
  };
}

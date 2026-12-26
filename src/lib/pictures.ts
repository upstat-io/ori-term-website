import sizes from '../data/pictures.json';
import { texts } from './texts';

/** In the order of the page. The numbers say from where on a phone shows a large picture: pixels from
 *  the left and the top, so that the part it is about is seen. */
const SHOWN: Record<string, [number, number]> = {
  multiplexer: [0, 0],
  tabs: [0, 0],
  many: [556, 0],
  torn: [300, 130],
  floating: [104, 90],
  dropdown: [160, 0],
  palette: [264, 46],
  settings: [140, 46],
  themes: [272, 46],
  maker: [760, 0],
  dark: [0, 0],
  light: [0, 0],
  window: [420, 50],
  backdrop: [430, 40],
  images: [0, 0],
  demo: [500, 0],
  fonts: [0, 0],
  search: [0, 280],
  'mark-mode': [0, 0],
};

const words = texts('screenshots');

function files(name: string, [width, height]: number[]) {
  const wide = sizes.scales.map((s) => Math.round(width * s));
  return {
    width,
    height,
    src: `/screenshots/${name}-${wide[0]}.webp`,
    srcset: wide.map((w) => `/screenshots/${name}-${w}.webp ${w}w`).join(', '),
  };
}

export const width = sizes.width;
export const height = sizes.height;
export const pictures = Object.entries(SHOWN)
  .filter(([name]) => sizes.names.includes(name))
  .map(([name, [x, y]]) => ({
    name,
    x,
    y,
    label: words[`${name}.label`],
    caption: words[`${name}.caption`],
    alt: words[`${name}.alt`],
    /** Opened by the link where there are no scripts. */
    file: `/screenshots/${name}-${sizes.width * 2}.webp`,
    large: files(name, [sizes.width, sizes.height]),
    small: sizes.names.includes(`${name}-small`) ? files(`${name}-small`, sizes.small) : undefined,
  }));

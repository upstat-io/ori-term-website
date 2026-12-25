/** Moves pictures by a part of a pixel onto the pixels of the screen. The layout puts them between two
 *  at some scales and widths, and the browser then blends neighbors, which blurs the letters. */
export function align(images: Iterable<HTMLImageElement>) {
  for (const image of images) {
    image.style.setProperty('--dx', '0px');
    image.style.setProperty('--dy', '0px');
    const at = image.getBoundingClientRect();
    const short = (place: number) => (Math.round(place * devicePixelRatio) - place * devicePixelRatio) / devicePixelRatio;
    image.style.setProperty('--dx', `${short(at.left + scrollX)}px`);
    image.style.setProperty('--dy', `${short(at.top + scrollY)}px`);
  }
}

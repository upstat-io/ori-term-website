// The sign in the foot of the page: where it stands, and how it is drawn anew at any size, so that the drawn one can
// take the place of the real one and give it back without a jump.

const MASK = 512;
/** The square around the sign, counted in the size of its font. */
export const SQUARE = 1.25;

export interface Spot {
  /** The middle of its ink, in points of the window. */
  x: number;
  y: number;
  /** The size of its font there. */
  size: number;
}

export class Sign {
  spot: Spot = { x: 0, y: 0, size: 20 };
  readonly mask: HTMLCanvasElement;
  private letter: string;
  private family: string;
  /** How far the real one stands above the lower edge of the window, and whether it is seen at all. */
  private above = 0;
  private seen = true;
  /** How far the page was scrolled when it was held the last time. */
  private held = 0;

  constructor(readonly button: HTMLElement) {
    this.letter = button.textContent!.trim();
    this.family = getComputedStyle(button).fontFamily;
    this.above = innerHeight - button.getBoundingClientRect().bottom;
    this.mask = document.createElement('canvas');
    this.mask.width = this.mask.height = MASK;
    this.draw(this.mask.getContext('2d')!, MASK / 2, MASK / 2, MASK / SQUARE, '#fff');
    this.find();
  }

  /**
   * Scrolls the page so that the real one stands as far above the lower edge as before. A page of another width is
   * longer or shorter, and would show something else there.
   */
  hold() {
    if (!this.seen) return;
    const off = this.button.getBoundingClientRect().bottom - (innerHeight - this.above);
    if (Math.abs(off) > 0.5) scrollBy({ top: off, behavior: 'instant' });
    this.held = scrollY;
  }

  /** The visitor scrolled, and from now on this is how the page is held. */
  follow() {
    if (Math.abs(scrollY - this.held) < 1) return;
    const { top, bottom } = this.button.getBoundingClientRect();
    this.above = innerHeight - bottom;
    this.seen = bottom > 0 && top < innerHeight;
    this.held = scrollY;
  }

  /** Looks where the real one stands now. A turned phone or another window size moves it. */
  find() {
    const range = document.createRange();
    range.selectNodeContents(this.button);
    const box = range.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(this.button).fontSize);
    const pen = this.mask.getContext('2d')!;
    const ink = this.measure(pen, size);
    this.spot = {
      x: box.left + (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2,
      y: box.top + box.height / 2 + (ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 - (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2,
      size,
    };
  }

  /** Draws it with the middle of its ink at a place. */
  draw(pen: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    const ink = this.measure(pen, size);
    pen.fillStyle = color;
    pen.fillText(this.letter, x - (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2, y + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
  }

  private measure(pen: CanvasRenderingContext2D, size: number) {
    pen.font = `${size}px ${this.family}`;
    return pen.measureText(this.letter);
  }
}

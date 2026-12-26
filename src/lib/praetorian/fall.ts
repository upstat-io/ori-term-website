// The page falls into its own sign. A dark opening grows out of the sign, and each letter that its edge reaches lets go
// and falls in. Played backward, the letters fly out and the page closes behind them.
import type { Grid } from './grid';
import type { Spot } from './sign';

interface Loose {
  letter: string;
  x: number;
  y: number;
  /** When the edge of the opening gets here: 0 at the sign, 1 at the farthest corner. */
  reached: number;
  light: number;
  /** Something of its own, so that they do not all fall alike. */
  own: number;
}

/** More would not be told apart, and would only cost time on a long page. */
const MOST = 2600;
/** How long one letter falls, compared with the whole opening. */
const FALL = 0.42;

export class Fall {
  private letters: Loose[] = [];

  /** Notes down the letters that are on the screen just now. */
  look(spot: Spot, except: Element) {
    this.letters = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node && this.letters.length < MOST; node = walker.nextNode()) {
      const parent = node.parentElement!;
      if (except.contains(node) || !node.nodeValue!.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) continue;
      range.selectNodeContents(node);
      const whole = range.getBoundingClientRect();
      if (!whole.width || whole.bottom < 0 || whole.top > innerHeight || !parent.checkVisibility()) continue;
      const light = lightOf(getComputedStyle(parent).color);
      const text = node.nodeValue!;
      for (let i = 0; i < text.length; i++) {
        const letter = text[i];
        if (letter <= ' ' || letter > '~') continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const box = range.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        this.letters.push({ letter, x, y, reached: reach(spot, x, y), light, own: (this.letters.length * 0.618) % 1 });
      }
    }
  }

  /** `open` goes from 0 to 1 while the opening grows, and on to 1 + FALL until the last letter is in. */
  draw(grid: Grid, cell: { width: number; height: number }, spot: Spot, open: number) {
    for (const { letter, x, y, reached, light, own } of this.letters) {
      const fallen = (open - reached) / (FALL * (0.75 + own * 0.5));
      if (fallen < 0 || fallen >= 1) continue;
      // It hangs for a moment, then goes faster and faster, on a bow around the sign.
      const near = 1 - fallen ** 2.6;
      const bow = (1 - near) * (1.1 + own * 1.4);
      const dx = (x - spot.x) * near;
      const dy = (y - spot.y) * near;
      const drop = Math.sin(Math.min(1, fallen * 3) * Math.PI) * 9 * own;
      const px = spot.x + dx * Math.cos(bow) - dy * Math.sin(bow);
      const py = spot.y + dx * Math.sin(bow) + dy * Math.cos(bow) + drop;
      grid.put(px / cell.width - 0.5, py / cell.height - 0.5, letter, Math.min(1, light + fallen * 0.6), Math.max(0, 0.8 - fallen * 2));
    }
  }
}

/** How far each side of the opening is from the window's edge, as a clip of the picture. */
export function opening(spot: Spot, open: number) {
  const left = 1 - Math.min(1, Math.max(0, open));
  const sides = [spot.y, innerWidth - spot.x, innerHeight - spot.y, spot.x];
  return `inset(${sides.map((side) => `${Math.round(Math.max(0, side) * left)}px`).join(' ')})`;
}

function reach(spot: Spot, x: number, y: number) {
  const part = (at: number, from: number, size: number) => Math.abs(at - from) / Math.max(1, at > from ? size - from : from);
  return Math.max(part(x, spot.x, innerWidth), part(y, spot.y, innerHeight));
}

function lightOf(color: string) {
  const [r = 200, g = 200, b = 200] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return Math.max(0.35, (0.21 * r + 0.72 * g + 0.07 * b) / 255);
}

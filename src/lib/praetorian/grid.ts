// Letters that are put into their cells one by one, over the picture: words, loose letters, small figures.
import { numberOf } from './letters';

export class Grid {
  columns = 0;
  rows = 0;
  /** For each cell: letter, light, how white it is, and whether it covers the picture. */
  cells = new Uint8Array(0);

  resize(columns: number, rows: number) {
    this.columns = columns;
    this.rows = rows;
    this.cells = new Uint8Array(columns * rows * 4);
  }

  clear() {
    this.cells.fill(0);
  }

  put(x: number, y: number, letter: string, light = 1, white = 0) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.columns || y >= this.rows || light <= 0) return;
    const at = (y * this.columns + x) * 4;
    // Where two meet, the brighter one is seen.
    if (this.cells[at + 3] && this.cells[at + 1] > light * 255) return;
    this.cells[at] = numberOf(letter);
    this.cells[at + 1] = Math.min(255, light * 255);
    this.cells[at + 2] = Math.min(255, white * 255);
    this.cells[at + 3] = 255;
  }

  write(x: number, y: number, text: string, light = 1, white = 0) {
    for (let i = 0; i < text.length; i++) this.put(x + i, y, text[i], light, white);
  }

  /** A figure of several rows. A blank in it lets the picture through. */
  draw(x: number, y: number, figure: readonly string[], light = 1, white = 0) {
    figure.forEach((row, down) => {
      for (let i = 0; i < row.length; i++) if (row[i] !== ' ') this.put(x + i, y + down, row[i], light, white);
    });
  }
}

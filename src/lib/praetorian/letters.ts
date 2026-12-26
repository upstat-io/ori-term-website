// The letters a picture is made of: one sheet with all of them, and for each the light it gives in six parts of
// its cell. With those, an edge in the picture finds the letter that runs the same way.

/** From the blank to the tilde. The number of a letter is its place here. */
export const LETTERS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

/** Those a picture is made of. Strokes for its edges and even ones for its planes: with all letters, it reads like text. */
const DRAWN = ' .,:;\'"`-~_=+*^<>/\\|()[]!JLTYXVAHNMKWB08%#@';

/** Two columns by three rows. */
export const PARTS = 6;

export const numberOf = (letter: string) => Math.max(0, letter.charCodeAt(0) - 32);

export interface Sheet {
  image: HTMLCanvasElement;
  /** Six numbers for each letter, from 0 to 1. */
  shapes: Float32Array;
}

/** Draws all letters side by side, each as large as a cell on the screen, so that none is ever scaled. */
export function drawSheet(width: number, height: number, font: string): Sheet {
  const image = document.createElement('canvas');
  image.width = width * LETTERS.length;
  image.height = height;
  const pen = image.getContext('2d', { willReadFrequently: true })!;
  pen.font = `500 ${height * 0.84}px ${font}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = '#fff';
  [...LETTERS].forEach((letter, i) => {
    pen.save();
    pen.beginPath();
    pen.rect(i * width, 0, width, height);
    pen.clip();
    pen.fillText(letter, (i + 0.5) * width, height * 0.76);
    pen.restore();
  });
  return { image, shapes: measure(pen.getImageData(0, 0, image.width, height).data, width, height) };
}

function measure(pixels: Uint8ClampedArray, width: number, height: number) {
  const shapes = new Float32Array(LETTERS.length * PARTS);
  const row = width * LETTERS.length;
  for (let y = 0; y < height; y++) {
    const down = Math.min(2, Math.floor((y * 3) / height));
    for (let x = 0; x < row; x++) {
      const letter = Math.floor(x / width);
      const across = (x % width) * 2 < width ? 0 : 1;
      shapes[letter * PARTS + down * 2 + across] += pixels[(y * row + x) * 4 + 3];
    }
  }
  // The brightest part of all counts as full light. Without that, no letter would fit a bright place.
  const most = shapes.reduce((a, b) => Math.max(a, b), 1);
  // The others get a shape that nothing comes close to.
  return shapes.map((light, i) => (DRAWN.includes(LETTERS[Math.floor(i / PARTS)]) ? light / most : 9));
}

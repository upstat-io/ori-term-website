// The call of the modem, written down once. The sound plays it, the picture shows it, and the city is built from it.

export interface Tone {
  /** Seconds from the beginning of the call. */
  from: number;
  to: number;
  /** Hertz at the beginning and at the end. */
  low: number;
  high: number;
  /** From 0 to 1. */
  level: number;
  /** A clear tone, one that jumps between two pitches, or hiss that fills everything between them. */
  kind: 'pure' | 'data' | 'hiss';
}

export const CALL_SECONDS = 6;
const HIGHEST = 3600;

const tone = (from: number, to: number, low: number, high = low, level = 0.7, kind: Tone['kind'] = 'pure'): Tone => ({ from, to, low, high, level, kind });

/** Two tones for each key, as telephones have them. The number leads nowhere: 555-0195. */
const KEYS: [number, number][] = [[770, 1336], [770, 1336], [770, 1336], [941, 1336], [697, 1209], [852, 1477], [770, 1336]];

export const CALL: readonly Tone[] = [
  tone(0, 0.42, 350, 350, 0.5),
  tone(0, 0.42, 440, 440, 0.5),
  ...KEYS.flatMap(([a, b], i) => [tone(0.5 + i * 0.14, 0.6 + i * 0.14, a), tone(0.5 + i * 0.14, 0.6 + i * 0.14, b)]),
  tone(1.75, 2.35, 2100, 2100, 0.9),
  tone(2.4, 3.05, 980, 1180, 0.75, 'data'),
  tone(2.7, 3.35, 1650, 1850, 0.75, 'data'),
  tone(3.35, 3.6, 1200, 1200, 0.8),
  tone(3.35, 3.6, 2400, 2400, 0.8),
  // Here the call holds its breath, which leaves a wide avenue across the city.
  tone(3.82, 4.3, 600, 3300, 0.9),
  tone(3.82, 4.3, 3300, 600, 0.7),
  tone(4.35, 6, 300, 1500, 0.6, 'hiss'),
  tone(4.35, 6, 2000, 3500, 0.8, 'hiss'),
  tone(4.5, 6, 1800, 1800, 0.9),
  tone(4.7, 6, 2670, 2670, 0.9),
];

export const BANDS = 64;
export const MOMENTS = 144;

/** The strength of each band at each moment, one byte each: the picture of the call seen from above. */
export function drawCall(): Uint8Array {
  const picture = new Uint8Array(BANDS * MOMENTS);
  const band = (hertz: number) => (hertz / HIGHEST) * (BANDS - 1);
  // The same city for everybody, so that it can be composed.
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (x: number, y: number, light: number) => {
    if (x < 0 || x >= BANDS) return;
    const at = y * BANDS + x;
    picture[at] = Math.min(255, Math.max(picture[at], light * 255));
  };
  for (let y = 0; y < MOMENTS; y++) {
    const now = (y / MOMENTS) * CALL_SECONDS;
    for (let x = 0; x < BANDS; x++) add(x, y, chance() ** 5 * 0.3);
    for (const { from, to, low, high, level, kind } of CALL) {
      if (now < from || now >= to) continue;
      if (kind === 'hiss') {
        for (let x = Math.ceil(band(low)); x <= band(high); x++) add(x, y, level * chance() ** 1.5);
        continue;
      }
      const at = kind === 'data' ? (chance() < 0.5 ? low : high) : low + ((high - low) * (now - from)) / (to - from);
      const middle = Math.round(band(at));
      add(middle, y, level);
      add(middle - 1, y, level * 0.45);
      add(middle + 1, y, level * 0.45);
    }
  }
  return picture;
}

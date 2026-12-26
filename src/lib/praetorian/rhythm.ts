// The visitor's three strikes, and all that repeats them later: the hall, the army and the small guard's steps.
import { BREATH } from './script';

/** The two pauses between three strikes. */
export function pauses(strikes: readonly number[]): [number, number] {
  const [a = 0, b = a + 0.5, c = b + 0.5] = strikes;
  return [b - a, c - b];
}

export interface Step {
  /** How many steps were taken, and as a fraction how much of the present one. */
  taken: number;
  /** Which of the three strikes it repeats. */
  beat: number;
}

/** Where a march in that rhythm has got to after some seconds. */
export function march(seconds: number, [first, second]: readonly [number, number]): Step {
  // Light goes with each step, and more than three flashes in a second can harm people. So a fast rhythm rests longer.
  const breath = Math.max(BREATH, 1.05 - first - second);
  const lengths = [first, second, breath];
  const round = first + second + breath;
  const rounds = Math.floor(seconds / round);
  let rest = seconds - rounds * round;
  let beat = 0;
  while (beat < 2 && rest >= lengths[beat]!) rest -= lengths[beat++]!;
  return { taken: rounds * 3 + beat + rest / lengths[beat]!, beat };
}

// Where the camera stands and what is lit, for each moment of the acts that are drawn by a scene.
import { CALL_SECONDS, MOMENTS } from './call';
import type { Values } from './painter';
import { ANSWER, TIP, type ActName } from './script';
import { CITY } from './shaders/city.glsl';
import { LEGION } from './shaders/legion.glsl';
import { SIGN, SIGN_WIDTH } from './shaders/sign.glsl';

export interface View {
  /** Width by height of the window. */
  aspect: number;
  /** Where the visitor points, from -1 to 1 each way, y upward. */
  look: readonly [number, number];
  /** When the lock was struck, in seconds of its act. */
  strikes: readonly number[];
  /** Whether things stand still, for whoever wants less motion. */
  still: boolean;
  /** Where the sign stands, from the middle of the window, in halves of its height, y upward. */
  sign: readonly [number, number];
  /** How much of the window's height the sign's square takes up, there. */
  signHeight: number;
}

export type Picture = [scene: string, values: Values];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** From 0 to 1 between two moments, slow at both ends: a camera is heavy. */
const ease = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, x: number) => a + (b - a) * x;
const place = (a: readonly number[], b: readonly number[], x: number) => a.map((from, i) => mix(from, b[i]!, x));

const DOWN = -1.5607;
/** The lock's middle and the guard's face, in the city. */
const LOCK_AT = [0, 12, 207.8] as const;
const FACE_AT = [0, 44, 207] as const;
/** From where the street begins to where the square ends. */
const STREET = { from: 3, to: 146 };
/** The point of the sign, within its square, that the city lies in: the middle of its right stroke. */
const STROKE = [0.586, 0.47] as const;

const NO_LOCK: Values = { turned: [0.4, 2.1, 4], caught: [0, 0, 0], door: 0 };
const CITY_REST: Values = { ...NO_LOCK, zoom: 1.2, written: MOMENTS, rise: 1, haze: 1, glow: 0, chase: -999, look: [0, 0], awake: 0, lit: 1 };

const above = 26;

function call(t: number): Picture {
  const written = clamp(t / CALL_SECONDS) * MOMENTS;
  const tip = ease(t, TIP, 6.2);
  const front = MOMENTS - written;
  return [CITY, {
    ...CITY_REST,
    eye: [0, mix(above, 1.8, tip), mix(front + 15, STREET.from, tip)],
    pitch: mix(DOWN, 0.07, ease(t, TIP, 6)),
    written, rise: ease(t, TIP, 5.7), lit: ease(t, 5.4, 6.2) * 0.35, glow: ease(t, 5, 6.2),
  }];
}

function street(t: number): Picture {
  // It starts from rest, races, and brakes hard on the square.
  const way = ease(t, -0.4, 4.8);
  return [CITY, { ...CITY_REST, eye: [Math.sin(t * 1.3) * 0.5, mix(1.8, 3, way), mix(STREET.from, STREET.to, way)], pitch: mix(0.07, 0.24, ease(t, 3, 4.8)), lit: mix(0.35, 0.8, ease(t, 2, 4.8)), glow: 1 }];
}

const distance = (half: number, wide: number, aspect: number) => 1.2 * Math.max(half, wide / aspect);

const faceView = (aspect: number) => {
  const far = distance(15.5, 11.5, aspect);
  // The name stands below his chin, so he is seen a little above the middle.
  return { eye: [0, 35, FACE_AT[2] - far], pitch: Math.atan(7.4 / far) };
};
const lockView = (aspect: number) => ({ eye: [0, LOCK_AT[1], LOCK_AT[2] - distance(11.5, 9.6, aspect)], pitch: 0 });

function guard(t: number, { aspect, look }: View): Picture {
  const face = faceView(aspect);
  const lock = lockView(aspect);
  const up = ease(t, 0, 2.5);
  const down = ease(t, 5.1, 6.2);
  // He looks at the visitor, and then down at what he guards.
  const lowered = ease(t, 4.9, 5.2);
  return [CITY, {
    ...CITY_REST,
    eye: place(place([Math.sin(4.8 * 1.3) * 0.5, 3, STREET.to], face.eye, up), lock.eye, down),
    pitch: mix(mix(0.24, face.pitch, up), lock.pitch, down),
    awake: ease(t, 2.9, 3.25), lit: mix(0.8, 1, up), glow: 1 - ease(t, 0, 1.8),
    look: [look[0] * (1 - lowered), mix(look[1], -1, lowered)],
  }];
}

/** How far each ring has turned. A caught one jerks back a little and holds. */
function rings(t: number, strikes: readonly number[], still: boolean) {
  const turn = (which: number, speed: number, start: number) => {
    const caught = strikes[which] ?? Infinity;
    const jerk = t > caught ? 0.07 * Math.exp(-(t - caught) * 9) * Math.cos((t - caught) * 40) : 0;
    return start + (still ? 0 : speed * Math.min(t, caught) - jerk);
  };
  const got = (which: number) => (still ? Number(t >= (strikes[which] ?? Infinity)) : ease(t, (strikes[which] ?? Infinity) + 0.06, (strikes[which] ?? Infinity) + 0.42));
  // The outer ring is caught first, then the inner one, and last the one between them.
  return { turned: [turn(0, 0.9, 0.4), turn(2, -1.3, 2.1), turn(1, 1.9, 4)], caught: [0, 1, 2].map((i) => (strikes[i] === undefined ? 0 : got(i))) };
}

function lock(t: number, { aspect, strikes, still }: View): Picture {
  const last = strikes.at(-1);
  const hit = last === undefined || still ? 0 : Math.exp(-(t - last) * 11) * Math.cos((t - last) * 55);
  const at = lockView(aspect);
  return [CITY, { ...CITY_REST, ...rings(t, strikes, still), eye: [0, at.eye[1]! + hit * 0.22, at.eye[2]! + hit * 0.5], pitch: 0, awake: 1, look: [0, -1] }];
}

function door(t: number, view: View): Picture {
  const at = lockView(view.aspect);
  const [scene, values] = lock((view.strikes[2] ?? 0) + 1 + t, view);
  // The way in goes through the beam of the sign, its widest opening, and what is around it sinks into the dark.
  // He never goes out completely, as he hides the city behind him.
  const eye = place(at.eye, [0, LOCK_AT[1] + 2.4, LOCK_AT[2] - 1.5], ease(t, 0.7, 2.5));
  return [scene, { ...values, eye, door: clamp(t / 2.2), lit: mix(1, 0.001, ease(t, 1.5, 2.2)) }];
}

const HALL = { eye: [0, 6.2, 0], pitch: -0.24, zoom: 1.25, bossAt: [0, 27, 95] } as const;
const HALL_REST: Values = { ...HALL, waves: [-1, -1, -1], seen: 0, gaze: 0, march: 0, lamp: 1, outline: 0, boss: 0, look: [0, 0] };

/** When the hall knocks back: the visitor's own two pauses after a silence. */
export function knocks(strikes: readonly number[]) {
  const [a = 0, b = 0.5, c = 1] = strikes;
  return [ANSWER.silence, ANSWER.silence + b - a, ANSWER.silence + c - a];
}

function answer(t: number, { strikes, still }: View): Picture {
  const at = knocks(strikes);
  const last = at[2]!;
  if (still) {
    // Each knock adds its band of light, and then they have turned around.
    const waves = at.map((when, i) => (t < when ? -1 : 48 - i * 16));
    const turned = Number(t >= last + ANSWER.turn);
    return [LEGION, { ...HALL_REST, waves, lamp: 0.75, gaze: turned, seen: 0.05 + 0.35 * turned, outline: 0.35 }];
  }
  const waves = at.map((when) => (t < when ? -1 : (t - when) * 48));
  const near = at.reduce((most, when) => (t < when ? most : Math.max(most, Math.exp(-(t - when) * 5))), 0);
  const turn = ease(t, last + ANSWER.turn, last + ANSWER.turn + 0.18);
  const stays = ease(t, last + ANSWER.turn, last + ANSWER.rest);
  // Each knock shows for a moment that somebody far larger stands behind them.
  return [LEGION, { ...HALL_REST, waves, lamp: 0.5 + 0.5 * near, gaze: turn, seen: mix(0.05, 0.4, stays), outline: Math.max(0.6 * near, 0.35 * stays) }];
}

function legion(t: number, { look, aspect }: View, march: number): Picture {
  const lean = ease(t, 3.6, 5.5);
  const back = ease(t, 0, 3.8);
  return [LEGION, {
    ...HALL_REST,
    eye: [0, mix(6.2, 8, back), mix(0, -7, back)],
    pitch: mix(-0.24, mix(0.04, 0.13, clamp((1 - aspect) * 2)), back),
    gaze: 1, lamp: 1 - ease(t, 0.2, 1.2), march,
    seen: mix(0.4, 1, ease(t, 0, 1.6)) * (1 - 0.8 * lean),
    outline: mix(0.35, 1, ease(t, 1.6, 3)), boss: ease(t, 1.5, 2.6), look: [look[0] * 0.8, look[1] * 0.6 - 0.3],
    // He stands dark behind the last rows, opens his eyes, and then he is over them.
    bossAt: place([0, mix(27, 33, back), mix(95, 74, back)], [0, 14, 26], lean * lean),
  }];
}

function expel(t: number, { aspect }: View): Picture {
  const from = lockView(aspect).eye;
  // Backward over the roofs, to where the whole city lies before him, and then over it, where it becomes a map.
  const back = ease(t, 0, 1.9);
  const over = ease(t, 2.1, 3.6);
  return [CITY, {
    ...CITY_REST,
    eye: [0, mix(mix(from[1]!, 46, back), 110, over), mix(mix(from[2]!, -16, back), MOMENTS / 2, over)],
    pitch: mix(mix(0.05, -0.36, ease(t, 0.3, 1.8)), DOWN, over),
    rise: 1 - ease(t, 3, 4), lit: 1 - ease(t, 2.6, 3.2), haze: 1 - 0.95 * ease(t, 0.2, 1.4), awake: 1, look: [0, 0.4],
    chase: mix(190, -30, clamp(t / 3.5)), caught: [1, 1, 1],
  }];
}

/** From the city within a stroke of the sign to the sign at its place, or the other way when it runs backward. */
function shrink(x: number, { sign, signHeight }: View, from: number, strength: number): Picture {
  const last = SIGN_WIDTH / signHeight;
  const across = from * (last / from) ** x;
  const free = ease(x, 0.25, 0.8);
  const settled = ease(x, 0.35, 1);
  const middle = STROKE.map((at, i) => mix(at, 0.5, free) - (sign[i]! * settled * across) / SIGN_WIDTH);
  return [SIGN, { middle, across, full: ease(x, 0.82, 1), strength, spread: ease(x, 0, 0.15), chase: x * 400 }];
}

/** The sign's square is this much larger than at its place when the scene takes it over or hands it on. */
export const HANDED = 7;
/** How the swallowing is shared out: the opening, then the way into the sign. */
export const SWALLOW = { open: 1.75, into: 2.1 };

export function picture(act: ActName, t: number, view: View, march = 0): Picture | undefined {
  switch (act) {
    case 'swallow': return t < SWALLOW.into ? undefined : shrink(1 - ease(t, SWALLOW.into, 3.05), view, 40, clamp(1 - (t - SWALLOW.into) / 0.8));
    case 'call': return call(t);
    case 'street': return street(t);
    case 'guard': return guard(t, view);
    case 'lock': return lock(t, view);
    case 'door': return door(t, view);
    case 'answer': return answer(t, view);
    case 'legion': return legion(t, view, march);
    case 'expel': return expel(t, view);
    case 'shrink': return shrink(ease(t, 0, 3.1), view, 110 / 1.2, 1);
    default: return undefined;
  }
}

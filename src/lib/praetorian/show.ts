// Runs the acts one after the other on one clock. That clock moves only when a picture is drawn, so nothing goes on
// while the page is hidden, and nothing is left behind when the show ends.
import { BANDS, drawCall } from './call';
import { Fall, opening } from './fall';
import { Grid } from './grid';
import { Painter } from './painter';
import { HANDED, SWALLOW, knocks, picture, type View } from './pictures';
import { march, pauses } from './rhythm';
import { ACTS, ANSWER, CLOSEST, LOCK_READY, PATIENCE, type Act } from './script';
import { CITY } from './shaders/city.glsl';
import { LEGION } from './shaders/legion.glsl';
import { HOLE, SIGN } from './shaders/sign.glsl';
import { SQUARE, type Sign } from './sign';
import type { Cue } from './sound';

export interface Stage {
  picture: HTMLCanvasElement;
  /** Lies over the picture and shows the sign while it is too small to be made of letters. */
  front: HTMLCanvasElement;
  sign: Sign;
  still: boolean;
  play(cue: Cue, options?: { step?: number; level?: number }): void;
  hush(cue: Cue): void;
  /** Another act begins. */
  enter(act: Act): void;
  struck(count: number, byItself: boolean): void;
  /** The pictures are over, and the page is back. */
  done(strikes: readonly number[]): void;
  /** Nothing can be drawn here. */
  failed(): void;
}

/** A picture that takes longer than this is made of fewer letters. */
const TOO_SLOW = 1 / 40;
/** With pictures this slow, larger letters do not help any more: a processor draws them alone, and gets stills. */
const HOPELESS = 1 / 14;
const COUNTED = 45;
/** After a longer pause than this the page was hidden, and the show goes on where it was. */
const LONGEST = 0.1;

export class Show {
  private grid = new Grid();
  private painter: Painter;
  private fall = new Fall();
  private number = -1;
  private t = 0;
  private time = 0;
  private last = 0;
  private frame = 0;
  private strikes: number[] = [];
  private pointer: [number, number] = [0, 0];
  private look: [number, number] = [0, 0];
  private slow = { count: 0, seconds: 0 };
  private marched = -1;
  /** How long the lock waits now before it goes on by itself. */
  private patience = PATIENCE.first;
  /** Stills instead of moving pictures: for whoever wants less motion, and where the processor would have to draw. */
  private still: boolean;
  private drawn = '';

  constructor(private stage: Stage, font: string) {
    this.painter = new Painter(stage.picture, this.grid, font);
    this.still = stage.still || this.painter.slow;
    this.painter.picture('call', { bytes: drawCall(), width: BANDS });
    this.painter.picture('mask', stage.sign.mask);
    for (const scene of [HOLE, SIGN, CITY, LEGION]) this.painter.prepare(scene);
    this.fitFront();
  }

  get act() {
    return ACTS[this.number]!;
  }

  start() {
    this.fall.look(this.stage.sign.spot, this.stage.picture.parentElement!);
    this.next();
    this.frame = requestAnimationFrame(this.tick);
  }

  end() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.painter.end();
  }

  resize() {
    if (!this.frame) return;
    this.stage.sign.find();
    this.painter.resize();
    this.drawn = '';
    this.fitFront();
    // The page comes back out of the letters that stand there now.
    this.fall.look(this.stage.sign.spot, this.stage.picture.parentElement!);
  }

  /** Where the visitor points, from -1 to 1 each way, y upward. */
  point(x: number, y: number) {
    this.pointer = [x, y];
  }

  /** The visitor strikes the lock. Whoever does so too early or too often loses nothing. */
  strike(byItself = false) {
    const last = this.strikes.at(-1);
    if (this.act.name !== 'lock' || this.strikes.length > 2 || this.t < LOCK_READY || (last !== undefined && this.t - last < CLOSEST)) return;
    this.strikes.push(this.t);
    this.patience = byItself ? PATIENCE.itself : PATIENCE.visitor;
    this.stage.play('strike', { step: this.strikes.length - 1 });
    if (this.strikes.length === 3) this.stage.hush('rings');
    this.stage.struck(this.strikes.length, byItself);
  }

  private next() {
    this.number++;
    this.t = 0;
    this.stage.enter(this.act);
    // What stands still has no opening and closing of the page.
    if (this.still && (this.act.name === 'swallow' || this.act.name === 'home')) this.next();
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const passed = this.last ? (now - this.last) / 1000 : 0;
    this.last = now;
    const step = Math.min(passed, LONGEST);
    this.sound(this.t, this.t + step);
    this.t += step;
    this.time += step;
    // His look comes after the pointer a little late.
    const follow = 1 - Math.exp(-step * 7);
    this.look = [0, 1].map((i) => this.look[i]! + (this.pointer[i]! - this.look[i]!) * follow) as [number, number];
    this.wait();
    if (this.t >= this.length()) this.next();
    if (this.act.name === 'duty') {
      this.stage.picture.style.clipPath = 'inset(50%)';
      this.end();
      this.stage.done(this.strikes);
      return;
    }
    try {
      this.draw();
    } catch {
      // A graphics card that cannot do this is no reason to leave the visitor in the dark.
      this.end();
      this.stage.failed();
      return;
    }
    this.watch(passed);
  };

  private length() {
    const { name, seconds, still } = this.act;
    if (name === 'lock') return (this.strikes[2] ?? Infinity) + 1;
    if (name === 'answer') return knocks(this.strikes)[2]! + ANSWER.rest;
    return this.still && still ? still.seconds : seconds;
  }

  /** The lock goes on by itself if nobody strikes it. */
  private wait() {
    if (this.act.name === 'lock' && this.t > (this.strikes.at(-1) ?? 0) + this.patience) this.strike(true);
  }

  private sound(from: number, to: number) {
    const passes = (at: number) => at < to && at >= from;
    const { name, sounds } = this.act;
    for (const { at, cue, ...options } of sounds) if (passes(at)) this.stage.play(cue, options);
    if (name === 'answer') {
      const at = knocks(this.strikes);
      at.forEach((when, step) => passes(when) && this.stage.play('knock', { step }));
      if (passes(at[2]! + ANSWER.turn)) this.stage.play('turn');
    }
    if (name === 'legion') {
      const { taken } = march(to, pauses(this.strikes));
      if (Math.floor(taken) !== this.marched && to < 3.6) this.stage.play('step', { level: 0.4 + to * 0.16 });
      this.marched = Math.floor(taken);
    }
  }

  private view(): View {
    const { sign } = this.stage;
    const half = innerHeight / 2;
    return {
      aspect: innerWidth / innerHeight,
      look: this.still ? [0, 0] : this.look,
      strikes: this.strikes,
      still: this.still,
      sign: [(sign.spot.x - innerWidth / 2) / half, (half - sign.spot.y) / half],
      signHeight: (sign.spot.size * SQUARE * HANDED) / half,
    };
  }

  private draw() {
    const { act, painter, stage, grid, still } = this;
    const t = still && act.still ? act.still.at : this.t;
    const shown = picture(act.name, t, this.view(), march(t, pauses(this.strikes)).taken);
    if (still && shown) {
      // A still is drawn once, and again only when the visitor or the story changes it.
      const now = JSON.stringify(shown[1]);
      if (now === this.drawn) return;
      this.drawn = now;
    }
    grid.clear();
    let clip = 'none';
    if (shown) {
      stage.front.hidden = true;
      painter.draw(shown[0], { time: still ? 0 : this.time, ...shown[1] });
    } else {
      stage.front.hidden = false;
      clip = this.drawOpening(t);
    }
    stage.picture.style.clipPath = clip;
  }

  /** The page falls in, or comes back. The real sign takes no part: a drawn one stands over it. */
  private drawOpening(t: number) {
    const { stage, painter, grid } = this;
    const { spot } = stage.sign;
    const swallow = this.act.name === 'swallow';
    const open = swallow ? ((t - 0.12) / SWALLOW.open) * 1.42 : 1.42 * (1 - (t - 0.35) / 1.75);
    const large = swallow ? Math.max(0, t - 1.55) / (SWALLOW.into - 1.55) : Math.max(0, 1 - t / 0.55);
    this.fall.draw(grid, painter.cell, spot, open);
    painter.draw(HOLE, { time: this.time, middle: [spot.x / innerWidth, 1 - spot.y / innerHeight], pull: Math.min(1, Math.max(0, open)) });

    const pen = stage.front.getContext('2d')!;
    pen.clearRect(0, 0, stage.front.width, stage.front.height);
    const sharp = devicePixelRatio || 1;
    pen.save();
    pen.scale(sharp, sharp);
    // It is pressed like a key, and grows when it has eaten enough.
    const pressed = swallow && t < 0.12 ? 0.8 : 1;
    if (open > 0 || swallow) stage.sign.draw(pen, spot.x, spot.y, spot.size * pressed * HANDED ** (large * large), '#00ff41');
    pen.restore();
    return opening(spot, open);
  }

  private fitFront() {
    const { front } = this.stage;
    front.width = Math.round(innerWidth * (devicePixelRatio || 1));
    front.height = Math.round(innerHeight * (devicePixelRatio || 1));
  }

  /** On a slow computer fewer and larger letters keep the movement smooth. */
  private watch(passed: number) {
    if (this.still) return;
    this.slow.count++;
    // A page that was hidden comes back with one long pause, which must not weigh more than a slow picture.
    this.slow.seconds += Math.min(passed, LONGEST);
    if (this.slow.count < COUNTED && this.slow.seconds < COUNTED * TOO_SLOW) return;
    const mean = this.slow.seconds / this.slow.count;
    this.slow = { count: 0, seconds: 0 };
    if (mean <= TOO_SLOW) return;
    if (mean < HOPELESS && this.painter.coarsen()) this.painter.resize();
    else this.still = true;
  }
}

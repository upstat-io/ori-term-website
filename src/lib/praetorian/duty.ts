// The end: the guard, five letters tall, climbs out of the sign in the real foot of the page, walks three steps in the
// visitor's rhythm, salutes, and stays on duty beside a note.
import { LITTLE_GUARD, type Pose } from './little-guard';
import { pauses } from './rhythm';
import type { Sign } from './sign';
import type { Cue } from './sound';

/** How far he walks with each step, in widths of one of his letters. */
const STRIDE = 2.5;

interface Change {
  at: number;
  pose: Pose;
  steps: number;
  cue?: { name: Cue; step?: number };
}

function plan(strikes: readonly number[]): Change[] {
  const [first, second] = pauses(strikes);
  const walk = 1.9;
  const feet = [walk, walk + first, walk + first + second];
  const stands = feet[2]! + 0.5;
  return [
    { at: 0.5, pose: 'peek', steps: 0 },
    { at: 1.1, pose: 'haul', steps: 0, cue: { name: 'climb' } },
    { at: 1.5, pose: 'stand', steps: 0 },
    ...feet.map((at, i): Change => ({ at, pose: i % 2 ? 'stepRight' : 'stepLeft', steps: i + 1, cue: { name: 'foot', step: i } })),
    { at: stands, pose: 'stand', steps: 3 },
    { at: stands + 0.5, pose: 'fixHelmet', steps: 3 },
    { at: stands + 1.1, pose: 'lookUp', steps: 3 },
    { at: stands + 1.7, pose: 'salute', steps: 3, cue: { name: 'salute' } },
    { at: stands + 3, pose: 'duty', steps: 3 },
    { at: stands + 4.4, pose: 'blink', steps: 3 },
    { at: stands + 4.55, pose: 'duty', steps: 3 },
  ];
}

export class Duty {
  /** Stands in the foot of the page itself, so that it goes along wherever the page is scrolled. */
  readonly element = document.createElement('div');
  readonly note = document.createElement('div');
  private guard = document.createElement('pre');
  /** Empty and unseen until he has arrived. What comes into it then is read aloud. */
  private text = document.createElement('p');
  private frame = 0;
  private steps = 0;

  /** `arrived` is called when the note appears. */
  constructor(private sign: Sign, private message: string, private play: (cue: Cue, options?: { step?: number }) => void, private arrived: () => void) {
    this.element.className = 'praet-duty';
    this.guard.className = 'praet-guard';
    this.guard.setAttribute('aria-hidden', 'true');
    this.note.className = 'praet-note';
    this.text.setAttribute('role', 'status');
    this.note.append(this.text);
    // Below the note, so that he covers it and not the other way round, should they meet.
    this.element.append(this.note, this.guard);
  }

  /** Plays his arrival. Once he stands, nothing moves any more and nothing runs. */
  start(strikes: readonly number[]) {
    const changes = plan(strikes);
    const told = changes.find(({ pose }) => pose === 'salute')!.at + 0.7;
    let begun = 0;
    let next = 0;
    const tick = (now: number) => {
      begun ||= now;
      const t = (now - begun) / 1000;
      for (; next < changes.length && t >= changes[next]!.at; next++) {
        const { pose, steps, cue } = changes[next]!;
        this.show(pose, steps);
        if (cue) this.play(cue.name, { step: cue.step });
      }
      if (!this.text.textContent && t >= told) this.arrive();
      this.frame = next < changes.length ? requestAnimationFrame(tick) : 0;
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** He stands there already, for whoever skips to the end or wants less motion. */
  stand() {
    this.show('salute', 3);
    // A screen reader hears only what changes after the note is there.
    this.frame = requestAnimationFrame(() => this.arrive());
  }

  end() {
    cancelAnimationFrame(this.frame);
    this.element.remove();
  }

  /** The sign has moved, so he goes with it. */
  place() {
    this.sign.find();
    const { spot } = this.sign;
    const foot = this.element.offsetParent!;
    const { right, top } = foot.getBoundingClientRect();
    // Counted from the right, where the sign is at any width, so that he stands inside the page of a turned phone too.
    this.element.style.right = `${Math.round(right - spot.x)}px`;
    this.element.style.top = `${Math.round(spot.y + spot.size * 0.28 - top - foot.clientTop)}px`;
    this.guard.style.translate = `calc(-50% - ${this.steps * STRIDE}ch) 0`;
    this.note.style.setProperty('--right', `${Math.round(document.documentElement.clientWidth - spot.x)}px`);
    this.clear();
  }

  private arrive() {
    this.arrived();
    this.text.textContent = this.message;
    this.place();
  }

  /** The note covers no link of the foot: where it would, it stands above all of them. */
  private clear() {
    this.note.style.translate = '';
    const note = this.note.getBoundingClientRect();
    const links = [...document.querySelectorAll('footer a')].map((link) => link.getBoundingClientRect());
    const covers = links.some(({ left, right, top, bottom }) => left < note.right && right > note.left && top < note.bottom && bottom > note.top);
    if (covers) this.note.style.translate = `0 ${Math.round(Math.min(...links.map(({ top }) => top)) - 4 - note.bottom)}px`;
  }

  private show(pose: Pose, steps: number) {
    this.steps = steps;
    // First his place and then his letters. Outside the page for a moment, he would make it wider, and a phone would
    // zoom out and scroll.
    this.place();
    this.guard.textContent = LITTLE_GUARD[pose].join('\n');
  }
}

// What the sign at the foot of each page opens. It is fetched on the first click and not before.
import { praetorian } from '../../data/pages.json';
import { Duty } from './duty';
import style from './praetorian.css?inline';
import { TOLD, type Act } from './script';
import { Show } from './show';
import { Sign } from './sign';
import { Sound, type Cue } from './sound';

const words = praetorian.texts;
type Word = keyof typeof words;
const NAME = 'Praetorian';
/** What stands in the caption after each strike that counted. The third opens the lock, which has its own sentence. */
const STRUCK: readonly Word[] = ['struck_one.caption', 'struck_two.caption'];

/** How long after a turn of the phone the browser may still move the page by itself, in milliseconds. */
const SETTLED = 800;

/** Ends the show that is there, also when only the guard of it is left on the page. */
let leave: (() => void) | undefined;
/** Nobody expects a sound behind the sign, so it waits for the switch. What was chosen counts for the next show too. */
let loud = false;

export function open(button: HTMLElement) {
  leave?.();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Where a finger is what one points with, there is hardly a keyboard whose keys could be named.
  const touch = matchMedia('(pointer: coarse)').matches;

  const make = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, look: string, text = '') =>
    Object.assign(document.createElement(tag), { className: `praet-${look}`, textContent: text });
  const push = (look: string, label: Word, act: (event: MouseEvent) => void) => {
    const made = make('button', look, words[label] as string);
    made.type = 'button';
    made.addEventListener('click', act);
    return made;
  };

  const screen = document.createElement('dialog');
  screen.className = 'praet';
  screen.setAttribute('aria-label', NAME);
  screen.tabIndex = -1;

  const image = make('canvas', 'picture');
  const front = make('canvas', 'front');
  for (const canvas of [image, front]) canvas.setAttribute('aria-hidden', 'true');
  const name = make('p', 'name', NAME);
  name.setAttribute('aria-hidden', 'true');
  const caption = make('p', 'caption');
  caption.setAttribute('role', 'status');
  const strike = make('button', 'strike');
  strike.type = 'button';
  strike.hidden = true;
  const bar = make('div', 'bar');
  const mute = push('mute', 'sound.label', ({ detail }) => {
    loud = !loud;
    if (sound) sound.on = loud;
    mute.setAttribute('aria-pressed', String(loud));
    // Whoever pressed it with the pointer did not mean the next key for it. The keyboard stays where it is.
    if (detail) (strike.hidden ? screen : strike).focus({ preventScroll: true });
  });
  /** The key is named only while it strikes, and not while it would press one of the other buttons. */
  const nameStrike = () => {
    const label = strike.dataset.struck ? 'again' : 'strike';
    const keyed = !touch && !bar.contains(document.activeElement);
    strike.textContent = words[`${label}${keyed ? '' : '_touch'}.label` as Word];
  };
  mute.setAttribute('aria-pressed', String(loud));
  const exit = push('exit', touch ? 'exit_touch.label' : 'exit.label', () => end());
  bar.append(mute, push('skip', 'skip.label', () => finish(null)), exit);
  const sign = new Sign(button);

  let context: AudioContext | undefined;
  let sound: Sound | undefined;
  try {
    context = new AudioContext();
    sound = new Sound(context, loud);
  } catch {
    // Without sound it is a silent film.
    mute.hidden = true;
  }
  const play = (cue: Cue, options?: { step?: number; level?: number }) => sound?.play(cue, options);
  const silence = () => {
    sound?.end();
    context?.close();
    sound = context = undefined;
  };

  // The guard has made his last sound when the note appears, and the way out of the show stands in the note from then on.
  const duty = new Duty(sign, words['ending.message'], play, () => {
    silence();
    const focused = bar.contains(document.activeElement);
    duty.note.append(exit);
    bar.remove();
    if (focused) exit.focus({ preventScroll: true });
  });
  let show: Show | undefined;
  let reading = 0;
  /** Whether the lock was struck by itself, so that the rhythm is not the visitor's. */
  let alone = false;
  /** Whether the pictures are over and the page is back in the visitor's hands. */
  let resting = false;

  const over = new AbortController();
  const { signal } = over;

  /** Some sentences have another one for when nobody struck, or when there are words and no pictures. */
  const sentence = (text: string) => {
    const cases = 'told' in screen.dataset ? ['_told', '_alone', ''] : alone ? ['_alone', ''] : [''];
    const key = cases.map((one) => text.replace('.', `${one}.`)).find((one) => one in words);
    return words[key as Word];
  };

  const enter = (act: Act) => {
    screen.dataset.act = act.name;
    if (act.caption) caption.textContent = sentence(act.caption);
    const striking = act.name === 'lock';
    if (!striking && strike.contains(document.activeElement)) screen.focus();
    strike.hidden = !striking;
    // The lock is what the keys are for now. The other buttons are one Tab away.
    if (striking) strike.focus({ preventScroll: true });
  };

  /**
   * The page is back and belongs to the visitor again: nothing lies over it any more. The guard comes out into its
   * foot, and without strikes he stands there already.
   */
  const finish = (strikes: readonly number[] | null) => {
    show?.end();
    cancelAnimationFrame(reading);
    if (!strikes) silence();
    alone ||= !strikes || still;
    resting = true;
    bar.querySelector('.praet-skip')!.remove();
    button.after(duty.element);
    duty.element.append(caption, bar);
    screen.remove();
    button.focus({ preventScroll: true });
    caption.textContent = sentence('duty.caption');
    addEventListener('keydown', ({ key }) => key === 'Escape' && end(), { signal });
    if (strikes && !still) duty.start(strikes);
    else duty.stand();
  };

  /** The same story in words alone. Each sentence stays, so that nobody has to read against the clock. */
  const tell = () => {
    screen.dataset.told = '';
    silence();
    if (mute === document.activeElement) screen.focus();
    mute.hidden = true;
    caption.textContent = '';
    // Only the new one is read aloud.
    caption.setAttribute('aria-atomic', 'false');
    let begun = 0;
    let at = 0;
    const tick = (now: number) => {
      begun ||= now;
      if (now - begun >= at * TOLD.seconds * 1000) {
        const next = TOLD.captions[at++];
        if (!next) return finish(null);
        caption.append(make('span', 'line', sentence(next)));
      }
      reading = requestAnimationFrame(tick);
    };
    reading = requestAnimationFrame(tick);
  };

  const inBar = (event: Event) => bar.contains(event.target as Node);
  screen.addEventListener('pointerdown', (event) => {
    point(event);
    if (!inBar(event) && event.isPrimary) show?.strike();
  });
  const point = ({ clientX, clientY }: PointerEvent) => show?.point((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2);
  screen.addEventListener('pointermove', point);
  screen.addEventListener('focusin', nameStrike);
  screen.addEventListener('keydown', (event) => {
    if (inBar(event) || (event.key !== ' ' && event.key !== 'Enter')) return;
    event.preventDefault();
    if (!event.repeat) show?.strike();
  });
  // A key is heard above, and a pointer too. What is left are the clicks that a screen reader makes.
  strike.addEventListener('click', (event) => {
    if (!event.detail) show?.strike();
  });
  // The page stays where it is, or the sign would run away from under its picture.
  for (const kind of ['wheel', 'touchmove'] as const) screen.addEventListener(kind, (event) => event.preventDefault(), { passive: false });
  let width = innerWidth;
  let turned = -Infinity;
  /** The page is the visitor's, but right after a turn it is the browser that scrolls it. */
  const held = () => !resting || performance.now() - turned < SETTLED;
  addEventListener('scroll', () => (held() ? sign.hold() : sign.follow()), { signal });
  addEventListener('resize', () => {
    // On a phone the bars of the browser come and go while one scrolls, which is no turn.
    if (innerWidth !== width) turned = performance.now();
    width = innerWidth;
    if (held()) sign.hold();
    if (resting) duty.place();
    else show?.resize();
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) context?.suspend();
    else context?.resume();
  }, { signal });

  const end = () => {
    // Whoever has gone on to something else on the page keeps the focus there.
    const { activeElement: focused } = document;
    const ours = !focused || focused === document.body || screen.contains(focused) || duty.element.contains(focused);
    over.abort();
    show?.end();
    duty.end();
    cancelAnimationFrame(reading);
    silence();
    screen.remove();
    look.remove();
    if (ours) button.focus({ preventScroll: true });
    leave = undefined;
  };
  leave = end;
  // Escape closes a dialog by itself.
  screen.addEventListener('close', end);

  const look = make('style', 'style', style);
  document.head.append(look);
  screen.append(image, front, name, caption, strike, bar);
  document.body.append(screen);
  screen.showModal();
  // The show has the focus itself and not its first button, so that a key meant for the lock never presses that.
  screen.focus();
  try {
    show = new Show({
      picture: image, front, sign, still, play, enter,
      hush: (cue) => sound?.stop(cue),
      struck: (count, byItself) => {
        alone ||= byItself;
        strike.dataset.struck = String(count);
        nameStrike();
        const told = STRUCK[count - 1];
        if (told) caption.textContent = words[told];
        // After the third there is nothing left to strike.
        else if (strike === document.activeElement) screen.focus();
        strike.hidden = !told;
      },
      done: finish,
      failed: tell,
    }, getComputedStyle(document.body).fontFamily);
    show.start();
  } catch {
    tell();
  }
}

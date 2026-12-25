// What the sign at the foot of each page opens. It is fetched on the first click and not before.
import { praetorian } from '../data/pages.json';
import { fill } from './texts-fill';
import { playSound, stopAllAudio, type SoundFn } from './praetorian-sounds';
import './praetorian.css';

interface Step {
  text?: string;
  delay: number;
  look?: string;
  flash?: 'red' | 'green';
  noise?: boolean;
  sound?: SoundFn;
}

const words = praetorian.texts;
const lines = (all: string[], delay: number, look = 'dim', sound: SoundFn | undefined = 'type'): Step[] =>
  all.map((text) => ({ text, delay, look, sound }));
const gap = (delay: number): Step => ({ text: '', delay });
const bar = (part: number) => '\u2593'.repeat(part * 3).padEnd(24, '\u2591');

const TITLE = [
  '██████╗ ██████╗  █████╗ ███████╗████████╗ ██████╗ ██████╗ ██╗ █████╗ ███╗   ██╗',
  '██╔══██╗██╔══██╗██╔══██╗██╔════╝╚══██╔══╝██╔═══██╗██╔══██╗██║██╔══██╗████╗  ██║',
  '██████╔╝██████╔╝███████║█████╗     ██║   ██║   ██║██████╔╝██║███████║██╔██╗ ██║',
  '██╔═══╝ ██╔══██╗██╔══██║██╔══╝     ██║   ██║   ██║██╔══██╗██║██╔══██║██║╚██╗██║',
  '██║     ██║  ██║██║  ██║███████╗   ██║   ╚██████╔╝██║  ██║██║██║  ██║██║ ╚████║',
  '╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝',
];

// The dialing sounds for eighteen seconds, and its lines are spread over them.
const dialing = 16000 / words['dial.message'].length;
const steps: Step[] = [
  { delay: 0, noise: true, sound: 'static' },
  ...lines(words['boot.message'], 300),
  { text: '', delay: 300, sound: 'dialup' },
  ...lines(words['dial.message'], dialing, 'dim', undefined),
  { text: words['joined.message'], delay: 700, look: 'green', sound: 'beep' },
  gap(300),
  ...lines(words['tunnel.message'], 450),
  { text: words['refused.message'], delay: 800, look: 'red', flash: 'red', sound: 'denied' },
  gap(300),
  ...lines(words['breach.message'], 350),
  gap(200),
  { text: words['granted.message'], delay: 900, look: 'green big', flash: 'green', sound: 'granted' },
  { delay: 0, noise: true, sound: 'static' },
  ...TITLE.map((text) => ({ text, delay: 0, look: 'title' })),
  gap(700),
  ...lines(words['files.message'], 120, 'dim', undefined),
  gap(400),
  ...[3, 5, 7].map((part): Step => ({ text: `${words['copy.message']}  ${bar(part)}`, delay: 380, look: 'dim', sound: 'type' })),
  { text: words['traced.message'], delay: 500, look: 'red big', flash: 'red', sound: 'alarm' },
  ...lines(words['hunted.message'], 500, 'red'),
  gap(200),
  ...lines(words['wipe.message'], 300, 'dim', 'kill'),
  { text: words['closed.message'], delay: 700, look: 'red', sound: 'denied' },
  { text: words['last.message'], delay: 1500, look: 'green', sound: 'beep' },
  ...[5, 4, 3, 2, 1].map((seconds): Step => ({ text: fill(words['ending.message'], { seconds }), delay: 1000, look: 'dim' })),
];

let running = false;

export function open() {
  if (running) return;
  running = true;
  // Whoever asked for less motion gets the words and the sound, without noise, flashes and shaking.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag: string, look: string, text = '') => Object.assign(document.createElement(tag), { className: look, textContent: text });

  const screen = document.createElement('dialog');
  screen.className = 'praet';
  screen.setAttribute('aria-label', 'Praetorian');
  const noise = make('canvas', 'praet-noise') as HTMLCanvasElement;
  const output = make('div', 'praet-output');
  output.setAttribute('role', 'log');
  const exit = make('button', 'praet-exit', words['exit.label']) as HTMLButtonElement;
  exit.addEventListener('click', () => screen.close());
  screen.append(exit, noise, output);

  let wait: ReturnType<typeof setTimeout>;
  // Escape closes a dialog by itself, and the browser gives the focus back to the sign.
  screen.addEventListener('close', () => {
    clearTimeout(wait);
    stopAllAudio();
    screen.remove();
    running = false;
  });

  function drawNoise() {
    noise.width = 200;
    noise.height = 150;
    const context = noise.getContext('2d')!;
    const image = context.createImageData(200, 150);
    for (let i = 0; i < image.data.length; i += 4) {
      image.data.fill(Math.random() * 255, i, i + 3);
      image.data[i + 3] = Math.random() < 0.92 ? 30 : 120;
    }
    context.putImageData(image, 0, 0);
  }

  function step(at: number) {
    const now = steps[at];
    if (!now) return screen.close();
    if (now.sound) playSound(now.sound);
    if (now.noise) {
      if (!still) {
        drawNoise();
        noise.classList.add('on');
      }
      wait = setTimeout(() => {
        noise.classList.remove('on');
        step(at + 1);
      }, 250);
      return;
    }
    if (now.flash && !still) {
      screen.dataset.flash = now.flash;
      setTimeout(() => delete screen.dataset.flash, 150);
    }
    const line = make('div', `praet-line ${now.look ?? ''}`, now.text || '\u00a0');
    // The large name is drawn with signs that nobody wants to hear read.
    if (now.look === 'title') line.setAttribute('aria-hidden', 'true');
    output.append(line);
    output.scrollTop = output.scrollHeight;
    wait = setTimeout(() => step(at + 1), now.delay);
  }

  document.body.append(screen);
  screen.showModal();
  step(0);
}

import { CALL, CALL_SECONDS } from './call';

export type Cue =
  | 'press' | 'swallow' | 'call' | 'tip' | 'street' | 'bridge' | 'plaza'
  | 'notice' | 'rings' | 'strike' | 'door' | 'knock' | 'turn' | 'step'
  | 'loom' | 'expel' | 'shrink' | 'hangup' | 'climb' | 'foot' | 'salute';

function fade(gain: AudioParam, time: number, value: number) {
  const current = gain.value;
  gain.cancelScheduledValues(time);
  gain.setValueAtTime(current, time).linearRampToValueAtTime(value, time + 0.015);
}

export class Sound {
  private noise: AudioBuffer;
  private main?: GainNode;
  private output: AudioNode[];
  private live = new Map<GainNode, { cue: Cue; parts: Map<AudioScheduledSourceNode, () => void> }>();

  constructor(private context: BaseAudioContext, private enabled: boolean) {
    const rate = context.sampleRate;
    this.noise = context.createBuffer(1, rate * 2, rate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const main = this.main = context.createGain();
    main.gain.value = +enabled;
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -15;
    limit.knee.value = 9;
    limit.ratio.value = 16;
    limit.attack.value = 0.002;
    limit.release.value = 0.16;
    // Leave headroom for hits that land together before the compressor catches up.
    const ceiling = context.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 513 }, (_, i) => 0.68 * Math.tanh((i - 256) / 160));
    this.output = [limit, ceiling, main];
    limit.connect(ceiling).connect(main).connect(context.destination);
  }

  get on() {
    return this.enabled;
  }

  set on(value: boolean) {
    if (!this.main) return;
    this.enabled = value;
    fade(this.main.gain, this.context.currentTime, +value);
  }

  stop(cue: Cue) {
    const time = this.context.currentTime;
    for (const [bus, group] of this.live) {
      if (group.cue !== cue) continue;
      fade(bus.gain, time, 0);
      for (const source of group.parts.keys()) source.stop(time + 0.015);
    }
  }

  end() {
    this.enabled = false;
    for (const node of this.output) node.disconnect();
    this.output.length = 0;
    this.main = undefined;
    for (const { parts } of this.live.values()) {
      for (const [source, release] of parts) {
        try { source.stop(); } catch {}
        release();
      }
    }
  }

  play(cue: Cue, { step = 0, level = 1, at = this.context.currentTime }: {
    step?: number; level?: number; at?: number;
  } = {}) {
    if (!this.output.length || (cue === 'step' && !(level > 0))) return;
    step = Math.max(0, Math.min(2, step | 0));
    const c = this.context;
    const bus = c.createGain();
    const path: AudioNode[] = [bus];
    if (cue === 'call') {
      const low = c.createBiquadFilter();
      low.type = 'highpass';
      low.frequency.value = 300;
      const high = c.createBiquadFilter();
      high.frequency.setValueAtTime(3500, at).setValueAtTime(3500, at + 4.6)
        .exponentialRampToValueAtTime(460, at + CALL_SECONDS);
      bus.connect(low).connect(high);
      path.push(low, high);
    }
    path[path.length - 1].connect(this.output[0]);
    const parts = new Map<AudioScheduledSourceNode, () => void>();
    this.live.set(bus, { cue, parts });
    const random = Math.random;
    const side = () => random() * 2 - 1;

    // A band of air and a vibrating part follow the same pitch and pressure curves.
    const voice = (offset: number, duration: number, from: number, to: number, volume: number,
      q = 0, { rise = 0.002, pan = 0, panTo = pan, hold = rise, glide = duration, data = false }: {
        rise?: number; pan?: number; panTo?: number; hold?: number; glide?: number; data?: boolean;
      } = {}) => {
      const start = at + offset;
      const end = start + duration;
      const gain = c.createGain();
      let source: AudioBufferSourceNode | OscillatorNode;
      let pitch: AudioParam;
      let filter: BiquadFilterNode | undefined;
      if (q) {
        const air = c.createBufferSource();
        air.buffer = this.noise;
        air.loop = true;
        filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = q;
        air.connect(filter).connect(gain);
        source = air;
        pitch = filter.frequency;
      } else {
        const tone = c.createOscillator();
        tone.connect(gain);
        source = tone;
        pitch = tone.frequency;
      }
      pitch.setValueAtTime(from, start);
      if (data) {
        // Keep the phase through bit changes so the line never crackles.
        for (let t = start + 1 / 300; t < end; t += 1 / 300) {
          pitch.setValueAtTime(random() < 0.5 ? from : to, t);
        }
      } else if (cue === 'call') {
        pitch.linearRampToValueAtTime(to, end);
      } else {
        pitch.exponentialRampToValueAtTime(to, start + glide);
      }
      gain.gain.setValueAtTime(0, start).linearRampToValueAtTime(volume, start + rise)
        .setValueAtTime(volume, start + hold)
        .exponentialRampToValueAtTime(volume * 0.004, end - 0.002)
        .linearRampToValueAtTime(0, end);

      let panner: StereoPannerNode | undefined;
      if (pan || panTo) {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, start).linearRampToValueAtTime(panTo, end);
        gain.connect(panner).connect(bus);
      } else gain.connect(bus);

      const release = () => {
        source.onended = null;
        source.disconnect();
        filter?.disconnect();
        gain.disconnect();
        panner?.disconnect();
        parts.delete(source);
        if (!parts.size) {
          for (const node of path) node.disconnect();
          this.live.delete(bus);
        }
      };
      parts.set(source, release);
      source.onended = release;
      if (filter) source.start(start, random() * 2);
      else source.start(start);
      source.stop(end);
    };

    const metal = (t: number, d: number, f: number, v: number, fall = 0.96) => {
      [1, 2.68, 4.17].forEach((ratio, i) => {
        voice(t, d / (1 + i * 0.5), f * ratio, f * ratio * fall, v / (i + 1));
      });
      voice(t, d * 0.27, f * 3, f, v * 3, 0.8);
    };
    const hit = (t: number, d: number, f: number, v: number) => {
      voice(t, d, f, f * 0.29, v, 0, { glide: d * 0.16 });
      voice(t, d * 0.32, Math.min(9600, f * 9), f * 2, v * 2, 0.6);
    };
    const scatter = (count: number, length: number, f: number, v: number) => {
      for (let i = 0; i < count; i++) {
        const x = random();
        voice(length * x, 0.04 + random() * 0.1, f * (1 + random()), f * 0.4, v * (1 - x), 1, { pan: side() });
      }
    };

    switch (cue) {
      case 'press':
        hit(0, 0.09, 430, 0.08);
        metal(0.027, 0.07, 940, 0.025);
        break;
      case 'swallow':
        for (let i = 0; i < 62; i++) {
          const x = (i + random()) / 62;
          const t = 2.14 * (2 * x - x * x);
          const f = (1450 + random() * 900) * (1 - 0.9 * x);
          voice(t, 0.065, f, f / 2, 0.18, 1.4, { rise: 0.001, pan: side() * (1 - x) });
          voice(t, 0.034, f, f / 3, 0.024);
        }
        voice(0, 2.25, 760, 55, 0.8, 0.5, { rise: 2.07 });
        break;
      case 'call': {
        voice(0, CALL_SECONDS, 1100, 1100, 0.026, 0.55, { rise: 0.01, hold: CALL_SECONDS - 0.06 });
        for (const { from, to, low, high, level, kind } of CALL) {
          const d = to - from;
          if (kind === 'hiss') {
            const center = Math.sqrt(low * high);
            voice(from, d, center, center, level * 0.3, center / (high - low), { rise: 0.02, hold: d - 0.04 });
          } else {
            voice(from, d, low, high, level * 0.058, 0, { rise: 0.005, hold: d - 0.012, data: kind === 'data' });
          }
        }
        break;
      }
      case 'tip':
        voice(0, 1.6, 460, 49, 0.062, 0, { rise: 0.12, hold: 0.72 });
        voice(0, 1.6, 310, 95, 1.1, 0.5, { rise: 1.25, hold: 1.53 });
        break;
      case 'street':
        // Kept back, so that the knocks later are the loudest thing in the show.
        voice(0, 4.4, 90, 60, 0.66, 0.45, { rise: 0.23, hold: 4.2 });
        for (let i = 0; i < 8; i++) {
          const pan = i % 2 ? 1 : -1;
          voice(i * 0.47, 1.1, 1500 + random() * 1900, 170, 0.42, 1.6, { rise: 0.5, pan, panTo: -pan });
        }
        break;
      case 'bridge':
        voice(0, 0.8, 270, 55, 1.6, 0.75, { rise: 0.17 });
        hit(0.13, 0.66, 145, 0.17);
        break;
      case 'plaza':
        for (const p of [-1, 1]) {
          voice(0, 3.5, 66 + p, 52, 0.16, 0, { rise: 0.08, pan: p });
          voice(0, 3.5, 185, 76, 0.7, 1, { rise: 0.15, pan: p });
        }
        break;
      case 'notice':
        voice(0, 0.45, 860, 1800, 0.1, 3, { rise: 0.16 });
        metal(0.16, 0.34, 1570, 0.012);
        break;
      case 'rings':
        for (let i = 0; i < 3; i++) {
          const f = 240 + i * 154;
          voice(0, 7, f, f * 0.68, 0.28, 4, { rise: 0.2, pan: i - 1, hold: 6.8 });
          for (let t = i * 0.13; t < 6.86; t += 0.54 + i * 0.19) metal(t, 0.14, f, 0.025);
        }
        break;
      case 'strike':
      case 'knock': {
        // The latch still speaks first. Its answer comes through the floor.
        const f = [385, 940, 235][step];
        hit(0, 0.19, f * 0.51, step === 1 ? 0.09 : 0.17);
        metal(0.008, step === 2 ? 0.52 : 0.18, f, 0.075, step === 2 ? 0.58 : 0.94);
        if (cue === 'knock') {
          // They come closer, so that the first one out of the quiet frightens nobody who has turned the volume up.
          bus.gain.value = [0.2, 0.45, 1][step];
          hit(0.016, 1.35, 145, 0.48);
          for (const p of [-1, 1]) {
            const echo = 0.075 + 0.024 * p;
            voice(echo, 0.42, f, f * 0.87, 0.044, 0, { pan: p });
            voice(echo, 1.9, 160, 53, 1.9, 0.55, { rise: 0.065, pan: p });
          }
          scatter(26, 0.83, f * 2, 0.13);
          metal(0.105, 1.24, f * 0.49, 0.06);
          metal(0.12, 1.08, f * 0.5, 0.047);
        }
        break;
      }
      case 'door':
        hit(0, 0.52, 188, 0.25);
        // The hall behind it is dark, but one hears that it is large.
        voice(1.2, 5, 95, 70, 0.2, 0.5, { rise: 1.4, hold: 3.4 });
        for (const p of [-1, 1]) {
          voice(0, 1.75, 78, 210 + 24 * p, 0.82, 0.65, { rise: 0.32, panTo: p, hold: 1.21 });
          voice(1.1, 1.3, 720, 4100, 0.25, 1, { rise: 0.28, panTo: p });
        }
        break;
      case 'turn':
        scatter(54, 0.26, 2140, 0.18);
        metal(0.21, 0.16, 458, 0.05);
        break;
      case 'step':
        hit(0, 0.53, 174, level * 0.27);
        scatter(32, 0.28, 480, level * 0.47);
        break;
      case 'loom':
        voice(0, 2, 77, 37, 0.28, 0, { rise: 1.985 });
        voice(0, 2, 84, 195, 1.6, 0.52, { rise: 1.985 });
        break;
      case 'expel':
        voice(0, 3.4, 120, 2650, 0.66, 0.8, { rise: 1.7, hold: 2.45 });
        for (let t = 0; t < 3.31; t += 0.007 + 0.32 * Math.exp(-1.25 * t)) {
          const x = t / 3.4;
          hit(t, 0.36 - x * 0.28, 164 + 2700 * x ** 4, 0.24 * (1 - x));
        }
        voice(2.6, 0.8, 980, 1180, 0.053, 0, { rise: 0.57, hold: 0.78, data: true });
        break;
      case 'shrink':
        for (const p of [-1, 1]) voice(0, 3, 1350, 3100, 0.2, 3, { rise: 0.02, hold: 0.26, pan: p, panTo: 0 });
        voice(0, 3, 980, 1180, 0.048, 0, { rise: 0.008, hold: 0.25, data: true });
        voice(0, 3, 1800, 1800, 0.023, 0, { rise: 0.05, hold: 0.81 });
        break;
      case 'hangup':
        hit(0, 0.056, 820, 0.06);
        break;
      case 'climb':
        for (const t of [0, 0.09, 0.34, 0.48]) metal(t, 0.12, 1200 + random() * 600, 0.019);
        break;
      case 'foot':
        hit(0, 0.078, [1030, 884, 974][step], 0.035);
        break;
      case 'salute':
        metal(0, 0.094, 2100, 0.012);
    }
  }
}

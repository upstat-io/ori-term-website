// The call as a landscape: flat it is a waterfall of sound, risen it is a city, and at the end of its street sits the guard.
import { GUARD } from './guard.glsl';
import { LOCK } from './lock.glsl';
import { HEAD } from './head.glsl';

export const CITY = `${HEAD}
uniform sampler2D call;
uniform vec3 eye;       // where the camera stands
uniform float pitch;    // 0: level, -1.57: straight down
uniform float zoom;
uniform float written;  // how many moments of the call are there yet
uniform float rise;     // 0: flat, 1: a city
uniform float haze;     // 1: far things sink into the night, 0: they stay clear
uniform float glow;     // the light in the sky behind him
uniform float chase;    // where the light runs that hunts us out, in moments
uniform vec2 look;
uniform float awake, lit;
uniform vec3 turned, caught;
uniform float door;

const float ROWS = 144., HALF = 32., TALL = 9.;
const vec3 SEAT = vec3(0., 44., 215.);
const float SIZE = 8.;

float energy(ivec2 c) {
  int row = 143 - c.y;
  if (c.x < -32 || c.x > 31 || row < 0 || float(row) >= written || row > 143) return 0.;
  return texelFetch(call, ivec2(c.x + 32, row), 0).r;
}

float height(ivec2 c) {
  if (c.x > -3 && c.x < 2) return 0.;
  float e = energy(c);
  return (e * TALL * (.55 + .45 * hash(vec2(c))) + .1) * rise;
}
${GUARD}
${LOCK}
float figure(vec3 ro, vec3 rd, float far, out float reach) {
  reach = 1e9;
  vec3 o = (ro - SEAT) / SIZE;
  vec3 m = o - vec3(0., -1.8, 0.);
  float b = dot(m, rd), c = dot(m, m) - 36.;
  float h = b * b - c;
  if (h < 0.) return 0.;
  float t = max(0., -b - sqrt(h)), end = min(-b + sqrt(h), far / SIZE);
  vec2 d = vec2(1., 0.);
  for (int i = 0; i < 64 && t < end; i++) {
    d = guard(o + rd * t);
    if (d.x < .004 + t * .0008) break;
    t += d.x * .9;
  }
  if (t >= end || d.x > .05) return 0.;
  reach = t * SIZE;
  vec3 p = o + rd * t;
  if (d.y > 1.5 && d.y < 2.5) return eyes(p, look, awake);
  vec2 e = vec2(.012, -.012);
  vec3 n = normalize(e.xyy * guard(p + e.xyy).x + e.yyx * guard(p + e.yyx).x + e.yxy * guard(p + e.yxy).x + e.xxx * guard(p + e.xxx).x);
  // One hard light from high on the left, and an edge of light all around, which cuts him out of the night.
  float key = max(0., dot(n, normalize(vec3(-.55, .75, -.6))));
  float rim = pow(1. - abs(dot(n, rd)), 3.);
  float light = .03 + .95 * key * key + .7 * rim * (.4 + .6 * max(0., n.y));
  if (d.y > 2.5) light = light * 1.5 + .12;
  if (d.y > .5 && d.y < 1.5) light *= .55 + .6 * step(.5, fract(p.z * 5. + p.x * 5.));
  light *= smoothstep(-7., -3.4, p.y);
  vec2 q = (p.xy - vec2(0., -4.));
  // The plate around the lock keeps back, so that the lock is what one looks at.
  light *= mix(1., .16, smoothstep(2.3, 1.1, length(q)));
  if (p.z < -.6 && length(q) < 1.12) light = lock(q, turned, caught, door);
  return light * lit;
}

void main() {
  vec2 uv = (gl_FragCoord.xy / size * 2. - 1.) * vec2(aspect, 1.);
  vec3 rd = normalize(vec3(uv, zoom));
  float s = sin(pitch), k = cos(pitch);
  rd = vec3(rd.x, rd.y * k + rd.z * s, rd.z * k - rd.y * s);
  vec3 ro = eye;
  float light = 0., t = 0.;
  float reach = 1e9;

  // From cell to cell along the ray. Each cell is one tower, so nothing is searched for and nothing is missed.
  if (ro.y > TALL && rd.y < 0.) t = (TALL - ro.y) / rd.y;
  else if (ro.y > TALL) t = 1e9;
  vec3 p = ro + rd * min(t, 1e4);
  ivec2 cell = ivec2(floor(p.xz));
  vec2 way = sign(rd.xz), per = 1. / max(abs(rd.xz), vec2(1e-5));
  vec2 next = t + (mix(p.xz - vec2(cell), vec2(cell) + 1. - p.xz, step(0., rd.xz))) * per;
  bool sideways = false;
  if (t < 1e8) for (int i = 0; i < 110; i++) {
    float h = height(cell);
    float out_ = min(next.x, next.y);
    float y = ro.y + rd.y * t;
    vec2 ground = ro.xz + rd.xz * t;
    float gone = exp(-t * .021 * rise * haze);
    if (y < h && t > 0.) {
      // A wall: rows of windows, brighter along its edges and toward the roof.
      reach = t;
      float along = sideways ? ground.y : ground.x;
      vec2 w = vec2(along * 4., y * 2.6);
      float on = step(.52, hash(floor(w) + vec2(cell) * 7.3)) * step(.25, fract(w.y)) * step(.2, fract(w.x));
      float side = fract(along);
      float line = step(.9, abs(side - .5) * 2.) + step(h - .16, y);
      // Close ones have crisp bright edges, far ones are hardly more than a shape before the light at the end.
      // The very nearest race by too fast to be followed. They are softer, or they would flicker.
      float close = exp(-t * .06);
      line *= mix(.45, 1., smoothstep(2., 11., t));
      light = (.03 + .5 * on * energy(cell) + (.35 + 1.3 * close) * line * (.3 + energy(cell))) * gone * (sideways ? 1. : .5);
      break;
    }
    float roof = rd.y < 0. ? (h - ro.y) / rd.y : 1e9;
    if (roof <= out_ && roof >= t - 1e-3) {
      reach = roof;
      vec2 g = ro.xz + rd.xz * roof;
      vec2 f = abs(fract(g) - .5);
      float e = energy(cell);
      light = e * mix(1., .8, rise) * mix(3.4, 1., haze) * step(max(f.x, f.y), mix(.5, .42, rise));
      // In the middle of the street runs the line itself, with what is said on it.
      if (abs(g.x) < 2. && g.y < ROWS + 58. && g.y > 143. - written) {
        light = .02 + .8 * smoothstep(.2, .06, abs(g.x)) * (.35 + .65 * step(.72, fract(g.y * .045 - time * 1.4)));
        light += .28 * step(.9, abs(fract(g.x * .5 + .5) - .5) * 2.) * step(.5, fract(g.y * .5)) * rise;
      }
      // The square has a bright edge, so that one sees where the city ends.
      if ((abs(g.x) < 32.5 && (abs(g.y - ROWS - 1.) < .5 || abs(g.y - ROWS - 58.) < .5)) || (g.y > ROWS && g.y < ROWS + 58. && abs(abs(g.x) - 32.) < .5)) light = max(light, .7);
      if (g.y > ROWS) light = max(light, .13 * rise * step(.93, max(fract(g.x * .25), fract(g.y * .25))));
      float newest = 143. - written;
      if (float(cell.y) < newest + 1.5 && float(cell.y) >= newest) light = max(light, (1. - rise) * (.25 + e));
      light += .75 * e * exp(-abs(g.y - chase) * .1);
      light *= mix(1., exp(-roof * .017 * haze), rise);
      break;
    }
    if (out_ > 230.) break;
    if (next.x < next.y) { cell.x += int(way.x); t = next.x; next.x += per.x; sideways = true; }
    else { cell.y += int(way.y); t = next.y; next.y += per.y; sideways = false; }
    if (rd.y >= 0. && ro.y + rd.y * t > TALL) break;
  }

  // Behind the last houses the sky is lit, most of all around his head, so that the street leads somewhere.
  if (glow > 0. && reach > 1e8) {
    vec3 his = normalize(SEAT - ro);
    float low = exp(-abs(rd.y) * 14.) * exp(-abs(rd.x) * 1.6);
    light = glow * (.4 * low + .34 * exp(-length(rd - his) * 5.));
  }

  // A bridge over the street, dark against everything.
  if (rise > .5) {
    vec3 lo = (vec3(-40., 3.4, 95.) - ro) / rd, hi = (vec3(40., 5.4, 98.) - ro) / rd;
    vec3 a = min(lo, hi), b = max(lo, hi);
    float in_ = max(a.x, max(a.y, a.z)), off = min(b.x, min(b.y, b.z));
    if (in_ < off && in_ > 0. && in_ < reach) {
      reach = in_;
      vec3 g = ro + rd * in_;
      light = (.03 + .5 * step(5.2, g.y) + .3 * step(.86, fract(g.x * .5))) * exp(-in_ * .02);
    }
  }
  if (lit > 0.) {
    float far;
    float his = figure(ro, rd, reach, far);
    if (far < reach) light = his;
  }
  float tone = smoothstep(.8, 1.4, light);
  color = vec4(clamp(light, 0., 1.), tone, 0., 1.);
}`;

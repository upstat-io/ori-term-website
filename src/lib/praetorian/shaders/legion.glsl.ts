// The hall behind the door. What looks like its floor are helmets, row behind row, and only the knocks show them.
import { GUARD } from './guard.glsl';
import { HEAD } from './head.glsl';

export const LEGION = `${HEAD}
uniform vec3 eye;
uniform float pitch, zoom;
uniform vec3 waves;    // how far each knock has run by now, below nothing: not yet knocked
uniform float seen;    // how much of them is seen without a knock
uniform float gaze;    // 0: they look away, 1: at us
uniform float march;   // steps taken, a fraction is a step that is being taken
uniform float lamp;    // the small light far in the hall that knocks
uniform float outline; // how much is seen of the one who stands behind them all
uniform float boss;    // 0: his eyes are shut, 1: they are open
uniform vec3 bossAt;
uniform vec2 look;

const vec2 GAP = vec2(2.2, 3.6);
const float LAMP = 46.;
${GUARD}
float step_(float row) {
  // Each row steps a little after the one before it, so that a step runs through them like a wave.
  float f = fract(march - row * .045);
  return sin(min(f * 3., 1.) * 3.14159);
}

vec2 soldier(vec3 p) {
  float x = abs(p.x);
  vec3 q = p - vec3(0., 1.55, 0.);
  float helmet = max(length(q * vec3(1., .92, .95)) - .4, -q.y - .3);
  float cheeks = length(max(abs(vec3(x - .2, p.y - 1.22, p.z + .16)) - vec3(.11, .24, .16), 0.)) - .03;
  float crest = max(abs(length(q.zy - vec2(.02, -.02)) - .5) - .1, max(x - .05, -q.y));
  vec3 s = vec3(max(x - .32, 0.), p.y - .82, p.z);
  float shoulders = length(s * vec3(1., 1.25, 1.)) - .29;
  float body = max(length(vec2(x * .8, p.z)) - .33, p.y - .9);
  float d = min(min(helmet, cheeks), min(shoulders, body));
  float slot = max(abs(q.y + .08) - .055, x - .27);
  return d < crest ? vec2(d, slot < 0. && p.z < -.2 ? 2. : 0.) : vec2(crest, 1.);
}

vec2 crowd(vec3 p) {
  vec2 c = floor(p.xz / GAP + .5);
  // Nobody stands in the way of the light.
  vec3 q = vec3(p.x - c.x * GAP.x, p.y, p.z - c.y * GAP.y);
  q.y -= .24 * step_(c.y);
  return soldier(q);
}

void main() {
  vec2 uv = (gl_FragCoord.xy / size * 2. - 1.) * vec2(aspect, 1.);
  vec3 rd = normalize(vec3(uv, zoom));
  float s = sin(pitch), k = cos(pitch);
  rd = vec3(rd.x, rd.y * k + rd.z * s, rd.z * k - rd.y * s);
  float light = 0.;
  float top = 2.35, t = 0.;
  if (eye.y > top) t = rd.y < 0. ? (top - eye.y) / rd.y : 1e9;
  bool hit = false;
  vec2 d = vec2(1., 0.);
  vec3 p = eye;
  for (int i = 0; i < 72 && t < 95.; i++) {
    p = eye + rd * t;
    if (p.y > top && rd.y > 0.) { t = 1e9; break; }
    d = crowd(p);
    d.x = min(d.x, p.y);
    if (d.x < .006 + t * .0012) { hit = true; break; }
    // No further than to the next one, who may stand closer than the one this cell knows of.
    t += min(d.x * .85, .62 + t * .012);
  }
  if (hit) {
    vec2 e = vec2(.02 + t * .0006, 0.);
    float here = crowd(p).x;
    vec3 n = normalize(vec3(crowd(p + e.xyy).x, crowd(p + e.yxy).x, crowd(p + e.yyx).x) - here + 1e-5);
    float from = length(p.xz - vec2(0., LAMP));
    float wave = 0.;
    for (int i = 0; i < 3; i++) if (waves[i] > 0.) {
      float past = waves[i] - from;
      wave += past > 0. ? exp(-past * .12) : exp(past * 1.6);
    }
    vec3 toLamp = normalize(vec3(0., 3., LAMP) - p);
    float back = max(0., dot(n, toLamp)), upper = max(0., n.y);
    float far = exp(-t * .02);
    light = (wave * (1.7 * back + 1.3 * upper + .12) + seen * (.4 * upper * upper + .22 * max(0., -n.x))) * far;
    // Once they look at us, a thin edge of light keeps their bodies apart from the dark.
    light += .3 * gaze * pow(1. - abs(dot(n, rd)), 3.) * far;
    // The crests catch the light, and flare as their row steps.
    if (d.y > .5 && d.y < 1.5) light = light * 1.35 + seen * far * (.12 + .5 * step_(floor(p.z / GAP.y + .5)));
    if (d.y > 1.5) light = gaze * (.35 + .65 * far);
    if (p.y < .03) light = wave * .1 * far;
  }
  if (outline > 0. && !hit) {
    float size_ = 13.;
    vec3 o = (eye - bossAt) / size_;
    float u = max(0., -dot(o, rd) - 5.5);
    vec2 g = vec2(1., 0.);
    for (int i = 0; i < 56 && u < 30.; i++) {
      g = guard(o + rd * u);
      if (g.x < .006) break;
      u += g.x * .9;
    }
    if (g.x < .03) {
      vec3 q = o + rd * u;
      if (g.y > 1.5 && g.y < 2.5) light = eyes(q, look, boss);
      else {
        vec2 e = vec2(.015, 0.);
        vec3 n = normalize(vec3(guard(q + e.xyy).x, guard(q + e.yxy).x, guard(q + e.yyx).x) - g.x + 1e-5);
        float rim = pow(1. - abs(dot(n, rd)), 2.5);
        light = (rim * .55 + .3 * pow(max(0., n.y), 2.) + .1 * max(0., -n.x)) * outline * smoothstep(-4.5, -1., q.y);
      }
    }
  }
  // The small light that knocks.
  vec3 toward = vec3(0., 2.6, LAMP) - eye;
  float off = length(cross(rd, toward));
  light = max(light, lamp * (smoothstep(.34, .2, off) + .3 * exp(-off * 1.6)));
  color = vec4(clamp(light, 0., 1.), smoothstep(.85, 1.3, light), 0., 1.);
}`;

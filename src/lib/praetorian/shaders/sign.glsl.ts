// The sign itself, seen from so near that the city is a pattern within one of its strokes, or from so far that it is a sign.
import { HEAD } from './head.glsl';

/** How wide the square is that the sign is drawn in, counted in moments of the call. */
export const SIGN_WIDTH = 1000;

export const SIGN = `${HEAD}
uniform sampler2D call, mask;
uniform vec2 middle;   // the point of the sign in the middle of the screen, from 0 to 1 across its square
uniform float across;  // half of what the screen shows from top to bottom, in moments of the call
uniform float full;    // 0: only its pattern, 1: solid
uniform float strength, spread, chase;
void main() {
  vec2 uv = (gl_FragCoord.xy / size * 2. - 1.) * vec2(aspect, 1.);
  vec2 from = uv * across;
  vec2 at = middle + from / ${SIGN_WIDTH}.;
  float inside = 0.;
  if (at.x > 0. && at.x < 1. && at.y > 0. && at.y < 1.) inside = texture(mask, vec2(at.x, 1. - at.y)).a;
  float near = smoothstep(.35, .65, inside);
  float edge = smoothstep(.0, .3, inside) * smoothstep(1., .7, inside);
  vec2 c = floor(from);
  float e = texelFetch(call, ivec2(int(mod(c.x + 32., 64.)), int(mod(71. - c.y, 144.))), 0).r;
  // Points finer than a sample would only flicker, so from afar the pattern becomes an even light.
  float run = exp(-abs(mod(from.y - chase, 90.) - 45.) * .12);
  float pattern = mix(e * 1.3, .28, smoothstep(1.6, 5., across * 2. / size.y)) * (1. + run);
  // At first there is only the one city, and the others beside it come out of the dark.
  if (abs(from.x) > 32. || abs(from.y) > 72.) pattern *= spread;
  float light = near * mix(pattern * strength, 1., full);
  light = max(light, edge * .9);
  color = vec4(clamp(light, 0., 1.), 0., 0., 1.);
}`;

/** Nothing but the dark opening, with a little light where the sign stands. */
export const HOLE = `${HEAD}
uniform vec2 middle;
uniform float pull;
void main() {
  vec2 d = (gl_FragCoord.xy / size - middle) * vec2(aspect, 1.) * 2.;
  float r = length(d);
  float arms = fract(atan(d.y, d.x) * .4774 + log(r + .001) * 1.1 - time * 1.3);
  color = vec4(pull * (.42 * smoothstep(.8, 1., arms) * exp(-r * 2.6)), 0., 0., 1.);
}`;

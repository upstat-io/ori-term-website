// The three steps every picture goes through, apart from the scene itself.

/** One triangle that is larger than the screen. */
export const WHOLE_SCREEN = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
}`;

/** For each cell: the letter that looks most like the six samples in it, unless the grid has put one there. */
export const MATCH = `#version 300 es
precision highp float;
uniform sampler2D light, cells;
uniform vec3 shapes[190];
uniform float rows;
out vec4 found;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  // Scenes count from the foot of the screen, letters from its head.
  vec4 put = texelFetch(cells, ivec2(at.x, int(rows) - 1 - at.y), 0);
  if (put.a > .5) { found = vec4(put.rgb, 1.); return; }
  ivec2 low = at * ivec2(2, 3);
  vec4 s[6];
  float most = 0., white = 0.;
  for (int i = 0; i < 6; i++) {
    s[i] = texelFetch(light, low + ivec2(i % 2, 2 - i / 2), 0);
    most = max(most, s[i].r);
    white = max(white, s[i].g);
  }
  // The faintest light ends in scattered letters, since an even limit would draw an edge where there is none.
  if (most < .02 + .05 * fract(sin(dot(vec2(at), vec2(12.9898, 78.233))) * 43758.5)) { found = vec4(0., 0., 0., 1.); return; }
  // Differences within a cell are made larger, so that edges come out as edges.
  vec3 a = vec3(s[0].r, s[1].r, s[2].r) / most, b = vec3(s[3].r, s[4].r, s[5].r) / most;
  float fill = .25 + .75 * most;
  a = a * a * fill;
  b = b * b * fill;
  float best = 1e9;
  int letter = 0;
  for (int i = 1; i < 95; i++) {
    vec3 p = shapes[i * 2] - a, q = shapes[i * 2 + 1] - b;
    // Each cell has its own taste, or an even plane would be filled with one letter.
    float far = dot(p, p) + dot(q, q) + .1 * fract(sin(float(i) * 12.9898 + float(at.x * 7 + at.y * 131) * 78.233) * 43758.5);
    if (far < best) { best = far; letter = i; }
  }
  // One bright sample does not light a whole letter, or thin edges would sparkle while they move.
  float mean = (s[0].r + s[1].r + s[2].r + s[3].r + s[4].r + s[5].r) / 6.;
  found = vec4(float(letter) / 255., mix(mean, most, .72), white, 1.);
}`;

/** The letters themselves, and a faint light behind bright ones. */
export const PAINT = `#version 300 es
precision highp float;
uniform sampler2D light, found, sheet;
uniform vec2 cell, grid;
uniform float height, letters;
out vec4 color;
const vec3 GROUND = vec3(.039), GREEN = vec3(0., 1., .255), WHITE = vec3(.933);
void main() {
  // Cells begin at the upper left corner, where the letters of the page begin too.
  vec2 p = vec2(gl_FragCoord.x, height - gl_FragCoord.y);
  ivec2 at = ivec2(p / cell), inside = ivec2(p) - at * ivec2(cell);
  vec4 f = texelFetch(found, ivec2(at.x, int(grid.y) - 1 - at.y), 0);
  float ink = texelFetch(sheet, ivec2(int(f.r * 255. + .5) * int(cell.x) + inside.x, inside.y), 0).a;
  vec2 uv = vec2(p.x, 0.) / (cell * grid);
  uv.y = 1. - p.y / (cell.y * grid.y);
  // Four looks are enough, as each already blends four samples. This step alone runs for every pixel of the screen.
  vec2 off = 1.3 / grid;
  float glow = .25 * (texture(light, uv + off).r + texture(light, uv - off).r
    + texture(light, uv + vec2(off.x, -off.y)).r + texture(light, uv + vec2(-off.x, off.y)).r);
  vec3 tone = mix(GREEN, WHITE, f.b) * (.1 + .9 * pow(f.g, .7));
  color = vec4(mix(GROUND + GREEN * glow * glow * .16, tone, ink), 1.);
}`;

/** What every scene begins with. It answers with light in red, and with how white it is in green. */
export const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size;
uniform float aspect, time;
out vec4 color;
float hash(vec2 p) {
  p = fract(p * vec2(.1031, .1130));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 17.);
}
`;

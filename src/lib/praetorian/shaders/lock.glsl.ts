/**
 * The lock: three rings with teeth, each with one bright piece. A ring that is caught gives its piece away, and
 * the three pieces together are the sign. Where the sign stands, the door opens.
 */
export const LOCK = `
float bar(vec2 p, vec2 a, vec2 b) {
  vec2 q = p - a, d = b - a;
  return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.));
}

float ringLight(vec2 p, float radius, float angle, float teeth, float got) {
  float r = length(p), a = atan(p.y, p.x) - angle;
  float band = step(abs(r - radius), .055);
  float tooth = step(.4, fract(a * teeth / 6.28318));
  return band * tooth * mix(.42, .16, got);
}

/** A piece on its way from its ring to its place in the sign. */
float piece(vec2 p, float radius, float angle, float got, vec2 a, vec2 b) {
  vec2 out_ = vec2(cos(angle), sin(angle)), along = vec2(-out_.y, out_.x) * .17;
  vec2 from = out_ * radius;
  return bar(p, mix(from - along, a, got), mix(from + along, b, got));
}

float lock(vec2 p, vec3 angle, vec3 got, float door) {
  float light = 0.;
  light = max(light, ringLight(p, .98, angle.x, 28., got.x));
  light = max(light, ringLight(p, .74, angle.y, 20., got.z));
  light = max(light, ringLight(p, .5, angle.z, 12., got.y));
  float left = piece(p, .98, angle.x, got.x, vec2(-.2, .25), vec2(-.27, -.4));
  float right = piece(p, .5, angle.z, got.y, vec2(.2, .25), vec2(.27, -.4));
  float beam = piece(p, .74, angle.y, got.z, vec2(-.42, .3), vec2(.42, .3));
  float sign_ = min(min(left, right), beam);
  // Nothing dim touches a bright piece, so that it stands out from the teeth around it.
  light *= smoothstep(.1, .16, sign_);
  light = max(light, 1.25 * smoothstep(.075, .05, sign_));
  // The strokes draw apart until there is a door in the shape of the sign, with sharp corners. Behind it is nothing.
  if (door > 0.) {
    float open = .11 * smoothstep(0., .4, door);
    float legs = max(abs(abs(p.x) - .2 - (.25 - p.y) * .108), max(-.4 - p.y, p.y - .3));
    float edge = min(legs, max(abs(p.x) - .42, abs(p.y - .3))) - open;
    light = edge < 0. ? 0. : max(light * (1. - smoothstep(0., .4, door)), smoothstep(.06, .0, edge));
  }
  return light;
}
`;

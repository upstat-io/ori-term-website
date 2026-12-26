export const GUARD = `
// A fold keeps distances intact, so one tuft can fill the whole fan.
vec2 guardFold(vec2 p, vec2 axis) {
  return vec2(abs(p.x * axis.y - p.y * axis.x), dot(p, axis));
}

// Each plate slopes out over the one below. The bevel leaves a stripe of
// light between them even when seen from well below the shoulders.
float guardShoulder(float x, float y, float z) {
  float slope = .95 * y + .31 * x;
  float edge = max(abs(x) - .98, .75 * x + .66 * y - .58);
  float face = max(.98 * z + .16 * x - 1.15, .71 * z + .70 * x - 1.19);
  float lip = max(.8 * z + .6 * slope - .96, .79 * z - .6 * slope - 1.01);
  return max(max(edge, face), max(abs(slope) - .25, lip));
}

vec2 guard(vec3 p) {
  float x = abs(p.x), y = p.y, z = p.z;
  float depth = abs(z);
  float head = max(x - 1.80, abs(y - .48) - 2.17);
  float body = max(x - 3.40, abs(y + 4.35) - 3.25);
  float bound = max(min(head, body), depth - 1.40);
  if (bound > .45) return vec2(bound, 0.);

  // Even a part we skip can limit the length of the next step.
  vec2 hit = vec2(head, 0.);
  if (head <= .45) {
    vec2 fan = vec2(x, y - .15);
    float side = .707 * (fan.x - fan.y);
    float radius = length(fan);
    float comb = max(max(side, depth - .34), abs(radius - 1.16) - .14);
    hit = vec2(comb, 3.);

    vec2 tuft = guardFold(fan, vec2(.38268, .92387));
    tuft = guardFold(tuft, vec2(.19509, .98078));
    tuft = guardFold(tuft, vec2(.09801, .99518));
    // Leave black between the tips but let the roots meet inside the band.
    float plume = max(max(side, 1.23 - radius), .88 * (tuft.y - 2.47) + .46 * tuft.x);
    plume = max(plume, max(.8 * tuft.x + .6 * depth - .195, .99 * tuft.x - .065 * tuft.y - .045));
    if (plume < hit.x) hit = vec2(plume, 1.);

    // The same facets carry from the crown down the sides of the opening.
    float ring = max(max(x, depth), max(.866 * x + .5 * depth, .5 * x + .866 * depth));
    float rake = .97 * y - .24 * x;
    float dome = max(ring - 1.01, max(.8 * ring + .6 * y - 1.07, .37 * ring + .92 * y - 1.18));
    dome = max(dome, max(-1.16 - y, min(.03 - rake, min(.88 - x, -.12 - z))));
    if (dome < hit.x) hit = vec2(dome, 0.);

    float dark = max(max(ring - .98, -z - .82), abs(y + .57) - .93);
    if (dark < hit.x) hit = vec2(dark, 2.);

    float brim = max(max(x - 1.11, z - .14), abs(rake - .05) - .14);
    brim = max(brim, max(.4 * x - .91 * z - 1.23, .85 * x - .52 * z - 1.22));
    brim = max(brim, .6 * rake - .8 * z - 1.10);
    if (brim < hit.x) hit = vec2(brim, 3.);

    float nose = max(.99 * x + .12 * z + .04, .56 * x - .13 * y - .81 * z - 1.12);
    nose = max(nose, max(z + .68, max(y - .09, .72 * x - .69 * y - .82)));
    if (nose < hit.x) hit = vec2(nose, 3.);

    float jaw = max(.98 * x - .19 * y - 1.14, .40 * x - .91 * y - 1.52);
    float cheek = max(max(jaw, rake + .64), .16 * y - .95 * x - .24 * z + .13);
    float face = .34 * x - .12 * y - .93 * z - 1.14;
    cheek = max(cheek, max(face, .85 * x - .52 * z - 1.15));
    cheek = max(cheek, .75 * (face + rake + .64) + .08);
    cheek = max(cheek, max(z - .22, x - 1.04));
    if (cheek < hit.x) hit = vec2(cheek, 0.);
  }

  if (body <= .45) {
    float neck = max(max(x - .76, depth - .66), abs(y + 1.95) - .85);
    if (neck < hit.x) hit = vec2(neck, 2.);

    float collar = .91 * (y + 2.51) - .41 * min(x, 1.10);
    // Leave a flat seat for the lock, then curve away from the light below it.
    float chest = max(max(collar, x - 2.24), length(vec2(z, min(y + 6.70, 0.))) - .90);
    chest = max(chest, max(.55 * x + .83 * depth - 1.46, .97 * x - .24 * y - 3.16));
    if (chest < hit.x) hit = vec2(chest, 0.);
    float rim = max(max(abs(collar) - .14, x - 1.72), .99 * depth + .10 * x - 1.09);
    if (rim < hit.x) hit = vec2(rim, 3.);

    float across = .88 * x;
    float shoulder = guardShoulder(across - 1.78, y + 1.97, depth);
    shoulder = min(shoulder, guardShoulder(across - 1.92, y + 2.36, depth));
    shoulder = min(shoulder, guardShoulder(across - 2.01, y + 2.75, depth));
    if (shoulder < hit.x) hit = vec2(shoulder, 0.);
  } else {
    hit.x = min(hit.x, body);
  }
  return hit;
}

float eyes(vec3 p, vec2 look, float awake) {
  // The pupils travel together along the brow. The outer corners stay high
  // as the lids pinch shut for a moment on the way to fully awake.
  float x = abs(p.x);
  float u = x - .49 - sign(p.x) * .15 * look.x;
  float v = p.y + .37 - .25 * x - .095 * look.y;
  float pinch = 1. - smoothstep(0., .22, abs(awake - .6));
  float height = smoothstep(0., .42, awake) * (1. - .57 * pinch);
  float lid = abs(v - .07 * u) - height * (.082 + .12 * u - .95 * u * u);
  float edge = max(lid, abs(u) - .19);
  return smoothstep(0., .12, awake) * (1. - smoothstep(-.012, .012, edge));
}
`;

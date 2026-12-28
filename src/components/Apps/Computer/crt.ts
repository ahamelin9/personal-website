// The picture tube's glass: the small desktop's picture as a late-90s screen
// showed it. The glass bulges, the picture glows a little and is made of fine
// lines close up, its corners fall off, a window across the room is reflected
// in it, and it collapses to a dot when it goes off. Only machine.ts imports
// this (it touches three).
import { Color, PlaneGeometry, ShaderMaterial, Vector2, type IUniform, type Texture } from 'three';
import { SCENE_COLOURS } from './palette';

/** The picture on the glass, 4:3, in key widths, and the height of its middle on the front */
export const PICTURE = { w: 14.6, h: 10.95, y: 12 };

/** How far the glass falls back from its middle, at a point on it */
export const sag = (x: number, y: number) => 0.3 * (x / 7.3) ** 2 + 0.18 * (y / 5.5) ** 2;

export const glassGeometry = (w: number, h: number) => {
  const plane = new PlaneGeometry(w, h, 32, 24), at = plane.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, -sag(at.getX(i), at.getY(i)));
  plane.computeVertexNormals();
  return plane;
};

/** GLSL: the picture blurred, `spread` halvings below one dot of the 320 */
const BLUR = /* glsl */ `
vec3 blurred(vec2 at, float spread) {
  return textureLod(picture, at, log2(float(textureSize(picture, 0).x) / 320.0) + spread).rgb;
}`;

const vertexShader = /* glsl */ `
varying vec2 vSpot;
varying vec3 vToEye;
varying mat3 vTurn;
void main() {
  vSpot = position.xy;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vToEye = cameraPosition - world.xyz;
  vTurn = mat3(modelMatrix);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D picture;
uniform vec2 size;
uniform float power, seated, glare;
uniform vec3 daylight, unlit;
varying vec2 vSpot;
varying vec3 vToEye;
varying mat3 vTurn;
${BLUR}
float box(vec2 p, vec2 half_, float round_) {
  vec2 q = abs(p) - half_ + round_;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_;
}
void main() {
  vec2 p = vSpot / (size * 0.5);
  // Going off: down to a bright line, then in to a dot
  vec2 open = vec2(mix(0.004, 1.0, smoothstep(0.0, 0.5, power)), mix(0.008, 1.0, smoothstep(0.4, 1.0, power)));
  vec2 uv = p / open * 0.5 + 0.5;
  float edge = box(vSpot, size * 0.5 * open, 0.22 * min(open.x, open.y));
  float lit = (1.0 - smoothstep(-0.03, 0.03, edge)) * step(0.001, power);

  // Sitting at it the dots are kept square and sharp
  vec3 c = mix(texture2D(picture, uv).rgb, textureLod(picture, uv, 0.0).rgb, seated);
  // Light spreads in the glass, so what is next to something bright glows
  vec2 on = clamp(uv, 0.02, 0.98);
  vec3 halo = blurred(on, 2.5) * 0.45 + blurred(on, 4.0) * 0.35 + blurred(on, 5.5) * 0.2;
  c = 1.0 - (1.0 - c) * (1.0 - halo * 0.13);
  // The lines it is drawn in, and the red, green and blue in each dot: only where they are
  // several pixels big, or they would beat against the window's own pixels
  float rows = uv.y * 240.0, columns = uv.x * 320.0;
  float lines = smoothstep(0.36, 0.2, fwidth(rows)), grille = smoothstep(0.3, 0.16, fwidth(columns));
  c *= 1.0 - lines * 0.24 * (0.5 + 0.5 * cos(6.28318 * rows));
  c *= 1.0 + grille * 0.09 * cos(6.28318 * (columns + vec3(0.0, 0.333, 0.667)));
  c *= 1.14 - mix(0.42, 0.24, seated) * smoothstep(0.25, 1.9, dot(p, p));
  c = mix(vec3(1.0), c, smoothstep(0.55, 1.0, power));

  // Unlit glass is dark, and a lit picture leaks a little into the black round it
  vec3 dark = unlit + blurred(on, 5.0) * 0.12 * exp(-max(edge, 0.0) * 4.0) * power;
  vec3 colour = mix(dark, c, lit);

  // The room in the glass. It is rounder than it is modelled, as tubes were
  vec3 facing = normalize(vTurn * normalize(vec3(vSpot.x * 0.05, vSpot.y * 0.055, 1.0)));
  vec3 eye = normalize(vToEye);
  float toward = max(dot(facing, eye), 0.0);
  vec3 seen = reflect(-eye, facing);
  // A window of four panes, up behind the visitor's left shoulder. Yes, on that kind of computer: it's a joke
  vec3 ahead = normalize(vec3(-0.16, 0.8, 0.72)), across = normalize(cross(vec3(0.0, 1.0, 0.0), ahead)), up = cross(ahead, across);
  float depth = dot(seen, ahead);
  vec2 w = vec2(dot(seen, across), dot(seen, up)) / max(depth, 0.01);
  vec2 pane = abs(w) - 0.092;
  float panes = 1.0 - smoothstep(-0.012, 0.014, box(pane, vec2(0.083), 0.004));
  // Gone when you sit down: you are in its way
  panes *= step(0.0, depth) * (0.4 + 2.4 * clamp(w.y + 0.2, 0.0, 0.4)) * (1.0 - seated);
  float ceiling = smoothstep(-0.1, 0.9, seen.y) * 0.1;
  float rim = pow(1.0 - toward, 4.0) * 0.4;
  colour += daylight * (panes * 0.24 + ceiling + rim) * glare;

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;

/** What the glass and the front round it are told; `power` runs from 0 (off) to 1 */
export interface TubeUniforms {
  [name: string]: IUniform;
  picture: IUniform<Texture>;
  size: IUniform<Vector2>;
  power: IUniform<number>;
  seated: IUniform<number>;
  glare: IUniform<number>;
}
export const tubeUniforms = (picture: Texture): TubeUniforms => ({
  picture: { value: picture },
  size: { value: new Vector2(PICTURE.w, PICTURE.h) },
  power: { value: 1 },
  seated: { value: 0 },
  glare: { value: 1 },
  daylight: { value: new Color(SCENE_COLOURS.lamp) },
  unlit: { value: new Color(SCENE_COLOURS.glass) }
});

export const glassMaterial = (uniforms: TubeUniforms) => new ShaderMaterial({ uniforms, vertexShader, fragmentShader, toneMapped: false });

/** For the plastic round the glass: GLSL that adds the picture's own light to it, and shades the hole it sits in */
export const SPILL = {
  head: /* glsl */ `
uniform sampler2D picture;
uniform vec2 size;
uniform float power;
varying vec3 vPlace;
${BLUR}`,
  light: /* glsl */ `
vec2 fromMiddle = vPlace.xy - vec2(0.0, ${PICTURE.y.toFixed(2)});
float gap = length(max(abs(fromMiddle) - size * 0.5, 0.0));
float deep = smoothstep(0.42, -0.6, vPlace.z);
vec3 spill = blurred(clamp(fromMiddle / size + 0.5, 0.06, 0.94), 5.0);
totalEmissiveRadiance += spill * power * (0.06 * exp(-gap * 0.9) + 0.5 * deep * step(gap, 1.2));
diffuseColor.rgb *= 1.0 - 0.75 * deep * step(gap, 1.2);`
};

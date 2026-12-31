// What the country outside the windows is modelled in: coloured shapes joined
// into one mesh with one material, so the whole of it is a single draw. The
// material does its own light (a sun, the sky, the moon, lit windows, haze
// with distance, snow on whatever faces up), so the lamps in the room never
// reach it, and it shows only through the windows. Touches three.
import {
  BackSide, BufferAttribute, BufferGeometry, Color, Euler, IcosahedronGeometry, Matrix4, Mesh, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type Object3D
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lampsAt, type Sky } from './hours';
import { GOLDEN, OUTSIDE, type SEASON_COLOURS } from './palette';
import type { Place, Turn } from './shapes';

export type Ink = string | ((x: number, y: number, z: number, up: number) => Color);
interface Touch {
  turn?: Turn;
  size?: number | Place;
  /** How much darker its foot is than its top, 0 to 1 */
  dark?: number;
  /** Lights up at night: 1 is a warm window, less is a bulb in its own colour */
  glow?: number;
  /** Snow never lies on it */
  bare?: boolean;
}
export interface Clay {
  /** Takes the geometry over. A colour that is worked out is asked for at each point where that ends up */
  put: (geometry: BufferGeometry, ink: Ink, at: Place, touch?: Touch) => void;
  /** Everything put so far, as one shape */
  fire: () => BufferGeometry;
}

export const createClay = (): Clay => {
  const parts: BufferGeometry[] = [];
  let points = 0, corners = 0;
  return {
    put: (geometry, ink, at, { turn = [0, 0, 0], size = 1, dark = 0, glow = 0, bare = false } = {}) => {
      const scale = typeof size === 'number' ? new Vector3(size, size, size) : new Vector3(...size);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!, local = geometry.attributes.position, count = local.count;
      const shade = Float32Array.from({ length: count }, (_, i) => 1 - dark * (1 - (local.getY(i) - min.y) / Math.max(1e-6, max.y - min.y)));
      geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), scale));
      const p = geometry.attributes.position, n = geometry.attributes.normal, inks = new Float32Array(count * 3), extra = new Float32Array(count * 3);
      const plain = typeof ink === 'string' ? new Color(ink) : undefined;
      for (let i = 0; i < count; i++) {
        (plain ?? (ink as Exclude<Ink, string>)(p.getX(i), p.getY(i), p.getZ(i), n.getY(i))).toArray(inks, i * 3);
        extra.set([shade[i], glow, +bare], i * 3);
      }
      geometry.setAttribute('ink', new BufferAttribute(inks, 3));
      geometry.setAttribute('extra', new BufferAttribute(extra, 3));
      parts.push(geometry);
      points += count;
      corners += geometry.index?.count ?? count;
    },
    fire: () => {
      const whole = new BufferGeometry(), index = new Uint32Array(corners);
      for (const name of ['position', 'normal', 'ink', 'extra']) {
        const all = new Float32Array(points * 3);
        let at = 0;
        for (const part of parts) {
          all.set(part.attributes[name].array, at);
          at += part.attributes[name].array.length;
        }
        whole.setAttribute(name, new BufferAttribute(all, 3));
      }
      let from = 0, at = 0;
      for (const part of parts) {
        const long = part.index?.count ?? part.attributes.position.count;
        for (let i = 0; i < long; i++) index[at++] = from + (part.index ? part.index.getX(i) : i);
        from += part.attributes.position.count;
        part.dispose();
      }
      whole.setIndex(new BufferAttribute(index, 1));
      parts.length = points = corners = 0;
      return whole;
    }
  };
};

/** Balls by how finely they are made, their faces sharing corners, which is a sixth of the points to keep */
const balls = new Map<number, BufferGeometry>();
const ball = (detail: number) => {
  let made = balls.get(detail);
  if (!made) {
    const apart = new IcosahedronGeometry(1, detail);
    // Clay has no use for where a picture would go, and that differs along a seam
    apart.deleteAttribute('uv');
    balls.set(detail, (made = mergeVertices(apart)));
    apart.dispose();
  }
  return made.clone();
};

/** A ball a little out of true, like a clump of leaves or a boulder */
export const lump = (r: number, detail: number, rough = 0.12, seed = 1) => {
  const g = ball(detail).scale(r, r, r), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
    const out = 1 + rough * (Math.sin(x * 5 + seed) * Math.sin(y * 6 + seed * 2.3) + 0.6 * Math.sin(z * 9 + seed * 1.7 + x * 4));
    p.setXYZ(i, x * r * out, y * r * out, z * r * out);
  }
  return g;
};

/** Where a window's hole is: its middle, half its size, and which way it faces into the room */
export interface Opening { middle: Vector3; half: [number, number]; yaw: number }

/** What everything out there shares */
export const createWeather = (openings: Opening[]) => {
  const up = new Vector3(0, 1, 0), turned = (x: number, z: number, yaw: number) => new Vector3(x, 0, z).applyAxisAngle(up, yaw);
  const colour = () => ({ value: new Color() });
  return {
    /** hours.ts: how dark it is, how low the sun is, whether that is it coming up, and what is lit then */
    dusk: { value: 0 }, gold: { value: 0 }, rise: { value: 0 }, lamps: { value: 0 },
    goldLow: colour(), goldMid: colour(), goldHigh: colour(), goldHaze: colour(), goldSun: colour(), goldShade: colour(), time: { value: 0 }, snow: { value: 0 }, haze: colour(), high: colour(), low: colour(), lines: { value: 600 },
    middle: { value: openings.map(o => o.middle) }, inward: { value: openings.map(o => turned(0, 1, o.yaw)) },
    across: { value: openings.map(o => turned(1, 0, o.yaw).divideScalar(o.half[0])) }, tall: { value: openings[0].half[1] }
  };
};
export type Weather = ReturnType<typeof createWeather>;

const LOW = Object.fromEntries((['sunset', 'sunrise'] as const).map(when => [when, Object.fromEntries(Object.entries(GOLDEN[when]).map(([part, ink]) => [part, new Color(ink)]))])) as Record<keyof typeof GOLDEN, Record<keyof typeof GOLDEN.sunset, Color>>;
export const setSky = (weather: Weather, sky: Sky) => {
  weather.dusk.value = sky.dusk;
  weather.gold.value = sky.gold;
  weather.rise.value = sky.rise;
  weather.lamps.value = lampsAt(sky);
  for (const [name, part] of [['goldLow', 'low'], ['goldMid', 'mid'], ['goldHigh', 'high'], ['goldHaze', 'haze'], ['goldSun', 'sun'], ['goldShade', 'shade']] as const) weather[name].value.lerpColors(LOW.sunset[part], LOW.sunrise[part], sky.rise);
};

/** Throws away what isn't seen through a window: where the line from the eye crosses its wall, on the way out of the room */
export const THROUGH = /* glsl */ `
uniform vec3 middle[2], inward[2], across[2];
uniform float tall, come;
void onlyThroughWindows(vec3 world) {
  bool seen = false;
  for (int i = 0; i < 2; i++) {
    vec3 way = world - cameraPosition;
    float inside = dot(cameraPosition - middle[i], inward[i]), t = -inside / dot(way, inward[i]);
    vec3 at = cameraPosition + way * t - middle[i];
    if (inside > 0.0 && t > 0.0 && t < 1.0 && abs(dot(at, across[i])) < 1.0 && abs(at.y) < tall) seen = true;
  }
  if (!seen) discard;
  // One season melts into the next: what comes takes just the dots that what goes has left
  float dot1 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (come >= 0.0 ? dot1 > come : dot1 < -come) discard;
}`;
const NOISE = /* glsl */ `
float speck(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

/** Towards the sun, which comes over the roof so that what faces the windows is lit, from one side */
export const SUN = new Vector3(-0.42, 0.62, 0.52).normalize();
const paints = () => ({
  sun: { value: SUN }, sunInk: { value: new Color(OUTSIDE.sun) }, shadeInk: { value: new Color(OUTSIDE.shade) }, bounce: { value: new Color(OUTSIDE.bounce) },
  moonInk: { value: new Color(OUTSIDE.moon) }, nightInk: { value: new Color(OUTSIDE.nightSky) }, litInk: { value: new Color(OUTSIDE.lit) }, snowInk: { value: new Color(OUTSIDE.snow) },
  nightHaze: { value: new Color(OUTSIDE.nightHaze) }
});

/** `come`: how much of it is there, 0 to 1; or, going, 0 (still there) down to -1 (gone) */
export const clayMaterial = (weather: Weather, come: { value: number }) => new ShaderMaterial({
  uniforms: { ...weather, ...paints(), come },
  vertexShader: /* glsl */ `
attribute vec3 ink, extra;
varying vec3 vInk, vExtra, vWorld, vNormal2;
void main() {
  vInk = ink;
  vExtra = extra;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal2 = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}`,
  fragmentShader: /* glsl */ `
uniform vec3 sun, sunInk, shadeInk, bounce, moonInk, nightInk, litInk, snowInk, haze, nightHaze, goldSun, goldShade, goldHaze;
uniform float dusk, gold, rise, lamps, snow, time;
varying vec3 vInk, vExtra, vWorld, vNormal2;
${THROUGH}
${NOISE}
void main() {
  onlyThroughWindows(vWorld);
  vec3 n = normalize(vNormal2);
  float away = distance(vWorld, cameraPosition), close = 1.0 - smoothstep(150.0, 520.0, away);
  // Leaves, grass and bark are never one flat colour
  float grainy = noise(vWorld * 0.55) * 0.6 + noise(vWorld * 1.7) * 0.4;
  vec3 ink = vInk * (1.0 + (grainy - 0.5) * 0.34 * close * (1.0 - vExtra.y));
  float lying = snow * (1.0 - vExtra.z) * smoothstep(0.28, 0.5, n.y + (grainy - 0.5) * 0.35);
  ink = mix(ink, snowInk, lying);
  float facing = dot(n, sun), sunny = smoothstep(-0.12, 1.0, facing) * vExtra.x;
  vec3 sky = mix(bounce, shadeInk, n.y * 0.5 + 0.5) * mix(0.55, 1.0, vExtra.x);
  vec3 day = ink * (sunInk * sunny * 1.15 + sky * 0.62);
  float rim = pow(1.0 - max(0.0, dot(n, normalize(cameraPosition - vWorld))), 3.0);
  day += shadeInk * rim * 0.1;
  vec3 dark = ink * (moonInk * sunny * 0.62 + nightInk * 1.25 * mix(0.6, 1.0, vExtra.x));
  // The low sun is behind all of it, so it catches the edges
  vec3 golden = ink * (goldSun * sunny * 0.95 + goldShade * mix(0.42, 0.72, vExtra.x)) + goldSun * rim * 0.34;
  vec3 c = mix(mix(day, dark, dusk), golden, gold);
  // A window is lit warm; a coloured bulb (under 1) shines in its own colour, a little by day too, and twinkles
  float bulb = step(0.01, vExtra.y) * step(vExtra.y, 0.9), twinkle = 0.8 + 0.2 * sin(time * 2.2 + floor(dot(vInk, vec3(31.0, 57.0, 83.0))));
  c = mix(c, litInk * (0.55 + 0.75 * vInk) * 1.25, vExtra.y * lamps * (1.0 - bulb));
  c = mix(c, (vInk * 1.9 + 0.12) * twinkle, bulb * mix(0.45, 1.0, lamps));
  // Further is paler
  float far = 1.0 - exp(-max(0.0, away - 160.0) / 900.0);
  // …and early in the day a mist lies in the low places
  far = max(far, gold * rise * 0.85 * smoothstep(70.0, 330.0, away) * exp(-max(0.0, vWorld.y + 24.0) / 34.0));
  c = mix(c, mix(mix(haze, nightHaze, dusk), goldHaze, gold), far * (1.0 - vExtra.y * 0.6));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
});

/** Where the low sun shows: over the hills, in the window behind the desk */
const LOW_SUN = new Vector3(0.36, 0.115, -0.83).normalize();

/** The sky: paler towards the ground, with a moon and stars when it is dark, and the sun itself while it is low */
export const buildSky = (parent: Object3D, weather: Weather, colours: { high: string; low: string }, come: { value: number }) => {
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: {
      ...weather, come, high: { value: new Color(colours.high) }, low: { value: new Color(colours.low) }, nightHigh: { value: new Color(OUTSIDE.nightHigh) },
      nightLow: { value: new Color(OUTSIDE.nightLow) }, moonInk: { value: new Color(OUTSIDE.sun) }, moonAt: { value: new Vector3(0.505, 0.235, -0.83).normalize() }, sunAt: { value: LOW_SUN }
    },
    vertexShader: /* glsl */ `
varying vec3 vWorld;
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform vec3 high, low, nightHigh, nightLow, moonInk, moonAt, sunAt, goldLow, goldMid, goldHigh, goldSun;
uniform float dusk, gold, rise;
varying vec3 vWorld;
${THROUGH}
${NOISE}
void main() {
  onlyThroughWindows(vWorld);
  vec3 way = normalize(vWorld);
  float up = clamp(way.y / 0.42, 0.0, 1.0);
  vec3 c = mix(low, high, pow(up, 0.75)), dark = mix(nightLow, nightHigh, pow(up, 0.6));
  vec3 stars = vec3(0.0);
  // The last of the day has the first few stars
  if (dusk > 0.0 || gold > rise) {
    vec3 cell = floor(way * 95.0), at = fract(way * 95.0) - 0.5, off = vec3(speck(cell), speck(cell + 7.0), speck(cell + 13.0)) - 0.5;
    float bright = speck(cell + 29.0);
    stars = moonInk * step(0.84, bright) * smoothstep(0.17 + 0.14 * fract(bright * 91.0), 0.0, length(at - off * 0.6)) * smoothstep(0.02, 0.2, way.y);
    dark += stars;
    float moon = distance(way, moonAt);
    dark += moonInk * 0.28 * exp(-moon * 13.0);
    dark = mix(dark, moonInk * (0.86 + 0.16 * noise(way * 60.0)), smoothstep(0.047, 0.044, moon));
  }
  c = mix(c, dark, dusk);
  if (gold > 0.0) {
    vec3 golden = mix(mix(goldLow, goldMid, smoothstep(0.0, 0.42, up)), goldHigh, smoothstep(0.3, 1.0, up));
    golden += stars * 0.8 * (1.0 - rise) * smoothstep(0.55, 0.95, up);
    float near = distance(way, sunAt);
    golden += goldSun * (0.34 * exp(-near * 7.0) + 0.3 * exp(-near * 26.0));
    golden = mix(golden, vec3(1.0, 0.93, 0.76) * 1.25, smoothstep(0.062, 0.057, near));
    c = mix(c, golden, gold);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
  });
  const ball = new SphereGeometry(1050, 32, 24), mesh = new Mesh(ball, material);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return () => {
    ball.dispose();
    material.dispose();
  };
};

export type SeasonInks = Record<keyof typeof SEASON_COLOURS.spring, string>;

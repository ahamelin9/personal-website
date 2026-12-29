// What the computer's plastic reflects: a pale studio with big soft lamps,
// never seen itself, turned once into a picture. And the lights in the scene:
// the day's, and at night the moon's, the desk lamp's and the screen's own.
// Only scene.ts imports this (it touches three).
import {
  BackSide, BoxGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PMREMGenerator, PointLight,
  Scene, SpotLight, Vector3, type WebGLRenderer
} from 'three';
import { ROOM_COLOURS, SCENE_COLOURS } from './palette';

/** Soft lamps: where each is, its size, and how many times brighter than white */
const PANELS: { at: [number, number, number]; size: [number, number, number]; bright: number }[] = [
  // Overhead, the long one that runs down the shell
  { at: [-1, 9.6, -1], size: [5, 0.2, 9], bright: 7 },
  // The window behind the visitor's left shoulder, and a tall soft one on the right
  { at: [-7, 4, 8], size: [4.5, 5, 0.2], bright: 5 },
  { at: [9.7, 2.5, 3], size: [0.2, 7, 2.4], bright: 4 },
  // Behind, so its back has edges
  { at: [-6, 5, -9.6], size: [3, 6, 0.2], bright: 5 },
  { at: [7, 6, -9.6], size: [5, 1.6, 0.2], bright: 5 }
];

/** How strong each light is by day and by night */
const DAY = { shine: 0.5, sky: 0.4, key: 1.95, fill: 0.8 }, NIGHT = { shine: 0.08, sky: 0.2, key: 0.26, fill: 0.14, lamp: 3200, room: 620, screen: 110 };

/** `bulb`: where the desk lamp is, and what it points at; `glass`: just in front of the screen; `piano`: over its keys */
export const lightScene = (scene: Scene, renderer: WebGLRenderer, bulb: { at: Vector3; onto: Vector3 }, glass: Vector3, piano: Vector3) => {
  const room = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const paints: MeshBasicMaterial[] = [];
  const add = (color: Color, at: [number, number, number], size: [number, number, number], side?: typeof BackSide) => {
    const paint = new MeshBasicMaterial({ color, ...(side && { side }) });
    paints.push(paint);
    const mesh = new Mesh(box, paint);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    room.add(mesh);
  };
  add(new Color(SCENE_COLOURS.wall), [0, 0, 0], [20, 20, 20], BackSide);
  add(new Color(SCENE_COLOURS.table), [0, -9.8, 0], [19.8, 0.2, 19.8]);
  for (const { at, size, bright } of PANELS) add(new Color(SCENE_COLOURS.lamp).multiplyScalar(bright), at, size);
  const generator = new PMREMGenerator(renderer);
  const reflections = generator.fromScene(room, 0.02);
  scene.environment = reflections.texture;
  generator.dispose();
  box.dispose();
  paints.forEach(p => p.dispose());

  const sky = new HemisphereLight(SCENE_COLOURS.sky, SCENE_COLOURS.ground);
  scene.add(sky);
  // Over the typist's left shoulder
  const lamp = new DirectionalLight(SCENE_COLOURS.lamp);
  lamp.position.set(-15, 32, 20);
  lamp.target.position.set(2, 4, -9);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -32, right: 32, top: 26, bottom: -24, near: 5, far: 90 });
  lamp.shadow.radius = 3;
  lamp.shadow.normalBias = 0.05;
  scene.add(lamp, lamp.target);
  // From the other side and behind, so its back isn't dark
  const fill = new DirectionalLight(SCENE_COLOURS.lamp);
  fill.position.set(14, 10, -26);
  scene.add(fill);

  // Only at night. The bulb's own light goes everywhere, but what it points at is what throws shadows
  const desk = new SpotLight(ROOM_COLOURS.lampLight, 0, 0, 0.98, 0.7), glow = new PointLight(ROOM_COLOURS.lampLight), screen = new PointLight(ROOM_COLOURS.screenLight, 0, 40);
  desk.position.copy(bulb.at);
  desk.target.position.copy(bulb.onto);
  desk.castShadow = true;
  desk.shadow.mapSize.set(1024, 1024);
  Object.assign(desk.shadow.camera, { near: 4, far: 70 });
  desk.shadow.radius = 3;
  desk.shadow.normalBias = 0.06;
  const over = bulb.at.clone().setY(bulb.at.y + 6);
  screen.position.copy(glass);
  scene.add(desk, desk.target, glow, screen);
  const white = new Color(SCENE_COLOURS.lamp), moon = new Color(ROOM_COLOURS.moonlight), between = (a: number, b: number, t: number) => a + (b - a) * t;

  return {
    /** `dusk` runs from 0 (day) to 1 (night); `power` is how brightly the screen is lit, `on` the desk lamp; `play` is 1 at the piano, which has a lamp of its own */
    set: (dusk: number, power: number, on: number, play: number) => {
      scene.environmentIntensity = between(DAY.shine, NIGHT.shine, dusk);
      sky.intensity = between(DAY.sky, NIGHT.sky, dusk);
      lamp.intensity = between(DAY.key, NIGHT.key, dusk);
      fill.intensity = between(DAY.fill, NIGHT.fill, dusk);
      for (const light of [sky, lamp, fill]) light.color.lerpColors(white, moon, dusk);
      // Off altogether by day, so they cost nothing then
      desk.visible = glow.visible = screen.visible = dusk > 0 || on > 0;
      desk.intensity = NIGHT.lamp * on * (0.5 + 0.5 * dusk);
      // One light does for both lamps' glow, going from one to the other with the visitor
      glow.position.lerpVectors(over, piano, play);
      glow.intensity = NIGHT.room * dusk * (on * (1 - play) + play * 0.9);
      screen.intensity = NIGHT.screen * dusk * power;
    },
    dispose: () => {
      desk.dispose();
      lamp.dispose();
      reflections.dispose();
    }
  };
};

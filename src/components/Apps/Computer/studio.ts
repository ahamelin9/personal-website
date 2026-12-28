// The room the computer stands in, which is only ever seen in its plastic: a
// pale studio with big soft lamps, turned once into the picture every shiny
// surface reflects. And the lamps that light it. Only scene.ts imports this
// (it touches three).
import {
  BackSide, BoxGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, type WebGLRenderer
} from 'three';
import { SCENE_COLOURS } from './palette';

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

export const lightScene = (scene: Scene, renderer: WebGLRenderer) => {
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
  scene.environmentIntensity = 0.5;
  generator.dispose();
  box.dispose();
  paints.forEach(p => p.dispose());

  scene.add(new HemisphereLight(SCENE_COLOURS.sky, SCENE_COLOURS.ground, 0.4));
  // Over the typist's left shoulder
  const lamp = new DirectionalLight(SCENE_COLOURS.lamp, 1.95);
  lamp.position.set(-15, 32, 20);
  lamp.target.position.set(2, 4, -9);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 80 });
  lamp.shadow.radius = 3;
  lamp.shadow.normalBias = 0.05;
  scene.add(lamp, lamp.target);
  // From the other side and behind, so its back isn't dark
  const fill = new DirectionalLight(SCENE_COLOURS.lamp, 0.8);
  fill.position.set(14, 10, -26);
  scene.add(fill);

  return {
    dispose: () => {
      lamp.dispose();
      reflections.dispose();
    }
  };
};

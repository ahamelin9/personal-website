/**
 * The 3D keyboard's colours. The scene is drawn by the graphics card, which
 * can't read the stylesheet's tokens, so the values are here, each a marked
 * design exception (the `design` skill, rule 5). They are the object's own
 * colours, so they stay the same in light and dark; what is behind it is
 * Viewer.css's and follows the theme. The toolbar's swatches are
 * --viewer-<id> there: change the two together.
 */
export interface CaseColour {
  id: string;
  name: string;
  /** The case and the cable */
  shell: string;
  /** Under 1, the case is see-through and the board inside shows */
  opacity: number;
  /** The letters and digits, then the other keys */
  key: string;
  specialKey: string;
  /** The print on the keys */
  ink: string;
  /** What the keys stand on, seen between them and through a see-through case */
  board: string;
}

export const CASE_COLOURS = [
  {
    id: 'beige', name: 'Beige', opacity: 1,
    shell: '#d6cbb0', // design-exception: a WebGL material's colour, mirrors --viewer-beige
    key: '#ece5d3', // design-exception: a WebGL material's colour
    specialKey: '#b9b09c', // design-exception: a WebGL material's colour
    ink: '#3a362e', // design-exception: a WebGL material's colour
    board: '#4a453a' // design-exception: a WebGL material's colour
  },
  {
    id: 'graphite', name: 'Graphite', opacity: 1,
    shell: '#6d727b', // design-exception: a WebGL material's colour, mirrors --viewer-graphite
    key: '#34373d', // design-exception: a WebGL material's colour
    specialKey: '#24262b', // design-exception: a WebGL material's colour
    ink: '#eef0f3', // design-exception: a WebGL material's colour
    board: '#17181b' // design-exception: a WebGL material's colour
  },
  {
    id: 'blue', name: 'Clear blue', opacity: 0.5,
    shell: '#1f9fd0', // design-exception: a WebGL material's colour, mirrors --viewer-blue
    key: '#f3f8fb', // design-exception: a WebGL material's colour
    specialKey: '#c9e2ee', // design-exception: a WebGL material's colour
    ink: '#1c5570', // design-exception: a WebGL material's colour
    board: '#2f6b54' // design-exception: a WebGL material's colour
  }
] as const satisfies readonly CaseColour[];

export type CaseColourId = (typeof CASE_COLOURS)[number]['id'];

/** The lamps, the caps lock light, the plug and the rubber feet: the same whatever the case */
export const SCENE_COLOURS = {
  lamp: '#ffffff', // design-exception: a WebGL light
  sky: '#ffffff', // design-exception: a WebGL light
  ground: '#8f949c', // design-exception: a WebGL light
  lightOff: '#3d4a3a', // design-exception: a WebGL material's colour
  lightOn: '#5dff62', // design-exception: a WebGL material's colour
  metal: '#c3c7cd', // design-exception: a WebGL material's colour
  rubber: '#2b2b2d', // design-exception: a WebGL material's colour
  shadow: '#000000' // design-exception: a WebGL material's colour
} as const;

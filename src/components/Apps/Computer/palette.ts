/**
 * The 3D computer's colours. The scene is drawn by the graphics card, which
 * can't read the stylesheet's tokens, so the values are here, each a marked
 * design exception (the `design` skill, rule 5). They are the object's own
 * colours, so they stay the same in light and dark; what is behind it is
 * Computer.css's and follows the theme. The toolbar's swatches are
 * --computer-<id> there: change the two together.
 */
export interface CaseColour {
  id: string;
  name: string;
  /** The see-through back, the speakers, the stand, the keyboard's underside and the mouse's sides */
  tint: string;
}

export const CASE_COLOURS = [
  {
    id: 'teal', name: 'Teal',
    tint: '#0a98a8' // design-exception: a WebGL material's colour, mirrors --computer-teal
  },
  {
    id: 'grape', name: 'Grape',
    tint: '#5a34b0' // design-exception: a WebGL material's colour, mirrors --computer-grape
  },
  {
    id: 'strawberry', name: 'Strawberry',
    tint: '#e02a63' // design-exception: a WebGL material's colour, mirrors --computer-strawberry
  },
  {
    id: 'tangerine', name: 'Tangerine',
    tint: '#f27a1a' // design-exception: a WebGL material's colour, mirrors --computer-tangerine
  },
  {
    id: 'graphite', name: 'Graphite',
    tint: '#4b5058' // design-exception: a WebGL material's colour, mirrors --computer-graphite
  }
] as const satisfies readonly CaseColour[];

export type CaseColourId = (typeof CASE_COLOURS)[number]['id'];

/** The lamps, and every part that is the same whatever the case */
export const SCENE_COLOURS = {
  lamp: '#ffffff', // design-exception: a WebGL light
  sky: '#ffffff', // design-exception: a WebGL light
  ground: '#9aa0a8', // design-exception: a WebGL light
  front: '#f4f4f1', // design-exception: a WebGL material's colour
  pinstripe: '#dfe2e4', // design-exception: a WebGL material's colour
  frost: '#e4ebee', // design-exception: a WebGL material's colour
  groove: '#a9afb4', // design-exception: a WebGL material's colour
  key: '#232327', // design-exception: a WebGL material's colour
  ink: '#e8eaed', // design-exception: a WebGL material's colour
  board: '#3c4147', // design-exception: a WebGL material's colour
  inside: '#4d5259', // design-exception: a WebGL material's colour
  glass: '#0c0f11', // design-exception: a WebGL material's colour
  lightOff: '#4a4f4a', // design-exception: a WebGL material's colour
  lightOn: '#5dff62', // design-exception: a WebGL material's colour
  powerOff: '#eceff0', // design-exception: a WebGL material's colour
  powerOn: '#dcf5e0', // design-exception: a WebGL material's colour
  cord: '#d9d6c6', // design-exception: a WebGL material's colour
  rubber: '#2b2b2d', // design-exception: a WebGL material's colour
  wall: '#a9aeb3', // design-exception: what a WebGL material reflects
  table: '#8d9093', // design-exception: what a WebGL material reflects
  tube: '#3a3d42', // design-exception: a WebGL material's colour
  copper: '#d9803f', // design-exception: a WebGL material's colour
  circuit: '#2f8a55', // design-exception: a WebGL material's colour
  copperDark: '#8a4a1c', // design-exception: a WebGL material's colour
  copperLight: '#f2ac72', // design-exception: a WebGL material's colour
  trace: '#5cc088', // design-exception: a WebGL material's colour
  gold: '#dcb65c', // design-exception: a WebGL material's colour
  phenolic: '#b08048', // design-exception: a WebGL material's colour
  phenolicDark: '#7d5526', // design-exception: a WebGL material's colour
  phenolicLight: '#dcc08e', // design-exception: a WebGL material's colour
  ferrite: '#55585e', // design-exception: a WebGL material's colour
  tape: '#eac23c', // design-exception: a WebGL material's colour
  blue: '#2f62b8', // design-exception: a WebGL material's colour
  paper: '#f4f2ea', // design-exception: a WebGL material's colour
  chip: '#1d1e21', // design-exception: a WebGL material's colour
  wire: '#d5382f', // design-exception: a WebGL material's colour
  steel: '#d4d8dc', // design-exception: a WebGL material's colour
  shadow: '#000000' // design-exception: a WebGL material's colour
} as const;

/**
 * The small desktop's sixteen colours, which are Paint's too. They are drawn
 * on a canvas that becomes the 3D screen's picture, so they can't be tokens,
 * and a computer's screen looks the same in light and dark.
 */
export const SCREEN_COLOURS = {
  black: '#1b1b22', // design-exception: drawn on the 3D computer's screen
  slate: '#62646f', // design-exception: drawn on the 3D computer's screen
  silver: '#abadb6', // design-exception: drawn on the 3D computer's screen
  mist: '#dcdde1', // design-exception: drawn on the 3D computer's screen
  white: '#ffffff', // design-exception: drawn on the 3D computer's screen
  red: '#d5433a', // design-exception: drawn on the 3D computer's screen
  orange: '#ee8c2c', // design-exception: drawn on the 3D computer's screen
  yellow: '#f7d84b', // design-exception: drawn on the 3D computer's screen
  green: '#3b9a4b', // design-exception: drawn on the 3D computer's screen
  lime: '#a0d65c', // design-exception: drawn on the 3D computer's screen
  teal: '#2c8088', // design-exception: drawn on the 3D computer's screen
  sky: '#74c6e8', // design-exception: drawn on the 3D computer's screen
  blue: '#2d5cc0', // design-exception: drawn on the 3D computer's screen
  purple: '#7b50b4', // design-exception: drawn on the 3D computer's screen
  pink: '#ee90b6', // design-exception: drawn on the 3D computer's screen
  brown: '#87583a' // design-exception: drawn on the 3D computer's screen
} as const;

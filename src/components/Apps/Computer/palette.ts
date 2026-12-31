/**
 * The 3D computer's colours. The scene is drawn by the graphics card, which
 * can't read the stylesheet's tokens, so the values are here, each a marked
 * design exception (the `design` skill, rule 5). They are the object's own
 * colours, so they stay the same in light and dark: only the light on them
 * changes (room.ts). The toolbar's swatches are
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

/** The room the desk is in, by day and by night (room.ts, plants.ts) */
export const ROOM_COLOURS = {
  wallpaper: '#f2e8d8', // design-exception: a WebGL material's colour
  skirting: '#faf6ee', // design-exception: a WebGL material's colour
  floorboard: '#a87b50', // design-exception: a WebGL material's colour
  floorDark: '#6f4a2c', // design-exception: a WebGL material's colour
  floorLight: '#c49a6c', // design-exception: a WebGL material's colour
  maple: '#dfb682', // design-exception: a WebGL material's colour
  mapleDark: '#b98652', // design-exception: a WebGL material's colour
  mapleLight: '#f0d3a6', // design-exception: a WebGL material's colour
  rattan: '#c79a5e', // design-exception: a WebGL material's colour
  rattanDark: '#8a6236', // design-exception: a WebGL material's colour
  terracotta: '#bd6b47', // design-exception: a WebGL material's colour
  soil: '#3a2a1f', // design-exception: a WebGL material's colour
  glaze: '#5f7f7b', // design-exception: a WebGL material's colour
  cream: '#f1e8d6', // design-exception: a WebGL material's colour
  leaf: '#3f8a45', // design-exception: a WebGL material's colour
  leafDark: '#24613a', // design-exception: a WebGL material's colour
  leafLight: '#79b85a', // design-exception: a WebGL material's colour
  leafPale: '#d6dc8c', // design-exception: a WebGL material's colour
  stem: '#5c8a45', // design-exception: a WebGL material's colour
  cactus: '#4f8f62', // design-exception: a WebGL material's colour
  flower: '#e08a86', // design-exception: a WebGL material's colour
  pampas: '#e2cda6', // design-exception: a WebGL material's colour
  day: '#7fbdee', // design-exception: a WebGL material's colour
  haze: '#dff0fa', // design-exception: a WebGL material's colour
  brass: '#c9a052', // design-exception: a WebGL material's colour
  bulb: '#ffe2a8', // design-exception: a WebGL material's colour
  lampLight: '#ffc27a', // design-exception: a WebGL material's colour
  moonlight: '#8fa8ff', // design-exception: a WebGL material's colour
  screenLight: '#7fd0dc', // design-exception: a WebGL material's colour
  linen: '#ece2cf', // design-exception: a WebGL material's colour
  rust: '#b4573a', // design-exception: a WebGL material's colour
  mustard: '#cf9a3c', // design-exception: a WebGL material's colour
  teal: '#3d6b68', // design-exception: a WebGL material's colour
  ink: '#2e2f3a', // design-exception: a WebGL material's colour
  paper: '#f3ead7', // design-exception: a WebGL material's colour
  shadeRim: '#d2c6b4', // design-exception: a WebGL material's colour
  shadeDeep: '#ffffff', // design-exception: a WebGL material's colour
  fold: '#00000033', // design-exception: a WebGL material's colour
  sheenPink: '#f0a8c0', // design-exception: a WebGL material's colour
  plum: '#6b4a55', // design-exception: a WebGL material's colour
  olive: '#767a48' // design-exception: a WebGL material's colour
} as const;

/** What is outside the room's windows in every season (outside.ts) */
export const OUTSIDE = {
  bark: '#7a5238', // design-exception: a WebGL material's colour
  barkDark: '#5b3c2a', // design-exception: a WebGL material's colour
  plank: '#b9834f', // design-exception: a WebGL material's colour
  plankDark: '#8f6038', // design-exception: a WebGL material's colour
  roof: '#c8553d', // design-exception: a WebGL material's colour
  roofDark: '#9c3f2f', // design-exception: a WebGL material's colour
  door: '#2f7f8c', // design-exception: a WebGL material's colour
  glass: '#bfe6ee', // design-exception: a WebGL material's colour
  lit: '#ffd27a', // design-exception: a WebGL material's colour
  stone: '#a9a7b0', // design-exception: a WebGL material's colour
  rock: '#8b93ad', // design-exception: a WebGL material's colour
  rockDark: '#6b7492', // design-exception: a WebGL material's colour
  ice: '#cfe0f5', // design-exception: a WebGL material's colour
  snow: '#f4f8ff', // design-exception: a WebGL material's colour
  castle: '#f3b6c8', // design-exception: a WebGL material's colour
  castleTwo: '#f8e7cf', // design-exception: a WebGL material's colour
  spire: '#8d6bb8', // design-exception: a WebGL material's colour
  spireTwo: '#4aa3a8', // design-exception: a WebGL material's colour
  path: '#d9bd8c', // design-exception: a WebGL material's colour
  water: '#5fb4cf', // design-exception: a WebGL material's colour
  cloud: '#ffffff', // design-exception: a WebGL material's colour
  cloudShade: '#dfe6f2', // design-exception: a WebGL material's colour
  lilac: '#8f7fd6', // design-exception: a WebGL material's colour
  horn: '#f7ead2', // design-exception: a WebGL material's colour
  eye: '#ffffff', // design-exception: a WebGL material's colour
  blush: '#f08aa5', // design-exception: a WebGL material's colour
  red: '#d94f45', // design-exception: a WebGL material's colour
  yellow: '#f4c542', // design-exception: a WebGL material's colour
  blue: '#4f86d9', // design-exception: a WebGL material's colour
  green: '#4fa35a', // design-exception: a WebGL material's colour
  orange: '#ec8a35', // design-exception: a WebGL material's colour
  black: '#2b2830', // design-exception: a WebGL material's colour
  beak: '#f6a12b', // design-exception: a WebGL material's colour
  sun: '#fff2da', // design-exception: a WebGL material's colour
  shade: '#a9c4ee', // design-exception: a WebGL material's colour
  bounce: '#8d9a7a', // design-exception: a WebGL material's colour
  moon: '#b4c4f4', // design-exception: a WebGL material's colour
  nightSky: '#46527f', // design-exception: a WebGL material's colour
  nightHigh: '#1a2150', // design-exception: a WebGL material's colour
  nightLow: '#5a4b93', // design-exception: a WebGL material's colour
  nightHaze: '#474d86' // design-exception: a WebGL material's colour
} as const;
/** The low sun's colours, going down and coming up: the sky from the ground up, what is far off, what the sun and the sky light things with, and the light it sends into the room */
export const GOLDEN = {
  sunset: {
    low: '#ff9440', // design-exception: a WebGL material's colour
    mid: '#ec6a86', // design-exception: a WebGL material's colour
    high: '#54469c', // design-exception: a WebGL material's colour
    haze: '#e07f80', // design-exception: a WebGL material's colour
    sun: '#ffab62', // design-exception: a WebGL material's colour
    shade: '#9a74bd', // design-exception: a WebGL material's colour
    room: '#ffb484' // design-exception: a WebGL light
  },
  sunrise: {
    low: '#ffd3a1', // design-exception: a WebGL material's colour
    mid: '#f9c3c4', // design-exception: a WebGL material's colour
    high: '#86b4ea', // design-exception: a WebGL material's colour
    haze: '#f5dcd9', // design-exception: a WebGL material's colour
    sun: '#ffdcb4', // design-exception: a WebGL material's colour
    shade: '#aab4e6', // design-exception: a WebGL material's colour
    room: '#ffd2ac' // design-exception: a WebGL light
  }
} as const;
/** The watches in the drawer, one of which is the wall clock (watches.ts) */
export const WATCH_COLOURS = {
  steel: '#c6cbd0', // design-exception: a WebGL material's colour
  brushed: '#c9ced3', // design-exception: a WebGL material's colour
  mirror: '#dadee2', // design-exception: a WebGL material's colour
  polished: '#f2f4f6', // design-exception: a WebGL material's colour
  groove: '#8d9298', // design-exception: a WebGL material's colour
  black: '#17181a', // design-exception: a WebGL material's colour
  cream: '#ecd6b0', // design-exception: a WebGL material's colour
  gold: '#c4ab72', // design-exception: a WebGL material's colour
  white: '#fbfbf6', // design-exception: a WebGL material's colour
  ink: '#24262a', // design-exception: a WebGL material's colour
  green: '#a5f59a', // design-exception: a WebGL material's colour
  blue: '#86dcff', // design-exception: a WebGL material's colour
  strap: '#1d1c1c', // design-exception: a WebGL material's colour
  stitch: '#d9ccb2', // design-exception: a WebGL material's colour
  turquoise: '#6cc4c1', // design-exception: a WebGL material's colour
  lavender: '#b3aede', // design-exception: a WebGL material's colour
  yellow: '#f3cf3f', // design-exception: a WebGL material's colour
  coral: '#e8594a', // design-exception: a WebGL material's colour
  forest: '#2f6f4e', // design-exception: a WebGL material's colour
  pink: '#f2b6c4', // design-exception: a WebGL material's colour
  felt: '#2c4744' // design-exception: a WebGL material's colour
} as const;
/** …and what each season changes. `leafA` to `leafC` are the round trees' leaves, or blossom */
export const SEASON_COLOURS = {
  spring: {
    grass: '#8fcf6a', // design-exception: a WebGL material's colour
    grassTwo: '#b4dd79', // design-exception: a WebGL material's colour
    leafA: '#f6b7cf', // design-exception: a WebGL material's colour
    leafB: '#fbd8e4', // design-exception: a WebGL material's colour
    leafC: '#a5d873', // design-exception: a WebGL material's colour
    pine: '#4f9a63', // design-exception: a WebGL material's colour
    high: '#6fb9ec', // design-exception: a WebGL material's colour
    low: '#e6f4f7', // design-exception: a WebGL material's colour
    haze: '#cfe6ef' // design-exception: a WebGL material's colour
  },
  summer: {
    grass: '#6fbb4b', // design-exception: a WebGL material's colour
    grassTwo: '#93cd57', // design-exception: a WebGL material's colour
    leafA: '#4c9f45', // design-exception: a WebGL material's colour
    leafB: '#69b84f', // design-exception: a WebGL material's colour
    leafC: '#3f8f4f', // design-exception: a WebGL material's colour
    pine: '#33784d', // design-exception: a WebGL material's colour
    high: '#3f9fe8', // design-exception: a WebGL material's colour
    low: '#d4eefa', // design-exception: a WebGL material's colour
    haze: '#bcdcf0' // design-exception: a WebGL material's colour
  },
  autumn: {
    grass: '#b3ac52', // design-exception: a WebGL material's colour
    grassTwo: '#c9b45c', // design-exception: a WebGL material's colour
    leafA: '#e2762b', // design-exception: a WebGL material's colour
    leafB: '#efa630', // design-exception: a WebGL material's colour
    leafC: '#c4452e', // design-exception: a WebGL material's colour
    pine: '#4d7a4b', // design-exception: a WebGL material's colour
    high: '#79aedb', // design-exception: a WebGL material's colour
    low: '#fbe6c6', // design-exception: a WebGL material's colour
    haze: '#ecd5ba' // design-exception: a WebGL material's colour
  },
  winter: {
    grass: '#eef4fd', // design-exception: a WebGL material's colour
    grassTwo: '#dde9f8', // design-exception: a WebGL material's colour
    leafA: '#eef4fd', // design-exception: a WebGL material's colour
    leafB: '#e2ecf9', // design-exception: a WebGL material's colour
    leafC: '#d6e4f5', // design-exception: a WebGL material's colour
    pine: '#3f7560', // design-exception: a WebGL material's colour
    high: '#8fbfe6', // design-exception: a WebGL material's colour
    low: '#eef3fa', // design-exception: a WebGL material's colour
    haze: '#dbe7f5' // design-exception: a WebGL material's colour
  }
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

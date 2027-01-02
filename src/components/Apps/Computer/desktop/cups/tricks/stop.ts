// What a place in Trick Shots is made of: a picture, painted once (../paint.ts),
// what stirs in it, where a cup can stand, and who carries the last one about.
import type { Ink, Pen } from '../../pen';
import type { Sheet } from '../paint';

/** Where the middle of a cup's foot is on the screen, and how large it is there */
export interface Spot {
  x: number;
  y: number;
  s: number;
  /** What it stands on, if not the ground: dots to either side. A ball can land there, and is hidden when it is behind */
  wide?: number;
}
/** Carries a cup from side to side */
export interface Ride {
  name: string;
  y: number;
  s: number;
  /** So far to either side of the middle of its way, and the seconds there and back */
  x: number;
  by: number;
  every: number;
  /** Up and down too, in dots */
  bobs?: number;
  /** Under the cup, whose foot is at that dot. `way`: 1 to the right, -1 to the left */
  draw: (pen: Pen, x: number, y: number, way: number, time: number) => void;
}
/** What blows about, so that the wind is seen: `falls`, dots a second */
export interface Air { inks: readonly Ink[]; many: number; falls: number; size?: number; long?: true }
export interface Stop {
  name: string;
  says: string;
  drink: Ink;
  paint: (sheet: Sheet) => void;
  /** Over the picture, behind the cup and the ball */
  live?: (pen: Pen, time: number, wind: number) => void;
  spots: readonly Spot[];
  ride: Ride;
  /** The most of it, either way: each is two thirds of a cup to the side */
  wind: number;
  /** What it is called there */
  blows?: string;
  air?: Air;
  /** What a ball weighs there, 1 being here */
  weighs?: number;
  /** The line of the ground where there is a wall, or where the ground ends, and in what */
  wall?: number;
  ends?: { y: number; in?: 'water' };
}

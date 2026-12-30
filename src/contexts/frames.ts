// How big a window opens, and the room there is for one: between the menu bar
// and the Dock, or down to the tab the Dock leaves when it hides. frameFor is
// pure, and tested; desktopSpace measures the page.
import type { Settings } from './settings';
import { MENU_BAR_HEIGHT, type Point, type Size } from './useWindows';

export interface Frame { position: Point; size: Size }

/** What each choice in the Windows pane is, on a screen with the room */
export const WINDOW_SIZES: Record<Settings['windowSize'], Size> = {
  small: { width: 400, height: 300 },
  medium: { width: 640, height: 480 },
  large: { width: 900, height: 680 }
};
/** The smallest a window can be dragged to, too */
export const MIN_SIZE: Size = { width: 300, height: 200 };
const EDGE_MARGIN = 8;

/** How far the Dock floats above the bottom of the screen (Dock/styles.css), and what a maximized window leaves above it */
export const DOCK_GAP = 12, DOCK_ROOM = 10;
/** The strip its tab keeps while it hides, which a maximized window leaves free (Dock/styles.css) */
export const DOCK_TAB = 20;

/** The room for a window, under the menu bar */
export const desktopSpace = (dockHides: boolean): Size => {
  const dock = document.querySelector('.dock')?.getBoundingClientRect().height ?? 0;
  return {
    width: window.innerWidth,
    height: window.innerHeight - MENU_BAR_HEIGHT - (dockHides ? DOCK_TAB : dock + DOCK_GAP + DOCK_ROOM)
  };
};

/** All of it */
export const maximizedFrame = (space: Size): Frame => ({ position: { x: 0, y: MENU_BAR_HEIGHT }, size: space });

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/**
 * Where a new window opens: a random spot near the top left on a desktop, but
 * always fully on screen, shrinking to fit a phone (a 400px window used to
 * open 10px off the left edge of a 390px phone, hiding its close button),
 * and clear of the Dock.
 */
export const frameFor = (choice: Settings['windowSize'], space: Size, chance: () => number = Math.random): Frame => {
  const { width: w, height: h } = WINDOW_SIZES[choice];
  const width = Math.min(w, space.width - EDGE_MARGIN * 2), height = Math.max(MIN_SIZE.height, Math.min(h, space.height - EDGE_MARGIN));
  const near = () => Math.floor(chance() * 200) + 100;
  return {
    position: {
      x: clamp(near(), EDGE_MARGIN, space.width - width - EDGE_MARGIN),
      y: clamp(near(), MENU_BAR_HEIGHT + EDGE_MARGIN, MENU_BAR_HEIGHT + space.height - height)
    },
    size: { width, height }
  };
};

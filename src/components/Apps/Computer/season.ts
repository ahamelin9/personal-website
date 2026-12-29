// Which season it is outside the room's windows. Pure, with tests.

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type Season = (typeof SEASONS)[number];

/** By whole months, as weather records count them, in the northern half of the world: December to February is winter */
export const seasonOf = (date: Date): Season => SEASONS[Math.floor(((date.getMonth() + 1) % 12) / 3)];
export const seasonAfter = (season: Season): Season => SEASONS[(SEASONS.indexOf(season) + 1) % 4];

import { STAT_KEYS, type StatKey } from '../../value-objects/character-stat.vo.js';

const STAT_MAX = 100;

export interface RolledStat {
  potential: number;
  temporary: number;
}

/** A number in [0, 1), as Math.random. */
export type Random = () => number;

/**
 * Rolls the ten stats of a new character (Core Law, stat generation by rolls): three d100 per stat, each one rolled
 * again below `statRandomMin`, the highest is the potential and the second one the temporary. The same rule the
 * creation wizard applies in the browser; here the server rolls, so a roll can not be repeated for free (workspace
 * spec 116).
 */
export function rollCreationStats(statRandomMin: number, random: Random = Math.random): Record<StatKey, RolledStat> {
  const min = Math.min(Math.max(1, Math.floor(statRandomMin || 1)), STAT_MAX);
  const roll = () => Math.floor(random() * (STAT_MAX - min + 1)) + min;
  return Object.fromEntries(
    STAT_KEYS.map(key => {
      const [potential, temporary] = [roll(), roll(), roll()].sort((a, b) => b - a);
      return [key, { potential, temporary }];
    }),
  ) as Record<StatKey, RolledStat>;
}

import type { WarbandFlawPoints } from '../../../../games/domain/value-objects/game-options.vo.js';
import type { Random } from '../stats/stat-roll.js';

/** One row of the flaw table of the realm (workspace spec 117): its chance is its weight over the sum of the table. */
export interface WarbandFlawRow {
  traitId: string;
  weight: number;
  /** Only for a tier based flaw: the highest tier that may be rolled. */
  maxTier?: number;
  /** Only for a flaw with a specialization, which the row fixes. */
  specialization?: string;
}

/** A flaw as the table gives it, before its name and cost are read from the catalog. */
export interface RolledFlaw {
  traitId: string;
  tier?: number;
  specialization?: string;
}

/** A random flaw of a recruit. `cost` is the one of the catalog for its tier (negative), before warbandFlawPoints. */
export interface RecruitFlaw extends RolledFlaw {
  traitName: string;
  cost: number;
}

export interface RecruitFlawOptions {
  warbandFlawChance: number;
  warbandMaxFlaws: number;
}

/**
 * Rolls the random flaws of a recruit (workspace spec 117): d100 against the chance of the game; on a success one row of
 * the table by weight, among the flaws the recruit does not have (`owned`: the ones of its race), with a tier from 1 to
 * the highest of the row; and again until a d100 fails, the game allows no more or no row is left.
 */
export function rollRecruitFlaws(
  table: readonly WarbandFlawRow[],
  options: RecruitFlawOptions,
  owned: readonly string[] = [],
  random: Random = Math.random,
): RolledFlaw[] {
  const die = (sides: number) => Math.floor(random() * sides) + 1;
  const taken = new Set(owned);
  const flaws: RolledFlaw[] = [];
  while (flaws.length < options.warbandMaxFlaws) {
    const rows = table.filter(row => row.weight > 0 && !taken.has(row.traitId));
    if (rows.length === 0 || die(100) > options.warbandFlawChance) break;
    let roll = die(rows.reduce((sum, row) => sum + row.weight, 0));
    const row = rows.find(each => (roll -= each.weight) <= 0)!;
    taken.add(row.traitId);
    flaws.push({
      traitId: row.traitId,
      ...(row.maxTier ? { tier: die(row.maxTier) } : {}),
      ...(row.specialization ? { specialization: row.specialization } : {}),
    });
  }
  return flaws;
}

/** Cost of a random flaw by what the game gives back for it: all its points, half (rounded towards 0) or none. */
export function recruitFlawCost(cost: number, points: WarbandFlawPoints): number {
  if (points === 'none') return 0;
  return points === 'half' ? Math.trunc(cost / 2) || 0 : cost;
}

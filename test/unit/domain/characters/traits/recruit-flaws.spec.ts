import { describe, expect, it } from 'vitest';
import {
  recruitFlawCost,
  rollRecruitFlaws,
  type WarbandFlawRow,
} from '../../../../../src/modules/characters/domain/services/traits/recruit-flaws.js';

const TABLE: WarbandFlawRow[] = [
  { traitId: 'common', weight: 6 },
  { traitId: 'tiered', weight: 3, maxTier: 3 },
  { traitId: 'phobia', weight: 1, specialization: 'spiders' },
];

/** The given numbers, in order. */
const sequence = (...values: number[]) => {
  const left = [...values];
  return () => {
    if (left.length === 0) throw new Error('No more rolls expected');
    return left.shift()!;
  };
};
const options = (warbandFlawChance: number, warbandMaxFlaws = 1) => ({ warbandFlawChance, warbandMaxFlaws });

describe('rollRecruitFlaws (workspace spec 117)', () => {
  it('gives a flaw when the d100 is not above the chance', () => {
    expect(rollRecruitFlaws(TABLE, options(30), [], sequence(0.295, 0))).toEqual([{ traitId: 'common' }]);
    expect(rollRecruitFlaws(TABLE, options(30), [], sequence(0.3))).toEqual([]);
    expect(rollRecruitFlaws(TABLE, options(0), [], sequence(0))).toEqual([]);
    expect(rollRecruitFlaws(TABLE, options(100), [], sequence(0.999, 0))).toHaveLength(1);
  });

  it('chooses the row by weight and rolls the tier up to the highest of the row', () => {
    expect(rollRecruitFlaws(TABLE, options(100), [], sequence(0, 0.59))).toEqual([{ traitId: 'common' }]);
    expect(rollRecruitFlaws(TABLE, options(100), [], sequence(0, 0.6, 0))).toEqual([{ traitId: 'tiered', tier: 1 }]);
    expect(rollRecruitFlaws(TABLE, options(100), [], sequence(0, 0.89, 0.99))).toEqual([{ traitId: 'tiered', tier: 3 }]);
    expect(rollRecruitFlaws(TABLE, options(100), [], sequence(0, 0.9))).toEqual([{ traitId: 'phobia', specialization: 'spiders' }]);
  });

  it('rolls again after each flaw, up to the limit, and stops at the first failure', () => {
    expect(rollRecruitFlaws(TABLE, options(50, 2), [], sequence(0, 0, 0, 0.99))).toEqual([
      { traitId: 'common' },
      { traitId: 'phobia', specialization: 'spiders' },
    ]);
    expect(rollRecruitFlaws(TABLE, options(50, 3), [], sequence(0, 0, 0.9))).toEqual([{ traitId: 'common' }]);
  });

  it('never repeats a flaw, not even with another specialization, nor gives one of the race', () => {
    const phobias = [
      { traitId: 'phobia', weight: 1, specialization: 'spiders' },
      { traitId: 'phobia', weight: 1, specialization: 'fire' },
    ];
    expect(rollRecruitFlaws(phobias, options(100, 3))).toHaveLength(1);
    expect(rollRecruitFlaws(phobias, options(100, 3), ['phobia'])).toEqual([]);
    expect(rollRecruitFlaws([], options(100, 3))).toEqual([]);
  });
});

describe('recruitFlawCost', () => {
  it('gives back all the points, half of them rounded towards 0, or none', () => {
    expect(recruitFlawCost(-5, 'full')).toBe(-5);
    expect(recruitFlawCost(-5, 'half')).toBe(-2);
    expect(recruitFlawCost(-1, 'half')).toBe(0);
    expect(recruitFlawCost(-5, 'none')).toBe(0);
  });
});

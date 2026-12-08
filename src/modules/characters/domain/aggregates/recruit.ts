import { randomUUID } from 'crypto';
import { BaseAggregateRoot } from '../../../shared/domain/aggregates/base-aggregate.js';
import { ValidationError } from '../../../shared/domain/errors/errors.js';
import type { RecruitFlaw } from '../services/traits/recruit-flaws.js';
import type { RolledStat } from '../services/stats/stat-roll.js';
import type { StatKey } from '../value-objects/character-stat.vo.js';

/** Levels a warband recruits at. */
export const RECRUIT_MIN_LEVEL = 1;
export const RECRUIT_MAX_LEVEL = 5;

export interface RecruitProps {
  id: string;
  gameId: string;
  factionId: string;
  raceId: string;
  raceName: string;
  level: number;
  statistics: Record<StatKey, RolledStat>;
  /** Random flaws, rolled with the stats (workspace spec 117). */
  flaws: RecruitFlaw[];
  /** Gold paid for the race and the level. */
  cost: number;
  /** Times its stats were rolled again, and the gold that took. */
  rerolls: number;
  rerollGold: number;
  owner: string;
  createdAt: Date;
  updatedAt: Date;
}

export type NewRecruitProps = Pick<
  RecruitProps,
  'gameId' | 'factionId' | 'raceId' | 'raceName' | 'level' | 'statistics' | 'flaws' | 'cost' | 'owner'
>;

/**
 * A character a warband bought and has not created yet (workspace spec 116): only its race, its level and the stats and
 * random flaws the server rolled. The creation of the character takes them from here and removes the recruit. It is not a Character, so
 * neither the lists of characters, nor the exports, nor the tactical games see it.
 */
export class Recruit extends BaseAggregateRoot<RecruitProps> {
  private constructor(private props: RecruitProps) {
    super(props.id);
  }

  static create(props: NewRecruitProps): Recruit {
    if (!Number.isInteger(props.level) || props.level < RECRUIT_MIN_LEVEL || props.level > RECRUIT_MAX_LEVEL) {
      throw new ValidationError(`A recruit is of level ${RECRUIT_MIN_LEVEL} to ${RECRUIT_MAX_LEVEL}`, 'err-recruit-level');
    }
    const now = new Date();
    return new Recruit({ ...props, id: randomUUID(), rerolls: 0, rerollGold: 0, createdAt: now, updatedAt: now });
  }

  static fromProps(props: RecruitProps): Recruit {
    return new Recruit({ ...props });
  }

  get gameId() {
    return this.props.gameId;
  }

  get factionId() {
    return this.props.factionId;
  }

  get raceId() {
    return this.props.raceId;
  }

  get raceName() {
    return this.props.raceName;
  }

  get level() {
    return this.props.level;
  }

  get statistics() {
    return this.props.statistics;
  }

  get flaws(): readonly RecruitFlaw[] {
    return this.props.flaws;
  }

  /** New stats and new random flaws, paid with `gold`. */
  reroll(statistics: Record<StatKey, RolledStat>, flaws: RecruitFlaw[], gold: number): void {
    this.props = {
      ...this.props,
      statistics,
      flaws,
      rerolls: this.props.rerolls + 1,
      rerollGold: Math.round((this.props.rerollGold + gold) * 1e3) / 1e3,
      updatedAt: new Date(),
    };
  }

  getProps(): RecruitProps {
    return { ...this.props };
  }
}

/** Gold of a recruit of a race at a level, or null when the race has no costs (it can not be recruited). */
export function recruitCost(warbandCosts: number[] | null | undefined, level: number): number | null {
  const cost = warbandCosts?.[level - RECRUIT_MIN_LEVEL];
  return typeof cost === 'number' && Number.isFinite(cost) && cost >= 0 ? cost : null;
}

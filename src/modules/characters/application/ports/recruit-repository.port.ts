import type { BaseRepository } from '../../../shared/application/ports/base-repository.port.js';
import type { Recruit } from '../../domain/aggregates/recruit.js';

/** The recruits of the warbands (collection `recruits`, workspace spec 116). */
export interface RecruitRepository extends BaseRepository<Recruit> {
  /** The recruits of a faction, oldest first. */
  findByFactionId(factionId: string): Promise<Recruit[]>;

  /** Returns how many it deleted. */
  deleteByGameId(gameId: string): Promise<number>;
}

export const RECRUIT_REPOSITORY = Symbol('RecruitRepository');

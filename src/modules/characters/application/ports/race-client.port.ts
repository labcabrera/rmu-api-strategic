import type { StatKey } from '../../domain/value-objects/character-stat.vo.js';

export interface RaceClientPort {
  getRaceById(raceId: string): Promise<Race>;
}

export const RACE_CLIENT = Symbol('RaceClientPort');

export interface Race {
  id: string;
  name: string;
  realmId: string;
  realmName: string;
  archetype: string;
  sizeId: string;
  stats: Record<StatKey, number>;
  resistances: Map<string, number>;
  averageHeight: SexBasedAttribute;
  averageWeight: SexBasedAttribute;
  strideBonus: number;
  enduranceBonus: number;
  recoveryMultiplier: number;
  baseHits: number;
  baseDevPoints: number;
  baseAt: number;
  talents: string[];
  traits?: RaceTrait[];
  skillBonuses: RaceSkillBonus[];
  description: string;
  /** Workspace spec 116: gold of a recruit of the race at levels 1 to 5. */
  warbandCosts?: number[] | null;
}

export interface RaceTrait {
  id?: string;
  traitId: string;
  isTalent: boolean;
  tier?: number | null;
  specialization?: string | null;
}

export interface RaceSkillBonus {
  skillId: string;
  specialization: string | null;
  bonus: number;
}

export interface SexBasedAttribute {
  male: number;
  female: number;
}

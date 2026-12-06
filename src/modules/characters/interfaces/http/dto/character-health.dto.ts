import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import type { InjuryPoison } from '../../../domain/value-objects/poison.vo.js';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import {
  BLEEDING_CONTROLS,
  BODY_LOCATIONS,
  BODY_SIDES,
  CAST_SUPPORTS,
  HEALING_TYPES,
  INJURY_REOPEN_ON,
  PACES,
  INJURY_FLAGS,
  INJURY_SEVERITIES,
  INJURY_SOURCE_KINDS,
  INJURY_STATUSES,
  INJURY_TYPES,
  TREATMENT_PROCEDURES,
  TREATMENT_RESULTS,
} from '../../../domain/value-objects/injury.vo.js';
import type {
  BleedingControl,
  BodyLocation,
  BodySide,
  CastSupport,
  HealingType,
  Injury,
  InjuryFlag,
  InjuryReopenOn,
  InjurySeverity,
  InjurySourceKind,
  InjuryStatus,
  InjuryType,
  RollModifier,
  RuleParams,
  TreatmentContext,
  TreatmentDifficultySource,
  TreatmentHerb,
  TreatmentProcedure,
  TreatmentResult,
} from '../../../domain/value-objects/injury.vo.js';
import { CHARACTER_CONDITION_STATUSES } from '../../../domain/value-objects/character-condition.vo.js';
import type { CharacterCondition, CharacterConditionStatus } from '../../../domain/value-objects/character-condition.vo.js';
import type { HealingLogEntry, HealingLogKind } from '../../../domain/value-objects/healing-log-entry.vo.js';
import type { HealthSummary } from '../../../domain/value-objects/health-summary.vo.js';
import type { Pace } from '../../../domain/value-objects/character-movement.vo.js';
import {
  LOST_LIMB_CAUSES,
  LOST_LIMB_LOCATIONS,
  type LostLimb,
  type LostLimbCause,
  type LostLimbLocation,
} from '../../../domain/value-objects/lost-limb.vo.js';
import {
  TEMPORARY_MODIFIER_KINDS,
  TEMPORARY_MODIFIER_SOURCES,
  type CharacterTemporaryModifier,
  type TemporaryModifierKind,
  type TemporaryModifierSource,
} from '../../../domain/value-objects/temporary-modifier.vo.js';

@ApiSchema({ description: 'What caused an injury or a condition.' })
export class InjurySourceDto {
  @ApiProperty({
    type: String,
    enum: INJURY_SOURCE_KINDS,
    examples: ['critical'],
    description: 'What caused it: a critical, a fumble, fatigue, a poison, a hazard or the game master by hand',
  })
  kind: InjurySourceKind;
  @ApiPropertyOptional({ description: 'Identifier of the tactical game it happened in; null outside combat' })
  tacticalGameId?: string;
  @ApiPropertyOptional({ description: 'Name of the tactical game it happened in' })
  tacticalGameName?: string;
  @ApiPropertyOptional({ description: 'Identifier of the action of the tactical game that caused it' })
  actionId?: string;
  @ApiPropertyOptional({ description: 'Round of the tactical game it happened in' })
  round?: number;
  @ApiPropertyOptional({ description: 'Identifier of the actor who caused it' })
  attackerId?: string;
  @ApiPropertyOptional({ description: 'Name of the actor who caused it' })
  attackerName?: string;
  @ApiPropertyOptional({ examples: ['S-C-91'], description: 'Key of the critical result that caused it' })
  criticalKey?: string;
}

@ApiSchema({ description: 'Who applied a treatment.' })
export class InjuryHealerDto {
  @ApiPropertyOptional({ description: 'Identifier of the character who treats; null for an NPC or an external healer' })
  characterId?: string;
  @ApiPropertyOptional({ description: 'Identifier of the actor of the tactical game who treats; null outside combat' })
  actorId?: string;
  @ApiProperty({ description: 'Name of the healer' })
  name: string;
  @ApiPropertyOptional({ description: 'Whether the healer is somebody outside the game, hired or met' })
  external?: boolean;
  @ApiProperty({ description: 'Medicine bonus' })
  bonus: number;
  @ApiPropertyOptional({ description: 'Own penalties of a healer character, added to the roll' })
  penalty?: number;
}

@ApiSchema({ description: 'A treatment applied to an injury.' })
export class InjuryTreatmentDto {
  @ApiProperty({ description: 'Identifier of the treatment' })
  id: string;
  @ApiProperty({ type: String, enum: TREATMENT_PROCEDURES, description: 'Procedure applied' })
  procedure: TreatmentProcedure;
  @ApiProperty({ type: InjuryHealerDto, description: 'Who applied it' })
  healer: InjuryHealerDto;
  @ApiProperty({ description: 'Modifier of the difficulty of the maneuver' })
  difficulty: number;
  @ApiPropertyOptional({ enum: ['table', 'override'], description: 'Core table (or its default) or the game master' })
  difficultySource?: TreatmentDifficultySource;
  @ApiProperty({ description: 'Roll of the maneuver, with the skill bonus of the healer' })
  roll: number;
  @ApiProperty({ description: 'Roll plus difficulty and modifiers' })
  total: number;
  @ApiProperty({ type: String, enum: TREATMENT_RESULTS, description: 'Outcome of the maneuver' })
  result: TreatmentResult;
  @ApiProperty({ type: String, enum: HEALING_TYPES, description: 'Kind of healing the treatment counts as in the recovery roll' })
  healingType: HealingType;
  @ApiProperty({ description: 'Recovery roll modifier of the medical maneuver table' })
  recoveryModifier: number;
  @ApiProperty({ description: 'When it was applied (ISO 8601)' })
  at: string;
  @ApiProperty({ type: String, enum: ['tactical', 'strategic'], description: 'Whether it was applied during a combat or in the campaign' })
  context: TreatmentContext;
  @ApiPropertyOptional({ description: 'Identifier of the tactical game it happened in; null outside combat' })
  tacticalGameId?: string;
  @ApiPropertyOptional({ description: 'Heat critical severity of a cauterization, for the game master', examples: ['A'] })
  heatCritical?: string;
  @ApiPropertyOptional({ description: 'Herb used and its Medicine and recovery bonuses', type: Object })
  herb?: TreatmentHerb;
  @ApiPropertyOptional({ description: "E.g. 'completed-after-combat'" })
  note?: string;
  @ApiPropertyOptional({ type: String, enum: CAST_SUPPORTS, description: 'What holds up a cast leg' })
  castSupport?: CastSupport;
  @ApiPropertyOptional({ description: 'Recovery modifier of a salve chosen by the game master' })
  salveModifier?: number;
  @ApiPropertyOptional({ description: 'D10 of hits of the heat of a cauterization (Table 13-1c)' })
  heatHitsDice?: number;
  @ApiPropertyOptional({ description: 'The unmodified roll of a cauterization was its unusual event' })
  unusualEvent?: boolean;
}

/** Workspace spec 068: limits of a splinted or cast limb. */
@ApiSchema({ description: 'What a splinted or cast limb is limited to.' })
export class InjuryLimitsDto {
  @ApiPropertyOptional({ type: String, enum: PACES, nullable: true, description: 'Fastest pace' })
  pace?: Pace | null;
  @ApiPropertyOptional({ description: 'The limb cannot be used' })
  limbUnusable?: boolean;
  @ApiPropertyOptional({ type: Number, nullable: true, description: 'Factor of the maneuver penalty of the injury', examples: [0.5] })
  maneuverPenaltyFactor?: number | null;
}

/** Workspace spec 068: rounds of a tactical game when a tourniquet was tightened and loosened. */
@ApiSchema({ description: 'Rounds in which a tourniquet was tightened and loosened.' })
export class InjuryTourniquetDto {
  @ApiProperty({ description: 'Round of the tactical game in which the tourniquet was tightened' })
  tightSince: number;
  @ApiProperty({ type: Number, nullable: true, description: 'Round in which it was last loosened; null when it never was' })
  loosenedAt: number | null;
}

/** Workspace spec 079, C2: a strenuous activity failed while the injury recovered. */
@ApiSchema({ description: 'A strenuous activity that failed while an injury recovered.' })
export class InjuryStrenuousFailureDto {
  @ApiProperty({ description: 'When the strenuous activity failed (ISO 8601)' })
  at: string;
  @ApiProperty({ description: 'An absolute failure doubled the penalty' })
  absolute: boolean;
  @ApiPropertyOptional({ description: 'Latest treatment when it failed: the next recovery roll needs a newer one' })
  treatmentId?: string;
  @ApiPropertyOptional({ description: 'Penalty before an absolute failure doubled it' })
  previousPenalty?: number;
}

/** Workspace spec 079, C1: a limb the character lost for good. */
@ApiSchema({ description: 'A limb a character has lost.' })
export class LostLimbDto {
  @ApiProperty({ type: String, enum: LOST_LIMB_LOCATIONS, description: 'Limb lost: an arm or a leg' })
  location: LostLimbLocation;
  @ApiProperty({ type: String, enum: ['left', 'right'], description: 'Side of the body, for an arm or a leg' })
  side: BodySide;
  @ApiProperty({ description: 'When it was lost (ISO 8601)' })
  at: string;
  @ApiPropertyOptional({ type: String, enum: LOST_LIMB_CAUSES, description: 'How it was lost: an amputation or an injury' })
  cause?: LostLimbCause;
  @ApiPropertyOptional({ description: 'Day of the campaign' })
  gameDay?: number;
  @ApiPropertyOptional({ description: 'Identifier of the tactical game it happened in; null outside combat' })
  tacticalGameId?: string;
  @ApiPropertyOptional({ description: 'Identifier of the injury that took the limb; null for a plain amputation' })
  injuryId?: string;

  static fromEntity(entity: LostLimb): LostLimbDto {
    return Object.assign(new LostLimbDto(), entity);
  }
}

/** Workspace spec 068: a lasting morale or fear modifier and the day of the campaign it expires. */
@ApiSchema({ description: 'A temporary morale or fear modifier of a character.' })
export class TemporaryModifierDto {
  @ApiProperty({ description: 'Identifier of the modifier' })
  id: string;
  @ApiProperty({ type: String, enum: TEMPORARY_MODIFIER_KINDS, description: 'What it modifies: morale maneuvers or fear resistance rolls' })
  kind: TemporaryModifierKind;
  @ApiProperty({ examples: [5], description: 'Bonus or penalty it gives' })
  value: number;
  @ApiProperty({ type: String, enum: TEMPORARY_MODIFIER_SOURCES, description: 'What gave it' })
  source: TemporaryModifierSource;
  @ApiProperty({ type: Number, nullable: true, description: 'Days it lasts; null until the game master removes it' })
  days: number | null;
  @ApiProperty({ description: 'When it was given (ISO 8601)' })
  createdAt: string;
  @ApiProperty({ type: String, nullable: true, description: 'Identifier of the tactical game it happened in; null outside combat' })
  tacticalGameId: string | null;
  @ApiProperty({ type: Number, nullable: true, description: 'First day of the campaign it no longer applies; null until removed' })
  expiresGameDay: number | null;

  static fromEntity(entity: CharacterTemporaryModifier): TemporaryModifierDto {
    return Object.assign(new TemporaryModifierDto(), entity);
  }
}

@ApiSchema({ description: 'Result of the recovery roll of an injury.' })
export class InjuryRecoveryDto {
  @ApiProperty({ description: 'Recovery roll' })
  roll: number;
  @ApiProperty({ description: 'Sum of the modifiers of the roll' })
  modifiers: number;
  @ApiPropertyOptional({ description: 'The modifiers entry by entry, with their rules', type: [Object] })
  breakdown?: RollModifier[];
  @ApiPropertyOptional({ description: 'Where the days come from: table column and multipliers', type: Object })
  days?: RuleParams;
  @ApiProperty({ description: 'Roll plus modifiers' })
  total: number;
  @ApiProperty({ description: 'Days by the type and severity of the injury, before multipliers' })
  baseDays: number;
  @ApiProperty({ description: 'Multiplier of the days by the race and talents of the character' })
  multiplier: number;
  @ApiProperty({ description: 'Days the injury takes to heal, rounded up, at least 1' })
  totalDays: number;
  @ApiProperty({ description: 'Days of rest still needed' })
  remainingDays: number;
  @ApiProperty({ description: 'When the recovery began (ISO 8601)' })
  startedAt: string;
  @ApiPropertyOptional({ description: 'Treatment the roll used: one recovery roll per treatment' })
  treatmentId?: string;
  @ApiPropertyOptional({ description: 'Rolled without care: the injury becomes permanent when the recovery ends' })
  untreated?: boolean;
}

@ApiSchema({ description: 'Penalty an injury leaves for good.' })
export class InjuryPermanentDto {
  @ApiProperty({ description: 'Penalty that stays for good' })
  penalty: number;
  @ApiPropertyOptional({ description: 'Permanent injury roll that set it' })
  roll?: number;
}

@ApiSchema({ description: 'An injury of a character.' })
export class InjuryDto {
  @ApiProperty({ description: 'Identifier of the injury' })
  id: string;
  @ApiProperty({ type: String, enum: INJURY_TYPES, description: 'Kind of injury' })
  type: InjuryType;
  @ApiProperty({ type: String, enum: INJURY_SEVERITIES, description: 'How serious it is' })
  severity: InjurySeverity;
  @ApiPropertyOptional({ type: String, enum: BODY_LOCATIONS, description: 'Part of the body injured' })
  location?: BodyLocation;
  @ApiPropertyOptional({ type: String, enum: BODY_SIDES, description: 'Side of the body, for an arm or a leg' })
  side?: BodySide;
  @ApiProperty({ examples: [-20], description: 'Penalty to maneuvers it gives now, as a negative number' })
  penalty: number;
  @ApiProperty({ examples: [-30], description: 'Penalty it gave when it was suffered; recovery takes it down from there' })
  initialPenalty: number;
  @ApiPropertyOptional({ description: 'Hits lost each round while it bleeds' })
  bleeding?: number;
  @ApiPropertyOptional({ type: String, enum: BLEEDING_CONTROLS, description: 'How the bleeding was stopped; null while it is not' })
  bleedingControl?: BleedingControl;
  @ApiPropertyOptional({ enum: INJURY_FLAGS, isArray: true, description: 'Lasting risks of the injury, such as the loss of the limb' })
  flags?: InjuryFlag[];
  @ApiPropertyOptional({ description: 'Free text about the injury' })
  description?: string;
  @ApiProperty({ type: InjurySourceDto, description: 'What caused the injury' })
  source: InjurySourceDto;
  @ApiProperty({ type: [InjuryTreatmentDto], description: 'Treatments applied, oldest first' })
  treatments: InjuryTreatmentDto[];
  @ApiPropertyOptional({ type: InjuryRecoveryDto, description: 'Result of the recovery roll; null until it is rolled' })
  recovery?: InjuryRecoveryDto;
  @ApiPropertyOptional({ type: InjuryPermanentDto, description: 'Penalty that stays after healing; null when there is none' })
  permanent?: InjuryPermanentDto;
  @ApiPropertyOptional({ type: Object, description: 'A poisoning: stages, RR and antidotes' })
  poison?: InjuryPoison;
  @ApiProperty({ type: String, enum: INJURY_STATUSES, description: 'Whether it is active, recovering, permanent or healed' })
  status: InjuryStatus;
  @ApiProperty({ description: 'When it was created (ISO 8601)' })
  createdAt: string;
  @ApiPropertyOptional({ description: 'When it was last changed (ISO 8601)' })
  updatedAt?: string;
  @ApiPropertyOptional({ description: 'When it healed (ISO 8601); null until then' })
  healedAt?: string;
  @ApiPropertyOptional({ description: 'Day of the campaign when it was received' })
  gameDay?: number;
  @ApiPropertyOptional({ type: InjuryLimitsDto, nullable: true, description: 'Limits of a splint or a cast' })
  limits?: InjuryLimitsDto | null;
  @ApiPropertyOptional({ type: String, enum: INJURY_REOPEN_ON, nullable: true, description: 'What reopens the wound' })
  reopenOn?: InjuryReopenOn | null;
  @ApiPropertyOptional({ type: InjuryTourniquetDto, nullable: true, description: 'Tourniquet on the wound' })
  tourniquet?: InjuryTourniquetDto | null;
  @ApiPropertyOptional({ type: InjuryStrenuousFailureDto, nullable: true, description: 'Failed strenuous activity' })
  strenuousFailure?: InjuryStrenuousFailureDto | null;

  static fromEntity(entity: Injury): InjuryDto {
    return Object.assign(new InjuryDto(), entity, { treatments: [...(entity.treatments || [])] });
  }
}

@ApiSchema({ description: 'A condition of a character, such as being unconscious or dead.' })
export class CharacterConditionDto {
  @ApiProperty({ description: 'Identifier of the condition' })
  id: string;
  @ApiProperty({
    type: String,
    enum: CHARACTER_CONDITION_STATUSES,
    description: 'What the character suffers: unconscious, unconscious for good or dead',
  })
  status: CharacterConditionStatus;
  @ApiProperty({ type: InjurySourceDto, description: 'What caused it' })
  source: InjurySourceDto;
  @ApiPropertyOptional({ description: 'Free text about the condition' })
  description?: string;
  @ApiProperty({ description: 'When it was created (ISO 8601)' })
  createdAt: string;
  @ApiPropertyOptional({ description: 'When the game master resolved it (ISO 8601); null while it lasts' })
  resolvedAt?: string;
  @ApiPropertyOptional({ description: 'Day of the campaign when it began: the day of a death' })
  gameDay?: number;

  static fromEntity(entity: CharacterCondition): CharacterConditionDto {
    return Object.assign(new CharacterConditionDto(), entity);
  }
}

@ApiSchema({ description: 'Totals of the injuries of a character.' })
export class HealthSummaryDto {
  @ApiProperty({ description: 'Sum of the active, recovering and permanent injury penalties', examples: [-25] })
  injuryPenalty: number;
  @ApiProperty({ description: 'Active or recovering injuries', examples: [2] })
  activeInjuries: number;
  @ApiProperty({ description: 'Hits per round of the injuries that are not healed', examples: [0] })
  bleeding: number;

  static fromEntity(entity: HealthSummary): HealthSummaryDto {
    return Object.assign(new HealthSummaryDto(), entity);
  }
}

@ApiSchema({ description: 'An entry of the healing log of a character.' })
export class HealingLogEntryDto {
  @ApiProperty({ description: 'Identifier of the entry' })
  id: string;
  @ApiProperty({ description: 'When it happened (ISO 8601)' })
  at: string;
  @ApiProperty({
    type: String,
    enum: ['tactical-outcome', 'treatment', 'recovery-roll', 'permanent-roll', 'rest', 'manual', 'herb', 'amputation', 'strenuous-failure'],
    description: 'What happened: a treatment, a roll, a rest, an outcome of a combat and so on',
  })
  kind: HealingLogKind;
  @ApiPropertyOptional({ description: 'Identifier of the injury it is about; null when it is about the whole character' })
  injuryId?: string;
  @ApiPropertyOptional({ description: 'Identifier of the tactical game it happened in; null outside combat' })
  tacticalGameId?: string;
  @ApiPropertyOptional({ description: 'Name of who treated; null when nobody did' })
  healerName?: string;
  @ApiPropertyOptional({ description: 'Day of the campaign when it happened' })
  gameDay?: number;
  @ApiProperty({ type: Object, description: 'Data to render with i18n' })
  summary: Record<string, unknown>;

  static fromEntity(entity: HealingLogEntry): HealingLogEntryDto {
    return Object.assign(new HealingLogEntryDto(), entity);
  }
}

@ApiSchema({ description: 'A page of the healing log of a character.' })
export class HealingLogPageDto {
  @ApiProperty({ type: [HealingLogEntryDto], description: 'Entries of the page asked for' })
  content: HealingLogEntryDto[];

  @ApiProperty({ type: PaginationDto, description: 'Position of the page and totals of the search' })
  pagination: PaginationDto;
}

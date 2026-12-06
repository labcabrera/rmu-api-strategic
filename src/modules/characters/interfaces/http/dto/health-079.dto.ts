import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AmputateLimbCommand, StrenuousFailureCommand } from '../../../application/cqrs/commands/health-079.commands.js';
import type { AmputationResult } from '../../../application/cqrs/handlers/health-079.handlers.js';
import { AMPUTATION_METHODS, type AmputationMethod } from '../../../domain/services/healing/amputation-rules.js';
import { BODY_SIDES, type BodySide } from '../../../domain/value-objects/injury.vo.js';
import { LOST_LIMB_LOCATIONS, type LostLimbLocation } from '../../../domain/value-objects/lost-limb.vo.js';
import { CharacterDto } from './character.dto.js';
import { LostLimbDto } from './character-health.dto.js';
import { ExternalHealerDto } from './treat-injury.dto.js';

/** Workspace spec 079, C1: an amputation with a Medicine roll. */
@ApiSchema({ description: 'Amputation of an arm or a leg, with its Medicine roll.' })
export class AmputateLimbDto {
  @ApiProperty({ type: String, enum: AMPUTATION_METHODS, description: 'surgical (-50, hours) or emergency (-30, cauterized)' })
  @IsIn(AMPUTATION_METHODS)
  method: AmputationMethod;

  @ApiProperty({ type: String, enum: LOST_LIMB_LOCATIONS, description: 'Limb to amputate: an arm or a leg' })
  @IsIn(LOST_LIMB_LOCATIONS)
  location: LostLimbLocation;

  @ApiProperty({ type: String, enum: BODY_SIDES, description: 'Side of the body, for an arm or a leg' })
  @IsIn(BODY_SIDES)
  side: BodySide;

  @ApiPropertyOptional({ description: 'Surgical only: the stump is cauterized (adds a burn injury). Emergency always is' })
  @IsBoolean()
  @IsOptional()
  cauterized?: boolean;

  @ApiPropertyOptional({ description: 'The injury that costs the limb: its bleeding and tourniquet end' })
  @IsString()
  @IsOptional()
  injuryId?: string;

  @ApiPropertyOptional({ description: 'Healer character of the same strategic game (the patient itself is allowed)' })
  @IsString()
  @IsOptional()
  healerCharacterId?: string;

  @ApiPropertyOptional({ type: ExternalHealerDto, description: 'External healer, when there is no healer character' })
  @ValidateNested()
  @Type(() => ExternalHealerDto)
  @IsOptional()
  healer?: ExternalHealerDto;

  @ApiProperty({ description: 'Open-ended Medicine roll', examples: [84] })
  @IsInt()
  roll: number;

  @ApiPropertyOptional({ description: 'Difficulty modifier chosen by the game master; the one of the method by default' })
  @IsInt()
  @IsOptional()
  difficulty?: number;

  static toCommand(characterId: string, dto: AmputateLimbDto, userId: string, roles: string[]): AmputateLimbCommand {
    return new AmputateLimbCommand(
      characterId,
      dto.method,
      dto.location,
      dto.side,
      dto.cauterized,
      dto.injuryId,
      dto.healerCharacterId,
      dto.healer,
      dto.roll,
      dto.difficulty,
      userId,
      roles,
    );
  }
}

@ApiSchema({ description: 'Critical a failed amputation causes.' })
export class AmputationCriticalDto {
  @ApiProperty({ examples: ['S'], description: 'Type of the critical the failed amputation causes' })
  criticalType: string;
  @ApiProperty({ examples: ['D'], description: 'Severity of that critical' })
  criticalSeverity: string;
  @ApiProperty({ description: 'Results to move on the table (one lower)', examples: [-1] })
  resultShift: number;
}

@ApiSchema({ description: 'What a failed amputation causes.' })
export class AmputationConsequenceDto {
  @ApiPropertyOptional({ type: AmputationCriticalDto, description: 'Failure: the critical the game master rolls' })
  critical?: AmputationCriticalDto;
  @ApiPropertyOptional({ type: Object, description: 'Absolute failure: system shock, death in `dice`d10 rounds' })
  systemShock?: { dice: number };
}

@ApiSchema({ description: 'Result of an amputation.' })
export class AmputationResultDto {
  @ApiProperty({ type: CharacterDto, description: 'The character after the amputation' })
  character: CharacterDto;
  @ApiProperty({ type: LostLimbDto, description: 'The limb lost; null when the amputation failed' })
  lostLimb: LostLimbDto;
  @ApiProperty({
    enum: ['absolute-failure', 'failure', 'partial-success', 'success', 'absolute-success'],
    description: 'Outcome of the Medicine maneuver',
  })
  result: string;
  @ApiProperty({ description: 'Roll of the maneuver sent' })
  roll: number;
  @ApiProperty({ description: 'Modifier of the difficulty: surgical or emergency' })
  difficulty: number;
  @ApiProperty({ description: 'Roll plus difficulty and modifiers' })
  total: number;
  @ApiProperty({ type: [Object], description: 'The total entry by entry with its rules' })
  breakdown: object[];
  @ApiProperty({ type: [String], description: 'Identifiers of the injuries of the limb the amputation closed' })
  injuryIds: string[];
  @ApiProperty({ type: AmputationConsequenceDto, description: 'What a failure causes; null on a success' })
  consequence: AmputationConsequenceDto;

  static from(result: AmputationResult): AmputationResultDto {
    return Object.assign(new AmputationResultDto(), {
      character: CharacterDto.fromEntity(result.character),
      lostLimb: LostLimbDto.fromEntity(result.lostLimb),
      result: result.result,
      roll: result.roll,
      difficulty: result.difficulty,
      total: result.total,
      breakdown: result.breakdown,
      injuryIds: result.injuryIds,
      consequence: result.consequence,
    });
  }
}

/** Workspace spec 079, C2: a strenuous activity failed while the injury recovered. */
@ApiSchema({ description: 'A failed strenuous activity during the recovery of an injury.' })
export class StrenuousFailureDto {
  @ApiPropertyOptional({ description: 'Absolute failure: the penalty left doubles', default: false })
  @IsBoolean()
  @IsOptional()
  absolute?: boolean;

  static toCommand(characterId: string, injuryId: string, dto: StrenuousFailureDto, userId: string, roles: string[]) {
    return new StrenuousFailureCommand(characterId, injuryId, dto.absolute ?? false, userId, roles);
  }
}

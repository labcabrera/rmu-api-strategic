import { ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator';
import { UpdateInjuryCommand } from '../../../application/cqrs/commands/update-injury.command.js';
import {
  BLEEDING_CONTROLS,
  BODY_LOCATIONS,
  BODY_SIDES,
  INJURY_FLAGS,
  INJURY_SEVERITIES,
  INJURY_STATUSES,
  INJURY_TYPES,
  PACES,
} from '../../../domain/value-objects/injury.vo.js';
import type { Pace } from '../../../domain/value-objects/character-movement.vo.js';
import type {
  BleedingControl,
  BodyLocation,
  BodySide,
  InjuryFlag,
  InjurySeverity,
  InjuryStatus,
  InjuryType,
} from '../../../domain/value-objects/injury.vo.js';

@ApiSchema({ description: 'Permanent penalty of an injury, set by hand.' })
export class UpdateInjuryPermanentDto {
  @ApiPropertyOptional({ description: 'Permanent penalty (negative)', examples: [-10] })
  @IsInt()
  penalty: number;

  @ApiPropertyOptional({ description: 'Permanent injury roll that set the penalty' })
  @IsInt()
  @IsOptional()
  roll?: number;
}

/** Workspace spec 068: limits of a splinted or cast limb, set by the game master. */
@ApiSchema({ description: 'Limits of a splinted or cast limb, set by hand.' })
export class UpdateInjuryLimitsDto {
  @ApiPropertyOptional({
    type: String,
    enum: PACES,
    nullable: true,
    description: 'Fastest pace a splinted or cast leg allows; null for no limit',
  })
  @IsIn(PACES)
  @IsOptional()
  pace?: Pace | null;

  @ApiPropertyOptional({ description: 'Whether the limb cannot be used' })
  @IsBoolean()
  @IsOptional()
  limbUnusable?: boolean;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    examples: [0.5],
    description: 'Factor the maneuver penalty of the injury is multiplied by; null for none',
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  maneuverPenaltyFactor?: number | null;
}

@ApiSchema({ description: 'Changes to an injury. Only the fields sent are changed.' })
export class UpdateInjuryDto {
  @ApiPropertyOptional({ type: String, enum: INJURY_TYPES, description: 'Kind of injury' })
  @IsIn(INJURY_TYPES)
  @IsOptional()
  type?: InjuryType;

  @ApiPropertyOptional({ type: String, enum: INJURY_SEVERITIES, description: 'How serious it is' })
  @IsIn(INJURY_SEVERITIES)
  @IsOptional()
  severity?: InjurySeverity;

  @ApiPropertyOptional({ type: String, enum: BODY_LOCATIONS, description: 'Part of the body injured' })
  @IsIn(BODY_LOCATIONS)
  @IsOptional()
  location?: BodyLocation;

  @ApiPropertyOptional({ type: String, enum: BODY_SIDES, description: 'Side of the body, for an arm or a leg' })
  @IsIn(BODY_SIDES)
  @IsOptional()
  side?: BodySide;

  @ApiPropertyOptional({ examples: [-20], description: 'Penalty to maneuvers it gives now, as a negative number' })
  @IsInt()
  @IsOptional()
  penalty?: number;

  @ApiPropertyOptional({ examples: [-30], description: 'Penalty it gave when it was suffered' })
  @IsInt()
  @IsOptional()
  initialPenalty?: number;

  @ApiPropertyOptional({ description: 'Hits lost each round while it bleeds' })
  @IsInt()
  @Min(0)
  @IsOptional()
  bleeding?: number;

  @ApiPropertyOptional({ type: String, enum: BLEEDING_CONTROLS, description: 'How the bleeding was stopped; null while it is not' })
  @IsIn(BLEEDING_CONTROLS)
  @IsOptional()
  bleedingControl?: BleedingControl;

  @ApiPropertyOptional({ enum: INJURY_FLAGS, isArray: true, description: 'Lasting risks of the injury, such as the loss of the limb' })
  @IsArray()
  @IsIn(INJURY_FLAGS, { each: true })
  @IsOptional()
  flags?: InjuryFlag[];

  @ApiPropertyOptional({ description: 'Free text about the injury' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ type: UpdateInjuryPermanentDto, description: 'Permanent part (e.g. 100% of an untreated injury)' })
  @ValidateNested()
  @Type(() => UpdateInjuryPermanentDto)
  @IsOptional()
  permanent?: UpdateInjuryPermanentDto;

  @ApiPropertyOptional({ type: String, enum: INJURY_STATUSES, description: 'Whether it is active, recovering, permanent or healed' })
  @IsIn(INJURY_STATUSES)
  @IsOptional()
  status?: InjuryStatus;

  @ApiPropertyOptional({
    type: UpdateInjuryLimitsDto,
    nullable: true,
    description: 'Limits of a splint or a cast; null removes them',
  })
  @ValidateNested()
  @Type(() => UpdateInjuryLimitsDto)
  @IsOptional()
  limits?: UpdateInjuryLimitsDto | null;

  static toCommand(characterId: string, injuryId: string, dto: UpdateInjuryDto, userId: string, roles: string[]): UpdateInjuryCommand {
    return new UpdateInjuryCommand(
      characterId,
      injuryId,
      {
        type: dto.type,
        severity: dto.severity,
        location: dto.location,
        side: dto.side,
        penalty: dto.penalty,
        initialPenalty: dto.initialPenalty,
        bleeding: dto.bleeding,
        bleedingControl: dto.bleedingControl,
        flags: dto.flags,
        description: dto.description,
        permanent: dto.permanent ? { penalty: -Math.abs(dto.permanent.penalty) || 0, roll: dto.permanent.roll } : undefined,
        status: dto.status,
        limits: UpdateInjuryDto.toLimits(dto.limits),
      },
      userId,
      roles,
    );
  }

  private static toLimits(limits: UpdateInjuryLimitsDto | null | undefined) {
    if (limits === null) return null;
    if (!limits) return undefined;
    return {
      ...(limits.pace !== undefined ? { pace: limits.pace } : {}),
      ...(limits.limbUnusable !== undefined ? { limbUnusable: limits.limbUnusable } : {}),
      ...(limits.maneuverPenaltyFactor !== undefined ? { maneuverPenaltyFactor: limits.maneuverPenaltyFactor } : {}),
    };
  }
}

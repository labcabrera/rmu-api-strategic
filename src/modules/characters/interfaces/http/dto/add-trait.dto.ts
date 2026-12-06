import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { TRAIT_ACQUISITION_TYPES, type TraitAcquisitionType } from '../../../domain/value-objects/character-trait.vo.js';
import { AddTraitCommand } from '../../../application/cqrs/commands/add-trait.command.js';
import { DEV_POINTS_POOL_CHOICES, type DevPointsPoolChoice } from '../../../domain/services/dev-points/dev-points-spending.service.js';
import { MULTILINGUAL_SKILL_IDS, type MultilingualSkillId } from '../../../domain/services/traits/multilingual.js';
import { DEV_POINTS_POOL_DESCRIPTION } from './dev-points-pool.dto.js';

@ApiSchema({ description: 'Ranks in a language granted by a talent.' })
export class LanguageRanksDto {
  @ApiProperty({ enum: MULTILINGUAL_SKILL_IDS, description: 'Spoken or written language', examples: ['language-spoken'] })
  @IsIn(MULTILINGUAL_SKILL_IDS)
  skillId: MultilingualSkillId;

  @ApiProperty({ description: 'Language: a key of the language enumeration', examples: ['common'] })
  @IsString()
  @IsNotEmpty()
  specialization: string;

  @ApiProperty({ description: 'Ranks of the talent in this skill', examples: [5] })
  @IsInt()
  @Min(1)
  ranks: number;
}

/** Workspace spec 077, C11: the prerequisite the game master grants (training or milestone). */
@ApiSchema({ description: 'A prerequisite of a talent the game master grants.' })
export class TraitPrerequisiteDto {
  @ApiProperty({
    enum: TRAIT_ACQUISITION_TYPES,
    description: 'Prerequisite type of the catalog met by the new tiers',
    examples: ['training'],
  })
  @IsIn(TRAIT_ACQUISITION_TYPES)
  type: TraitAcquisitionType;

  @ApiPropertyOptional({ description: 'What the game master writes about it', examples: ['Trained by the guild'] })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

/** Workspace spec 077, C11: the talent of the character a flaw is taken with. */
@ApiSchema({ description: 'The talent a flaw is taken with.' })
export class TraitLinkDto {
  @ApiProperty({ description: 'Talent of the character', examples: ['prodigy'] })
  @IsString()
  @IsNotEmpty()
  traitId: string;

  @ApiPropertyOptional({ description: 'Specialization of the talent', examples: ['perception'] })
  @IsOptional()
  @IsString()
  specialization?: string;
}

/** Workspace spec 077, C12. */
@ApiSchema({ description: 'Situations a trait is limited to.' })
export class TraitRestrictionDto {
  @ApiProperty({ description: 'The situations the trait acts in', examples: ['Only underground'] })
  @IsString()
  @MaxLength(500)
  note: string;
}

@ApiSchema({ description: 'A talent or flaw to add to a character.' })
export class AddTraitDto {
  @ApiProperty({ description: 'Trait identifier', examples: ['prodigy'] })
  @IsString()
  @IsNotEmpty()
  traitId: string;

  @ApiProperty({ type: Number, description: 'Trait tier', examples: [2] })
  @IsNumber()
  @IsOptional()
  tier: number | undefined;

  @ApiProperty({ type: String, description: 'Trait value', examples: ['body-development'] })
  @IsString()
  @IsOptional()
  specialization: string | undefined;

  @ApiPropertyOptional({ enum: DEV_POINTS_POOL_CHOICES, default: 'auto', description: DEV_POINTS_POOL_DESCRIPTION })
  @IsOptional()
  @IsIn(DEV_POINTS_POOL_CHOICES)
  pool?: DevPointsPoolChoice;

  @ApiPropertyOptional({
    type: [LanguageRanksDto],
    description: 'Multilingual only: 10 ranks in one language or 5 in each of two, split between spoken and written as the player likes',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => LanguageRanksDto)
  languageRanks?: LanguageRanksDto[];

  @ApiPropertyOptional({
    type: TraitPrerequisiteDto,
    description: 'Game option talentPurchaseRules: the prerequisite the new tiers meet; training and milestone only by the game master',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => TraitPrerequisiteDto)
  prerequisite?: TraitPrerequisiteDto;

  @ApiPropertyOptional({ type: TraitLinkDto, description: 'Flaws only: the talent it is taken with, among its Possible Flaws' })
  @IsOptional()
  @ValidateNested()
  @Type(() => TraitLinkDto)
  linkedTo?: TraitLinkDto;

  @ApiPropertyOptional({
    type: TraitRestrictionDto,
    description: 'Game master only: the trait only acts in some situations; it costs half and its sheet effects do not apply',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => TraitRestrictionDto)
  restricted?: TraitRestrictionDto;

  static toCommand(characterId: string, dto: AddTraitDto, userId: string, roles: string[]): AddTraitCommand {
    return new AddTraitCommand(
      characterId,
      dto.traitId,
      dto.tier,
      dto.specialization,
      userId,
      roles,
      dto.pool ?? 'auto',
      dto.languageRanks?.map(entry => ({ skillId: entry.skillId, specialization: entry.specialization, ranks: entry.ranks })),
      {
        ...(dto.prerequisite
          ? { prerequisite: { type: dto.prerequisite.type, ...(dto.prerequisite.note ? { note: dto.prerequisite.note } : {}) } }
          : {}),
        ...(dto.linkedTo
          ? {
              linkedTo: {
                traitId: dto.linkedTo.traitId,
                ...(dto.linkedTo.specialization ? { specialization: dto.linkedTo.specialization } : {}),
              },
            }
          : {}),
        ...(dto.restricted ? { restricted: { note: dto.restricted.note } } : {}),
      },
    );
  }
}

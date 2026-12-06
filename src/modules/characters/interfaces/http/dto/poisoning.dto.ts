import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { GiveAntidoteCommand, PoisonCharacterCommand } from '../../../application/cqrs/commands/poisoning.commands.js';
import type { GiveAntidoteResult, PoisonCharacterResult } from '../../../application/cqrs/handlers/poisoning.handlers.js';
import type { PoisonRrModifier } from '../../../domain/services/healing/poison-rr.js';
import {
  ANTIDOTE_SOURCES,
  ANY_POISON,
  type AntidoteSource,
  POISON_CATEGORIES,
  POISON_FORMS,
  POISON_SEVERITIES,
  type PoisonCategory,
  type PoisonData,
  type PoisonForm,
  type PoisonSeverity,
} from '../../../domain/value-objects/poison.vo.js';
import { CharacterDto } from './character.dto.js';

@ApiSchema({ description: 'A range of values of a poison.' })
export class PoisonRangeDto {
  @ApiProperty({ examples: [1], description: 'Lowest value' })
  @IsInt()
  min: number;

  @ApiProperty({ examples: [10], description: 'Highest value' })
  @IsInt()
  max: number;
}

@ApiSchema({ description: 'A poison a character is exposed to.' })
export class PoisonDataDto implements PoisonData {
  @ApiPropertyOptional({ description: 'Catalog item of the poison' })
  @IsOptional()
  @IsString()
  itemTypeId?: string;

  @ApiProperty({ examples: ['Sleeping draught'], description: 'Name of the poison' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name: string;

  @ApiProperty({ type: String, enum: POISON_CATEGORIES, description: 'Category of the poison, which decides its effects' })
  @IsIn(POISON_CATEGORIES)
  category: PoisonCategory;

  @ApiProperty({ examples: [5], description: 'Level of the poison, the attack level of the resistance roll' })
  @IsInt()
  @Min(0)
  level: number;

  @ApiPropertyOptional({ type: String, enum: POISON_FORMS, description: 'How it gets into the body' })
  @IsOptional()
  @IsIn(POISON_FORMS)
  form?: PoisonForm;

  @ApiPropertyOptional({ type: String, enum: POISON_SEVERITIES, nullable: true, description: 'Worst severity the poison can reach' })
  @IsOptional()
  @IsIn(POISON_SEVERITIES)
  maxSeverity?: PoisonSeverity | null;

  @ApiPropertyOptional({ type: PoisonRangeDto, nullable: true, description: 'Range of the hits it takes at once' })
  @IsOptional()
  @ValidateNested()
  @Type(() => PoisonRangeDto)
  immediateHits?: PoisonRangeDto | null;

  @ApiPropertyOptional({ type: PoisonRangeDto, nullable: true, description: 'Onset of the mild stage, in rounds' })
  @IsOptional()
  @ValidateNested()
  @Type(() => PoisonRangeDto)
  onsetRounds?: PoisonRangeDto | null;
}

@ApiSchema({ description: 'A modifier of the resistance roll against a poison.' })
export class PoisonRrModifierDto implements PoisonRrModifier {
  @ApiProperty({ examples: ['half-dose'], description: 'Key of the modifier' })
  @IsString()
  key: string;

  @ApiProperty({ examples: [50], description: 'Bonus or penalty it gives to the resistance roll' })
  @IsNumber()
  value: number;
}

/** `POST /v1/characters/:id/poisonings` (workspace spec 042). */
@ApiSchema({ description: 'Exposure of a character to a poison, with its resistance roll.' })
export class PoisonCharacterDto {
  @ApiProperty({ type: PoisonDataDto, description: 'The poison the character is exposed to' })
  @ValidateNested()
  @Type(() => PoisonDataDto)
  poison: PoisonDataDto;

  @ApiPropertyOptional({ description: 'Open-ended roll; missing, the server rolls it' })
  @IsOptional()
  @IsNumber()
  roll?: number;

  @ApiPropertyOptional({ description: 'Poison RR bonus; missing, the one of the sheet' })
  @IsOptional()
  @IsNumber()
  bonus?: number;

  @ApiPropertyOptional({ type: [PoisonRrModifierDto], description: 'Modifiers of the resistance roll' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PoisonRrModifierDto)
  modifiers?: PoisonRrModifierDto[];

  static toCommand(characterId: string, dto: PoisonCharacterDto, userId: string, roles: string[]): PoisonCharacterCommand {
    return new PoisonCharacterCommand(characterId, { ...dto.poison }, dto.roll, dto.modifiers ?? [], dto.bonus, userId, roles);
  }
}

/** `POST /v1/characters/:id/injuries/:injuryId/antidote` (workspace spec 042). */
@ApiSchema({ description: 'An antidote given for a poisoning.' })
export class GiveAntidoteDto {
  @ApiProperty({ type: String, enum: ANTIDOTE_SOURCES, description: 'Where the antidote comes from' })
  @IsIn(ANTIDOTE_SOURCES)
  source: AntidoteSource;

  @ApiPropertyOptional({ description: 'item: the antidote of a character of the game; one dose is spent' })
  @IsOptional()
  @IsString()
  itemId?: string;

  @ApiPropertyOptional({ description: 'external and magic: what it is' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ type: [String], description: `Poison categories it cures, or ${ANY_POISON}` })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsIn([...POISON_CATEGORIES, ANY_POISON], { each: true })
  categories?: string[];

  @ApiPropertyOptional({ description: 'Level of the antidote' })
  @IsOptional()
  @IsInt()
  @Min(0)
  level?: number;

  @ApiPropertyOptional({ nullable: true, description: 'Hours since the poisoning' })
  @IsOptional()
  @IsNumber()
  withinHours?: number | null;

  static toCommand(characterId: string, injuryId: string, dto: GiveAntidoteDto, userId: string, roles: string[]): GiveAntidoteCommand {
    return new GiveAntidoteCommand(characterId, injuryId, { ...dto }, userId, roles);
  }
}

@ApiSchema({ description: 'Result of the exposure of a character to a poison.' })
export class PoisonCharacterResultDto {
  @ApiProperty({ type: CharacterDto, description: 'The character after the exposure' })
  character: CharacterDto;

  @ApiProperty({ type: Object, description: 'roll, bonus, attack level, breakdown, total, required, resisted, failure, severity' })
  rr: PoisonCharacterResult['rr'];

  @ApiPropertyOptional({ description: 'The poisoning, when the RR failed' })
  injuryId?: string;

  static from(result: PoisonCharacterResult): PoisonCharacterResultDto {
    const dto = new PoisonCharacterResultDto();
    dto.character = CharacterDto.fromEntity(result.character);
    dto.rr = result.rr;
    dto.injuryId = result.injury?.id;
    return dto;
  }
}

@ApiSchema({ description: 'Result of an antidote.' })
export class AntidoteResultDto {
  @ApiProperty({ type: CharacterDto, description: 'The character after the antidote' })
  character: CharacterDto;

  @ApiProperty({ description: 'Identifier of the poisoning treated' })
  injuryId: string;

  @ApiProperty({ description: 'Whether the antidote stopped the poison' })
  neutralized: boolean;

  static from(result: GiveAntidoteResult): AntidoteResultDto {
    const dto = new AntidoteResultDto();
    dto.character = CharacterDto.fromEntity(result.character);
    dto.injuryId = result.injury.id;
    dto.neutralized = result.neutralized;
    return dto;
  }
}

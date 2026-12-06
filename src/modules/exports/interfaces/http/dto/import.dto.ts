import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';
import type { ImportPreview, ImportResult } from '../../../application/services/import.service.js';
import { toStrictBoolean } from '../../../../shared/interfaces/http/dto/strict-boolean.js';

export class ImportQueryDto {
  @ApiPropertyOptional({ description: 'Returns the preview without writing anything', type: Boolean, examples: [true] })
  @IsBoolean()
  @IsOptional()
  @Transform(toStrictBoolean)
  dryRun: boolean | undefined;
}

export class CharacterImportQueryDto extends ImportQueryDto {
  @ApiPropertyOptional({ description: 'The character to take from a faction file', examples: ['c2'] })
  @IsString()
  @IsOptional()
  @Matches(/^c[1-9][0-9]{0,5}$/)
  characterRef: string | undefined;
}

@ApiSchema({ description: 'Something left out or changed in an import.' })
export class ImportIssueDto {
  @ApiProperty({ description: 'Stable code for the translations', examples: ['export-missing-reference'] })
  code: string;

  @ApiProperty({ examples: ['The race race-001 does not exist here'], description: 'What was found, in English' })
  message: string;

  @ApiPropertyOptional({ description: 'JSON path in the file', examples: ['data.character.info.raceId'] })
  path?: string;

  @ApiPropertyOptional({ examples: ['race'], description: 'Kind of entity it is about' })
  kind?: string;

  @ApiPropertyOptional({ examples: ['race-001'], description: 'Identifier in the file of the entity it is about' })
  id?: string;

  @ApiPropertyOptional({ nullable: true, examples: ['Elf'], description: 'Name of that entity' })
  name?: string | null;
}

@ApiSchema({ description: 'A step that brings an export file to a newer format.' })
class ImportStepDto {
  @ApiProperty({ examples: [0], description: 'Format version the step starts from' })
  from: number;

  @ApiProperty({ examples: [1], description: 'Format version it ends in' })
  to: number;

  @ApiProperty({ examples: ['Renames hits to hp'], description: 'What the step changes in the file' })
  description: string;
}

@ApiSchema({ description: 'What an export file holds.' })
class ImportSummaryDto {
  @ApiProperty({ examples: [3], description: 'Number of characters in the file' })
  characters: number;

  @ApiProperty({ examples: [12], description: 'Number of items in the file' })
  items: number;

  @ApiProperty({ description: 'Gold of the faction plus the gold coins of the items', examples: [120.5] })
  gold: number;
}

@ApiSchema({ description: 'A character inside an export file.' })
class ImportFileCharacterDto {
  @ApiProperty({ examples: ['c1'], description: 'Reference of the character inside the file, to import only that one' })
  ref: string;

  @ApiProperty({ examples: ['Aragorn'], description: 'Name of the character' })
  name: string;

  @ApiProperty({ examples: [3], description: 'Level of the character' })
  level: number;

  @ApiProperty({ examples: ['Human'], description: 'Name of its race' })
  raceName: string;
}

@ApiSchema({ description: 'Where an export file comes from.' })
class ImportSourceDto {
  @ApiProperty({ description: 'Name of the game the file was exported from' })
  gameName: string;

  @ApiProperty({ description: 'Name of the faction exported' })
  factionName: string;

  @ApiProperty({ nullable: true, type: String, description: 'Name of the realm of that game' })
  realmName: string | null;

  @ApiProperty({ description: 'When the file was exported (ISO 8601)' })
  exportedAt: string;
}

@ApiSchema({ description: 'What an import would do, without doing it.' })
export class ImportPreviewDto {
  @ApiProperty({ enum: ['character', 'faction'], description: 'Kind of the file' })
  kind: string;

  @ApiProperty({ enum: ['character', 'faction'], description: 'What the import creates' })
  target: string;

  @ApiProperty({ description: 'Name of the character or faction to create' })
  name: string;

  @ApiProperty({ description: 'Format version of the file', examples: [1] })
  formatVersion: number;

  @ApiProperty({ examples: [1], description: 'Format version this service writes' })
  currentFormatVersion: number;

  @ApiProperty({ description: 'Version of rmu-api-strategic that exported it', examples: ['0.6.0'] })
  appVersion: string;

  @ApiProperty({ examples: ['0.6.0'], description: 'Version of this service' })
  currentAppVersion: string;

  @ApiPropertyOptional({ description: 'The file was upgraded from this format version', examples: [0] })
  upgradedFrom?: number;

  @ApiProperty({ type: [ImportStepDto], description: 'Steps that bring the file to the current format' })
  steps: ImportStepDto[];

  @ApiProperty({ type: ImportSourceDto, description: 'Where the file comes from' })
  source: ImportSourceDto;

  @ApiProperty({ type: ImportSummaryDto, description: 'What the file holds' })
  summary: ImportSummaryDto;

  @ApiProperty({ type: [ImportFileCharacterDto], description: 'Characters of the file' })
  characters: ImportFileCharacterDto[];

  @ApiPropertyOptional({ examples: ['c1'], description: 'Reference of the character that would be imported; null for a whole faction' })
  characterRef?: string;

  @ApiProperty({ type: [ImportIssueDto], description: 'What would be left out or changed in the import' })
  warnings: ImportIssueDto[];

  @ApiProperty({ type: [ImportIssueDto], description: 'Errors that block the import' })
  errors: ImportIssueDto[];

  static from(preview: ImportPreview): ImportPreviewDto {
    return Object.assign(new ImportPreviewDto(), preview);
  }
}

@ApiSchema({ description: 'What an import created.' })
export class ImportResultDto {
  @ApiProperty({ enum: ['character', 'faction'], description: 'What was imported: a character or a faction' })
  kind: string;

  @ApiProperty({ enum: ['character', 'faction'], description: 'Identifier of the faction or game it was imported into' })
  target: string;

  @ApiProperty({ description: 'Id stored in every created document' })
  importId: string;

  @ApiProperty({ description: 'The faction created, or the one that received the character' })
  factionId: string;

  @ApiProperty({ type: [String], description: 'Identifiers of the characters created' })
  characterIds: string[];

  @ApiProperty({ examples: [12], description: 'Number of items created' })
  itemCount: number;

  @ApiProperty({ type: [ImportIssueDto], description: 'What was left out or changed in the import' })
  warnings: ImportIssueDto[];

  static from(result: ImportResult): ImportResultDto {
    return Object.assign(new ImportResultDto(), result);
  }
}

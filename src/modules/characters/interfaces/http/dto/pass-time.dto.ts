import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { PassTimeCommand } from '../../../application/cqrs/commands/pass-time.command.js';
import type { PassTimeResult } from '../../../application/cqrs/handlers/pass-time.handler.js';
import { MAX_PASS_DAYS } from '../../../../games/domain/value-objects/game-calendar.vo.js';
import { PASS_TIME_ACTIVITIES, type PassTimeActivity } from '../../../../games/domain/value-objects/game-time-log-entry.vo.js';
import { GameDto } from '../../../../games/interfaces/http/dto/game.dto.js';
import { GameTimeLogCharacterDto } from '../../../../games/interfaces/http/dto/game-time-log.dto.js';

@ApiSchema({ description: 'What one character does while time passes.' })
export class PassTimeCharacterDto {
  @ApiProperty({ description: 'Identifier of the character' })
  @IsString()
  characterId: string;

  @ApiProperty({ enum: PASS_TIME_ACTIVITIES, description: 'full-rest, rest (default), active (travel or work) or excluded' })
  @IsIn(PASS_TIME_ACTIVITIES)
  activity: PassTimeActivity;
}

@ApiSchema({ description: 'Time to pass in a campaign and what its characters do meanwhile.' })
export class PassTimeDto {
  @ApiProperty({ minimum: 0, maximum: MAX_PASS_DAYS, examples: [1], description: 'Whole days that pass' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_PASS_DAYS)
  days: number;

  @ApiProperty({ minimum: 0, maximum: 23, examples: [8], description: 'Hours that pass besides the days' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  hours: number;

  @ApiPropertyOptional({ maxLength: 500, examples: ['Journey to Bree'], description: 'Free text for the time log' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({ type: [PassTimeCharacterDto], description: 'Activity per character; the ones not listed rest' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PassTimeCharacterDto)
  @IsOptional()
  characters?: PassTimeCharacterDto[];

  @ApiPropertyOptional({ description: 'Calculate without storing anything (preview)', default: false })
  @IsBoolean()
  @IsOptional()
  dryRun?: boolean;

  @ApiProperty({ description: 'Version of the game the client read: a different stored version is a 409', examples: [3] })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  version: number;

  static toCommand(gameId: string, dto: PassTimeDto, userId: string, roles: string[]): PassTimeCommand {
    return new PassTimeCommand(
      gameId,
      dto.days,
      dto.hours,
      dto.note,
      dto.characters ?? [],
      dto.dryRun ?? false,
      dto.version,
      userId,
      roles,
    );
  }
}

@ApiSchema({ description: 'Result of passing time in a campaign.' })
export class PassTimeResultDto {
  @ApiProperty({ type: GameDto, description: 'The game with its calendar after the step (unchanged on a dry run)' })
  game: GameDto;
  @ApiProperty({ description: 'Day of the campaign before the time passed' })
  fromDay: number;
  @ApiProperty({ description: 'Day of the campaign after it' })
  toDay: number;
  @ApiProperty({ description: 'Whole days that passed' })
  days: number;
  @ApiProperty({ description: 'Hours that passed besides the days' })
  hours: number;
  @ApiProperty({ description: 'Whether it was only a preview and nothing was stored' })
  dryRun: boolean;
  @ApiProperty({ type: [GameTimeLogCharacterDto], description: 'What each character did and recovered' })
  characters: GameTimeLogCharacterDto[];
  @ApiPropertyOptional({ description: 'Identifier of the entry of the time log; null in a preview' })
  logEntryId?: string;

  static from(result: PassTimeResult): PassTimeResultDto {
    return Object.assign(new PassTimeResultDto(), { ...result, game: GameDto.fromEntity(result.game) });
  }
}

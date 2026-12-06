import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import {
  type GameTimeLogEntry,
  type GameTimeLogType,
  PASS_TIME_ACTIVITIES,
  type PassTimeActivity,
} from '../../../domain/value-objects/game-time-log-entry.vo.js';

@ApiSchema({ description: 'An error found for a character while time passed.' })
export class GameTimeLogErrorDto {
  @ApiProperty({ examples: ['version-conflict'], description: 'Stable key of the error' })
  code: string;
  @ApiProperty({ description: 'What went wrong, in English' })
  message: string;
}

@ApiSchema({ description: 'What a character did and recovered while time passed.' })
export class GameTimeLogCharacterDto {
  @ApiProperty({ description: 'Identifier of the character' })
  characterId: string;
  @ApiProperty({ description: 'Name of the character' })
  name: string;
  @ApiProperty({ enum: PASS_TIME_ACTIVITIES, description: 'What the character did while the time passed' })
  activity: PassTimeActivity;
  @ApiPropertyOptional({ type: Object, description: 'Result of the rest: hits, power points, injuries and poisonings' })
  result?: Record<string, unknown>;
  @ApiPropertyOptional({ type: GameTimeLogErrorDto, description: 'Why the rest was not applied' })
  error?: GameTimeLogErrorDto;
}

@ApiSchema({ description: 'An entry of the time log of a campaign.' })
export class GameTimeLogEntryDto {
  @ApiProperty({ description: 'Identifier of the entry' })
  id: string;
  @ApiProperty({ description: 'Identifier of the game' })
  gameId: string;
  @ApiProperty({ enum: ['pass-time', 'adjust'], description: 'Kind of entry' })
  type: GameTimeLogType;
  @ApiProperty({ description: 'Day of the campaign before the step' })
  fromDay: number;
  @ApiProperty({ description: 'Day of the campaign after the step' })
  toDay: number;
  @ApiProperty({ description: 'Whole days that passed' })
  days: number;
  @ApiProperty({ description: 'Hours that passed besides the days' })
  hours: number;
  @ApiPropertyOptional({ description: 'Free text of the master' })
  note?: string;
  @ApiProperty({ type: [GameTimeLogCharacterDto], description: 'What each character did and recovered' })
  characters: GameTimeLogCharacterDto[];
  @ApiProperty({ description: 'Identifier of the user who passed the time' })
  userId: string;
  @ApiProperty({ description: 'When it was created (ISO 8601)' })
  createdAt: string;

  static fromEntity(entry: GameTimeLogEntry): GameTimeLogEntryDto {
    return Object.assign(new GameTimeLogEntryDto(), entry);
  }
}

@ApiSchema({ description: 'A page of the time log of a campaign.' })
export class GameTimeLogPageDto {
  @ApiProperty({ type: [GameTimeLogEntryDto], description: 'Entries of the page asked for' })
  content: GameTimeLogEntryDto[];
  @ApiProperty({ type: PaginationDto, description: 'Position of the page and totals of the search' })
  pagination: PaginationDto;
}

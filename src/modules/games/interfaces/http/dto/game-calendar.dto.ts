import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { GameCalendar, START_DATE_MAX_LENGTH } from '../../../domain/value-objects/game-calendar.vo.js';

/** Calendar of a campaign (workspace spec 065). */
@ApiSchema({ description: 'Calendar of a campaign and its current date.' })
export class GameCalendarDto {
  @ApiProperty({ description: 'Start date of the campaign, free text ("" when there is none)', examples: ['3 Víressë, 1640 T.A.'] })
  startDate: string;

  @ApiProperty({ description: 'Whole days elapsed since the start', examples: [36] })
  elapsedDays: number;

  @ApiProperty({ description: 'Loose hours of the current day (0–23)', examples: [8] })
  elapsedHours: number;

  @ApiProperty({ description: 'Current day of the campaign: elapsedDays + 1', examples: [37] })
  currentDay: number;

  static fromEntity(calendar: GameCalendar): GameCalendarDto {
    const dto = new GameCalendarDto();
    dto.startDate = calendar.startDate;
    dto.elapsedDays = calendar.elapsedDays;
    dto.elapsedHours = calendar.elapsedHours;
    dto.currentDay = calendar.currentDay;
    return dto;
  }
}

@ApiSchema({ description: 'Calendar of a new game.' })
export class CreateGameCalendarDto {
  @ApiPropertyOptional({ description: 'Start date of the campaign, free text', examples: ['3 Víressë, 1640 T.A.'] })
  @IsString()
  @MaxLength(START_DATE_MAX_LENGTH)
  @IsOptional()
  startDate?: string;
}

@ApiSchema({ description: 'Changes to the calendar of a game.' })
export class UpdateGameCalendarDto extends CreateGameCalendarDto {
  @ApiPropertyOptional({ description: 'Correction of the elapsed days: it applies no effects on the characters', examples: [36] })
  @IsInt()
  @Min(0)
  @IsOptional()
  elapsedDays?: number;
}

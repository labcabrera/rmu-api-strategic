import { ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
import { RestCharacterCommand } from '../../../application/cqrs/commands/rest-character.command.js';

@ApiSchema({ description: 'Time a character rests.' })
export class RestDto {
  @ApiPropertyOptional({
    description: 'Minutes of rest: fatigue recovers one point per minute of the whole rest',
    examples: [45],
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  minutes?: number;

  @ApiPropertyOptional({ description: 'Hours of rest (hits per complete rest period)', examples: [8] })
  @IsInt()
  @Min(0)
  @IsOptional()
  hours?: number;

  @ApiPropertyOptional({ description: 'Days of rest (injury counters and hits)', examples: [3] })
  @IsInt()
  @Min(0)
  @IsOptional()
  days?: number;

  @ApiPropertyOptional({ description: 'Complete rest with proper facilities: each day counts double', examples: [false] })
  @IsBoolean()
  @IsOptional()
  fullRest?: boolean;

  @ApiPropertyOptional({
    description:
      'Active: the character travels or works. Hits, power and fatigue only recover in 8 sleep hours per whole day, ' +
      'untreated injuries do not improve and fullRest is ignored',
    examples: [false],
  })
  @IsBoolean()
  @IsOptional()
  active?: boolean;

  static toCommand(characterId: string, dto: RestDto, userId: string, roles: string[]): RestCharacterCommand {
    return new RestCharacterCommand(
      characterId,
      dto.hours ?? 0,
      dto.days ?? 0,
      dto.fullRest ?? false,
      userId,
      roles,
      dto.minutes ?? 0,
      dto.active ?? false,
    );
  }
}

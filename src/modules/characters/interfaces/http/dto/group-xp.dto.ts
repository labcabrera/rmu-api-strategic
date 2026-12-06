import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { AwardGroupXpCommand, XP_EVENT_TYPES, type XpEventType } from '../../../application/cqrs/commands/award-group-xp.command.js';
import type { GroupXpResult } from '../../../application/cqrs/handlers/award-group-xp.handler.js';
import { GameTimeLogErrorDto } from '../../../../games/interfaces/http/dto/game-time-log.dto.js';

/** At most this experience at a time: the largest award of the book is a few thousand points. */
export const MAX_GROUP_XP = 100000;

@ApiSchema({ description: 'Experience to give to the characters of a game.' })
export class GroupXpDto {
  @ApiProperty({
    description: 'Experience each character gets (the whole amount, not a share)',
    minimum: 1,
    maximum: MAX_GROUP_XP,
    examples: [500],
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_GROUP_XP)
  xp: number;

  @ApiPropertyOptional({ type: [String], description: 'Characters of the game that get it; every live character when missing or empty' })
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @IsOptional()
  characterIds?: string[];

  @ApiPropertyOptional({ enum: XP_EVENT_TYPES, description: 'Kind of event the experience is for (Core Law §12.4); informative' })
  @IsIn(XP_EVENT_TYPES)
  @IsOptional()
  eventType?: XpEventType;

  static toCommand(gameId: string, dto: GroupXpDto, userId: string, roles: string[]): AwardGroupXpCommand {
    return new AwardGroupXpCommand(gameId, dto.xp, dto.characterIds, dto.eventType, userId, roles);
  }
}

@ApiSchema({ description: 'Experience of a character before and after a group award.' })
export class GroupXpCharacterDto {
  @ApiProperty({ description: 'Identifier of the character' })
  characterId: string;
  @ApiProperty({ description: 'Name of the character' })
  name: string;
  @ApiPropertyOptional({ description: 'Experience before the award' })
  xpBefore?: number;
  @ApiPropertyOptional({ description: 'Experience after the award' })
  xpAfter?: number;
  @ApiPropertyOptional({ description: 'Level the experience after the award gives' })
  level?: number;
  @ApiPropertyOptional({ description: 'Level the experience allows' })
  availableLevel?: number;
  @ApiPropertyOptional({ type: GameTimeLogErrorDto, description: 'Why the character did not get the experience' })
  error?: GameTimeLogErrorDto;
}

@ApiSchema({ description: 'Result of giving experience to the characters of a game.' })
export class GroupXpResultDto {
  @ApiProperty({ description: 'Identifier of the game' })
  gameId: string;
  @ApiProperty({ description: 'Experience given to each character' })
  xp: number;
  @ApiProperty({ enum: XP_EVENT_TYPES, nullable: true, description: 'Reason of the award' })
  eventType: XpEventType | null;
  @ApiProperty({ type: [GroupXpCharacterDto], description: 'Characters who got the experience' })
  characters: GroupXpCharacterDto[];

  static from(result: GroupXpResult): GroupXpResultDto {
    return Object.assign(new GroupXpResultDto(), result);
  }
}

import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import type { AccessType } from '../../../../shared/domain/entities/access-type.js';
import { CreateGameCommand } from '../../../application/cqrs/commands/create-game.command.js';
import { GameOptionsDto } from './game-options.dto.js';
import { GamePowerLevelDto } from './game-power-level.dto.js';
import { CreateGameCalendarDto } from './game-calendar.dto.js';

@ApiSchema({ description: 'Data of a new game.' })
export class CreateGameDto {
  @ApiProperty({ description: 'Game name', examples: ['Mordor Campaign'] })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Realm identifier from core module', examples: ['lotr'] })
  @IsString()
  @IsNotEmpty()
  realmId: string;

  @ApiProperty({ description: 'Game options', type: GameOptionsDto })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => GameOptionsDto)
  options: GameOptionsDto;

  @ApiProperty({ description: 'Game power level', type: GamePowerLevelDto })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => GamePowerLevelDto)
  powerLevel: GamePowerLevelDto;

  @ApiProperty({ type: String, description: 'Game short description', examples: ['Short game description'] })
  @IsString()
  @IsOptional()
  shortDescription: string | null;

  @ApiProperty({ type: String, description: 'Game description', examples: ['A thrilling campaign set in Middle-earth with largue text'] })
  @IsString()
  @IsOptional()
  description: string | null;

  @ApiProperty({ type: String, description: 'Game description', examples: ['A thrilling campaign set in Middle-earth with largue text'] })
  @IsString()
  @IsOptional()
  imageUrl: string | null;

  @ApiProperty({
    description: 'Calendar of the campaign: only its start date, a new game is at day 1',
    type: CreateGameCalendarDto,
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateGameCalendarDto)
  calendar?: CreateGameCalendarDto;

  @ApiProperty({ enum: ['public', 'private'], required: false, description: 'Visibility: private by default' })
  @IsOptional()
  @IsIn(['public', 'private'])
  accessType?: AccessType;

  static toCommand(dto: CreateGameDto, userId: string, roles: string[]): CreateGameCommand {
    return new CreateGameCommand(
      dto.name,
      dto.realmId,
      GameOptionsDto.toEntity(dto.options),
      dto.powerLevel,
      dto.shortDescription,
      dto.description,
      dto.imageUrl,
      userId,
      roles,
      dto.calendar?.startDate,
      dto.accessType ?? 'private',
    );
  }
}

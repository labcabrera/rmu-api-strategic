import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { AddXPCommand } from '../../../application/cqrs/commands/add-xp.command.js';

export class AddXPDto {
  @ApiProperty({ description: 'Amount of XP to add', examples: [500] })
  @IsNumber()
  xp: number;

  static toCommand(characterId: string, dto: AddXPDto, userId: string, roles: string[]): AddXPCommand {
    return new AddXPCommand(characterId, dto.xp, userId, roles);
  }
}

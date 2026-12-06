import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { AddFactionGoldCommand } from '../../../application/cqrs/commands/add-faction-gold.command.js';

@ApiSchema({ description: 'Gold to add to a faction.' })
export class AddFactionGoldDto {
  @ApiProperty({ description: 'Gold to add to faction pool', examples: [10] })
  @IsNumber()
  gold: number;

  static toCommand(factionId: string, dto: AddFactionGoldDto, userId: string, roles: string[]): AddFactionGoldCommand {
    return new AddFactionGoldCommand(factionId, dto.gold, userId, roles);
  }
}

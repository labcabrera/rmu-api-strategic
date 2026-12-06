import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { TransferGoldCommand } from '../../../application/cqrs/commands/transfer-gold.command.js';

@ApiSchema({ description: 'Gold to move between a character and its faction.' })
export class TransferGoldDto {
  @ApiProperty({
    description: 'Transfer amount. If positive, the gold will be transferred to the character.',
    examples: [10],
  })
  @IsNumber()
  amount: number;

  static toCommand(characterId: string, dto: TransferGoldDto, userId: string, roles: string[]): TransferGoldCommand {
    return new TransferGoldCommand(characterId, dto.amount, userId, roles);
  }
}

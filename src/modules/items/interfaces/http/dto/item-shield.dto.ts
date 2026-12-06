import { ApiProperty } from '@nestjs/swagger';
import { ItemShield } from '../../../domain/value-objects/item-shield.vo.js';

export class ItemShieldDto {
  @ApiProperty({ description: 'Defensive bonus', type: Number, required: true, examples: [20] })
  db: number;

  @ApiProperty({ description: 'Block count', type: Number, required: true, examples: [2] })
  blockCount: number;

  static fromEntity(entity: ItemShield): ItemShieldDto {
    const dto = new ItemShieldDto();
    dto.db = entity.db;
    dto.blockCount = entity.blockCount;
    return dto;
  }
}

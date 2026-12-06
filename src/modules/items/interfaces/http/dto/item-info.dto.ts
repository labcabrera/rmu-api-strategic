import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { ItemWeaponModeDto } from './item-weapon-mode.dto.js';
import { ItemInfo } from '../../../domain/value-objects/item-info.vo.js';

@ApiSchema({ description: 'Weight, price and other general data of an item.' })
export class ItemInfoDto {
  @ApiProperty({ description: 'Item identifier', type: String, required: true, examples: ['item-001'] })
  length: number | null;

  @ApiProperty({ description: 'Fumble value', type: Number, required: true, examples: [1] })
  weight: number;

  @ApiProperty({ description: 'Weapon modes', type: [ItemWeaponModeDto], required: true })
  strength: number | null;

  @ApiProperty({ description: 'Whether the item is stackable', type: Boolean, required: true, examples: [false] })
  stackable: boolean;

  static fromEntity(entity: ItemInfo): ItemInfoDto {
    const dto = new ItemInfoDto();
    dto.length = entity.length;
    dto.weight = entity.weight;
    dto.strength = entity.strength;
    dto.stackable = entity.stackable;
    return dto;
  }
}

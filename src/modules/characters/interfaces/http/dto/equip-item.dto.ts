import { ApiSchema } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { EquipItemCommand } from '../../../application/cqrs/commands/equip-item.command.js';
import type { EquipmentSlot } from '../../../domain/value-objects/character-equipment.vo.js';

@ApiSchema({ description: 'Item to equip and the slot it goes in.' })
export class EquipItemDto {
  @IsString()
  @IsNotEmpty()
  itemId: string;

  @IsString()
  @IsNotEmpty()
  slot: EquipmentSlot;

  static toCommand(characterId: string, dto: EquipItemDto, userId: string, userRoles: string[]) {
    return new EquipItemCommand(characterId, dto.itemId, dto.slot, userId, userRoles);
  }
}

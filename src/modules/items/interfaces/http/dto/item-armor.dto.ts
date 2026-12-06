import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { ItemArmor } from '../../../domain/value-objects/item-armor.vo.js';

@ApiSchema({ description: 'Protection values of a piece of armor.' })
export class ItemArmorDto {
  @ApiProperty({ description: 'Armor slot', type: String, required: true, examples: ['head'] })
  slot: string;

  at: number;

  enc: number;

  maneuverPenalty: number;

  rangedPenalty: number;

  perceptionPenalty: number;

  baseDifficulty: string;

  @ApiProperty({ description: 'Slots it covers (a full suit covers the four)', type: [String], required: false })
  coverage?: string[];

  @ApiProperty({ description: 'Light, medium or heavy piece', type: String, required: false })
  class?: string;

  @ApiProperty({
    description: 'Body weight (lb) the piece was made for: worn by another body it weighs weight × wearer weight / fittedWeight',
    type: Number,
    required: false,
    examples: [185],
  })
  fittedWeight?: number;

  static fromEntity(entity: ItemArmor): ItemArmorDto {
    const dto = new ItemArmorDto();
    dto.slot = entity.slot;
    dto.at = entity.at;
    dto.enc = entity.enc;
    dto.maneuverPenalty = entity.maneuverPenalty;
    dto.rangedPenalty = entity.rangedPenalty;
    dto.perceptionPenalty = entity.perceptionPenalty;
    dto.baseDifficulty = entity.baseDifficulty;
    if (entity.coverage?.length) dto.coverage = [...entity.coverage];
    if (entity.class) dto.class = entity.class;
    if (entity.fittedWeight) dto.fittedWeight = entity.fittedWeight;
    return dto;
  }
}

import { ApiProperty } from '@nestjs/swagger';
import { CharacterInitiative } from '../../../domain/value-objects/character-initiative.vo.js';

export class CharacterInitiativeDto {
  @ApiProperty({ description: 'Initiative modifiers', examples: [{ stat: 2, trait: 1, penalty: -1 }], required: true })
  modifiers: Record<string, number>;

  @ApiProperty({ description: 'Total initiative bonus', examples: [2] })
  totalBonus: number;

  static fromEntity(initiative: CharacterInitiative): CharacterInitiativeDto {
    const dto = new CharacterInitiativeDto();
    dto.modifiers = initiative.modifiers;
    dto.totalBonus = initiative.totalBonus;
    return dto;
  }
}

import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { CharacterStat } from '../../../domain/value-objects/character-stat.vo.js';

export class CharacterStatDto {
  potential: number;
  temporary: number;
  modifiers: Record<string, number>;
  totalBonus: number;

  static fromEntity(stat: CharacterStat): CharacterStatDto {
    const dto = new CharacterStatDto();
    dto.potential = stat.potential;
    dto.temporary = stat.temporary;
    dto.modifiers = stat.modifiers;
    dto.totalBonus = stat.totalBonus;
    return dto;
  }
}

export class CharacterStatCreationDto {
  @ApiProperty({ description: 'Potential stat value', examples: [90] })
  @IsNumber()
  potential: number;

  @ApiProperty({ description: 'Temporary stat value', examples: [75] })
  @IsNumber()
  temporary: number;
}

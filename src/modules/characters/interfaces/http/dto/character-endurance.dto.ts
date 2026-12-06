import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { CharacterEndurance } from '../../../domain/value-objects/character-endurance.vo.js';

@ApiSchema({ description: 'Endurance and fatigue of a character.' })
export class CharacterEnduranceDto {
  @ApiProperty({ description: 'Custom bonus', examples: [5], default: 0 })
  @IsNumber()
  customBonus: number;

  @ApiProperty({ description: 'Maximum endurance', examples: [100] })
  max: number;

  @ApiProperty({ description: 'Current endurance', examples: [80] })
  current: number;

  @ApiProperty({ description: 'Endurance accumulator', examples: [20] })
  accumulator: number;

  @ApiProperty({
    description: 'Accumulated fatigue penalty, 0-50, shown as a negative modifier (recovered resting, 1 per minute)',
    examples: [5],
  })
  fatiguePenalty: number;

  @ApiProperty({ description: 'Racial endurance bonus (with Body Development, the endurance bonus of a tactical game)', examples: [0] })
  racialBonus: number;

  @ApiProperty({ description: 'Bonus of Vigorous (+10/tier) and Feeble (-10/tier) to every Endurance roll (D2)', examples: [10] })
  traitBonus: number;

  static fromEntity(endurance: CharacterEndurance): CharacterEnduranceDto {
    const dto = new CharacterEnduranceDto();
    dto.customBonus = endurance.customBonus;
    dto.max = endurance.max;
    dto.current = endurance.current;
    dto.accumulator = endurance.accumulator;
    dto.fatiguePenalty = endurance.fatiguePenalty ?? 0;
    dto.racialBonus = endurance.racialBonus ?? 0;
    dto.traitBonus = endurance.traitBonus ?? 0;
    return dto;
  }
}

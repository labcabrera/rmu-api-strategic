import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import type { CharacterPower } from '../../../domain/value-objects/character-power.vo.js';

@ApiSchema({ description: 'Power points of a character.' })
export class CharacterPowerDto {
  @ApiProperty({ description: 'Maximum power', examples: [100] })
  max: number;

  @ApiProperty({ description: 'Current power', examples: [80] })
  current: number;

  static fromEntity(power: CharacterPower): CharacterPowerDto {
    const dto = new CharacterPowerDto();
    dto.max = power.max;
    dto.current = power.current;
    return dto;
  }
}

import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { CharacterHP } from '../../../domain/value-objects/character-hp.vo.js';

@ApiSchema({ description: 'Hits of a character.' })
export class CharacterHPDto {
  @ApiProperty({ description: 'Maximum HP', examples: [100] })
  max: number;

  @ApiProperty({ description: 'Current HP', examples: [80] })
  current: number;

  static fromEntity(hp: CharacterHP): CharacterHPDto {
    const dto = new CharacterHPDto();
    dto.max = hp.max;
    dto.current = hp.current;
    return dto;
  }
}

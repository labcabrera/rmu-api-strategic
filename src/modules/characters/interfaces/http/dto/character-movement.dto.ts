import { ApiSchema } from '@nestjs/swagger';
import { CharacterMovement } from '../../../domain/value-objects/character-movement.vo.js';

@ApiSchema({ description: 'Movement rates of a character.' })
export class CharacterMovementDto {
  baseMovementRate: number;
  modifiers: Record<string, number>;
  maxPace: string;

  static fromEntity(movement: CharacterMovement): CharacterMovementDto {
    const dto = new CharacterMovementDto();
    dto.baseMovementRate = movement.baseMovementRate;
    dto.modifiers = movement.modifiers;
    dto.maxPace = movement.maxPace;
    return dto;
  }
}

import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { CharacterArmor, CharacterDefense, CharacterShield } from '../../../domain/value-objects/character-defense.vo.js';

@ApiSchema({ description: 'Armor a character wears and its effects.' })
export class CharacterArmorDto {
  @ApiProperty({ type: Number, description: 'Armor type (AT)', required: false, examples: [5] })
  at: number | null;

  @ApiProperty({ description: 'Racial armor type (Racial AT)', examples: [1] })
  racialAt: number;

  @ApiProperty({ type: Number, description: 'Body armor type (Body AT)', required: false, examples: [3] })
  bodyAt: number | null;

  @ApiProperty({ type: Number, description: 'Head armor type (Head AT)', required: false, examples: [2] })
  headAt: number | null;

  @ApiProperty({ type: Number, description: 'Arms armor type (Arms AT)', required: false, examples: [2] })
  armsAt: number | null;

  @ApiProperty({ type: Number, description: 'Legs armor type (Legs AT)', required: false, examples: [3] })
  legsAt: number | null;

  static fromEntity(entity: CharacterArmor): CharacterArmorDto {
    const dto = new CharacterArmorDto();
    dto.at = entity.at;
    dto.racialAt = entity.racialAt;
    dto.bodyAt = entity.bodyAt;
    dto.headAt = entity.headAt;
    dto.armsAt = entity.armsAt;
    dto.legsAt = entity.legsAt;
    return dto;
  }
}

export class CharacterShieldDto {
  @ApiProperty({ description: 'Shield defensive bonus', required: false, examples: [4] })
  db: number;

  @ApiProperty({ description: 'Shield defensive bonus', required: false, examples: [4] })
  blockCount: number;

  static fromEntity(shield: CharacterShield): CharacterShieldDto {
    const dto = new CharacterShieldDto();
    dto.db = shield.db;
    dto.blockCount = shield.blockCount;
    return dto;
  }
}

@ApiSchema({ description: 'Defensive bonus of a character and what it is made of.' })
export class CharacterDefenseDto {
  @ApiProperty({ description: 'Defensive bonus (BD)' })
  defensiveBonus: number;

  @ApiProperty({ description: 'Character armor' })
  armor: CharacterArmorDto;

  @ApiProperty({ description: 'Character shield', required: false })
  shield: CharacterShieldDto | null;

  @ApiProperty({ description: 'Protect value', required: false, examples: [0] })
  protect: number;

  @ApiProperty({
    description: 'Defensive bonus breakdown (quickness, defensive-aura, natural-armor); defensiveBonus is their sum',
    type: 'object',
    additionalProperties: { type: 'number' },
    examples: [{ quickness: 9, 'defensive-aura': 5 }],
  })
  modifiers: Record<string, number>;

  static fromEntity(entity: CharacterDefense): CharacterDefenseDto {
    const dto = new CharacterDefenseDto();
    dto.defensiveBonus = entity.defensiveBonus;
    dto.armor = CharacterArmorDto.fromEntity(entity.armor);
    dto.shield = entity.shield ? CharacterShieldDto.fromEntity(entity.shield) : null;
    dto.protect = (entity as CharacterDefense & { protect?: number }).protect || 0;
    dto.modifiers = entity.modifiers ?? {};
    return dto;
  }
}

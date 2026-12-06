import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { CharacterAttack, type WeaponCategory } from '../../../domain/value-objects/character-attack.vo.js';
import { CharacterAttackRange } from '../../../domain/value-objects/character-attack-range.vo.js';

export class CharacterAttackRangeDto {
  from: number;
  to: number;
  bonus: number;

  @ApiProperty({ description: 'Part of the bonus given by the traits, Deadeye (D1)', examples: [10] })
  traitBonus: number;

  static fromEntity(entity: CharacterAttackRange): CharacterAttackRangeDto {
    const dto = new CharacterAttackRangeDto();
    dto.from = entity.from;
    dto.to = entity.to;
    dto.bonus = entity.bonus;
    dto.traitBonus = entity.traitBonus ?? 0;
    return dto;
  }
}

@ApiSchema({ description: 'An attack a character can make with what it has equipped.' })
export class CharacterAttackDto {
  attackName: string;
  attackTable: string;
  sizeAdjustment: number;
  fumbleTable: string;
  fumble: number;
  weaponFumble: number;
  bo: number;
  type: string;
  defaultAttack: boolean;
  meleeRange: number | null;
  ranges: CharacterAttackRangeDto[] | null;
  boModifiers: Record<string, number>;

  @ApiProperty({ description: 'Whether the attack uses a two-handed weapon mode', type: Boolean, examples: [false] })
  twoHanded: boolean;

  @ApiProperty({
    type: String,
    description: 'Weapon category used by multiple attack rules',
    enum: ['dagger', 'light', 'natural', 'standard', 'unarmed'],
    examples: ['standard'],
  })
  weaponCategory: WeaponCategory;

  @ApiProperty({ description: 'Whether the weapon is made for a different size than the wielder', type: Boolean, examples: [false] })
  wrongSize: boolean;

  @ApiProperty({
    description: "Skill used by the attack ('shield' for shield attacks)",
    type: String,
    nullable: true,
    examples: ['melee-weapon@blade'],
  })
  skillId: string | null;

  @ApiProperty({ description: 'Strategic item of the attack', type: String, nullable: true, examples: ['item-001'] })
  itemId: string | null;

  @ApiProperty({ description: 'Tags of the weapon type', type: [String], examples: [['fencing']] })
  weaponTags: string[];

  @ApiProperty({ description: 'Times St enters the skill bonus of the attack', type: Number, examples: [2] })
  strengthWeight: number;

  static fromEntity(entity: CharacterAttack): CharacterAttackDto {
    const dto = new CharacterAttackDto();
    dto.attackName = entity.attackName;
    dto.attackTable = entity.attackTable;
    dto.sizeAdjustment = entity.sizeAdjustment;
    dto.fumbleTable = entity.fumbleTable;
    dto.fumble = entity.fumble;
    dto.weaponFumble = entity.weaponFumble;
    dto.bo = entity.bo;
    dto.type = entity.type;
    dto.defaultAttack = entity.defaultAttack;
    dto.meleeRange = entity.meleeRange;
    dto.ranges = entity.ranges ? entity.ranges.map(range => CharacterAttackRangeDto.fromEntity(range)) : null;
    dto.boModifiers = entity.boModifiers;
    dto.twoHanded = entity.twoHanded ?? false;
    dto.weaponCategory = entity.weaponCategory ?? 'standard';
    dto.wrongSize = entity.wrongSize ?? false;
    dto.skillId = entity.skillId ?? null;
    dto.itemId = entity.itemId ?? null;
    dto.weaponTags = [...(entity.weaponTags ?? [])];
    dto.strengthWeight = entity.strengthWeight ?? 0;
    return dto;
  }
}

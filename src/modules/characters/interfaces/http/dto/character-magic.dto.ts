import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';
import type { CharacterSpellcasting } from '../../../application/cqrs/handlers/get-character-spellcasting.handler.js';
import type { KnownSpell, KnownSpellList } from '../../../application/services/known-spells.reader.js';
import { CharacterPowerDto } from './character-power.dto.js';

@ApiSchema({ description: 'An amount of power points.' })
export class PowerAmountDto {
  @ApiProperty({ description: 'Power points', examples: [5] })
  @IsInt()
  @Min(1)
  amount: number;
}

@ApiSchema({ description: 'A spell a character can cast.' })
export class KnownSpellDto {
  @ApiProperty({ type: 'object', additionalProperties: true, description: 'The spell as rmu-api-spells returns it' })
  spell: Record<string, unknown>;

  @ApiProperty({ description: 'Power points to cast it', examples: [3] })
  powerPoints: number;

  static fromEntity(entity: KnownSpell): KnownSpellDto {
    const dto = new KnownSpellDto();
    dto.spell = entity.spell;
    dto.powerPoints = entity.powerPoints;
    return dto;
  }
}

@ApiSchema({ description: 'A spell list of a character and the spells it knows of it.' })
export class KnownSpellListDto {
  @ApiProperty({ description: 'Spell list skill', examples: ['base-spell-list'] })
  skillId: string;

  @ApiProperty({ description: 'Code of the list (the skill specialization)', examples: ['fire-law'] })
  code: string;

  @ApiProperty({ type: String, nullable: true, description: 'Id of the list in rmu-api-spells: null when it does not exist' })
  spellListId: string | null;

  @ApiProperty({ type: String, nullable: true, examples: ['Fire Law'], description: 'Name of the spell list' })
  name: string | null;

  @ApiProperty({ type: String, nullable: true, examples: ['base'], description: 'Kind of list, such as base, open or closed' })
  type: string | null;

  @ApiProperty({ type: [String], examples: [['essence']], description: 'Realms of magic of the list' })
  realms: string[];

  @ApiProperty({ description: 'Ranks in the list: the highest spell level known', examples: [5] })
  ranks: number;

  @ApiProperty({ description: 'List type modifier of the Spellcasting Roll', examples: [5] })
  listTypeModifier: number;

  @ApiProperty({ type: [KnownSpellDto], description: 'Spells of the list the character can cast, by level' })
  spells: KnownSpellDto[];

  static fromEntity(entity: KnownSpellList): KnownSpellListDto {
    const dto = new KnownSpellListDto();
    dto.skillId = entity.skillId;
    dto.code = entity.code;
    dto.spellListId = entity.spellListId;
    dto.name = entity.name;
    dto.type = entity.type;
    dto.realms = entity.realms;
    dto.ranks = entity.ranks;
    dto.listTypeModifier = entity.listTypeModifier;
    dto.spells = entity.spells.map(spell => KnownSpellDto.fromEntity(spell));
    return dto;
  }
}

@ApiSchema({ description: 'What a spellcasting roll of a character needs: realms, power and known spells.' })
export class CharacterSpellcastingDto {
  @ApiProperty({ examples: ['6a1f0c2e-0000-4000-8000-000000000000'], description: 'Identifier of the character' })
  characterId: string;

  @ApiProperty({ type: [String], examples: [['essence']], description: 'Realms of magic of the character' })
  realms: string[];

  @ApiProperty({ description: 'Realm stat bonus (the lowest one for a hybrid)', examples: [8] })
  realmStatBonus: number;

  @ApiProperty({ description: 'Caster level', examples: [3] })
  level: number;

  @ApiProperty({ type: CharacterPowerDto, nullable: true, description: 'Power points of the character' })
  power: CharacterPowerDto | null;

  @ApiProperty({ type: [KnownSpellListDto], description: 'Spell lists the character has ranks in, with the spells it knows' })
  lists: KnownSpellListDto[];

  static fromEntity(entity: CharacterSpellcasting): CharacterSpellcastingDto {
    const dto = new CharacterSpellcastingDto();
    dto.characterId = entity.characterId;
    dto.realms = entity.realms;
    dto.realmStatBonus = entity.realmStatBonus;
    dto.level = entity.level;
    dto.power = entity.power ? CharacterPowerDto.fromEntity(entity.power) : null;
    dto.lists = entity.lists.map(list => KnownSpellListDto.fromEntity(list));
    return dto;
  }
}

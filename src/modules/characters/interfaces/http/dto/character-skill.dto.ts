import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { CharacterSkill, type SkillDevPointsSpent } from '../../../domain/value-objects/character-skill.vo.js';
import { isFightingStyleSkill } from '../../../domain/value-objects/fighting-styles.vo.js';
import { freeStyleRanks, unallocatedStyleBonus } from '../../../domain/services/fighting-styles/style-allocation.js';
import type { ProfessionalBonusType } from '../../../domain/value-objects/professional-bonus-type.vo.js';

@ApiSchema({ description: 'An ability of a fighting style chosen by a character.' })
export class StyleAbilitySelectionDto {
  @ApiProperty({ description: 'Ability of the fighting style', examples: ['lightning-reflexes'] })
  abilityId: string;

  @ApiProperty({ description: 'Times selected', examples: [1] })
  times: number;

  @ApiProperty({ description: 'Ranks each selection cost', examples: [4] })
  cost: number;
}

@ApiSchema({ description: 'A skill of a character with its ranks and bonus.' })
export class CharacterSkillDto {
  @ApiProperty({ description: 'Skill identifier', examples: ['animal-handling'] })
  skillId: string;

  @ApiProperty({ type: String, description: 'Specialization', examples: ['cats'] })
  specialization: string | null;

  @ApiProperty({ description: 'Associated statistics', examples: [['WIS', 'CHA']] })
  statistics: string[];

  @ApiProperty({ description: 'Development values', examples: [[1, 2]] })
  development: number[];

  @ApiProperty({ description: 'Professional bonuses' })
  professional: ProfessionalBonusType[] | null;

  @ApiProperty({ description: 'Total ranks, culture ranks included', examples: [3] })
  ranks: number;

  @ApiProperty({ description: 'Ranks developed this level', examples: [1] })
  ranksDeveloped: number;

  @ApiProperty({ description: 'Ranks granted by the culture at creation', examples: [1] })
  cultureRanks: number;

  @ApiProperty({
    type: [Number],
    required: false,
    description: 'Culture entries (indexes) the culture ranks come from: two entries may grant the same language',
    examples: [[3, 4]],
  })
  cultureSources?: number[];

  @ApiProperty({ description: 'Ranks granted by a talent such as Multilingual: they cost no points', examples: [0] })
  talentRanks: number;

  @ApiProperty({ description: 'Development points spent on this skill in the current level, by pool', examples: [{ normal: 4, bonus: 0 }] })
  devPointsSpent: SkillDevPointsSpent;

  @ApiProperty({ description: 'Stat bonus', examples: [2] })
  statBonus: number;

  @ApiProperty({ description: 'Racial bonus', examples: [1] })
  racialBonus: number;

  @ApiProperty({ description: 'Skill category of the core catalog', required: false, examples: ['gymnastic'] })
  categoryId?: string;

  @ApiProperty({ description: 'Development bonus', examples: [2] })
  developmentBonus: number;

  @ApiProperty({ description: 'Professional bonus', examples: [3] })
  professionalBonus: number;

  @ApiProperty({ description: 'Custom bonus (armor penalties and manual adjustments)', examples: [5] })
  customBonus: number;

  @ApiProperty({ description: 'Bonus from talents and flaws', examples: [10] })
  traitBonus: number;

  @ApiProperty({ description: 'Total bonus', examples: [10] })
  totalBonus: number;

  @ApiProperty({ description: 'Imported without its entry in the core catalog', required: false, examples: [true] })
  missingReference?: boolean;

  @ApiProperty({
    type: [StyleAbilitySelectionDto],
    required: false,
    description: 'Fighting style skills only: ranks allocated to the abilities of the style',
  })
  styleAbilities?: StyleAbilitySelectionDto[];

  @ApiProperty({ required: false, description: 'Fighting style skills only: ranks not allocated to abilities', examples: [2] })
  styleFreeRanks?: number;

  @ApiProperty({
    required: false,
    description: 'Fighting style skills only: OB of the free ranks (+2 each, max +10)',
    examples: [4],
  })
  styleFreeRanksBonus?: number;

  static fromEntity(skill: CharacterSkill): CharacterSkillDto {
    const dto = new CharacterSkillDto();
    dto.skillId = skill.skillId;
    dto.specialization = skill.specialization;
    dto.statistics = skill.statistics;
    dto.development = skill.development;
    dto.professional = skill.professional;
    dto.ranks = skill.ranks;
    dto.ranksDeveloped = skill.ranksDeveloped;
    dto.cultureRanks = skill.cultureRanks ?? 0;
    if (skill.cultureSources?.length) dto.cultureSources = [...skill.cultureSources];
    dto.talentRanks = skill.talentRanks ?? 0;
    dto.devPointsSpent = { normal: skill.devPointsSpent?.normal ?? 0, bonus: skill.devPointsSpent?.bonus ?? 0 };
    dto.statBonus = skill.statBonus;
    dto.racialBonus = skill.racialBonus;
    if (skill.categoryId) dto.categoryId = skill.categoryId;
    dto.professionalBonus = skill.professionalBonus;
    dto.developmentBonus = skill.developmentBonus;
    dto.customBonus = skill.customBonus;
    dto.traitBonus = skill.traitBonus ?? 0;
    dto.totalBonus = skill.totalBonus;
    if (skill.missingReference) dto.missingReference = true;
    if (isFightingStyleSkill(skill.skillId)) {
      dto.styleAbilities = (skill.styleAbilities || []).map(a => ({ abilityId: a.abilityId, times: a.times, cost: a.cost }));
      dto.styleFreeRanks = freeStyleRanks(skill);
      dto.styleFreeRanksBonus = unallocatedStyleBonus(dto.styleFreeRanks);
    }
    return dto;
  }
}

@ApiSchema({ description: 'A skill of a new character.' })
export class CharacterSkillCreationDto {
  @ApiProperty({ description: 'Skill identifier', examples: ['animal-handling'] })
  @IsString()
  @IsNotEmpty()
  skillId: string;

  @ApiProperty({ type: String, description: 'Specialization', examples: ['cats'] })
  @IsString()
  @IsOptional()
  specialization: string | null;

  @ApiProperty({ description: 'Ranks', examples: [3] })
  @IsNumber()
  ranks: number;

  static fromEntity(skill: CharacterSkill): CharacterSkillCreationDto {
    const dto = new CharacterSkillCreationDto();
    dto.skillId = skill.skillId;
    dto.specialization = skill.specialization;
    dto.ranks = skill.ranks;
    return dto;
  }
}

import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import {
  CharacterTrait,
  type CharacterTraitSource,
  type TraitAcquisition,
  type TraitGrantedRanks,
  type TraitLink,
  type TraitPayment,
  type TraitRestriction,
} from '../../../domain/value-objects/character-trait.vo.js';

@ApiSchema({ description: 'A talent or flaw of a character.' })
export class CharacterTraitDto {
  traitId: string;
  traitName: string;
  isTalent: boolean;
  tier: number | undefined;
  cost: number;
  specialization: string | undefined;

  @ApiProperty({
    type: String,
    description:
      'Origin of the trait: chosen for the character, copied from the race (cannot be deleted) or a random flaw of a recruit (only the game master changes it)',
    enum: ['character', 'race', 'recruit'],
    examples: ['character'],
  })
  source: CharacterTraitSource;

  @ApiProperty({
    description: 'Development points used to pay the trait, by pool (negative values for the points granted by flaws)',
    required: false,
    examples: [{ normal: 10, bonus: 5, flaw: 0, cappedBonus: 5, level: 1 }],
  })
  paidWith: TraitPayment | undefined;

  @ApiProperty({ description: 'Imported without its entry in the core catalog: it has no effect', required: false })
  missingReference?: boolean;

  @ApiProperty({
    description: 'Skill ranks granted by the talent, removed with it (Multilingual, for example)',
    required: false,
    examples: [[{ skillId: 'language-spoken', specialization: 'common', ranks: 10, created: true }]],
  })
  grantedRanks?: TraitGrantedRanks[];

  @ApiProperty({
    description: 'How each tier of the talent was acquired (game option talentPurchaseRules)',
    required: false,
    examples: [[{ tier: 1, type: 'skill', value: 'perception' }]],
  })
  acquiredBy?: TraitAcquisition[];

  @ApiProperty({ description: 'Talent a flaw was taken with', required: false, examples: [{ traitId: 'prodigy' }] })
  linkedTo?: TraitLink;

  @ApiProperty({
    description: 'Restricted trait: it costs half and its sheet effects are situational',
    required: false,
    examples: [{ note: 'Only underground' }],
  })
  restricted?: TraitRestriction;

  @ApiProperty({ description: 'A flaw that waits for the approval of the game master', required: false })
  pendingApproval?: boolean;

  static fromEntity(entity: CharacterTrait): CharacterTraitDto {
    const dto = new CharacterTraitDto();
    dto.traitId = entity.traitId;
    dto.traitName = entity.traitName;
    dto.isTalent = entity.isTalent;
    dto.tier = entity.tier;
    dto.cost = entity.cost;
    dto.specialization = entity.specialization;
    dto.source = entity.source ?? 'character';
    dto.paidWith = entity.paidWith;
    if (entity.missingReference) dto.missingReference = true;
    if (entity.grantedRanks?.length) dto.grantedRanks = entity.grantedRanks.map(g => ({ ...g }));
    if (entity.acquiredBy?.length) dto.acquiredBy = entity.acquiredBy.map(a => ({ ...a }));
    if (entity.linkedTo) dto.linkedTo = { ...entity.linkedTo };
    if (entity.restricted) dto.restricted = { ...entity.restricted };
    if (entity.pendingApproval) dto.pendingApproval = true;
    return dto;
  }
}

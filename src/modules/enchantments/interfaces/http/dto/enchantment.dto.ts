import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import type { ItemHolder } from '../../../../items/domain/value-objects/item-holder.vo.js';
import { ItemDto } from '../../../../items/interfaces/http/dto/item.dto.js';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import type { EnchantmentCompletion } from '../../../application/cqrs/handlers/complete-enchantment.handler.js';
import {
  ENCHANTMENT_STATUSES,
  type EnchantmentFailure,
  type EnchantmentProject,
  type EnchantmentRequest,
  type EnchantmentScr,
  type EnchantmentStatus,
} from '../../../domain/aggregates/enchantment-project.js';
import {
  ENCHANTMENT_SCOPES,
  type EnchantmentPlan,
  type EnchantmentPlanSpell,
  type EnchantmentScope,
  type ScrModifier,
} from '../../../domain/services/enchantment-planner.js';
import {
  ALCHEMY_FAILURE_TABLES,
  type AlchemyFailureTable,
  POWER_LEVELS,
  type PowerLevel,
  type SpellAlchemyEffect,
} from '../../../domain/value-objects/alchemy.vo.js';

@ApiSchema({ description: 'A modifier of a spellcasting roll of an enchantment.' })
export class ScrModifierDto {
  @ApiProperty({ examples: ['ranks'], description: 'Key of the modifier' })
  key: string;

  @ApiProperty({ examples: [10], description: 'Bonus or penalty it gives to the spellcasting roll' })
  value: number;
}

@ApiSchema({ description: 'A spell of an enchantment with its days, power points and roll modifiers.' })
export class EnchantmentPlanSpellDto {
  @ApiProperty({ description: 'Identifier of the spell' }) spellId: string;
  @ApiProperty({ description: 'Name of the spell' }) name: string;
  @ApiProperty({ description: 'Level of the spell' }) level: number;
  @ApiProperty({ description: 'Identifier of its spell list' }) listId: string;
  @ApiProperty({ description: 'Code of its spell list' }) listCode: string;
  @ApiProperty({ examples: ['base-spell-list'], description: 'Skill of the alchemist the list is cast with' }) listSkillId: string;
  @ApiProperty({ nullable: true, examples: ['alchemical'], description: 'Type of the spell; null when it has none' }) type: string | null;
  @ApiProperty({ enum: ENCHANTMENT_SCOPES, description: 'How much of the spell goes into the item' }) scope: EnchantmentScope;
  @ApiProperty({ description: 'Working days it adds: level × scope, rounded up' }) days: number;
  @ApiProperty({ description: 'PP of each cast' }) pp: number;
  @ApiProperty({ description: 'Casts a day: the batch size when it is cast per unit' }) casts: number;
  @ApiProperty({ description: 'Whether it is cast once for each unit of the batch' }) perItem: boolean;
  @ApiProperty({ enum: ALCHEMY_FAILURE_TABLES, description: 'Table a failed spellcasting roll is looked up in' })
  failureTable: AlchemyFailureTable;
  @ApiProperty({
    type: Object,
    nullable: true,
    examples: [{ kind: 'attack', value: 5 }],
    description: 'What the spell gives to the item; null when the game master decides it',
  })
  effect: SpellAlchemyEffect | null;
  @ApiProperty({ nullable: true, description: 'What the effect applies to, such as a skill; null when it needs none' }) target:
    string | null;
  @ApiProperty({ type: [ScrModifierDto], description: 'Modifiers of its spellcasting roll' }) scrModifiers: ScrModifier[];
  @ApiProperty({ description: 'Sum of the SCR modifiers' }) scrBonus: number;
}

/** The budget of an enchantment (workspace spec 064). Amounts in gold. */
@ApiSchema({ description: 'Days, power points and costs of an enchantment.' })
export class EnchantmentPlanDto {
  @ApiProperty({ type: [EnchantmentPlanSpellDto], description: 'Spells of the enchantment with their days and power points' })
  spells: EnchantmentPlanSpell[];
  @ApiProperty({ description: 'Units enchanted at once' }) batchSize: number;
  @ApiProperty({ enum: POWER_LEVELS, description: 'Power level of the campaign' }) powerLevel: PowerLevel;
  @ApiProperty({ examples: [1], description: 'Multiplier of the cost by the power level' }) powerMultiplier: number;
  @ApiProperty({ description: 'Sum of the days of the spells' }) baseDays: number;
  @ApiProperty({ description: 'Days the material bonus takes off (down to half)' }) materialBonusReduction: number;
  @ApiProperty({ description: 'Days of work the enchantment takes' }) workingDays: number;
  @ApiProperty({ description: 'Power points the alchemist spends each day' }) ppPerDay: number;
  @ApiProperty({ description: 'Highest spell level, added to the breakage checks' }) itemLevel: number;
  @ApiProperty({ description: 'Gold of the materials, before the power multiplier' }) materialCost: number;
  @ApiProperty({ description: 'Gold of the labour, before the power multiplier' }) laborCost: number;
  @ApiProperty({ description: '(materials + labour) × power multiplier' }) enchantmentCost: number;
  @ApiProperty({ description: 'Materials × power multiplier: paid when the work starts' }) paidAtStart: number;
  @ApiProperty({ description: 'Base items plus the enchantment cost' }) marketValue: number;
  @ApiProperty({ description: 'Most alchemists who can share the work' }) maxAlchemists: number;
  @ApiProperty({
    type: [String],
    examples: [['pp-per-day-above-character-pp']],
    description: 'Keys of what the game master should check before starting',
  })
  warnings: string[];

  static of(plan: EnchantmentPlan): EnchantmentPlanDto {
    return Object.assign(new EnchantmentPlanDto(), plan);
  }
}

@ApiSchema({ description: 'Row of a failure table that applies to a failed spell.' })
export class EnchantmentFailureDto {
  @ApiProperty({ enum: ALCHEMY_FAILURE_TABLES, description: 'Failure table used' }) table: AlchemyFailureTable;
  @ApiProperty({ description: 'Lowest roll of the row that applies' }) min: number;
  @ApiProperty({ nullable: true, description: 'Highest roll of that row' }) max: number | null;
  @ApiProperty({ description: 'What happens' }) text: string;
  @ApiProperty({ enum: ['minor', 'major'], required: false, description: 'Set when the failure turns into a lucky find; null otherwise' })
  serendipity?: 'minor' | 'major';
}

@ApiSchema({ description: 'Spellcasting roll of a spell of an enchantment.' })
export class EnchantmentScrDto {
  @ApiProperty({ description: 'Identifier of the spell cast' }) spellId: string;
  @ApiProperty({ description: 'Spellcasting roll sent' }) roll: number;
  @ApiProperty({ description: 'Roll plus the bonus and modifiers' }) total: number;
  @ApiProperty({ description: 'Whether the spell failed' }) failed: boolean;
  @ApiProperty({ nullable: true, description: 'Roll on the failure table; null until it is sent' }) failureRoll: number | null;
  @ApiProperty({ description: 'Added to the failure roll' }) failureModifier: number;
  @ApiProperty({
    type: EnchantmentFailureDto,
    nullable: true,
    description: 'Row of the failure table that applies; null until the roll is sent',
  })
  failure: EnchantmentFailure | null;
}

@ApiSchema({ description: 'A project to enchant an item.' })
export class EnchantmentProjectDto {
  @ApiProperty({ description: 'Identifier of the project' }) id: string;
  @ApiProperty({ description: 'Identifier of the game' }) gameId: string;
  @ApiProperty({ description: 'Identifier of the character who enchants' }) alchemistId: string;
  @ApiProperty({ description: 'Name of the alchemist' }) alchemistName: string;
  @ApiProperty({ description: 'Identifier of the item enchanted' }) itemId: string;
  @ApiProperty({ description: 'Name of the item' }) itemName: string;
  @ApiProperty({ type: Object, description: 'The request it was started with' }) request: EnchantmentRequest;
  @ApiProperty({ type: EnchantmentPlanDto, description: 'Days, power points and costs worked out when it started' }) plan: EnchantmentPlan;
  @ApiProperty({ type: [EnchantmentScrDto], description: 'Spellcasting rolls of its spells' }) scr: EnchantmentScr[];
  @ApiProperty({ enum: ENCHANTMENT_STATUSES, description: 'State of the project' }) status: EnchantmentStatus;
  @ApiProperty({ description: 'Days worked so far' }) daysCompleted: number;
  @ApiProperty({ description: 'Days added to the plan, by a failure for instance' }) extraDays: number;
  @ApiProperty({ description: 'Gold of the extra costs' }) extraCost: number;
  @ApiProperty({ nullable: true, description: 'Free text about the project' }) notes: string | null;
  @ApiProperty({
    type: Object,
    nullable: true,
    examples: [{ kind: 'character', id: 'character-001' }],
    description: 'Character or faction that pays the materials',
  })
  payer: ItemHolder | null;
  @ApiProperty({ description: 'Gold the payer gave' }) paid: number;
  @ApiProperty({ description: 'Gold given back on a cancel' }) refunded: number;
  @ApiProperty({ type: [String], description: 'Identifiers of the ledger entries of its payments' }) ledgerEntryIds: string[];
  @ApiProperty({ description: 'Identifier of the user who started it' }) owner: string;
  @ApiProperty({ description: 'When it was created (ISO 8601)' }) createdAt: string;
  @ApiProperty({ nullable: true, description: 'When it was last changed (ISO 8601)' }) updatedAt: string | null;
  @ApiProperty({ nullable: true, description: 'When the item got its enchantment (ISO 8601); null until then' }) completedAt: string | null;
  @ApiProperty({ description: 'Version of the project, to send back when changing it' }) version: number;

  static fromEntity(project: EnchantmentProject): EnchantmentProjectDto {
    const props = project.getProps();
    const dto = new EnchantmentProjectDto();
    Object.assign(dto, {
      ...props,
      createdAt: props.createdAt.toISOString(),
      updatedAt: props.updatedAt ? props.updatedAt.toISOString() : null,
      completedAt: props.completedAt ? props.completedAt.toISOString() : null,
      version: project.version,
    });
    return dto;
  }
}

@ApiSchema({ description: 'A page of enchantment projects.' })
export class EnchantmentProjectPageDto {
  @ApiProperty({ type: [EnchantmentProjectDto], description: 'Entries of the page asked for' })
  content: EnchantmentProjectDto[];

  @ApiProperty({ type: PaginationDto, description: 'Position of the page and totals of the search' })
  pagination: PaginationDto;
}

@ApiSchema({ description: 'A completed project and its enchanted item.' })
export class EnchantmentCompletionDto {
  @ApiProperty({ type: EnchantmentProjectDto, description: 'The project, completed' }) project: EnchantmentProjectDto;
  @ApiProperty({ type: ItemDto, description: 'The item with its enchantment' }) item: ItemDto;

  static of(result: EnchantmentCompletion): EnchantmentCompletionDto {
    const dto = new EnchantmentCompletionDto();
    dto.project = EnchantmentProjectDto.fromEntity(result.project);
    dto.item = ItemDto.fromEntity(result.item);
    return dto;
  }
}

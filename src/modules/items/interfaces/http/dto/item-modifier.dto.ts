import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { AddItemModifierCommand } from '../../../application/cqrs/commands/add-item-modifier.command.js';
import {
  ITEM_MODIFIER_TARGETS,
  ITEM_MODIFIER_TYPES,
  type ItemCondition,
  type ItemModifier,
  type ItemModifierSource,
  type ItemModifierTarget,
  type ItemModifierType,
} from '../../../domain/value-objects/item-modifier.vo.js';

@ApiSchema({ description: 'A modifier of an item, such as breakage or quality.' })
export class ItemModifierDto {
  @ApiProperty({ description: 'Modifier identifier (the same in tactical and strategic)', examples: ['b5f0c7e2-...'] })
  id: string;

  @ApiProperty({
    type: String,
    enum: ITEM_MODIFIER_TYPES,
    examples: ['breakage'],
    description: 'Kind of modifier, such as breakage or quality',
  })
  type: ItemModifierType;

  @ApiProperty({ description: 'Bonus (positive) or penalty (negative)', examples: [-20] })
  value: number;

  @ApiProperty({
    type: String,
    enum: ITEM_MODIFIER_TARGETS,
    examples: ['all'],
    description: 'What it changes in the item: its attack, its defense, its maneuvers, its breakage or all of them',
  })
  appliesTo: ItemModifierTarget;

  @ApiProperty({ description: 'Breakage only: the item is broken', required: false })
  broken?: boolean;

  @ApiProperty({ description: 'Where the modifier comes from', required: false })
  source?: ItemModifierSource;

  @ApiProperty({ required: false, description: 'Free text about the modifier' })
  description?: string;

  @ApiProperty({ examples: ['2026-10-24T10:00:00.000Z'], description: 'When it was added (ISO 8601)' })
  createdAt: string;

  static fromEntity(entity: ItemModifier): ItemModifierDto {
    const dto = new ItemModifierDto();
    Object.assign(dto, entity);
    return dto;
  }
}

@ApiSchema({ description: 'Condition of an item: its strength and breakage.' })
export class ItemConditionDto {
  @ApiProperty({ description: 'Sum of the breakage modifiers (0 or negative)', examples: [-20] })
  breakagePenalty: number;

  @ApiProperty({ description: 'The item is broken', examples: [false] })
  broken: boolean;

  @ApiProperty({ description: 'It can no longer be repaired', required: false })
  unrepairable?: boolean;

  static fromEntity(entity: ItemCondition): ItemConditionDto {
    const dto = new ItemConditionDto();
    dto.breakagePenalty = entity.breakagePenalty;
    dto.broken = entity.broken;
    if (entity.unrepairable) dto.unrepairable = true;
    return dto;
  }
}

@ApiSchema({ description: 'A modifier to add to an item.' })
export class AddItemModifierDto {
  @ApiProperty({
    type: String,
    enum: ITEM_MODIFIER_TYPES,
    examples: ['quality'],
    description: 'Kind of modifier, such as breakage or quality',
  })
  @IsIn(ITEM_MODIFIER_TYPES)
  type: ItemModifierType;

  @ApiProperty({ description: 'Bonus (positive) or penalty (negative)', examples: [10] })
  @IsNumber()
  value: number;

  @ApiProperty({
    type: String,
    enum: ITEM_MODIFIER_TARGETS,
    examples: ['breakage'],
    description: 'What it changes in the item: its attack, its defense, its maneuvers, its breakage or all of them',
  })
  @IsIn(ITEM_MODIFIER_TARGETS)
  appliesTo: ItemModifierTarget;

  @ApiProperty({ description: 'Breakage only: the item is broken', required: false })
  @IsBoolean()
  @IsOptional()
  broken?: boolean;

  @ApiProperty({ required: false, examples: ['Dwarven steel'], description: 'Free text about the modifier' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  description?: string;

  static toCommand(itemId: string, dto: AddItemModifierDto, userId: string, roles: string[]): AddItemModifierCommand {
    return new AddItemModifierCommand(itemId, dto.type, dto.value, dto.appliesTo, dto.broken, dto.description, userId, roles);
  }
}

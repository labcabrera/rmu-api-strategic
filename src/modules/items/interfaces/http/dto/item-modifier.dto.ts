import { ApiProperty } from '@nestjs/swagger';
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

export class ItemModifierDto {
  @ApiProperty({ description: 'Modifier identifier (the same in tactical and strategic)', examples: ['b5f0c7e2-...'] })
  id: string;

  @ApiProperty({ type: String, enum: ITEM_MODIFIER_TYPES, examples: ['breakage'] })
  type: ItemModifierType;

  @ApiProperty({ description: 'Bonus (positive) or penalty (negative)', examples: [-20] })
  value: number;

  @ApiProperty({ type: String, enum: ITEM_MODIFIER_TARGETS, examples: ['all'] })
  appliesTo: ItemModifierTarget;

  @ApiProperty({ description: 'Breakage only: the item is broken', required: false })
  broken?: boolean;

  @ApiProperty({ description: 'Where the modifier comes from', required: false })
  source?: ItemModifierSource;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ examples: ['2026-10-24T10:00:00.000Z'] })
  createdAt: string;

  static fromEntity(entity: ItemModifier): ItemModifierDto {
    const dto = new ItemModifierDto();
    Object.assign(dto, entity);
    return dto;
  }
}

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

export class AddItemModifierDto {
  @ApiProperty({ type: String, enum: ITEM_MODIFIER_TYPES, examples: ['quality'] })
  @IsIn(ITEM_MODIFIER_TYPES)
  type: ItemModifierType;

  @ApiProperty({ description: 'Bonus (positive) or penalty (negative)', examples: [10] })
  @IsNumber()
  value: number;

  @ApiProperty({ type: String, enum: ITEM_MODIFIER_TARGETS, examples: ['breakage'] })
  @IsIn(ITEM_MODIFIER_TARGETS)
  appliesTo: ItemModifierTarget;

  @ApiProperty({ description: 'Breakage only: the item is broken', required: false })
  @IsBoolean()
  @IsOptional()
  broken?: boolean;

  @ApiProperty({ required: false, examples: ['Dwarven steel'] })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  description?: string;

  static toCommand(itemId: string, dto: AddItemModifierDto, userId: string, roles: string[]): AddItemModifierCommand {
    return new AddItemModifierCommand(itemId, dto.type, dto.value, dto.appliesTo, dto.broken, dto.description, userId, roles);
  }
}

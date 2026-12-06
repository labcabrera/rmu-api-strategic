import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { CreateItemCommand } from '../../../application/cqrs/commands/create-item.command.js';
import { WEAPON_WIELDER_SIZES } from '../../../domain/value-objects/item-weapon.vo.js';

@ApiSchema({ description: 'Data of a new item.' })
export class CreateItemDto {
  @ApiProperty({ description: 'Game identifier', examples: ['game-001'], required: true })
  @IsString()
  @IsNotEmpty()
  gameId: string;

  @ApiProperty({ type: String, description: 'Faction identifier', examples: ['faction-001'], required: false })
  @IsString()
  @IsOptional()
  factionId: string | null;

  @ApiProperty({ description: 'Realm identifier from core module', examples: ['character-001'], required: false })
  @IsString()
  @IsOptional()
  characterId: string;

  @ApiProperty({ description: 'Item type identifier', examples: ['item-type-001'], required: true })
  @IsString()
  @IsNotEmpty()
  itemTypeId: string;

  @ApiProperty({ type: String, description: 'Item name', examples: ['Narsil'], required: false })
  @IsString()
  @IsOptional()
  name: string | null;

  @ApiProperty({ type: Number, description: 'Amount of items (for stackable items)', examples: ['10'], required: false })
  @IsNumber()
  @IsOptional()
  amount: number | null;

  @ApiProperty({
    type: Number,
    description: 'Item cost in gold coints. If item is stackable cost is for each single item',
    examples: ['0.42'],
    required: false,
  })
  @IsNumber()
  @IsOptional()
  cost: number | null;

  @ApiProperty({ type: String, description: 'Game short description', examples: ['Short game description'] })
  @IsString()
  @IsOptional()
  description: string | null;

  @ApiProperty({
    type: String,
    description: 'Size the weapon is made for (weapons only). When missing, the wielder size is assumed',
    examples: ['medium'],
    required: false,
    enum: WEAPON_WIELDER_SIZES,
  })
  @IsIn(WEAPON_WIELDER_SIZES)
  @IsOptional()
  wielderSize: string | null;

  static toCommand(dto: CreateItemDto, userId: string, roles: string[]): CreateItemCommand {
    return new CreateItemCommand(
      dto.gameId,
      dto.factionId,
      dto.characterId,
      dto.itemTypeId,
      dto.name,
      null, // carried is not provided in the DTO, defaulting to null
      null, // info is not provided in the DTO, defaulting to null
      dto.amount,
      dto.description,
      dto.cost,
      dto.wielderSize || null,
      userId,
      roles,
    );
  }
}

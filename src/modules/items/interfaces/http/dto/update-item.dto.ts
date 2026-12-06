import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsInt, Min } from 'class-validator';
import { UpdateItemCommand } from '../../../application/cqrs/commands/update-item.command.js';
import { WEAPON_WIELDER_SIZES } from '../../../domain/value-objects/item-weapon.vo.js';

@ApiSchema({ description: 'Changes to an item. Only the fields sent are changed.' })
export class UpdateItemDto {
  @ApiProperty({ type: String, description: 'Item name', examples: ['Narsil'], required: false })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name: string | undefined;

  @ApiProperty({
    type: String,
    description: 'Size the weapon is made for (weapons only). When missing, the wielder size is assumed',
    examples: ['medium'],
    required: false,
    enum: WEAPON_WIELDER_SIZES,
  })
  @IsIn(WEAPON_WIELDER_SIZES)
  @IsOptional()
  wielderSize: string | undefined;

  @ApiPropertyOptional({ description: 'Version the client read (from the GET); a different stored version is a 409', examples: [3] })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  version?: number;

  static toCommand(itemId: string, dto: UpdateItemDto, userId: string, roles: string[]): UpdateItemCommand {
    return new UpdateItemCommand(itemId, dto.name, dto.wielderSize, userId, roles, dto.version);
  }
}

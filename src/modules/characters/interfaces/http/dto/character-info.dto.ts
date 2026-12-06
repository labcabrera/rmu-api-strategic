import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, ValidateNested } from 'class-validator';
import type { CharacterInfo } from '../../../domain/value-objects/character-info.vo.js';
import { characterRealms, type CharacterRealm } from '../../../domain/value-objects/character-realm.vo.js';
import { Type } from 'class-transformer';
import { NamedEntityDto } from '../../../../shared/interfaces/http/dto/named-entity.dto.js';

@ApiSchema({ description: 'Race, profession, realm and other basic data of a character.' })
export class CharacterInfoDto {
  @ApiProperty({ description: 'Race identifier', type: NamedEntityDto })
  @ValidateNested()
  @Type(() => NamedEntityDto)
  @IsNotEmpty()
  race: NamedEntityDto;

  @ApiProperty({ description: 'Profession identifier', examples: ['rogue'] })
  @IsString()
  @IsNotEmpty()
  professionId: string;

  @ApiProperty({ description: 'Character backstory', examples: ['A brave warrior from Gondor.'] })
  @IsString()
  @IsNotEmpty()
  sizeId: string;

  @ApiProperty({
    description: 'Size of the race changed by Increased or Decreased Size; sizeId is the size of the race',
    required: false,
    examples: ['big'],
  })
  effectiveSizeId: string;

  @ApiProperty({ type: [String], description: 'Realms of the character: two for a hybrid', examples: [['channeling']] })
  realmTypes: CharacterRealm[];

  @ApiProperty({ type: String, description: 'Deprecated: the first realm, use realmTypes', examples: ['channeling'], deprecated: true })
  realmType: CharacterRealm;

  @ApiProperty({ description: 'Height of the character in feet', examples: [6] })
  @IsNumber()
  @IsNotEmpty()
  height: number;

  @ApiProperty({ description: 'Body weight of the character in pounds', examples: [185] })
  @IsNumber()
  @IsNotEmpty()
  weight: number;

  @ApiProperty({ type: String, description: 'Culture identifier chosen at creation', required: false, examples: ['urban'] })
  cultureId: string | null;

  @ApiProperty({ description: 'Race recovery multiplier of the injury recovery time', required: false, examples: [1] })
  recoveryMultiplier: number;

  static fromEntity(entity: CharacterInfo, effectiveSizeId: string = entity.sizeId): CharacterInfoDto {
    const dto = new CharacterInfoDto();
    dto.race = { id: entity.race.id, name: entity.race.name };
    dto.professionId = entity.professionId;
    dto.sizeId = entity.sizeId;
    dto.effectiveSizeId = effectiveSizeId;
    dto.realmTypes = characterRealms(entity);
    dto.realmType = dto.realmTypes[0];
    dto.height = entity.height;
    dto.weight = entity.weight;
    dto.cultureId = entity.cultureId ?? null;
    dto.recoveryMultiplier = entity.recoveryMultiplier ?? 1;
    return dto;
  }
}

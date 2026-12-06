import { ApiSchema } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import type { CharacterGender, CharacterRoleplayInfo } from '../../../domain/value-objects/character-roleplay-info.vo.js';

@ApiSchema({ description: 'Appearance and personality of a character.' })
export class CharacterRoleplayInfoDto {
  @IsOptional()
  @IsString()
  gender: CharacterGender | undefined;

  @IsOptional()
  @IsNumber()
  age: number | undefined;

  static fromEntity(roleplay: CharacterRoleplayInfo): CharacterRoleplayInfoDto {
    const dto = new CharacterRoleplayInfoDto();
    dto.gender = roleplay.gender;
    dto.age = roleplay.age;
    return dto;
  }
}

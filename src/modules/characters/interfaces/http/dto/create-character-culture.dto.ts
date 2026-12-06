import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import type { CreateCharacterCulture } from '../../../application/cqrs/commands/create-character.command.js';

@ApiSchema({ description: 'Ranks of a culture given to one skill.' })
export class CreateCharacterCultureAssignmentDto {
  @ApiProperty({ description: 'Index of the entry in culture.skillRanks', examples: [2] })
  @IsInt()
  @Min(0)
  entry: number;

  @ApiProperty({ description: 'Skill identifier', examples: ['language-spoken'] })
  @IsString()
  @IsNotEmpty()
  skillId: string;

  @ApiProperty({ description: 'Specialization (language, region...) when the skill requires one', required: false, examples: ['common'] })
  @IsOptional()
  @IsString()
  specialization?: string;

  @ApiProperty({ description: 'Ranks assigned to the skill from this entry', examples: [2] })
  @IsInt()
  @Min(1)
  ranks: number;
}

@ApiSchema({ description: 'Culture of a new character and where its ranks go.' })
export class CreateCharacterCultureDto {
  @ApiProperty({ description: 'Culture identifier', examples: ['urban'] })
  @IsString()
  @IsNotEmpty()
  cultureId: string;

  @ApiProperty({
    description: "Ranks the player assigns to the entries that need a choice ('skill' entries are applied automatically)",
    type: [CreateCharacterCultureAssignmentDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCharacterCultureAssignmentDto)
  assignments?: CreateCharacterCultureAssignmentDto[];

  static toCommand(dto: CreateCharacterCultureDto | undefined): CreateCharacterCulture | undefined {
    if (!dto) return undefined;
    return {
      cultureId: dto.cultureId,
      assignments: (dto.assignments || []).map(a => ({
        entry: a.entry,
        skillId: a.skillId,
        specialization: a.specialization ?? null,
        ranks: a.ranks,
      })),
    };
  }
}

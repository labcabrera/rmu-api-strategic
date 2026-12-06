import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { UpdateSkillCommand } from '../../../application/cqrs/commands/update-skill.command.js';

@ApiSchema({ description: 'Changes to a skill of a character.' })
export class UpdateSkillDto {
  @ApiProperty({ description: 'The number of ranks in the skill', examples: [3] })
  @IsNumber()
  ranks: number;

  static toCommand(characterId: string, skillId: string, dto: UpdateSkillDto, userId: string, roles: string[]) {
    return new UpdateSkillCommand(characterId, skillId, dto.ranks, userId, roles);
  }
}

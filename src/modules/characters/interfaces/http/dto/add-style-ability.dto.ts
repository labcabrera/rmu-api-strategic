import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { AddStyleAbilityCommand } from '../../../application/cqrs/commands/add-style-ability.command.js';

@ApiSchema({ description: 'Ranks of a fighting style to put into one of its abilities.' })
export class AddStyleAbilityDto {
  @ApiProperty({ description: 'Fighting style: the specialization of the skill', examples: ['fencing'] })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  specialization: string;

  @ApiProperty({ description: 'Ability of the style', examples: ['off-hand-dagger'] })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  abilityId: string;

  static toCommand(id: string, skillId: string, dto: AddStyleAbilityDto, userId: string, roles: string[]): AddStyleAbilityCommand {
    return new AddStyleAbilityCommand(id, skillId, dto.specialization, dto.abilityId, userId, roles);
  }
}

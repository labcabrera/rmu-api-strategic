import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { GAME_MEMBER_ROLES, type GameMemberRole } from '../../../domain/value-objects/game-member.vo.js';

@ApiSchema({ description: 'Role to give to a member of a game.' })
export class SetGameMemberDto {
  @ApiProperty({ enum: GAME_MEMBER_ROLES, description: 'master (co-master, only the owner), player or spectator' })
  @IsIn(GAME_MEMBER_ROLES)
  role: GameMemberRole;
}

@ApiSchema({ description: 'Request to join a public game.' })
export class JoinGameDto {
  @ApiProperty({ type: String, required: false, maxLength: 500, description: 'Message for the masters of the game' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

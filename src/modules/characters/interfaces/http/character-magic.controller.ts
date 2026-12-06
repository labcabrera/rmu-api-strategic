import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { Character } from '../../domain/aggregates/character.js';
import { ChangePowerCommand, type PowerChange } from '../../application/cqrs/commands/change-power.command.js';
import { GetCharacterSpellsQuery } from '../../application/cqrs/queries/get-character-spells.query.js';
import type { KnownSpellList } from '../../application/services/known-spells.reader.js';
import { GetCharacterSpellcastingQuery } from '../../application/cqrs/queries/get-character-spellcasting.query.js';
import type { CharacterSpellcasting } from '../../application/cqrs/handlers/get-character-spellcasting.handler.js';
import { CharacterDto } from './dto/character.dto.js';
import { CharacterSpellcastingDto, KnownSpellListDto, PowerAmountDto } from './dto/character-magic.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/characters')
@ApiTags('Character magic')
@ApiErrors({
  403: 'Not allowed to read or change the character',
  404: 'Character not found',
  400: 'Bad request, invalid data or not enough power points',
})
export class CharacterMagicController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get(':id/spells')
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'findCharacterSpells',
    description: 'Returns the spell lists a character has ranks in, each with the spells it can cast: the ones up to its ranks.',
    summary: 'Spell lists of the character and the spells it knows (up to its ranks)',
  })
  @ApiOkResponse({ type: [KnownSpellListDto], description: 'The spell lists of the character' })
  async findSpells(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<KnownSpellListDto[]> {
    const query = new GetCharacterSpellsQuery(id, user.id, user.roles);
    const lists = await this.queryBus.execute<GetCharacterSpellsQuery, KnownSpellList[]>(query);
    return lists.map(list => KnownSpellListDto.fromEntity(list));
  }

  @Get(':id/spellcasting')
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'findCharacterSpellcasting',
    description:
      'Returns what a spellcasting roll of a character needs: its realms, the bonus of its realm statistic, its level, its power points and the spells it knows.',
    summary: 'Known spells plus realms, realm stat bonus, level and power points: what a Spellcasting Roll needs',
  })
  @ApiOkResponse({ type: CharacterSpellcastingDto, description: 'The spellcasting data of the character' })
  async findSpellcasting(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<CharacterSpellcastingDto> {
    const query = new GetCharacterSpellcastingQuery(id, user.id, user.roles);
    return CharacterSpellcastingDto.fromEntity(await this.queryBus.execute<GetCharacterSpellcastingQuery, CharacterSpellcasting>(query));
  }

  @Post(':id/power/spend')
  @HttpCode(200)
  @ApiBody({ type: PowerAmountDto })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'spendPower',
    description: 'Takes power points from a character. Asking for more than it has is rejected.',
    summary: 'Spend power points: not enough points is a 400 err-insufficient-power',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  async spendPower(@Param('id') id: string, @Body() dto: PowerAmountDto, @CurrentUser() user: AuthenticatedUser): Promise<CharacterDto> {
    return this.changePower(id, 'spend', dto, user);
  }

  @Post(':id/power/restore')
  @HttpCode(200)
  @ApiBody({ type: PowerAmountDto })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'restorePower',
    description: 'Gives power points back to a character, up to its maximum.',
    summary: 'Give back power points, up to the maximum',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  async restorePower(@Param('id') id: string, @Body() dto: PowerAmountDto, @CurrentUser() user: AuthenticatedUser): Promise<CharacterDto> {
    return this.changePower(id, 'restore', dto, user);
  }

  private async changePower(id: string, change: PowerChange, dto: PowerAmountDto, user: AuthenticatedUser): Promise<CharacterDto> {
    const command = new ChangePowerCommand(id, change, dto.amount, user.id, user.roles);
    return CharacterDto.fromEntity(await this.commandBus.execute<ChangePowerCommand, Character>(command));
  }
}

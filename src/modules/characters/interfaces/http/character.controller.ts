import { Body, Controller, Delete, Get, HttpCode, Logger, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CharacterAccess } from '../../application/services/character-access.service.js';
import type { EntityAccess } from '../../../factions/application/services/faction-access.service.js';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags, ApiNoContentResponse, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { CharacterDto, CharacterPageDto } from './dto/character.dto.js';
import { CreateCharacterDto } from './dto/create-character.dto.js';
import { AddXPDto } from './dto/add-xp.dto.js';
import { UpdateCharacterDto } from './dto/update-character.dto.js';
import { LevelUpQueryDto } from './dto/level-up-query.dto.js';
import { CatalogPagedQueryDto } from '../../../shared/interfaces/http/dto/paged-rsql-query.js';
import { Page } from '../../../shared/application/pagination/page.js';
import { AddXPCommand } from '../../application/cqrs/commands/add-xp.command.js';
import { CreateCharacterCommand } from '../../application/cqrs/commands/create-character.command.js';
import { DeleteCharacterCommand } from '../../application/cqrs/commands/delete-character.command.js';
import { LevelUpCommand } from '../../application/cqrs/commands/level-up.command.js';
import { RecalculateCharacterCommand } from '../../application/cqrs/commands/recalculate-character.command.js';
import { UpdateCharacterCommand } from '../../application/cqrs/commands/update-character.command.js';
import { GetCharacterQuery } from '../../application/cqrs/queries/get-character.query.js';
import { GetCharactersQuery } from '../../application/cqrs/queries/get-characters.query.js';
import { Character } from '../../domain/aggregates/character.js';
import { UpdateTemporaryStatCommand } from '../../application/cqrs/commands/update-temporary-stat.command.js';
import { UpdateTemporaryStatDto } from './dto/update-temporary-stat.dto.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { ApiCreated } from '../../../shared/interfaces/http/created-location.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/characters')
@ApiTags('Characters')
export class CharacterController {
  private readonly logger = new Logger(CharacterController.name);

  constructor(
    private commandBus: CommandBus,
    private queryBus: QueryBus,
    private readonly characterAccess: CharacterAccess,
  ) {}

  @Get(':id')
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'findCharacterById',
    description: 'Returns a character with its whole sheet. The members of its game read it.',
    summary: 'Find character by id',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character' })
  @ApiErrors({ 404: 'Realm not found' })
  async findById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const roles = user.roles;
    const query = new GetCharacterQuery(id, userId, roles);
    const entity = await this.queryBus.execute<GetCharacterQuery, Character>(query);
    return this.toDto(entity, user);
  }

  @Get('')
  @ApiOkResponse({ type: CharacterPageDto, description: 'The page of characters asked for' })
  @ApiErrors()
  @ApiOperation({
    operationId: 'findCharacters',
    description:
      'Searches the characters of the games the caller is a member of. The search is an RSQL expression in `q`, such as `gameId==<id>` or `factionId==<id>`. `size` goes up to 1000.',
    summary: 'Find characters by RSQL',
  })
  async find(@Query() dto: CatalogPagedQueryDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Finding characters with query ${dto.q} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const query = new GetCharactersQuery(dto.q, dto.page, dto.size, userId, roles);
    const page = await this.queryBus.execute<GetCharactersQuery, Page<Character>>(query);
    const viewer = this.characterAccess.viewer(userId, roles);
    const mapped = await Promise.all(
      page.content.map(async character => CharacterController.withAccess(character, await viewer.character(character))),
    );
    return new Page<CharacterDto>(mapped, page.pagination.page, page.pagination.size, page.pagination.totalElements);
  }

  @Post('')
  @ApiBody({ type: CreateCharacterDto })
  @ApiOperation({
    operationId: 'createCharacter',
    description:
      'Creates a level 1 character in a faction, from its race, culture, profession and statistics, which are read from the catalogs.',
    summary: 'Create a new character',
  })
  @ApiCreated(CharacterDto, 'The character created')
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async create(@Body() dto: CreateCharacterDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Creating character ${dto.name} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = CreateCharacterDto.toCommand(dto, userId, roles);
    const entity = await this.commandBus.execute<CreateCharacterCommand, Character>(command);
    return this.toDto(entity, user);
  }

  @Patch(':id')
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'updateCharacter',
    description:
      'Changes the fields sent of a character and leaves the rest as they are. The masters of its game and the players of its faction can do it. A stale `version` is rejected.',
    summary: 'Update character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors()
  async updateSettings(@Param('id') id: string, @Body() dto: UpdateCharacterDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Updating character ${id} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = UpdateCharacterDto.toCommand(id, dto, userId, roles);
    const entity = await this.commandBus.execute<UpdateCharacterCommand, Character>(command);
    return this.toDto(entity, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiErrors()
  @ApiNoContentResponse({ description: 'The character is deleted' })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'deleteCharacter',
    description: 'Deletes a character. Its items are deleted afterwards. The masters of its game and the players of its faction can do it.',
    summary: 'Delete character by id',
  })
  async delete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Deleting character ${id} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = new DeleteCharacterCommand(id, userId, roles);
    await this.commandBus.execute(command);
  }

  @Post(':id/xp')
  @HttpCode(200)
  @ApiBody({ type: AddXPDto })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'addXP',
    description: 'Adds experience to a character. Reaching the experience of the next level lets it level up.',
    summary: 'Add XP to a character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async addXP(@Param('id') id: string, @Body() dto: AddXPDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Adding character ${id} XP for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = AddXPDto.toCommand(id, dto, userId, roles);
    const entity = await this.commandBus.execute<AddXPCommand, Character>(command);
    return this.toDto(entity, user);
  }

  @Post(':id/recalculate')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'recalculateCharacter',
    description:
      'Works out the derived values of the sheet again from its stored choices and the current catalogs, and stores the result. Only administrators can do it.',
    summary: 'Run the character processor again and store the sheet (admin only)',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 403: 'Not an admin', 404: 'Character not found' })
  async recalculate(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const command = new RecalculateCharacterCommand(id, user.id, user.roles);
    const entity = await this.commandBus.execute<RecalculateCharacterCommand, Character>(command);
    return this.toDto(entity, user);
  }

  @Post(':id/level-up')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'levelUp',
    description: 'Takes the character to the next level it has experience for, and gives it the development points of that level.',
    summary: 'Level up a character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async levelUp(@Param('id') id: string, @Query() dto: LevelUpQueryDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Leveling up character: ${id} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const force = dto.force || false;
    const command = new LevelUpCommand(id, force, userId, roles, dto.save || false);
    const entity = await this.commandBus.execute<LevelUpCommand, Character>(command);
    return this.toDto(entity, user);
  }

  @Patch(':id/stats/temporary')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'levelUpTemporaryStat',
    description: 'Applies a stat gain roll to a temporary statistic, which grows towards its potential.',
    summary: 'Level up temporary stat',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async levelUpTemporaryStat(@Param('id') id: string, @Body() dto: UpdateTemporaryStatDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Leveling up character stat: ${id} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = UpdateTemporaryStatDto.toCommand(id, dto, userId, roles);
    const entity = await this.commandBus.execute<UpdateTemporaryStatCommand, Character>(command);
    return this.toDto(entity, user);
  }

  /** The sheet with the access of the user (spec 072, contract 18). */
  private async toDto(entity: Character, user: AuthenticatedUser): Promise<CharacterDto> {
    return CharacterController.withAccess(entity, await this.characterAccess.access(entity, user.id, user.roles));
  }

  private static withAccess(entity: Character, access: EntityAccess): CharacterDto {
    const dto = CharacterDto.fromEntity(entity);
    if (access !== 'none') dto.access = access;
    return dto;
  }
}

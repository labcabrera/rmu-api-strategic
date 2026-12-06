import { Body, Controller, Delete, HttpCode, Logger, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags, ApiQuery, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { AddSkillDto } from './dto/add-skill.dto.js';
import { CharacterDto } from './dto/character.dto.js';
import { UpdateSkillDto } from './dto/update-skill.dto.js';
import { UpdateProfessionalSkillDto } from './dto/update-professional-skill.dto.js';
import { AddSkillCommand } from '../../application/cqrs/commands/add-skill.command.js';
import { DeleteSkillCommand } from '../../application/cqrs/commands/delete-skill.command.js';
import { LevelDownSkillCommand } from '../../application/cqrs/commands/level-down-skill.command.js';
import { LevelUpSkillCommand } from '../../application/cqrs/commands/level-up-skill.command.js';
import { SetUpProfessionalSkillCommand } from '../../application/cqrs/commands/setup-professional-skill.command.js';
import { AddStyleAbilityCommand } from '../../application/cqrs/commands/add-style-ability.command.js';
import { RemoveStyleAbilityCommand } from '../../application/cqrs/commands/remove-style-ability.command.js';
import { AddStyleAbilityDto } from './dto/add-style-ability.dto.js';
import { DevPointsPoolQueryDto } from './dto/dev-points-pool.dto.js';
import { UpdateSkillCommand } from '../../application/cqrs/commands/update-skill.command.js';
import { Character } from '../../domain/aggregates/character.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import type { AuthenticatedRequest, AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { ApiCreated } from '../../../shared/interfaces/http/created-location.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/characters')
@ApiTags('Character skills')
export class CharacterSkillController {
  private readonly logger = new Logger(CharacterSkillController.name);

  constructor(private commandBus: CommandBus) {}

  @Post(':id/skills')
  @ApiBody({ type: AddSkillDto })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'addSkill',
    description: 'Adds a skill of the catalog to the sheet of a character, without ranks, so that it can be developed.',
    summary: 'Add a new skill to a character',
  })
  @ApiCreated(CharacterDto, 'The character, with the skill', c => `characters/${c.params.id}/skills/${String(c.input.skillId)}`)
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async addSkill(@Param('id') id: string, @Body() dto: AddSkillDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Adding character ${id} skill ${dto.skillId} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = AddSkillDto.toCommand(id, dto, userId, roles);
    const entity = await this.commandBus.execute<AddSkillCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Patch(':id/skills/:skillId')
  @ApiBody({ type: UpdateSkillDto })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiParam({ name: 'skillId', description: 'Identifier of the skill' })
  @ApiOperation({
    operationId: 'updateSkill',
    description: 'Changes a skill of a character, such as its specialization or its custom bonus.',
    summary: 'Update a skill of a character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async updateSkill(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Body() dto: UpdateSkillDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.logger.debug(`Updating character ${id} skill  ${skillId} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = UpdateSkillDto.toCommand(id, skillId, dto, userId, roles);
    const entity = await this.commandBus.execute<UpdateSkillCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Patch(':id/skills/:skillId/level-up')
  @ApiOperation({
    operationId: 'levelUpSkill',
    description: 'Buys one rank of a skill with the development points of the character.',
    summary: 'Level up skill',
  })
  @ApiParam({ name: 'id', required: true, type: String, description: 'Character identifier' })
  @ApiParam({ name: 'skillId', required: true, type: String, description: 'Skill identifier' })
  @ApiQuery({
    name: 'specialization',
    required: false,
    type: String,
    description: 'Optional specialization for the skill (e.g. "cats")',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async levelUpSkill(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Query('specialization') specialization: string | null,
    @Query() poolQuery: DevPointsPoolQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.logger.debug(`Leveling up character ${id} skill  ${skillId} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = new LevelUpSkillCommand(id, skillId, specialization, userId, roles, poolQuery.pool ?? 'auto');
    const entity = await this.commandBus.execute<LevelUpSkillCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Patch(':id/skills/:skillId/level-down')
  @ApiParam({ name: 'id', required: true, type: String, description: 'Character identifier' })
  @ApiParam({ name: 'skillId', required: true, type: String, description: 'Skill identifier' })
  @ApiQuery({
    name: 'specialization',
    required: false,
    type: String,
    description: 'Optional specialization for the skill (e.g. "cats")',
  })
  @ApiOperation({
    operationId: 'levelDownSkill',
    description: 'Undoes one rank of a skill bought at this level and gives back its development points.',
    summary: 'Level down skill',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async levelDownSkill(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Query('specialization') specialization: string | null,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.logger.debug(`Leveling down character ${id} skill ${skillId} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = new LevelDownSkillCommand(id, skillId, specialization, userId, roles);
    const entity = await this.commandBus.execute<LevelDownSkillCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Put(':id/skills/:skillId/professional')
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiParam({ name: 'skillId', description: 'Identifier of the skill' })
  @ApiOperation({
    operationId: 'makeProfessionalSkill',
    description: 'Marks a skill as professional, one of the choices the profession of the character allows.',
    summary: 'Make skill professional',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async makeProfessionalSkill(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Body() dto: UpdateProfessionalSkillDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: AuthenticatedRequest,
  ) {
    this.logger.debug(`Updating professional skill for character ${id} and skill ${skillId} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const specialization = req.query.specialization as string | null;
    const command = UpdateProfessionalSkillDto.toCommand(id, skillId, specialization, dto, userId, roles);
    const entity = await this.commandBus.execute<SetUpProfessionalSkillCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Post(':id/skills/:skillId/style-abilities')
  @ApiBody({ type: AddStyleAbilityDto })
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'addStyleAbility',
    summary: 'Allocate ranks of a fighting style to one of its abilities',
    description: 'Uses free ranks of the style. Selections are permanent for the player.',
  })
  @ApiParam({ name: 'skillId', required: true, type: String, description: 'Fighting style skill', example: 'combat-styles' })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Not a style ability, not enough free ranks or missing requirements' })
  @HttpCode(200)
  async addStyleAbility(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Body() dto: AddStyleAbilityDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const command = AddStyleAbilityDto.toCommand(id, skillId, dto, user.id, user.roles);
    const entity = await this.commandBus.execute<AddStyleAbilityCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Delete(':id/skills/:skillId/style-abilities/:abilityId')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiParam({ name: 'skillId', description: 'Identifier of the skill' })
  @ApiParam({ name: 'abilityId', description: 'Identifier of the ability of the fighting style' })
  @ApiOperation({
    operationId: 'removeStyleAbility',
    summary: 'Undo one selection of a fighting style ability',
    description: 'Only the owner of the strategic game or an admin.',
  })
  @ApiQuery({ name: 'specialization', required: true, type: String, description: 'Fighting style', example: 'fencing' })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'The ability is not selected', 403: 'Not the game master' })
  async removeStyleAbility(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Param('abilityId') abilityId: string,
    @Query('specialization') specialization: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const command = new RemoveStyleAbilityCommand(id, skillId, specialization, abilityId, user.id, user.roles);
    const entity = await this.commandBus.execute<RemoveStyleAbilityCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Delete(':id/skills/:skillId')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiParam({ name: 'skillId', description: 'Identifier of the skill' })
  @ApiOperation({
    operationId: 'deleteSkill',
    description: 'Takes a skill off the sheet of a character and gives back the development points spent on it at this level.',
    summary: 'Delete a skill from a character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async deleteSkill(
    @Param('id') id: string,
    @Param('skillId') skillId: string,
    @Query('specialization') specialization: string | null,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.logger.debug(`Deleting character ${id} skill ${skillId} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = new DeleteSkillCommand(id, skillId, specialization, userId, roles);
    const entity = await this.commandBus.execute<DeleteSkillCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }
}

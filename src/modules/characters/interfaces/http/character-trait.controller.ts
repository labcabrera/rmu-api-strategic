import { Body, Controller, Delete, HttpCode, Logger, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags, ApiParam, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { CharacterDto } from './dto/character.dto.js';
import { AddTraitDto } from './dto/add-trait.dto.js';
import { AddTraitCommand } from '../../application/cqrs/commands/add-trait.command.js';
import { DeleteTraitCommand } from '../../application/cqrs/commands/delete-trait.command.js';
import { Character } from '../../domain/aggregates/character.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { ValidationError } from '../../../shared/domain/errors/errors.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/characters')
@ApiTags('Characters')
export class CharacterTraitController {
  private readonly logger = new Logger(CharacterTraitController.name);

  constructor(private commandBus: CommandBus) {}

  @Post(':id/traits')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiOperation({
    operationId: 'addTrait',
    description: 'Adds a talent or a flaw of the catalog to a character and pays or refunds its development points.',
    summary: 'Add a trait to a character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async addTrait(@Param('id') id: string, @Body() dto: AddTraitDto, @CurrentUser() user: AuthenticatedUser) {
    this.logger.debug(`Adding trait to character: ${id} for user ${user.id}`);
    const userId = user.id;
    const roles = user.roles;
    const command = AddTraitDto.toCommand(id, dto, userId, roles);
    const entity = await this.commandBus.execute<AddTraitCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }

  @Delete(':id/traits')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the character' })
  @ApiQuery({ name: 'traitId', type: String, description: 'Identifier of the trait', examples: { talent: { value: 'prodigy' } } })
  @ApiQuery({
    name: 'specialization',
    type: String,
    required: false,
    description: 'Specialization the trait was taken with',
    examples: { skill: { value: 'body-development' } },
  })
  @ApiOperation({
    operationId: 'deleteTrait',
    description:
      'Takes a talent or a flaw from a character and undoes what it gave. The trait is named in the query: `traitId` and, when it has one, `specialization`.',
    summary: 'Remove a trait from a character',
  })
  @ApiOkResponse({ type: CharacterDto, description: 'The character after the change' })
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async deleteTrait(
    @Param('id') id: string,
    @Query('traitId') traitId: string | undefined,
    @Query('specialization') specialization: string | undefined,
    @Req() request: Request,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // The trait used to come in a body, which a DELETE should not carry: clients that still send it keep working
    const body = (request.body ?? {}) as { traitId?: unknown; specialization?: unknown };
    const trait = traitId ?? body.traitId;
    const spec = specialization ?? body.specialization;
    if (typeof trait !== 'string' || trait === '') throw new ValidationError('traitId is required');
    if (spec !== undefined && spec !== null && typeof spec !== 'string') throw new ValidationError('specialization must be a string');
    this.logger.debug(`Deleting character ${id} trait ${trait} for user ${user.id}`);
    const command = new DeleteTraitCommand(id, trait, spec ?? undefined, user.id, user.roles);
    const entity = await this.commandBus.execute<DeleteTraitCommand, Character>(command);
    return CharacterDto.fromEntity(entity);
  }
}

import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiExtraModels, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { ApiCreated } from '../../../shared/interfaces/http/created-location.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { CreateRecruitCommand, DiscardRecruitCommand, RerollRecruitCommand } from '../../application/cqrs/commands/recruit.commands.js';
import { GetRecruitsQuery } from '../../application/cqrs/queries/get-recruits.query.js';
import type { Recruit } from '../../domain/aggregates/recruit.js';
import { CreateRecruitDto, RecruitDto, RecruitStatDto } from './dto/recruit.dto.js';

/**
 * The recruits of a warband (workspace spec 116): characters a faction of a game in warband mode buys with its gold,
 * with their race, level and the stats the server rolls. The players of the faction and the masters of the game.
 */
@UseGuards(JwtAuthGuard)
@Controller('v1')
@ApiTags('Recruits')
@ApiExtraModels(RecruitStatDto)
export class RecruitController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('factions/:factionId/recruits')
  @ApiParam({ name: 'factionId', description: 'Identifier of the faction' })
  @ApiOperation({
    operationId: 'findRecruits',
    summary: 'The recruits of a faction, oldest first',
    description: 'Returns the recruits a faction bought and has not turned into characters yet.',
  })
  @ApiOkResponse({ type: [RecruitDto], description: 'The recruits of the faction' })
  @ApiErrors({ 403: 'Neither a player of the faction nor a master of the game', 404: 'Faction not found' })
  async find(@Param('factionId') factionId: string, @CurrentUser() user: AuthenticatedUser) {
    const recruits = await this.queryBus.execute<GetRecruitsQuery, Recruit[]>(new GetRecruitsQuery(factionId, user.id, user.roles));
    return recruits.map(recruit => RecruitDto.fromEntity(recruit));
  }

  @Post('factions/:factionId/recruits')
  @ApiParam({ name: 'factionId', description: 'Identifier of the faction' })
  @ApiOperation({
    operationId: 'createRecruit',
    summary: 'Buys a recruit of a race and a level',
    description:
      'Takes the warband cost of the race at that level from the gold of the faction, rolls the ten stats and stores the recruit. Only in a game in warband mode and for a race of its realm with costs.',
  })
  @ApiCreated(RecruitDto, 'The recruit, with its stats')
  @ApiErrors({
    400: 'err-warband-mode-off, err-recruit-race-realm, err-recruit-race-without-cost or err-insufficient-gold',
    403: 'Neither a player of the faction nor a master of the game',
    404: 'Faction not found',
  })
  async create(@Param('factionId') factionId: string, @Body() dto: CreateRecruitDto, @CurrentUser() user: AuthenticatedUser) {
    const recruit = await this.commandBus.execute<CreateRecruitCommand, Recruit>(
      new CreateRecruitCommand(factionId, dto.raceId, dto.level, user.id, user.roles),
    );
    return RecruitDto.fromEntity(recruit);
  }

  @Post('recruits/:id/reroll')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the recruit' })
  @ApiOperation({
    operationId: 'rerollRecruit',
    summary: 'Rolls the stats of a recruit again',
    description: 'Takes the reroll cost of the game from the gold of the faction and rolls the ten stats again.',
  })
  @ApiOkResponse({ type: RecruitDto, description: 'The recruit with its new stats' })
  @ApiErrors({
    400: 'err-warband-mode-off or err-insufficient-gold',
    403: 'Neither a player of the faction nor a master of the game',
    404: 'err-recruit-not-found',
  })
  async reroll(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const recruit = await this.commandBus.execute<RerollRecruitCommand, Recruit>(new RerollRecruitCommand(id, user.id, user.roles));
    return RecruitDto.fromEntity(recruit);
  }

  @Delete('recruits/:id')
  @HttpCode(204)
  @ApiParam({ name: 'id', description: 'Identifier of the recruit' })
  @ApiOperation({
    operationId: 'discardRecruit',
    summary: 'Discards a recruit',
    description: 'Removes the recruit. The gold paid for it is not given back.',
  })
  @ApiNoContentResponse({ description: 'Discarded' })
  @ApiErrors({ 403: 'Neither a player of the faction nor a master of the game', 404: 'err-recruit-not-found' })
  async discard(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.commandBus.execute(new DiscardRecruitCommand(id, user.id, user.roles));
  }
}

import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags, ApiParam } from '@nestjs/swagger';
import { Page } from '../../../shared/application/pagination/page.js';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { PagedQueryDto } from '../../../shared/interfaces/http/dto/paged-rsql-query.js';
import {
  CancelEnchantmentCommand,
  ChangeEnchantmentStatusCommand,
  CompleteEnchantmentCommand,
  DeleteEnchantmentCommand,
} from '../../application/cqrs/commands/enchantment.commands.js';
import type { EnchantmentCompletion } from '../../application/cqrs/handlers/complete-enchantment.handler.js';
import { GetEnchantmentQuery, GetEnchantmentsQuery } from '../../application/cqrs/queries/enchantment.queries.js';
import type { EnchantmentProject } from '../../domain/aggregates/enchantment-project.js';
import type { EnchantmentPlan } from '../../domain/services/enchantment-planner.js';
import {
  CreateEnchantmentDto,
  EnchantmentFailureRollsDto,
  EnchantmentRequestDto,
  ProgressEnchantmentDto,
  UpdateEnchantmentDto,
} from './dto/enchantment-request.dto.js';
import { EnchantmentCompletionDto, EnchantmentPlanDto, EnchantmentProjectDto, EnchantmentProjectPageDto } from './dto/enchantment.dto.js';
import { ApiCreated } from '../../../shared/interfaces/http/created-location.js';

const ACTION_ERRORS = {
  400: 'Invalid data',
  403: 'Not allowed to manage the alchemist',
  404: 'Project not found (err-enchantment-not-found)',
  409: 'Wrong status for the action (err-enchantment-status, err-enchantment-failure-rolls-pending) or stale version',
} as const;

/** Enchantment projects of an alchemist (workspace spec 064). */
@UseGuards(JwtAuthGuard)
@Controller('v1/enchantments')
@ApiTags('Enchantments')
export class EnchantmentController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post('quote')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'quoteEnchantment',
    description:
      'Returns the days, the power points, the item level, the costs and the modifiers of the spellcasting rolls of an enchantment, without starting it.',
    summary: 'Days, PP, item level, costs and SCR modifiers of an enchantment',
  })
  @ApiOkResponse({ type: EnchantmentPlanDto, description: 'The plan of the enchantment' })
  @ApiErrors({
    400: 'Invalid data, unknown spell (err-enchantment-spell-unknown), no alchemical spell or invalid batch',
    403: 'Not allowed to manage the alchemist or the item',
    404: 'Alchemist or item not found',
    409: 'The item is enchanted or in another project',
  })
  async quote(@Body() dto: EnchantmentRequestDto, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentPlanDto> {
    const plan = await this.queryBus.execute<ReturnType<typeof EnchantmentRequestDto.toQuery>, EnchantmentPlan>(
      EnchantmentRequestDto.toQuery(dto, user.id, user.roles),
    );
    return EnchantmentPlanDto.of(plan);
  }

  @Post('')
  @ApiOperation({
    operationId: 'createEnchantment',
    description:
      'Starts a project to enchant an item, with the spellcasting rolls of its spells. The payer gives the materials when the work starts.',
    summary: 'Start an enchantment: SCR rolls and the materials paid',
  })
  @ApiCreated(EnchantmentProjectDto, 'The project created')
  @ApiErrors({
    400: 'Invalid data, missing SCR roll (err-enchantment-scr-roll-required) or not enough gold (err-insufficient-gold)',
    403: 'Not allowed to manage the alchemist, the item or the payer',
    404: 'Alchemist or item not found',
    409: 'The item is enchanted (err-enchantment-item-enchanted) or in another project (err-enchantment-item-busy)',
  })
  async create(@Body() dto: CreateEnchantmentDto, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentProjectDto> {
    return this.project(CreateEnchantmentDto.toCommand(dto, user.id, user.roles));
  }

  @Get('')
  @ApiOperation({
    operationId: 'findEnchantments',
    description:
      'Searches the enchantment projects of the games the caller is a member of, newest first. The search is an RSQL expression in `q`.',
    summary: 'Enchantment projects by RSQL (gameId==, alchemistId==, itemId==, status==), newest first',
  })
  @ApiOkResponse({ type: EnchantmentProjectPageDto, description: 'The page of projects asked for' })
  @ApiErrors({ 400: 'Invalid RSQL query' })
  async find(@Query() dto: PagedQueryDto, @CurrentUser() user: AuthenticatedUser): Promise<Page<EnchantmentProjectDto>> {
    const page = await this.queryBus.execute<GetEnchantmentsQuery, Page<EnchantmentProject>>(
      new GetEnchantmentsQuery(dto.q, dto.page, dto.size, user.id, user.roles),
    );
    return new Page(
      page.content.map(project => EnchantmentProjectDto.fromEntity(project)),
      page.pagination.page,
      page.pagination.size,
      page.pagination.totalElements,
    );
  }

  @Get(':id')
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'findEnchantmentById',
    description: 'Returns an enchantment project with its plan and its rolls.',
    summary: 'An enchantment project',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project' })
  @ApiErrors({ 403: 'Not allowed', 404: 'Project not found (err-enchantment-not-found)' })
  async findById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentProjectDto> {
    const project = await this.queryBus.execute<GetEnchantmentQuery, EnchantmentProject>(new GetEnchantmentQuery(id, user.id, user.roles));
    return EnchantmentProjectDto.fromEntity(project);
  }

  @Post(':id/failure-rolls')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'sendEnchantmentFailureRolls',
    description: 'Applies the rolls on the failure tables for the spells that failed. The project starts once every failure is resolved.',
    summary: 'Failure rolls of the failed SCRs, on the tables of core',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project after the rolls' })
  @ApiErrors(ACTION_ERRORS)
  async failureRolls(
    @Param('id') id: string,
    @Body() dto: EnchantmentFailureRollsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EnchantmentProjectDto> {
    return this.project(EnchantmentFailureRollsDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/progress')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'progressEnchantment',
    description: 'Adds days of work to a project.',
    summary: 'Days worked (by hand: there is no game calendar)',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project after the change' })
  @ApiErrors(ACTION_ERRORS)
  async progress(
    @Param('id') id: string,
    @Body() dto: ProgressEnchantmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EnchantmentProjectDto> {
    return this.project(ProgressEnchantmentDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/suspend')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'suspendEnchantment',
    description: 'Stops a project in progress until it is resumed.',
    summary: 'Suspend a project in progress',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project after the change' })
  @ApiErrors(ACTION_ERRORS)
  async suspend(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentProjectDto> {
    return this.project(new ChangeEnchantmentStatusCommand(id, 'suspend', user.id, user.roles));
  }

  @Post(':id/resume')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'resumeEnchantment',
    description: 'Takes up a suspended project again.',
    summary: 'Resume a suspended project',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project after the change' })
  @ApiErrors(ACTION_ERRORS)
  async resume(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentProjectDto> {
    return this.project(new ChangeEnchantmentStatusCommand(id, 'resume', user.id, user.roles));
  }

  @Patch(':id')
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'updateEnchantment',
    description: 'Changes the extra days, the extra cost and the notes of a project. An extra cost is charged to the payer.',
    summary: 'Extra days, extra cost (charged to the payer) and notes',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project after the change' })
  @ApiErrors({ ...ACTION_ERRORS, 400: 'Invalid data or not enough gold (err-insufficient-gold)' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateEnchantmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EnchantmentProjectDto> {
    return this.project(UpdateEnchantmentDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/complete')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'completeEnchantment',
    description: 'Finishes a project with all its days worked: the item gets its enchantment.',
    summary: 'Every day worked: the item gets its enchantment',
  })
  @ApiOkResponse({ type: EnchantmentCompletionDto, description: 'The project and the enchanted item' })
  @ApiErrors({ ...ACTION_ERRORS, 409: 'Days left (err-enchantment-not-finished), failure rolls pending or wrong status' })
  async complete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentCompletionDto> {
    const result = await this.commandBus.execute<CompleteEnchantmentCommand, EnchantmentCompletion>(
      new CompleteEnchantmentCommand(id, user.id, user.roles),
    );
    return EnchantmentCompletionDto.of(result);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'cancelEnchantment',
    description: 'Cancels a project. The payer gets back the share of the days not worked.',
    summary: 'Cancel a project: the payer gets back the days not worked',
  })
  @ApiOkResponse({ type: EnchantmentProjectDto, description: 'The project after the change' })
  @ApiErrors(ACTION_ERRORS)
  async cancel(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<EnchantmentProjectDto> {
    return this.project(new CancelEnchantmentCommand(id, user.id, user.roles));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiParam({ name: 'id', description: 'Identifier of the enchantment project' })
  @ApiOperation({
    operationId: 'deleteEnchantment',
    description: 'Deletes a project that is completed or cancelled.',
    summary: 'Delete a completed or cancelled project',
  })
  @ApiNoContentResponse({ description: 'The project is deleted' })
  @ApiErrors(ACTION_ERRORS)
  async delete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.commandBus.execute(new DeleteEnchantmentCommand(id, user.id, user.roles));
  }

  private async project(command: object): Promise<EnchantmentProjectDto> {
    return EnchantmentProjectDto.fromEntity(await this.commandBus.execute<object, EnchantmentProject>(command));
  }
}

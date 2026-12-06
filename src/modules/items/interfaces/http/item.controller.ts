import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags, ApiNoContentResponse, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { Page } from '../../../shared/application/pagination/page.js';
import { CatalogPagedQueryDto } from '../../../shared/interfaces/http/dto/paged-rsql-query.js';
import { CreateItemCommand } from '../../application/cqrs/commands/create-item.command.js';
import { DeleteItemCommand } from '../../application/cqrs/commands/delete-item.command.js';
import { RemoveCoatingCommand } from '../../application/cqrs/commands/coat-item.command.js';
import { UpdateItemCommand } from '../../application/cqrs/commands/update-item.command.js';
import { GetItemQuery } from '../../application/cqrs/queries/get-item.query.js';
import { GetItemsQuery } from '../../application/cqrs/queries/get-items.query.js';
import { Item } from '../../domain/aggregates/item.js';
import { CreateItemDto } from './dto/create-item.dto.js';
import { ItemDto, ItemPageDto } from './dto/item.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';
import { AddItemModifierDto } from './dto/item-modifier.dto.js';
import { AddItemModifierCommand } from '../../application/cqrs/commands/add-item-modifier.command.js';
import { DeleteItemModifierCommand } from '../../application/cqrs/commands/delete-item-modifier.command.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import type { ItemOperationResult } from '../../application/services/item-stock.service.js';
import type { PriceQuote } from '../../application/cqrs/handlers/quote-price.handler.js';
import { ItemOperationResultDto, PriceQuoteDto, PurchaseOrderQuoteDto, PurchaseOrderResultDto } from './dto/item-ledger.dto.js';
import type { PurchaseOrderCommand } from '../../application/cqrs/commands/purchase-order.command.js';
import type { PurchaseOrderResult } from '../../application/cqrs/handlers/purchase-order.handler.js';
import type { QuotePurchaseOrderQuery } from '../../application/cqrs/queries/quote-purchase-order.query.js';
import type { PurchaseOrderQuote } from '../../application/cqrs/handlers/quote-purchase-order.handler.js';
import type { CraftingPlan } from '../../domain/services/crafting-plan.js';
import {
  CraftItemDto,
  CoatItemDto,
  DiscardItemDto,
  PurchaseItemDto,
  PurchaseOrderDto,
  QuoteCraftDto,
  QuotePurchaseOrderDto,
  QuotePriceDto,
  RepairItemDto,
  SellItemDto,
  TransferItemDto,
} from './dto/item-operations.dto.js';
import { ApiCreated, type CreatedLocator } from '../../../shared/interfaces/http/created-location.js';

/** Where an operation is found afterwards: its entry of the ledger. */
const createdEntry: CreatedLocator<ItemOperationResultDto> = c => `item-ledger?q=id==${c.body.entry.id}`;
/** The item an operation made or, when it left none, its entry of the ledger. */
const createdItemOrEntry: CreatedLocator<ItemOperationResultDto> = c => (c.body.item ? `items/${c.body.item.id}` : createdEntry(c));

@UseGuards(JwtAuthGuard)
@Controller('v1/items')
@ApiTags('Items')
export class ItemController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post('purchases')
  @ApiOperation({
    operationId: 'purchaseItem',
    description:
      'Buys units of an item type of the catalog for a character or a faction, which pays with its gold. A Trading maneuver can adjust the price.',
    summary: 'Buy items of a catalog type for a character or a faction',
  })
  @ApiCreated(ItemOperationResultDto, 'The item bought and the ledger entry', createdItemOrEntry)
  @ApiErrors({ 400: 'Invalid data or not enough gold', 403: 'Not allowed to spend that gold' })
  async purchase(@Body() dto: PurchaseItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(PurchaseItemDto.toCommand(dto, user.id, user.roles));
  }

  @Post('purchase-orders')
  @ApiOperation({
    operationId: 'purchaseOrder',
    description:
      'Buys several item types in one operation, with the same market conditions and one Trading maneuver. Nothing is bought when the gold is not enough for the whole order.',
    summary: 'Buy several item types at once, with the same market conditions and Trading',
  })
  @ApiCreated(PurchaseOrderResultDto, 'The items bought and their ledger entries', c =>
    c.body.entries.length ? `item-ledger?q=id=in=(${c.body.entries.map(entry => entry.id).join(',')})` : undefined,
  )
  @ApiErrors({
    400: 'Invalid data or not enough gold',
    403: 'Not allowed to spend that gold',
    422: 'The negotiation reached no deal (err-trading-no-agreement, err-trading-absolute-failure)',
  })
  async purchaseOrder(@Body() dto: PurchaseOrderDto, @CurrentUser() user: AuthenticatedUser): Promise<PurchaseOrderResultDto> {
    const result = await this.commandBus.execute<PurchaseOrderCommand, PurchaseOrderResult>(
      PurchaseOrderDto.toCommand(dto, user.id, user.roles),
    );
    return PurchaseOrderResultDto.fromResult(result);
  }

  @Post('purchase-orders/quote')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'quotePurchaseOrder',
    description: 'Returns the price of each line of a purchase order and their total, without buying anything.',
    summary: 'Prices of a purchase order, without making it',
  })
  @ApiOkResponse({ type: PurchaseOrderQuoteDto, description: 'The prices of the order' })
  @ApiErrors({ 400: 'Invalid data' })
  async quotePurchaseOrder(@Body() dto: QuotePurchaseOrderDto, @CurrentUser() user: AuthenticatedUser): Promise<PurchaseOrderQuoteDto> {
    const quote = await this.queryBus.execute<QuotePurchaseOrderQuery, PurchaseOrderQuote>(
      QuotePurchaseOrderDto.toQuery(dto, user.id, user.roles),
    );
    return PurchaseOrderQuoteDto.of(quote);
  }

  @Post('crafts')
  @ApiOperation({
    operationId: 'craftItem',
    description:
      'Resolves the maneuver of a craftsman who makes an item of a catalog type. The materials are paid, and the result decides whether the item is made and with what quality.',
    summary: 'A craftsman makes an item of a catalog type',
  })
  @ApiCreated(ItemOperationResultDto, 'The item made, if any, and the ledger entry', createdItemOrEntry)
  @ApiErrors({ 400: 'Invalid data or not enough gold', 403: 'Not allowed' })
  async craft(@Body() dto: CraftItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(CraftItemDto.toCommand(dto, user.id, user.roles));
  }

  @Post('crafts/quote')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'quoteCraft',
    description:
      'Returns the cost of the materials, the modifiers of the maneuver, the hours of work and the quality of a craft, without making it.',
    summary: 'Cost, maneuver modifiers, hours and quality of a craft, without making it',
  })
  @ApiOkResponse({ description: 'The crafting plan', type: Object })
  @ApiErrors({ 400: 'Invalid data, material or quality' })
  async quoteCraft(@Body() dto: QuoteCraftDto, @CurrentUser() user: AuthenticatedUser): Promise<CraftingPlan> {
    return this.queryBus.execute<ReturnType<typeof QuoteCraftDto.toQuery>, CraftingPlan>(QuoteCraftDto.toQuery(dto, user.id, user.roles));
  }

  @Post('price-quotes')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'quoteItemPrice',
    description: 'Returns the price of a purchase or a sale and how it is worked out, without making it.',
    summary: 'Price of a purchase or a sale, without making it',
  })
  @ApiOkResponse({ type: PriceQuoteDto, description: 'The price' })
  @ApiErrors({ 400: 'Invalid data' })
  async quote(@Body() dto: QuotePriceDto, @CurrentUser() user: AuthenticatedUser) {
    const quote = await this.queryBus.execute<ReturnType<typeof QuotePriceDto.toQuery>, PriceQuote>(
      QuotePriceDto.toQuery(dto, user.id, user.roles),
    );
    return PriceQuoteDto.of(quote);
  }

  @Post(':id/sale')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'sellItem',
    description: 'Sells an item or units of a stack. Its holder gets the gold, by the house rules and the condition of the item.',
    summary: 'Sell an item or units of a stack: its holder gets the gold',
  })
  @ApiCreated(ItemOperationResultDto, 'The item, if any units are left, and the ledger entry', createdEntry)
  @ApiErrors({ 404: 'Item not found', 400: 'Invalid data' })
  async sell(@Param('id') id: string, @Body() dto: SellItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(SellItemDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/transfer')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'transferItem',
    description: 'Gives an item or units of a stack to another character or faction of the same game.',
    summary: 'Give an item or units of a stack to another holder of the game',
  })
  @ApiCreated(ItemOperationResultDto, 'The item and the ledger entry', createdEntry)
  @ApiErrors({ 404: 'Item not found', 400: 'Invalid data', 403: 'Not allowed' })
  async transfer(@Param('id') id: string, @Body() dto: TransferItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(TransferItemDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/repairs')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'repairItem',
    description: 'Resolves the maneuver that repairs a damaged or broken item. A success removes its breakage.',
    summary: 'Repair a damaged or broken item (§6.2)',
  })
  @ApiCreated(ItemOperationResultDto, 'The item and the ledger entry', createdEntry)
  @ApiErrors({ 404: 'Item not found', 400: 'Not damaged, unrepairable or invalid data' })
  async repair(@Param('id') id: string, @Body() dto: RepairItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(RepairItemDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/discard')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'discardItem',
    description: 'Throws away an item or units of a stack and records it in the ledger.',
    summary: 'Throw away an item or units of a stack, with a ledger entry',
  })
  @ApiCreated(ItemOperationResultDto, 'The item, if any units are left, and the ledger entry', createdEntry)
  @ApiErrors({ 404: 'Item not found', 400: 'Invalid data' })
  async discard(@Param('id') id: string, @Body() dto: DiscardItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(DiscardItemDto.toCommand(id, dto, user.id, user.roles));
  }

  @Post(':id/coating')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'coatItem',
    description: 'Coats a weapon with a dose of a poison its holder has. The dose is spent.',
    summary: 'Coat a weapon with a dose of a poison of its holder',
  })
  @ApiCreated(ItemOperationResultDto, 'The weapon and the ledger entry', c => `items/${c.params.id}/coating`)
  @ApiErrors({ 404: 'Item not found', 400: 'Not a weapon, not a coating poison or another holder' })
  async coat(@Param('id') id: string, @Body() dto: CoatItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operation(CoatItemDto.toCommand(id, dto, user.id, user.roles));
  }

  @Delete(':id/coating')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'removeCoating',
    description: 'Removes the poison a weapon is coated with.',
    summary: 'Remove the poison of a weapon',
  })
  @ApiOkResponse({ type: ItemDto, description: 'The item after the change' })
  @ApiErrors({ 404: 'Item not found' })
  async removeCoating(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const item = await this.commandBus.execute<RemoveCoatingCommand, Item>(new RemoveCoatingCommand(id, user.id, user.roles));
    return ItemDto.fromEntity(item);
  }

  private async operation(command: object): Promise<ItemOperationResultDto> {
    const result = await this.commandBus.execute<object, ItemOperationResult>(command);
    return ItemOperationResultDto.fromResult(result);
  }

  @Get(':id')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'findItemById',
    description: 'Returns an item. The members of its game read it.',
    summary: 'Find item by id',
  })
  @ApiOkResponse({ type: ItemDto, description: 'The item' })
  @ApiErrors({ 404: 'Item not found' })
  async findById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const roles = user.roles;
    const query = new GetItemQuery(id, userId, roles);
    const entity = await this.queryBus.execute<GetItemQuery, Item>(query);
    return ItemDto.fromEntity(entity);
  }

  @Get('')
  @ApiOperation({
    operationId: 'findItems',
    description:
      'Searches the items of the games the caller is a member of. The search is an RSQL expression in `q`, such as `gameId==<id>`. `size` goes up to 1000.',
    summary: 'Find items by RSQL',
  })
  @ApiOkResponse({ type: ItemPageDto, description: 'The page of items asked for' })
  @ApiErrors({ 400: 'Invalid RSQL query' })
  async find(@Query() dto: CatalogPagedQueryDto, @CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const roles = user.roles;
    const query = new GetItemsQuery(dto.q, dto.page, dto.size, userId, roles);
    const page = await this.queryBus.execute<GetItemsQuery, Page<Item>>(query);
    const mapped = page.content.map(game => ItemDto.fromEntity(game));
    return new Page<ItemDto>(mapped, page.pagination.page, page.pagination.size, page.pagination.totalElements);
  }

  @Post('')
  @ApiOperation({
    operationId: 'createItem',
    description: 'Creates an item of a catalog type for a character or a faction, for free.',
    summary: 'Create a new item',
  })
  @ApiCreated(ItemDto, 'The item created')
  @ApiErrors({ 400: 'Bad request, invalid data' })
  async create(@Body() dto: CreateItemDto, @CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const roles = user.roles;
    const command = CreateItemDto.toCommand(dto, userId, roles);
    const game = await this.commandBus.execute<CreateItemCommand, Item>(command);
    return ItemDto.fromEntity(game);
  }

  @Patch(':id')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'updateItem',
    description: 'Changes the fields sent of an item and leaves the rest as they are. A stale `version` is rejected.',
    summary: 'Update item by id',
  })
  @ApiOkResponse({ type: ItemDto, description: 'The item after the change' })
  @ApiErrors({ 404: 'Game not found', 400: 'Bad request, invalid data' })
  async updateGame(@Param('id') id: string, @Body() updateGameDto: UpdateItemDto, @CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const roles = user.roles;
    const command = UpdateItemDto.toCommand(id, updateGameDto, userId, roles);
    const game = await this.commandBus.execute<UpdateItemCommand, Item>(command);
    return ItemDto.fromEntity(game);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The item is deleted' })
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({ operationId: 'deleteItem', description: 'Deletes an item without a ledger entry.', summary: 'Delete item by id' })
  @ApiErrors({ 404: 'Game not found' })
  async delete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const roles = user.roles;
    const command = new DeleteItemCommand(id, userId, roles);
    await this.commandBus.execute(command);
  }

  @Post(':id/modifiers')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiOperation({
    operationId: 'addItemModifier',
    description: 'Adds a modifier to an item, such as breakage or a quality bonus.',
    summary: 'Add a modifier (breakage, quality...) to the item',
  })
  @ApiCreated(ItemDto, 'The item, with the modifier', c => `items/${c.params.id}/modifiers/${c.body.modifiers.at(-1)?.id ?? ''}`)
  @ApiErrors({ 404: 'Item not found', 400: 'Bad request, invalid data' })
  async addModifier(@Param('id') id: string, @Body() dto: AddItemModifierDto, @CurrentUser() user: AuthenticatedUser) {
    const command = AddItemModifierDto.toCommand(id, dto, user.id, user.roles);
    const item = await this.commandBus.execute<AddItemModifierCommand, Item>(command);
    return ItemDto.fromEntity(item);
  }

  @Delete(':id/modifiers/:modifierId')
  @ApiParam({ name: 'id', description: 'Identifier of the item' })
  @ApiParam({ name: 'modifierId', description: 'Identifier of the modifier' })
  @ApiOperation({
    operationId: 'deleteItemModifier',
    description: 'Removes a modifier of an item, which is how an item is repaired by hand.',
    summary: 'Remove a modifier of the item (a repair by hand)',
  })
  @ApiOkResponse({ type: ItemDto, description: 'The item after the change' })
  @ApiErrors({ 404: 'Item or modifier not found' })
  async deleteModifier(@Param('id') id: string, @Param('modifierId') modifierId: string, @CurrentUser() user: AuthenticatedUser) {
    const command = new DeleteItemModifierCommand(id, modifierId, user.id, user.roles);
    const item = await this.commandBus.execute<DeleteItemModifierCommand, Item>(command);
    return ItemDto.fromEntity(item);
  }
}

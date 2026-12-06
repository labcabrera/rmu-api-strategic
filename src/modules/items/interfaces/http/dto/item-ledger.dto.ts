import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import type { ItemOperationResult } from '../../../application/services/item-stock.service.js';
import type { PriceQuote } from '../../../application/cqrs/handlers/quote-price.handler.js';
import {
  ITEM_LEDGER_KINDS,
  type ItemLedgerEntry,
  type ItemLedgerKind,
  type LedgerManeuver,
  type LedgerPayment,
} from '../../../domain/aggregates/item-ledger-entry.js';
import type { EconomyRules, PriceBreakdown, PriceFactors, TradingResult } from '../../../domain/services/price-calculator.js';
import type { PurchaseOrderResult } from '../../../application/cqrs/handlers/purchase-order.handler.js';
import type { PurchaseOrderQuote } from '../../../application/cqrs/handlers/quote-purchase-order.handler.js';
import type { ItemHolder } from '../../../domain/value-objects/item-holder.vo.js';
import { ItemDto } from './item.dto.js';

@ApiSchema({ description: 'An operation on items or gold.' })
export class ItemLedgerEntryDto {
  @ApiProperty({ description: 'Identifier of the entry' })
  id: string;

  @ApiProperty({ description: 'Identifier of the game' })
  gameId: string;

  @ApiProperty({ enum: ITEM_LEDGER_KINDS, description: 'Kind of operation' })
  kind: ItemLedgerKind;

  @ApiProperty({ nullable: true, description: 'Identifier of the item; null when the operation left none' })
  itemId: string | null;

  @ApiProperty({ type: [String], description: 'Every item of the operation: filter the history of an item with itemIds==<id>' })
  itemIds: string[];

  @ApiProperty({ nullable: true, description: 'Identifier of the item type in the catalog' })
  itemTypeId: string | null;

  @ApiProperty({ nullable: true, description: 'Name of the item when the operation was made' })
  itemName: string | null;

  @ApiProperty({ nullable: true, description: 'Units of the item in the operation' })
  amount: number | null;

  @ApiProperty({ nullable: true, description: 'Holder the item or gold left' })
  from: ItemHolder | null;

  @ApiProperty({ nullable: true, description: 'Holder the item or gold went to' })
  to: ItemHolder | null;

  @ApiProperty({ type: [String], description: 'Identifiers of the characters and factions that took part' })
  holderIds: string[];

  @ApiProperty({ description: 'Gold of each holder: negative paid, positive received' })
  payments: LedgerPayment[];

  @ApiProperty({ nullable: true, description: 'How the price was worked out; null when no gold changed hands' })
  price: PriceBreakdown | null;

  @ApiProperty({ nullable: true, description: 'Maneuver rolled in the operation; null when there was none' })
  maneuver: LedgerManeuver | null;

  @ApiProperty({ nullable: true, description: 'Character who crafted or repaired' })
  actorId: string | null;

  @ApiProperty({ nullable: true, description: 'Outcome key of a craft or repair' })
  outcome: string | null;

  @ApiProperty({ nullable: true, description: 'Free text of the operation' })
  note: string | null;

  @ApiProperty({ nullable: true, required: false, description: 'Data of the operation, like the file of an import' })
  details?: Record<string, unknown> | null;

  @ApiProperty({ description: 'Identifier of the user who made it' })
  userId: string;

  @ApiProperty({ description: 'When it was created (ISO 8601)' })
  createdAt: Date;

  static fromEntity(entity: ItemLedgerEntry): ItemLedgerEntryDto {
    return Object.assign(new ItemLedgerEntryDto(), entity.getProps());
  }
}

@ApiSchema({ description: 'A page of the item ledger.' })
export class ItemLedgerPageDto {
  @ApiProperty({ type: [ItemLedgerEntryDto], description: 'Entries of the page asked for' })
  content: ItemLedgerEntryDto[];

  @ApiProperty({ type: PaginationDto, description: 'Position of the page and totals of the search' })
  pagination: PaginationDto;
}

@ApiSchema({ description: 'Result of an operation on an item, with its ledger entry.' })
export class ItemOperationResultDto {
  @ApiProperty({
    type: ItemDto,
    nullable: true,
    description: 'The item as it is now: null when it is gone (sold, discarded, failed craft)',
  })
  item: ItemDto | null;

  @ApiProperty({ type: [ItemDto], required: false, description: 'A purchase of N items that do not stack: the N items' })
  items?: ItemDto[];

  @ApiProperty({ type: ItemLedgerEntryDto, description: 'Ledger entry of the operation' })
  entry: ItemLedgerEntryDto;

  static fromResult(result: ItemOperationResult): ItemOperationResultDto {
    const dto = new ItemOperationResultDto();
    dto.item = result.item ? ItemDto.fromEntity(result.item) : null;
    if (result.items) dto.items = result.items.map(item => ItemDto.fromEntity(item));
    dto.entry = ItemLedgerEntryDto.fromEntity(result.entry);
    return dto;
  }
}

@ApiSchema({ description: 'House rules of sales and crafting materials.' })
export class EconomyRulesDto {
  @ApiProperty({ examples: [50], description: 'Percentage of its price an item sells for' })
  salePercent: number;

  @ApiProperty({ examples: [50], description: 'Percentage of the price of an item that its crafting materials cost' })
  materialsPercent: number;

  @ApiProperty({
    examples: [{ intact: 100, damaged: 50, broken: 10 }],
    description: 'Percentage of the price by the condition of the item sold',
  })
  conditionPercent: EconomyRules['conditionPercent'];

  @ApiProperty({ examples: [3], description: 'Commission of a jeweler buying gems and jewelry' })
  jewelerPercent: number;

  static of(rules: EconomyRules): EconomyRulesDto {
    return Object.assign(new EconomyRulesDto(), rules);
  }
}

@ApiSchema({ description: 'Price of a purchase or a sale and how it is worked out.' })
export class PriceQuoteDto {
  @ApiProperty({ description: 'How the price is worked out' })
  price: PriceBreakdown;

  @ApiProperty({ type: EconomyRulesDto, description: 'House rules the price was worked out with' })
  rules: EconomyRulesDto;

  static of(quote: PriceQuote): PriceQuoteDto {
    return Object.assign(new PriceQuoteDto(), { price: quote.price, rules: EconomyRulesDto.of(quote.rules) });
  }
}

@ApiSchema({ description: 'Price of a line of a purchase order.' })
export class PurchaseOrderLineQuoteDto {
  @ApiProperty({ examples: ['longsword'], description: 'Identifier of the item type in the catalog' })
  itemTypeId: string;

  @ApiProperty({ examples: [1], description: 'Units bought' })
  amount: number;

  @ApiProperty({ description: 'How the price of the line is worked out' })
  price: PriceBreakdown;
}

@ApiSchema({ description: 'Prices of a purchase order.' })
export class PurchaseOrderQuoteDto {
  @ApiProperty({ type: [PurchaseOrderLineQuoteDto], description: 'Price of each line of the order' })
  lines: PurchaseOrderLineQuoteDto[];

  @ApiProperty({ required: false, description: 'Factor of the market conditions and each condition' })
  factor?: PriceFactors;

  @ApiProperty({ required: false, description: 'The negotiation; a null pricePercent means no deal (buying fails with 422)' })
  trading?: TradingResult;

  @ApiProperty({ examples: [120.5], description: 'Sum of the lines, in gold' })
  total: number;

  static of(quote: PurchaseOrderQuote): PurchaseOrderQuoteDto {
    return Object.assign(new PurchaseOrderQuoteDto(), quote);
  }
}

@ApiSchema({ description: 'Result of a purchase order.' })
export class PurchaseOrderResultDto {
  @ApiProperty({ type: [ItemDto], description: 'The items bought, line by line' })
  items: ItemDto[];

  @ApiProperty({ type: [ItemLedgerEntryDto], description: 'One ledger entry per line' })
  entries: ItemLedgerEntryDto[];

  static fromResult(result: PurchaseOrderResult): PurchaseOrderResultDto {
    const dto = new PurchaseOrderResultDto();
    dto.items = result.items.map(item => ItemDto.fromEntity(item));
    dto.entries = result.entries.map(entry => ItemLedgerEntryDto.fromEntity(entry));
    return dto;
  }
}

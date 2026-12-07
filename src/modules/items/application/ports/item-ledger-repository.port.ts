import type { BaseRepository } from '../../../shared/application/ports/base-repository.port.js';
import { ItemLedgerEntry } from '../../domain/aggregates/item-ledger-entry.js';

export type ItemLedgerRepository = Pick<BaseRepository<ItemLedgerEntry>, 'save' | 'findByRsql' | 'findById'> & {
  /** The ledger is append only: its entries only go away with their game. Returns how many it deleted. */
  deleteByGameId(gameId: string): Promise<number>;
};

export const ITEM_LEDGER_REPOSITORY = Symbol('ItemLedgerRepository');

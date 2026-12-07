import { Inject, Logger } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { type EnchantmentRepository, ENCHANTMENT_REPOSITORY } from '../../ports/enchantment-repository.port.js';
import { DeleteEnchantmentsByGameCommand } from '../commands/delete-enchantments-by-game.command.js';

/**
 * Deletes the enchantment projects of a deleted game, whatever their status: their items and their game are gone.
 * Idempotent: a repeated message no longer finds any project.
 */
@CommandHandler(DeleteEnchantmentsByGameCommand)
export class DeleteEnchantmentsByGameHandler implements ICommandHandler<DeleteEnchantmentsByGameCommand, void> {
  private readonly logger = new Logger(DeleteEnchantmentsByGameHandler.name);

  constructor(@Inject(ENCHANTMENT_REPOSITORY) private readonly repository: EnchantmentRepository) {}

  async execute(command: DeleteEnchantmentsByGameCommand): Promise<void> {
    const deleted = await this.repository.deleteByGameId(command.gameId);
    this.logger.log(`Deleted ${deleted} enchantment projects of game ${command.gameId}`);
  }
}

/**
 * Deletes the enchantment projects of a deleted game. A system command: it comes from the game.deleted event, not from
 * a request, so it has no user and does not go through the access checks.
 */
export class DeleteEnchantmentsByGameCommand {
  constructor(public readonly gameId: string) {}
}

import type { KafkaContext } from '@nestjs/microservices';
import request from 'supertest';
import { KafkaEnchantmentGameEventConsumer } from '../../src/modules/enchantments/interfaces/messaging/kafka.game-event-consumer.js';
import { KafkaItemGameEventConsumer } from '../../src/modules/items/interfaces/messaging/kafka.game-event-consumer.js';
import { startApp, type E2eApp } from './support/app.js';
import { createItem, gameWithFaction } from './support/builders.js';

const GAME_DELETED = 'internal.rmu-strategic.game.deleted.v1';
const context = { getTopic: () => GAME_DELETED } as unknown as KafkaContext;

/** A deleted game takes its item ledger and its enchantment projects with it, and leaves those of the other games. */
describe('game cascade (e2e)', () => {
  let e2e: E2eApp;

  beforeAll(async () => {
    e2e = await startApp();
  });

  afterAll(async () => {
    await e2e?.stop();
  });

  beforeEach(async () => {
    await e2e.clear();
  });

  const count = (collection: string, gameId: string) => e2e.connection.collection(collection).countDocuments({ gameId });

  /** Deletes the game through the API, then delivers the game.deleted it published, as Kafka would. */
  const deleteGame = async (gameId: string) => {
    e2e.events.clear();
    const response = await request(e2e.server).delete(`/v1/strategic-games/${gameId}`).set('Authorization', e2e.auth('owner'));
    expect(response.status).toBe(204);
    const { event } = e2e.events.published.find(p => p.topic === GAME_DELETED)!;
    for (const consumer of [KafkaItemGameEventConsumer, KafkaEnchantmentGameEventConsumer]) {
      await e2e.app.get(consumer).onGameDeleted(event as unknown as { data: { id: string } }, context);
    }
  };

  it('deletes the ledger and the enchantment projects of the game and keeps those of another game', async () => {
    const { game, faction } = await gameWithFaction(e2e);
    const { game: other, faction: otherFaction } = await gameWithFaction(e2e);
    // A found item writes an entry in the ledger of its game
    await createItem(e2e, { gameId: game.id, factionId: faction.id });
    await createItem(e2e, { gameId: other.id, factionId: otherFaction.id });
    // The projects straight in their collection: only their game matters here
    await e2e.connection.collection('enchantment-projects').insertMany([
      { _id: 'project-1', gameId: game.id },
      { _id: 'project-2', gameId: game.id },
      { _id: 'project-3', gameId: other.id },
    ] as never[]);
    expect(await count('item-ledger', game.id)).toBeGreaterThan(0);
    expect(await count('item-ledger', other.id)).toBeGreaterThan(0);

    await deleteGame(game.id);

    expect(await count('item-ledger', game.id)).toBe(0);
    expect(await count('enchantment-projects', game.id)).toBe(0);
    expect(await count('item-ledger', other.id)).toBeGreaterThan(0);
    expect(await count('enchantment-projects', other.id)).toBe(1);
  });

  it('does nothing when game.deleted is repeated', async () => {
    const { game } = await gameWithFaction(e2e);
    await deleteGame(game.id);
    for (const consumer of [KafkaItemGameEventConsumer, KafkaEnchantmentGameEventConsumer]) {
      await e2e.app.get(consumer).onGameDeleted({ data: { id: game.id } }, context);
    }
    expect(await count('item-ledger', game.id)).toBe(0);
  });
});

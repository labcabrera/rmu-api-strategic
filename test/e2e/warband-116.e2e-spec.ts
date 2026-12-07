import request from 'supertest';
import { startApp, type E2eApp, type UserName } from './support/app.js';
import { characterBody, createFaction, createGame, gameBody } from './support/builders.js';
import { RACE, REALM } from './support/fakes.js';

const STAT_KEYS = ['ag', 'co', 'em', 'in', 'me', 'pr', 'qu', 're', 'sd', 'st'];
const COSTS = [10, 15, 22, 30, 40];

type Stat = { potential: number; temporary: number };
type RecruitBody = { id: string; raceId: string; level: number; cost: number; rerolls: number; statistics: Record<string, Stat> };
type ErrorBody = { code: string };

/** Workspace spec 116: warband mode. The fake race of core gets a realm and its warband costs for these tests. */
describe('warband mode (e2e)', () => {
  let e2e: E2eApp;
  const race = RACE as unknown as { realmId?: string; warbandCosts?: number[] | null };

  beforeAll(async () => {
    e2e = await startApp();
  });

  afterAll(async () => {
    delete race.realmId;
    delete race.warbandCosts;
    await e2e?.stop();
  });

  beforeEach(async () => {
    await e2e.clear();
    race.realmId = REALM.id;
    race.warbandCosts = COSTS;
  });

  const as = (user: UserName) => ({
    get: (path: string) => request(e2e.server).get(path).set('Authorization', e2e.auth(user)),
    post: (path: string, body: object = {}) => request(e2e.server).post(path).set('Authorization', e2e.auth(user)).send(body),
    delete: (path: string) => request(e2e.server).delete(path).set('Authorization', e2e.auth(user)),
  });

  const warband = (options: Record<string, unknown> = {}) => ({
    options: { ...gameBody().options, warbandMode: true, warbandStartingGold: 30, warbandRerollCost: 4, ...options },
  });

  const gold = async (factionId: string) =>
    ((await as('owner').get(`/v1/factions/${factionId}`)).body as { management: { availableGold: number } }).management.availableGold;

  const setup = async (options: Record<string, unknown> = {}) => {
    const game = await createGame(e2e, 'owner', warband(options));
    const faction = await createFaction(e2e, game.id);
    return { gameId: game.id, factionId: faction.id };
  };

  it('stores the options of the mode, off by default, and starts a new faction with its gold', async () => {
    const plain = await createGame(e2e);
    expect(plain.options).toMatchObject({ warbandMode: false, warbandStartingGold: 75, warbandRerollCost: 5 });
    expect((await createFaction(e2e, plain.id)).management).toMatchObject({ availableGold: 0 });

    const { gameId, factionId } = await setup();
    expect((await as('owner').get(`/v1/strategic-games/${gameId}`)).body).toMatchObject({
      options: { warbandMode: true, warbandStartingGold: 30, warbandRerollCost: 4 },
    });
    expect(await gold(factionId)).toBe(30);
    // The master who creates the faction may set another amount
    const custom = await createFaction(e2e, gameId, 'owner', { management: { availableGold: 50 } });
    expect(await gold(custom.id)).toBe(50);
  });

  it('buys a recruit with the cost of its race and level, with ten rolled stats, and lists it', async () => {
    const { factionId } = await setup();
    const response = await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 2 });
    expect(response.status).toBe(201);
    const recruit = response.body as RecruitBody;
    expect(recruit).toMatchObject({ raceId: RACE.id, level: 2, cost: 15, rerolls: 0 });
    expect(Object.keys(recruit.statistics).sort()).toEqual([...STAT_KEYS].sort());
    for (const stat of Object.values(recruit.statistics)) {
      // statRandomMin of the game is 20
      expect(stat.temporary).toBeGreaterThanOrEqual(20);
      expect(stat.potential).toBeGreaterThanOrEqual(stat.temporary);
      expect(stat.potential).toBeLessThanOrEqual(100);
    }
    expect(await gold(factionId)).toBe(15);
    const listed = await as('owner').get(`/v1/factions/${factionId}/recruits`);
    expect((listed.body as RecruitBody[]).map(each => each.id)).toEqual([recruit.id]);
  });

  it('rejects a recruit without gold, of a race without costs or of another realm, at a wrong level and with the mode off', async () => {
    const { factionId } = await setup();
    const tooDear = await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 5 });
    expect(tooDear.status).toBe(400);
    expect((tooDear.body as ErrorBody).code).toBe('err-insufficient-gold');
    expect(await gold(factionId)).toBe(30);
    expect((await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 6 })).status).toBe(400);

    race.warbandCosts = null;
    const unpriced = await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 1 });
    expect((unpriced.body as ErrorBody).code).toBe('err-recruit-race-without-cost');

    race.warbandCosts = COSTS;
    race.realmId = 'realm-other';
    const foreign = await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 1 });
    expect((foreign.body as ErrorBody).code).toBe('err-recruit-race-realm');

    race.realmId = REALM.id;
    const plain = await createGame(e2e);
    const plainFaction = await createFaction(e2e, plain.id);
    const off = await as('owner').post(`/v1/factions/${plainFaction.id}/recruits`, { raceId: RACE.id, level: 1 });
    expect((off.body as ErrorBody).code).toBe('err-warband-mode-off');
    expect((await as('other').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 1 })).status).toBe(403);
  });

  it('rolls the stats of a recruit again for the gold of the game, and discards it without giving gold back', async () => {
    const { factionId } = await setup();
    const recruit = (await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 1 })).body as RecruitBody;
    const rerolled = await as('owner').post(`/v1/recruits/${recruit.id}/reroll`);
    expect(rerolled.status).toBe(200);
    expect(rerolled.body).toMatchObject({ id: recruit.id, rerolls: 1, rerollGold: 4 });
    expect(await gold(factionId)).toBe(16);
    // Both payments are in the ledger of the faction, newest first, named after the race
    const ledger = await as('owner').get(`/v1/item-ledger?q=holderIds==${factionId}`);
    expect((ledger.body as { content: { kind: string; itemName: string }[] }).content).toMatchObject([
      { kind: 'recruit-reroll', itemName: RACE.name },
      { kind: 'recruit', itemName: RACE.name },
    ]);

    // 16 gold pay four more rolls and not a fifth
    for (let i = 0; i < 4; i++) expect((await as('owner').post(`/v1/recruits/${recruit.id}/reroll`)).status).toBe(200);
    const broke = await as('owner').post(`/v1/recruits/${recruit.id}/reroll`);
    expect((broke.body as ErrorBody).code).toBe('err-insufficient-gold');

    expect((await as('other').delete(`/v1/recruits/${recruit.id}`)).status).toBe(403);
    expect((await as('owner').delete(`/v1/recruits/${recruit.id}`)).status).toBe(204);
    expect((await as('owner').delete(`/v1/recruits/${recruit.id}`)).status).toBe(404);
    expect(await gold(factionId)).toBe(0);
    expect((await as('owner').get(`/v1/factions/${factionId}/recruits`)).body).toEqual([]);
  });

  it('creates a character only from a recruit of the faction, with its level, and removes the recruit', async () => {
    const { gameId, factionId } = await setup();
    const without = await as('owner').post('/v1/characters', characterBody(gameId, factionId));
    expect(without.status).toBe(400);
    expect((without.body as ErrorBody).code).toBe('err-recruit-required');
    const unknown = await as('owner').post('/v1/characters', characterBody(gameId, factionId, { recruitId: 'missing' }));
    expect((unknown.body as ErrorBody).code).toBe('err-recruit-not-found');

    const recruit = (await as('owner').post(`/v1/factions/${factionId}/recruits`, { raceId: RACE.id, level: 2 })).body as RecruitBody;
    // The level of the body is ignored: the one that was paid counts
    const created = await as('owner').post(
      '/v1/characters',
      characterBody(gameId, factionId, { recruitId: recruit.id, level: 5, statistics: recruit.statistics }),
    );
    expect(created.status).toBe(201);
    const character = created.body as { experience: { level: number; availableLevel: number }; statistics: Record<string, Stat> };
    expect(Math.max(character.experience.level, character.experience.availableLevel)).toBe(2);
    expect(character.statistics.ag).toMatchObject(recruit.statistics.ag);
    expect((await as('owner').get(`/v1/factions/${factionId}/recruits`)).body).toEqual([]);
    // No starting wealth in this mode: only the purchase moved the gold
    expect(await gold(factionId)).toBe(15);
  });
});

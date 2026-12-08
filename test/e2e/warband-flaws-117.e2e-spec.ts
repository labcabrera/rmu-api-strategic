import request from 'supertest';
import { startApp, type E2eApp, type UserName } from './support/app.js';
import { characterBody, createFaction, createGame, gameBody, joinAsFactionPlayer } from './support/builders.js';
import { RACE, REALM } from './support/fakes.js';

type Flaw = { traitId: string; traitName: string; tier?: number; cost: number };
type RecruitBody = { id: string; statistics: Record<string, object>; flaws: Flaw[] };
type CharacterBody = {
  id: string;
  traits: { traitId: string; source: string; tier?: number; cost: number }[];
  experience: { availableDevPoints: number; flawDevPoints: number };
};

/** Workspace spec 117: random flaws of the recruits. The fake realm gets a table with the only fake flaw. */
describe('random flaws of a warband (e2e)', () => {
  let e2e: E2eApp;
  const race = RACE as unknown as { realmId?: string; warbandCosts?: number[] | null };

  beforeAll(async () => {
    e2e = await startApp();
  });

  afterAll(async () => {
    delete race.realmId;
    delete race.warbandCosts;
    delete REALM.warbandFlawTable;
    await e2e?.stop();
  });

  beforeEach(async () => {
    await e2e.clear();
    race.realmId = REALM.id;
    race.warbandCosts = [1, 1, 1, 1, 1];
    REALM.warbandFlawTable = [{ traitId: 'e2e-weakness', weight: 1, maxTier: 1 }];
  });

  const as = (user: UserName) => ({
    get: (path: string) => request(e2e.server).get(path).set('Authorization', e2e.auth(user)),
    post: (path: string, body: object = {}) => request(e2e.server).post(path).set('Authorization', e2e.auth(user)).send(body),
    delete: (path: string) => request(e2e.server).delete(path).set('Authorization', e2e.auth(user)),
  });

  const recruit = async (options: Record<string, unknown>) => {
    const game = await createGame(e2e, 'owner', {
      options: { ...gameBody().options, warbandMode: true, warbandFlawChance: 100, ...options },
    });
    const faction = await createFaction(e2e, game.id);
    const response = await as('owner').post(`/v1/factions/${faction.id}/recruits`, { raceId: RACE.id, level: 1 });
    expect(response.status).toBe(201);
    return { game, faction, recruit: response.body as RecruitBody };
  };

  const create = async (options: Record<string, unknown> = {}) => {
    const bought = await recruit(options);
    const response = await as('owner').post(
      '/v1/characters',
      characterBody(bought.game.id, bought.faction.id, { recruitId: bought.recruit.id, statistics: bought.recruit.statistics }),
    );
    expect(response.status).toBe(201);
    return response.body as CharacterBody;
  };

  it('stores the options, with no flaws by default, and rejects the ones out of range', async () => {
    expect((await createGame(e2e)).options).toMatchObject({ warbandFlawChance: 0, warbandMaxFlaws: 1, warbandFlawPoints: 'full' });
    const { recruit: plain } = await recruit({ warbandFlawChance: 0 });
    expect(plain.flaws).toEqual([]);
    for (const wrong of [{ warbandFlawChance: 101 }, { warbandMaxFlaws: 4 }, { warbandFlawPoints: 'double' }]) {
      const response = await as('owner').post('/v1/strategic-games', { ...gameBody(), options: { ...gameBody().options, ...wrong } });
      expect(response.status).toBe(400);
    }
  });

  it('rolls the flaws with the recruit and again with its stats', async () => {
    const { faction, recruit: bought } = await recruit({});
    expect(bought.flaws).toEqual([{ traitId: 'e2e-weakness', traitName: 'E2E weakness', tier: 1, cost: -5 }]);
    expect((await as('owner').get(`/v1/factions/${faction.id}/recruits`)).body).toMatchObject([{ flaws: bought.flaws }]);

    REALM.warbandFlawTable = [];
    const rerolled = await as('owner').post(`/v1/recruits/${bought.id}/reroll`);
    expect(rerolled.body).toMatchObject({ rerolls: 1, flaws: [] });
  });

  it.each([
    ['full', 'free', { cost: -5, normal: 5, flaw: 0 }],
    ['half', 'free', { cost: -2, normal: 2, flaw: 0 }],
    ['none', 'free', { cost: 0, normal: 0, flaw: 0 }],
    ['full', 'flaw-points-at-creation', { cost: -5, normal: 0, flaw: 5 }],
  ])('creates the character with the flaw, giving back %s points (%s)', async (warbandFlawPoints, talentPolicy, expected) => {
    const character = await create({ warbandFlawPoints, talentPolicy });
    expect(character.traits).toMatchObject([{ traitId: 'e2e-weakness', source: 'recruit', tier: 1, cost: expected.cost }]);
    expect(character.experience).toMatchObject({ availableDevPoints: expected.normal, flawDevPoints: expected.flaw });
    // Read again from the database
    expect((await as('owner').get(`/v1/characters/${character.id}`)).body).toMatchObject({ traits: [{ source: 'recruit' }] });
  });

  it('lets only the game master change or delete the flaw', async () => {
    const { game, faction, recruit: bought } = await recruit({ warbandFlawPoints: 'half' });
    // A player of the faction, who otherwise changes its characters
    await joinAsFactionPlayer(e2e, game.id, faction.id, 'other');
    const response = await as('other').post(
      '/v1/characters',
      characterBody(game.id, faction.id, { recruitId: bought.id, statistics: bought.statistics }),
    );
    expect(response.status).toBe(201);
    const path = `/v1/characters/${(response.body as CharacterBody).id}/traits`;

    expect((await as('other').delete(`${path}?traitId=e2e-weakness`)).status).toBe(403);
    expect((await as('other').post(path, { traitId: 'e2e-weakness', tier: 2 })).status).toBe(403);
    // Worse, it still gives half its points and is still the flaw of the recruit
    const worse = await as('owner').post(path, { traitId: 'e2e-weakness', tier: 2 });
    expect((worse.body as CharacterBody).traits).toMatchObject([{ source: 'recruit', tier: 2, cost: -5 }]);
    expect((worse.body as CharacterBody).experience.availableDevPoints).toBe(5);
    const deleted = await as('owner').delete(`${path}?traitId=e2e-weakness`);
    expect((deleted.body as CharacterBody).traits).toEqual([]);
    expect((deleted.body as CharacterBody).experience.availableDevPoints).toBe(0);
  });
});

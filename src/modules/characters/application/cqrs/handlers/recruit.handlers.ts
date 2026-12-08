import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, type ICommandHandler, type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { type FactionRepository, FACTION_REPOSITORY } from '../../../../factions/application/ports/faction-repository.port.js';
import type { Faction } from '../../../../factions/domain/aggregates/faction.js';
import { type GameRepository, GAME_REPOSITORY } from '../../../../games/application/ports/game-repository.port.js';
import type { Game } from '../../../../games/domain/aggregates/game.js';
import { resolveOptions } from '../../../../games/domain/value-objects/game-options.vo.js';
import { resolvePowerLevel } from '../../../../games/domain/value-objects/game-power-level.vo.js';
import { ItemLedger } from '../../../../items/application/services/item-ledger.service.js';
import { Wallet } from '../../../../items/application/services/wallet.service.js';
import type { ItemLedgerKind } from '../../../../items/domain/aggregates/item-ledger-entry.js';
import { NotFoundError, ValidationError } from '../../../../shared/domain/errors/errors.js';
import { isUpstreamHttpError } from '../../../../shared/infrastructure/http/http-client.js';
import { Recruit, recruitCost } from '../../../domain/aggregates/recruit.js';
import { rollCreationStats } from '../../../domain/services/stats/stat-roll.js';
import { type RaceClientPort, type Race, RACE_CLIENT } from '../../ports/race-client.port.js';
import { type RecruitRepository, RECRUIT_REPOSITORY } from '../../ports/recruit-repository.port.js';
import { RecruitFlaws } from '../../services/recruit-flaws.service.js';
import { CharacterAccess } from '../../services/character-access.service.js';
import { CreateRecruitCommand, DiscardRecruitCommand, RerollRecruitCommand } from '../commands/recruit.commands.js';
import { GetRecruitsQuery } from '../queries/get-recruits.query.js';

/**
 * What the operations on recruits share (workspace spec 116): the faction and its game in warband mode, the check that
 * the user creates characters in the faction (its players and the masters), and the payment from the gold of the
 * faction with its ledger entry.
 */
@Injectable()
export class RecruitDesk {
  constructor(
    @Inject(GAME_REPOSITORY) private readonly gameRepository: GameRepository,
    @Inject(FACTION_REPOSITORY) private readonly factionRepository: FactionRepository,
    @Inject(RECRUIT_REPOSITORY) readonly recruits: RecruitRepository,
    private readonly characterAccess: CharacterAccess,
    private readonly wallet: Wallet,
    private readonly ledger: ItemLedger,
  ) {}

  async open(factionId: string, userId: string, roles: string[]): Promise<{ game: Game; faction: Faction }> {
    const faction = await this.factionRepository.findById(factionId);
    if (!faction) throw new NotFoundError('Faction', factionId, 'err-faction-not-found');
    const game = await this.gameRepository.findById(faction.gameId);
    if (!game) throw new NotFoundError('Game', faction.gameId);
    await this.characterAccess.checkCreateIn(game, faction, userId, roles);
    return { game, faction };
  }

  async recruit(recruitId: string, userId: string, roles: string[]): Promise<{ recruit: Recruit; game: Game; faction: Faction }> {
    const recruit = await this.recruits.findById(recruitId);
    if (!recruit) throw new NotFoundError('Recruit', recruitId, 'err-recruit-not-found');
    return { recruit, ...(await this.open(recruit.factionId, userId, roles)) };
  }

  /** Takes `gold` from the faction (a 400 `err-insufficient-gold` when it has less) and writes it in the ledger. */
  async pay(game: Game, faction: Faction, gold: number, kind: ItemLedgerKind, name: string, level: number, userId: string): Promise<void> {
    if (gold <= 0) return;
    const holder = { kind: 'faction' as const, id: faction.id };
    const payments = await this.wallet.charge([{ context: { holder, gameId: game.id, character: null, faction }, gold }]);
    await this.ledger.record({
      gameId: game.id,
      kind,
      itemId: null,
      itemTypeId: null,
      // The race, so the history of the faction names what was bought
      itemName: name,
      amount: null,
      from: holder,
      to: null,
      payments,
      note: String(level),
      userId,
    });
  }
}

const checkWarband = (game: Game) => {
  if (!resolveOptions(game.options).warbandMode) {
    throw new ValidationError('The game is not in warband mode', 'err-warband-mode-off');
  }
};

/** The race, or undefined when core answers 404. */
const findRace = async (client: RaceClientPort, raceId: string): Promise<Race | undefined> => {
  try {
    return await client.getRaceById(raceId);
  } catch (error) {
    if (isUpstreamHttpError(error) && error.status === 404) return undefined;
    throw error;
  }
};

@CommandHandler(CreateRecruitCommand)
export class CreateRecruitHandler implements ICommandHandler<CreateRecruitCommand, Recruit> {
  constructor(
    private readonly desk: RecruitDesk,
    @Inject(RACE_CLIENT) private readonly raceClient: RaceClientPort,
    private readonly flaws: RecruitFlaws,
  ) {}

  async execute(command: CreateRecruitCommand): Promise<Recruit> {
    const { game, faction } = await this.desk.open(command.factionId, command.userId, command.roles);
    checkWarband(game);
    const race = await findRace(this.raceClient, command.raceId);
    if (!race) throw new ValidationError(`Race ${command.raceId} not found`, 'err-race-not-found');
    // Only the races of the realm of the game, with their costs set there
    if (!race.realmId || race.realmId !== game.realmId) {
      throw new ValidationError(`Race ${race.id} is not of the realm of the game`, 'err-recruit-race-realm');
    }
    const cost = recruitCost(race.warbandCosts, command.level);
    if (cost === null) throw new ValidationError(`Race ${race.id} has no warband costs`, 'err-recruit-race-without-cost');
    const recruit = Recruit.create({
      gameId: game.id,
      factionId: faction.id,
      raceId: race.id,
      raceName: race.name,
      level: command.level,
      statistics: rollCreationStats(resolvePowerLevel(game.powerLevel).statRandomMin),
      flaws: await this.flaws.roll(game, race.traits),
      cost,
      owner: command.userId,
    });
    await this.desk.pay(game, faction, cost, 'recruit', race.name, command.level, command.userId);
    return this.desk.recruits.save(recruit);
  }
}

/** Rolls the stats and the random flaws again, together (workspace spec 117, D2). */
@CommandHandler(RerollRecruitCommand)
export class RerollRecruitHandler implements ICommandHandler<RerollRecruitCommand, Recruit> {
  constructor(
    private readonly desk: RecruitDesk,
    @Inject(RACE_CLIENT) private readonly raceClient: RaceClientPort,
    private readonly flaws: RecruitFlaws,
  ) {}

  async execute(command: RerollRecruitCommand): Promise<Recruit> {
    const { recruit, game, faction } = await this.desk.recruit(command.recruitId, command.userId, command.roles);
    checkWarband(game);
    const gold = resolveOptions(game.options).warbandRerollCost;
    // Before the payment: a failure of core costs nothing
    const flaws = await this.flaws.roll(game, (await findRace(this.raceClient, recruit.raceId))?.traits);
    await this.desk.pay(game, faction, gold, 'recruit-reroll', recruit.raceName, recruit.level, command.userId);
    recruit.reroll(rollCreationStats(resolvePowerLevel(game.powerLevel).statRandomMin), flaws, gold);
    return this.desk.recruits.update(recruit);
  }
}

/** A discarded recruit gives no gold back. It works with the mode off too, to clear what was left. */
@CommandHandler(DiscardRecruitCommand)
export class DiscardRecruitHandler implements ICommandHandler<DiscardRecruitCommand, void> {
  constructor(private readonly desk: RecruitDesk) {}

  async execute(command: DiscardRecruitCommand): Promise<void> {
    const { recruit } = await this.desk.recruit(command.recruitId, command.userId, command.roles);
    await this.desk.recruits.deleteById(recruit.id);
  }
}

@QueryHandler(GetRecruitsQuery)
export class GetRecruitsHandler implements IQueryHandler<GetRecruitsQuery, Recruit[]> {
  constructor(private readonly desk: RecruitDesk) {}

  async execute(query: GetRecruitsQuery): Promise<Recruit[]> {
    await this.desk.open(query.factionId, query.userId, query.roles);
    return this.desk.recruits.findByFactionId(query.factionId);
  }
}

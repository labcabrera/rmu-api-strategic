import { Inject, Injectable } from '@nestjs/common';
import type { Game } from '../../../games/domain/aggregates/game.js';
import { type RealmClientPort, REALM_CLIENT } from '../../../games/application/ports/realm-client.port.js';
import { resolveOptions } from '../../../games/domain/value-objects/game-options.vo.js';
import { isUpstreamHttpError } from '../../../shared/infrastructure/http/http-client.js';
import type { Character } from '../../domain/aggregates/character.js';
import type { Recruit } from '../../domain/aggregates/recruit.js';
import { recruitFlawCost, type RecruitFlaw, rollRecruitFlaws } from '../../domain/services/traits/recruit-flaws.js';
import { type TraitClientPort, type TraitResponse, TRAIT_CLIENT } from '../ports/trait-client.port.js';
import type { RaceTrait } from '../ports/race-client.port.js';

/** The random flaws of the recruits of a warband (workspace spec 117). */
@Injectable()
export class RecruitFlaws {
  constructor(
    @Inject(REALM_CLIENT) private readonly realmClient: RealmClientPort,
    @Inject(TRAIT_CLIENT) private readonly traitClient: TraitClientPort,
  ) {}

  /** Rolls on the table of the realm of the game; none when the game gives no flaws or the realm has no table. */
  async roll(game: Game, raceTraits: RaceTrait[] | null | undefined): Promise<RecruitFlaw[]> {
    const options = resolveOptions(game.options);
    if (options.warbandFlawChance <= 0 || !game.realmId) return [];
    const table = (await this.realmClient.getRealmById(game.realmId))?.warbandFlawTable ?? [];
    const rolled = rollRecruitFlaws(
      table,
      options,
      (raceTraits ?? []).map(trait => trait.traitId),
    );
    const flaws: RecruitFlaw[] = [];
    for (const flaw of rolled) {
      const trait = await this.findFlaw(flaw.traitId);
      if (!trait) continue;
      const cost = (trait.adquisitionCost || 0) + ((flaw.tier ?? 1) - 1) * (trait.tierCost || 0);
      flaws.push({ ...flaw, traitName: trait.name, cost });
    }
    return flaws;
  }

  /** Gives the new character the flaws of its recruit; one that left the catalog since is skipped. */
  async apply(character: Character, recruit: Recruit, game: Game): Promise<void> {
    const { warbandFlawPoints, talentPolicy } = resolveOptions(game.options);
    for (const flaw of recruit.flaws) {
      if (!(await this.findFlaw(flaw.traitId))) continue;
      character.addRecruitFlaw(
        flaw,
        recruitFlawCost(flaw.cost, warbandFlawPoints),
        talentPolicy === 'flaw-points-at-creation' ? 'flaw' : 'normal',
      );
    }
  }

  /** The flaw of the catalog, or undefined when core answers 404. Any other failure propagates. */
  private async findFlaw(traitId: string): Promise<TraitResponse | undefined> {
    try {
      return await this.traitClient.getTraitById(traitId);
    } catch (error) {
      if (isUpstreamHttpError(error) && error.status === 404) return undefined;
      throw error;
    }
  }
}

/** Workspace spec 116: buys a recruit of a race and a level for a faction of a game in warband mode. */
export class CreateRecruitCommand {
  constructor(
    public readonly factionId: string,
    public readonly raceId: string,
    public readonly level: number,
    public readonly userId: string,
    public readonly roles: string[],
  ) {}
}

/** Rolls the stats of a recruit again, for the gold the game sets. */
export class RerollRecruitCommand {
  constructor(
    public readonly recruitId: string,
    public readonly userId: string,
    public readonly roles: string[],
  ) {}
}

/** Discards a recruit: its gold is not given back. */
export class DiscardRecruitCommand {
  constructor(
    public readonly recruitId: string,
    public readonly userId: string,
    public readonly roles: string[],
  ) {}
}

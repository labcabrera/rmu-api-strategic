/** The recruits of a faction (workspace spec 116). */
export class GetRecruitsQuery {
  constructor(
    public readonly factionId: string,
    public readonly userId: string,
    public readonly roles: string[],
  ) {}
}

import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import {
  GameOptions,
  resolveOptions,
  STARTING_WEALTHS,
  STAT_GENERATIONS,
  TALENT_POLICIES,
  WARBAND_FLAW_POINTS,
  WARBAND_FLAWS_LIMIT,
  type StartingWealth,
  type StatGeneration,
  type TalentPolicy,
  type WarbandFlawPoints,
} from '../../../domain/value-objects/game-options.vo.js';

@ApiSchema({ description: 'Optional rules of a game.' })
export class GameOptionsDto {
  @ApiProperty({ description: 'Experience multiplier', type: Number, default: 1.0, examples: [1.0] })
  @IsNumber()
  experienceMultiplier: number;

  @ApiProperty({ description: 'Fatigue multiplier', type: Number, default: 1.0, examples: [1.0] })
  @IsNumber()
  fatigueMultiplier: number;

  @ApiProperty({ description: 'Board scale multiplier', type: Number, default: 1.0, examples: [1.0] })
  @IsNumber()
  boardScaleMultiplier: number;

  @ApiProperty({ description: 'Game letality (custom bonus to all attacks)', type: Number, default: 0, examples: [0] })
  @IsNumber()
  letality: number;

  @ApiProperty({
    description: 'Intense training: one skill per level may take more than two ranks, all of them at the second cost',
    type: Boolean,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  intenseTraining?: boolean;

  @ApiPropertyOptional({
    description: 'Deprecated alias of intenseTraining: accepted on input, never returned',
    type: Boolean,
    deprecated: true,
  })
  @IsOptional()
  @IsBoolean()
  allowThirdRank?: boolean;

  @ApiProperty({
    description: 'The game master allows keeping unspent development points for the next level',
    type: Boolean,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  allowSavingDevPoints?: boolean;

  @ApiProperty({
    type: String,
    description:
      "Talent purchase policy: 'free' (any points, any level), 'race-points-at-creation' (new talents only at creation and only with bonus points), 'flaw-points-at-creation' (at creation talents are paid only with the points returned by flaws)",
    enum: TALENT_POLICIES,
    required: false,
    default: 'free',
  })
  @IsOptional()
  @IsIn(TALENT_POLICIES)
  talentPolicy?: TalentPolicy;

  @ApiProperty({
    description: 'When true, the bonus development points per level limit also applies to talents bought at creation',
    type: Boolean,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  bonusDevPointsCapAtCreation?: boolean;

  @ApiProperty({ type: String, description: 'Stat generation method', enum: STAT_GENERATIONS, required: false, default: 'roll' })
  @IsOptional()
  @IsIn(STAT_GENERATIONS)
  statGeneration?: StatGeneration;

  @ApiProperty({
    description: 'Open rounds: an action still unresolved at the end of a round carries over to the next one, keeping its action points',
    type: Boolean,
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  openRounds?: boolean;

  @ApiProperty({
    description:
      'Optional purchase rules of talents and flaws: prerequisites per tier, flaws that hinder, linked flaws and one loose flaw up to -20',
    type: Boolean,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  talentPurchaseRules?: boolean;

  @ApiProperty({
    type: String,
    description:
      "Starting wealth of the new characters (Core Law table 6-0b): 'none' (default) or a wealth category; the character gets its silver pieces per level as gold coins",
    enum: STARTING_WEALTHS,
    required: false,
    default: 'none',
  })
  @IsOptional()
  @IsIn(STARTING_WEALTHS)
  startingWealth?: StartingWealth;

  @ApiProperty({
    description:
      'Warband mode: the factions buy their characters (race and level) with gold, as recruits with rolled stats. It replaces the starting wealth',
    type: Boolean,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  warbandMode?: boolean;

  @ApiProperty({ description: 'Warband mode: gold a new faction starts with', type: Number, required: false, default: 75 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  warbandStartingGold?: number;

  @ApiProperty({ description: 'Warband mode: gold of rolling the stats of a recruit again', type: Number, required: false, default: 5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  warbandRerollCost?: number;

  @ApiProperty({
    description: 'Warband mode: chance (d100) of each random flaw of a recruit, from the table of the realm; 0 gives none',
    type: Number,
    required: false,
    default: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  warbandFlawChance?: number;

  @ApiProperty({ description: 'Warband mode: random flaws of a recruit at most', type: Number, required: false, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(WARBAND_FLAWS_LIMIT)
  warbandMaxFlaws?: number;

  @ApiProperty({
    description: 'Warband mode: development points the random flaws give back (all, half or none)',
    enum: WARBAND_FLAW_POINTS,
    required: false,
    default: 'full',
  })
  @IsOptional()
  @IsIn(WARBAND_FLAW_POINTS)
  warbandFlawPoints?: WarbandFlawPoints;

  /**
   * The options as the domain stores them: the deprecated allowThirdRank becomes intenseTraining (when it is not sent)
   * and is dropped, so that it is never stored again (workspace spec 076, plan 1.1).
   */
  static toEntity(dto: GameOptionsDto): GameOptionsDto;
  static toEntity(dto: GameOptionsDto | undefined): GameOptionsDto | undefined;
  static toEntity(dto: GameOptionsDto | undefined): GameOptionsDto | undefined {
    if (!dto) return dto;
    const { allowThirdRank, ...options } = dto;
    const result = Object.assign(new GameOptionsDto(), options);
    if (result.intenseTraining === undefined && allowThirdRank !== undefined) result.intenseTraining = allowThirdRank;
    return result;
  }

  static fromEntity(entity: GameOptions): GameOptionsDto {
    const resolved = resolveOptions(entity);
    const dto = new GameOptionsDto();
    dto.experienceMultiplier = entity.experienceMultiplier;
    dto.fatigueMultiplier = entity.fatigueMultiplier;
    dto.boardScaleMultiplier = entity.boardScaleMultiplier;
    dto.letality = entity.letality;
    dto.intenseTraining = resolved.intenseTraining;
    dto.allowSavingDevPoints = resolved.allowSavingDevPoints;
    dto.talentPolicy = resolved.talentPolicy;
    dto.bonusDevPointsCapAtCreation = resolved.bonusDevPointsCapAtCreation;
    dto.statGeneration = resolved.statGeneration;
    dto.openRounds = resolved.openRounds;
    dto.talentPurchaseRules = resolved.talentPurchaseRules;
    dto.startingWealth = resolved.startingWealth;
    dto.warbandMode = resolved.warbandMode;
    dto.warbandStartingGold = resolved.warbandStartingGold;
    dto.warbandRerollCost = resolved.warbandRerollCost;
    dto.warbandFlawChance = resolved.warbandFlawChance;
    dto.warbandMaxFlaws = resolved.warbandMaxFlaws;
    dto.warbandFlawPoints = resolved.warbandFlawPoints;
    return dto;
  }
}

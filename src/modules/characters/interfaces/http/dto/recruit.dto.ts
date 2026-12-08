import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { RECRUIT_MAX_LEVEL, RECRUIT_MIN_LEVEL, type Recruit } from '../../../domain/aggregates/recruit.js';

@ApiSchema({ description: 'The race and the level of the recruit a warband buys.' })
export class CreateRecruitDto {
  @ApiProperty({ description: 'Race of the realm of the game, with warband costs', examples: ['race-1'] })
  @IsString()
  @IsNotEmpty()
  raceId: string;

  @ApiProperty({ description: 'Level of the recruit', minimum: RECRUIT_MIN_LEVEL, maximum: RECRUIT_MAX_LEVEL, examples: [1] })
  @IsInt()
  @Min(RECRUIT_MIN_LEVEL)
  @Max(RECRUIT_MAX_LEVEL)
  level: number;
}

@ApiSchema({ description: 'Potential and temporary value of a stat.' })
export class RecruitStatDto {
  @ApiProperty({ description: 'Potential value', examples: [87] })
  potential: number;

  @ApiProperty({ description: 'Temporary value', examples: [64] })
  temporary: number;
}

@ApiSchema({ description: 'A random flaw of a recruit.' })
export class RecruitFlawDto {
  @ApiProperty({ description: 'Flaw of the trait catalog', examples: ['poor-vision'] })
  traitId: string;

  @ApiProperty({ description: 'Name of the flaw when it was rolled', examples: ['Poor Vision'] })
  traitName: string;

  @ApiProperty({ description: 'Tier, for a tier based flaw', required: false, examples: [1] })
  tier?: number;

  @ApiProperty({ description: 'Specialization, for a flaw that takes one', required: false, examples: ['spiders'] })
  specialization?: string;

  @ApiProperty({ description: 'Cost in development points (negative), before the option warbandFlawPoints', examples: [-4] })
  cost: number;
}

@ApiSchema({ description: 'A character a warband bought and has not created yet: its race, its level, its rolled stats and its flaws.' })
export class RecruitDto {
  @ApiProperty({ description: 'Identifier of the recruit', examples: ['0d0c3a4e-6f5b-4a3e-9d58-4b9f1f0c2a11'] })
  id: string;

  @ApiProperty({ description: 'Version of the stored recruit', examples: [0] })
  version: number;

  @ApiProperty({ description: 'Game of the faction', examples: ['game-1'] })
  gameId: string;

  @ApiProperty({ description: 'Faction that bought it', examples: ['faction-1'] })
  factionId: string;

  @ApiProperty({ description: 'Race', examples: ['race-1'] })
  raceId: string;

  @ApiProperty({ description: 'Name of the race when it was bought', examples: ['Gondorian'] })
  raceName: string;

  @ApiProperty({ description: 'Level', examples: [1] })
  level: number;

  @ApiProperty({
    description: 'The ten stats, by key (ag, co, em, in, me, pr, qu, re, sd, st)',
    type: 'object',
    additionalProperties: { $ref: '#/components/schemas/RecruitStatDto' },
  })
  statistics: Record<string, RecruitStatDto>;

  @ApiProperty({ type: [RecruitFlawDto], description: 'Random flaws, rolled with the stats; the character is created with them' })
  flaws: RecruitFlawDto[];

  @ApiProperty({ description: 'Gold paid for the race and the level', examples: [10] })
  cost: number;

  @ApiProperty({ description: 'Times its stats were rolled again', examples: [0] })
  rerolls: number;

  @ApiProperty({ description: 'Gold paid for those rolls', examples: [0] })
  rerollGold: number;

  @ApiProperty({ description: 'User who bought it', examples: ['user-1'] })
  owner: string;

  @ApiProperty({ description: 'When it was bought', type: String, format: 'date-time' })
  createdAt: Date;

  static fromEntity(entity: Recruit): RecruitDto {
    const props = entity.getProps();
    const dto = new RecruitDto();
    dto.id = props.id;
    dto.version = entity.version;
    dto.gameId = props.gameId;
    dto.factionId = props.factionId;
    dto.raceId = props.raceId;
    dto.raceName = props.raceName;
    dto.level = props.level;
    dto.statistics = props.statistics;
    dto.flaws = props.flaws.map(flaw => ({ ...flaw }));
    dto.cost = props.cost;
    dto.rerolls = props.rerolls;
    dto.rerollGold = props.rerollGold;
    dto.owner = props.owner;
    dto.createdAt = props.createdAt;
    return dto;
  }
}

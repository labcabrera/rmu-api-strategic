import { Prop, Schema } from '@nestjs/mongoose';
import type { StartingWealth, WarbandFlawPoints, StatGeneration, TalentPolicy } from '../../../domain/value-objects/game-options.vo.js';

@Schema({ _id: false })
export class GameOptions {
  @Prop({ required: true })
  experienceMultiplier: number;

  @Prop({ required: true })
  fatigueMultiplier: number;

  @Prop({ required: true })
  boardScaleMultiplier: number;

  @Prop({ required: true })
  letality: number;

  // No default: a missing value falls back to the legacy allowThirdRank when the document is read (workspace spec 076)
  @Prop({ type: Boolean, required: false })
  intenseTraining?: boolean;

  // Legacy name of intenseTraining, only read from documents stored before workspace spec 076 (migration 076)
  @Prop({ type: Boolean, required: false })
  allowThirdRank?: boolean;

  @Prop({ type: String, required: false, default: 'free' })
  talentPolicy: TalentPolicy;

  @Prop({ type: Boolean, required: false, default: false })
  bonusDevPointsCapAtCreation: boolean;

  @Prop({ type: String, required: false, default: 'roll' })
  statGeneration: StatGeneration;

  @Prop({ type: Boolean, required: false, default: true })
  openRounds: boolean;

  @Prop({ type: Boolean, required: false, default: false })
  allowSavingDevPoints: boolean;

  // Workspace spec 077, C11
  @Prop({ type: Boolean, required: false, default: false })
  talentPurchaseRules: boolean;

  // Workspace spec 079, E
  @Prop({ type: String, required: false, default: 'none' })
  startingWealth: StartingWealth;

  // Workspace spec 116
  @Prop({ type: Boolean, required: false, default: false })
  warbandMode: boolean;

  @Prop({ type: Number, required: false })
  warbandStartingGold: number;

  @Prop({ type: Number, required: false })
  warbandRerollCost: number;

  // Workspace spec 117
  @Prop({ type: Number, required: false })
  warbandFlawChance: number;

  @Prop({ type: Number, required: false })
  warbandMaxFlaws: number;

  @Prop({ type: String, required: false })
  warbandFlawPoints: WarbandFlawPoints;
}

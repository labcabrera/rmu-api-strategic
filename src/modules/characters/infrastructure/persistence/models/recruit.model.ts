import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import type { RolledStat } from '../../../domain/services/stats/stat-roll.js';

export type RecruitDocument = RecruitModel & Document;

/** A recruit of a warband (workspace spec 116). */
@Schema({ collection: 'recruits', _id: false, versionKey: false })
export class RecruitModel {
  @Prop({ required: true })
  _id: string;

  @Prop({ type: Number, default: 0 })
  version: number;

  @Prop({ type: String, required: true })
  gameId: string;

  @Prop({ type: String, required: true })
  factionId: string;

  @Prop({ type: String, required: true })
  raceId: string;

  @Prop({ type: String, required: true })
  raceName: string;

  @Prop({ type: Number, required: true })
  level: number;

  @Prop({ type: Object, required: true })
  statistics: Record<string, RolledStat>;

  @Prop({ type: Number, required: true })
  cost: number;

  @Prop({ type: Number, default: 0 })
  rerolls: number;

  @Prop({ type: Number, default: 0 })
  rerollGold: number;

  @Prop({ type: String, required: true })
  owner: string;

  @Prop({ type: Date, required: true })
  createdAt: Date;

  @Prop({ type: Date, required: true })
  updatedAt: Date;
}

export const RecruitSchema = SchemaFactory.createForClass(RecruitModel);
RecruitSchema.index({ factionId: 1, createdAt: 1 });
RecruitSchema.index({ gameId: 1 });

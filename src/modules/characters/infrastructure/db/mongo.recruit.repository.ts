import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { MongoBaseRepository } from '../../../shared/infrastructure/db/mongo.base.repository.js';
import { RsqlParser } from '../../../shared/infrastructure/db/rsql-parser.js';
import type { RecruitRepository } from '../../application/ports/recruit-repository.port.js';
import { Recruit } from '../../domain/aggregates/recruit.js';
import { RecruitModel, type RecruitDocument } from '../persistence/models/recruit.model.js';

@Injectable()
export class MongoRecruitRepository extends MongoBaseRepository<Recruit, RecruitDocument> implements RecruitRepository {
  constructor(@InjectModel(RecruitModel.name) model: Model<RecruitDocument>, rsqlParser: RsqlParser) {
    super(model, rsqlParser);
  }

  async findByFactionId(factionId: string): Promise<Recruit[]> {
    const docs = await this.model.find({ factionId }).sort({ createdAt: 1 }).exec();
    return docs.map(doc => this.toEntity(doc));
  }

  async deleteByGameId(gameId: string): Promise<number> {
    const result = await this.model.deleteMany({ gameId });
    return result.deletedCount ?? 0;
  }

  protected mapToEntity(doc: RecruitDocument): Recruit {
    return Recruit.fromProps({
      id: doc._id,
      gameId: doc.gameId,
      factionId: doc.factionId,
      raceId: doc.raceId,
      raceName: doc.raceName,
      level: doc.level,
      statistics: doc.statistics,
      flaws: (doc.flaws ?? []).map(flaw => ({ ...flaw })),
      cost: doc.cost,
      rerolls: doc.rerolls ?? 0,
      rerollGold: doc.rerollGold ?? 0,
      owner: doc.owner,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt ?? doc.createdAt,
    });
  }
}

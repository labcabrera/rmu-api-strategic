import { CharacterRestService } from './application/services/character-rest.service.js';
import { PassTimeHandler } from './application/cqrs/handlers/pass-time.handler.js';
import { GameTimeController } from './interfaces/http/game-time.controller.js';
import { GameExperienceController } from './interfaces/http/game-experience.controller.js';
import { AwardGroupXpHandler } from './application/cqrs/handlers/award-group-xp.handler.js';
import { StartingWealthService } from './application/services/starting-wealth.service.js';
import { RecruitFlaws } from './application/services/recruit-flaws.service.js';
import {
  CreateRecruitHandler,
  DiscardRecruitHandler,
  GetRecruitsHandler,
  RecruitDesk,
  RerollRecruitHandler,
} from './application/cqrs/handlers/recruit.handlers.js';
import { RECRUIT_REPOSITORY } from './application/ports/recruit-repository.port.js';
import { MongoRecruitRepository } from './infrastructure/db/mongo.recruit.repository.js';
import { RecruitModel, RecruitSchema } from './infrastructure/persistence/models/recruit.model.js';
import { RecruitController } from './interfaces/http/recruit.controller.js';
import { CharacterWriter } from './application/services/character-writer.service.js';
import { CharacterAccess } from './application/services/character-access.service.js';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { MongooseModule } from '@nestjs/mongoose';
import { TerminusModule } from '@nestjs/terminus';
import { GamesModule } from '../games/games.module.js';
import { SharedModule } from '../shared/shared.module.js';
import { GetCharacterHandler } from './application/cqrs/handlers/get-character.handler.js';
import { GetCharactersHandler } from './application/cqrs/handlers/get-characters.handler.js';
import { CharacterProcessorService } from './domain/services/character-processor.service.js';
import { AttackProcessor } from './domain/services/character/processors/attack-processor.js';
import { DefenseProcessor } from './domain/services/character/processors/defense-processor.js';
import { EquipmentProcessor } from './domain/services/character/processors/equipment-processor.js';
import { HPProcessor } from './domain/services/character/processors/hp-processor.js';
import { InitiativeProcessor } from './domain/services/character/processors/initiative-processor.js';
import { MovementProcessor } from './domain/services/character/processors/movement-processor.js';
import { PowerProcessor } from './domain/services/character/processors/power-processor.js';
import { SkillProcessor } from './domain/services/character/processors/skill-processor.js';
import { StatProcessor } from './domain/services/character/processors/stat-processor.js';
import { UpdateSkillHandler } from './application/cqrs/handlers/update-skill.handler.js';
import { UpdateItemCarriedStatusHandler } from './application/cqrs/handlers/update-item-carried-status.handler.js';
import { SetupProfessionSkillHandler } from './application/cqrs/handlers/setup-professional-skill.handler.js';
import { AddXPHandler } from './application/cqrs/handlers/add-xp.handler.js';
import { AddSkillHandler } from './application/cqrs/handlers/add-skill.handler.js';
import { CreateCharacterHandler } from './application/cqrs/handlers/create-character.handler.js';
import { DeleteCharacterHandler } from './application/cqrs/handlers/delete-character.handler.js';
import { UpdateCharacterHandler } from './application/cqrs/handlers/update-character.handler.js';
import { DeleteSkillHandler } from './application/cqrs/handlers/delete-skill.handler.js';
import { EquipItemHandler } from './application/cqrs/handlers/equip-item.handler.js';
import { RecalculateCharacterHandler } from './application/cqrs/handlers/recalculate-character.handler.js';
import { FactionsModule } from '../factions/factions.module.js';
import { LevelUpHandler } from './application/cqrs/handlers/level-up.handler.js';
import { ResistancesProcessor } from './domain/services/character/processors/resistances-processor.js';
import { XPProcessor } from './domain/services/character/processors/xp-processor.js';
import { MongoCharacterRepository } from './infrastructure/db/mongo.character.repository.js';
import { CharacterModel, CharacterSchema } from './infrastructure/persistence/models/character.model.js';
import { LevelDownSkillHandler } from './application/cqrs/handlers/level-down-skill.handler.js';
import { AddStyleAbilityHandler } from './application/cqrs/handlers/add-style-ability.handler.js';
import { RemoveStyleAbilityHandler } from './application/cqrs/handlers/remove-style-ability.handler.js';
import { FIGHTING_STYLES_CLIENT } from './application/ports/fighting-styles-client.port.js';
import { ApiFightingStylesClientAdapter } from './infrastructure/api-clients/api.fighting-styles-client.adapter.js';
import { LevelUpSkillHandler } from './application/cqrs/handlers/level-up-skill.handler.js';
import { UnequipItemHandler } from './application/cqrs/handlers/unequip-item.handler.js';
import { UpdateCharacterRaceHandler } from './application/cqrs/handlers/update-character-race.handler.js';
import { AddTraitHandler } from './application/cqrs/handlers/add-trait.handler.js';
import { DeleteTraitHandler } from './application/cqrs/handlers/delete-trait.handler.js';
import { CharacterController } from './interfaces/http/character.controller.js';
import { CharacterSkillController } from './interfaces/http/character-skill.controller.js';
import { CharacterItemController } from './interfaces/http/character-item.controller.js';
import { CharacterTraitController } from './interfaces/http/character-trait.controller.js';
import { KafkaRaceEventConsumer } from './interfaces/messaging/kafka.race-event-consumer.js';
import { KafkaCharacterEventConsumer } from './interfaces/messaging/kafka.character-event-consumer.js';
import { ApiProfessionClientAdapter } from './infrastructure/api-clients/api.profession-client.adapter.js';
import { ApiTraitClientAdapter } from './infrastructure/api-clients/api.trait-client.adapter.js';
import { ApiRaceClientAdapter } from './infrastructure/api-clients/api.race-client.adapter.js';
import { ApiSkillCategoryClientAdapter } from './infrastructure/api-clients/api.skill-category-client.adapter.js';
import { ApiSkillClientAdapter } from './infrastructure/api-clients/api.skill-client.adapter.js';
import { ApiCultureClientAdapter } from './infrastructure/api-clients/api.culture-client.adapter.js';
import { ItemsModule } from '../items/items.module.js';
import { UpdateTemporaryStatHandler } from './application/cqrs/handlers/update-temporary-stat.handler.js';
import { CharacterHealthController } from './interfaces/http/character-health.controller.js';
import { CharacterMagicController } from './interfaces/http/character-magic.controller.js';
import { ChangePowerHandler } from './application/cqrs/handlers/change-power.handler.js';
import { GetCharacterSpellsHandler } from './application/cqrs/handlers/get-character-spells.handler.js';
import { GetCharacterSpellcastingHandler } from './application/cqrs/handlers/get-character-spellcasting.handler.js';
import { KnownSpellsReader } from './application/services/known-spells.reader.js';
import { SpellListSkillResolver } from './application/services/spell-list-skill.resolver.js';
import { SPELL_LIST_CLIENT } from './application/ports/spell-list-client.port.js';
import { ApiSpellListClientAdapter } from './infrastructure/api-clients/api.spell-list-client.adapter.js';
import { CharacterHealthStore } from './application/services/character-health.store.js';
import { ApplyTacticalOutcomeHandler } from './application/cqrs/handlers/apply-tactical-outcome.handler.js';
import { TacticalOutcomeItemsMerger } from './application/services/tactical-outcome-items.merger.js';
import { TacticalOutcomeConsumption } from './application/services/tactical-outcome-consumption.service.js';
import { RemoveTemporaryModifierHandler } from './application/cqrs/handlers/remove-temporary-modifier.handler.js';
import { AddInjuryHandler } from './application/cqrs/handlers/add-injury.handler.js';
import { UpdateInjuryHandler } from './application/cqrs/handlers/update-injury.handler.js';
import { TreatInjuryHandler } from './application/cqrs/handlers/treat-injury.handler.js';
import { AmputateLimbHandler, StrenuousFailureHandler } from './application/cqrs/handlers/health-079.handlers.js';
import { RollInjuryRecoveryHandler } from './application/cqrs/handlers/roll-injury-recovery.handler.js';
import { RollPermanentInjuryHandler } from './application/cqrs/handlers/roll-permanent-injury.handler.js';
import { RestCharacterHandler } from './application/cqrs/handlers/rest-character.handler.js';
import { ResolveConditionHandler } from './application/cqrs/handlers/resolve-condition.handler.js';
import { GetHealingLogHandler } from './application/cqrs/handlers/get-healing-log.handler.js';
import { GetTreatmentDifficultyHandler } from './application/cqrs/handlers/get-treatment-difficulty.handler.js';
import { ApiHealingTablesClientAdapter } from './infrastructure/api-clients/api.healing-tables-client.adapter.js';
import { ApiManeuverClientAdapter } from './infrastructure/api-clients/api.maneuver-client.adapter.js';
import { MongoHealingLogRepository } from './infrastructure/db/mongo.healing-log.repository.js';
import { CharacterHealingLogModel, CharacterHealingLogSchema } from './infrastructure/persistence/models/character-healing-log.model.js';

import { CHARACTER_REPOSITORY } from './application/ports/character-repository.port.js';
import { CULTURE_CLIENT } from './application/ports/culture-client.port.js';
import { HEALING_LOG_REPOSITORY } from './application/ports/healing-log-repository.port.js';
import { DeleteCharactersByGameHandler } from './application/cqrs/handlers/delete-characters-by-game.handler.js';
import { KafkaCharacterGameEventConsumer } from './interfaces/messaging/kafka.game-event-consumer.js';
import { HEALING_TABLES_CLIENT } from './application/ports/healing-tables-client.port.js';
import { POISON_RULES_CLIENT } from './application/ports/poison-rules-client.port.js';
import { ApiPoisonRulesClientAdapter } from './infrastructure/api-clients/api.poison-rules-client.adapter.js';
import { GiveAntidoteHandler, PoisonCharacterHandler } from './application/cqrs/handlers/poisoning.handlers.js';
import { SearchHerbsHandler, UseHerbHandler } from './application/cqrs/handlers/herb.handlers.js';
import { HerbInventory } from './application/services/herb-inventory.service.js';
import { MANEUVER_CLIENT } from './application/ports/maneuver-client.port.js';
import { PROFESSION_CLIENT } from './application/ports/profession-client.port.js';
import { RACE_CLIENT } from './application/ports/race-client.port.js';
import { SKILL_CATEGORY_CLIENT } from './application/ports/skill-category-client.port.js';
import { ENUMERATION_CLIENT } from './application/ports/enumeration-client.port.js';
import { ApiEnumerationClientAdapter } from './infrastructure/api-clients/api.enumeration-client.adapter.js';
import { SpecializationCatalogService } from './application/services/specialization-catalog.service.js';
import { TalentSkillRanksService } from './application/services/talent-skill-ranks.service.js';
import { SKILL_CLIENT } from './application/ports/skill-client.port.js';
import { TRAIT_CLIENT } from './application/ports/trait-client.port.js';
@Module({
  imports: [
    TerminusModule,
    CqrsModule,
    ConfigModule,
    MongooseModule.forFeature([
      { name: CharacterModel.name, schema: CharacterSchema },
      { name: CharacterHealingLogModel.name, schema: CharacterHealingLogSchema },
      { name: RecruitModel.name, schema: RecruitSchema },
    ]),
    SharedModule,
    GamesModule,
    FactionsModule,
    forwardRef(() => ItemsModule),
  ],
  controllers: [
    CharacterController,
    RecruitController,
    CharacterSkillController,
    CharacterItemController,
    CharacterTraitController,
    CharacterHealthController,
    CharacterMagicController,
    KafkaRaceEventConsumer,
    KafkaCharacterEventConsumer,
    KafkaCharacterGameEventConsumer,
    GameTimeController,
    GameExperienceController,
  ],
  providers: [
    DeleteCharactersByGameHandler,
    StatProcessor,
    MovementProcessor,
    InitiativeProcessor,
    SkillProcessor,
    AttackProcessor,
    HPProcessor,
    PowerProcessor,
    EquipmentProcessor,
    DefenseProcessor,
    ResistancesProcessor,
    XPProcessor,
    CharacterProcessorService,
    GetCharacterHandler,
    GetCharactersHandler,
    CreateCharacterHandler,
    UpdateCharacterHandler,
    DeleteCharacterHandler,
    AddSkillHandler,
    UpdateSkillHandler,
    DeleteSkillHandler,
    EquipItemHandler,
    RecalculateCharacterHandler,
    UnequipItemHandler,
    UpdateItemCarriedStatusHandler,
    AddXPHandler,
    AwardGroupXpHandler,
    StartingWealthService,
    RecruitFlaws,
    RecruitDesk,
    CreateRecruitHandler,
    RerollRecruitHandler,
    DiscardRecruitHandler,
    GetRecruitsHandler,
    { provide: RECRUIT_REPOSITORY, useClass: MongoRecruitRepository },
    LevelUpHandler,
    LevelUpSkillHandler,
    LevelDownSkillHandler,
    AddStyleAbilityHandler,
    RemoveStyleAbilityHandler,
    SetupProfessionSkillHandler,
    AddTraitHandler,
    DeleteTraitHandler,
    UpdateCharacterRaceHandler,
    UpdateTemporaryStatHandler,
    CharacterHealthStore,
    CharacterRestService,
    PassTimeHandler,
    HerbInventory,
    CharacterAccess,
    CharacterWriter,
    ApplyTacticalOutcomeHandler,
    TacticalOutcomeItemsMerger,
    TacticalOutcomeConsumption,
    RemoveTemporaryModifierHandler,
    AddInjuryHandler,
    UpdateInjuryHandler,
    TreatInjuryHandler,
    AmputateLimbHandler,
    StrenuousFailureHandler,
    RollInjuryRecoveryHandler,
    RollPermanentInjuryHandler,
    RestCharacterHandler,
    ChangePowerHandler,
    GetCharacterSpellsHandler,
    GetCharacterSpellcastingHandler,
    KnownSpellsReader,
    SpellListSkillResolver,
    SpecializationCatalogService,
    TalentSkillRanksService,
    ResolveConditionHandler,
    GetHealingLogHandler,
    GetTreatmentDifficultyHandler,
    {
      provide: HEALING_LOG_REPOSITORY,
      useClass: MongoHealingLogRepository,
    },
    {
      provide: FIGHTING_STYLES_CLIENT,
      useClass: ApiFightingStylesClientAdapter,
    },
    {
      provide: HEALING_TABLES_CLIENT,
      useClass: ApiHealingTablesClientAdapter,
    },
    {
      provide: POISON_RULES_CLIENT,
      useClass: ApiPoisonRulesClientAdapter,
    },
    PoisonCharacterHandler,
    GiveAntidoteHandler,
    UseHerbHandler,
    SearchHerbsHandler,
    {
      provide: MANEUVER_CLIENT,
      useClass: ApiManeuverClientAdapter,
    },
    {
      provide: CHARACTER_REPOSITORY,
      useClass: MongoCharacterRepository,
    },
    {
      provide: RACE_CLIENT,
      useClass: ApiRaceClientAdapter,
    },
    {
      provide: SKILL_CLIENT,
      useClass: ApiSkillClientAdapter,
    },
    {
      provide: SKILL_CATEGORY_CLIENT,
      useClass: ApiSkillCategoryClientAdapter,
    },
    {
      provide: ENUMERATION_CLIENT,
      useClass: ApiEnumerationClientAdapter,
    },
    {
      provide: PROFESSION_CLIENT,
      useClass: ApiProfessionClientAdapter,
    },
    {
      provide: TRAIT_CLIENT,
      useClass: ApiTraitClientAdapter,
    },
    {
      provide: CULTURE_CLIENT,
      useClass: ApiCultureClientAdapter,
    },
    {
      provide: SPELL_LIST_CLIENT,
      useClass: ApiSpellListClientAdapter,
    },
  ],
  exports: [
    CHARACTER_REPOSITORY,
    CharacterProcessorService,
    CharacterAccess,
    MANEUVER_CLIENT,
    // The catalogs of core, for the import of export files (spec 024)
    RACE_CLIENT,
    PROFESSION_CLIENT,
    CULTURE_CLIENT,
    SKILL_CLIENT,
    TRAIT_CLIENT,
    SpecializationCatalogService,
    // Workspace spec 064: the grimoire of the alchemists
    KnownSpellsReader,
    // Workspace spec 067: the spells of a random treasure
    SPELL_LIST_CLIENT,
  ],
})
export class CharactersModule {}

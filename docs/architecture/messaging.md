# Messaging

This document describes the Kafka topics rmu-api-strategic produces and consumes. It is intended for developers of the service and of the services that exchange events with it.

## Overview

The service publishes an event whenever a game, a faction, a character or an item is created, updated or deleted. It reads the events of realms, races and users of other services, and also its own: what belongs to a deleted game is deleted by the modules that listen to that event. There is no AsyncAPI contract for these topics yet.

Every event is JSON with the same envelope: `eventType`, `eventVersion`, `eventTime`, `producer` (the value of `RMU_KAFKA_CLIENT_ID`) and `data` with the state of the entity.

## Produced topics

Topic names are `internal.rmu-strategic.<aggregate>.<event>.v1`.

| Topic | Key | Schema | Contract |
| --- | --- | --- | --- |
| `internal.rmu-strategic.game.{created,updated,deleted}.v1` | None | JSON, the game | None |
| `internal.rmu-strategic.faction.{created,updated,deleted}.v1` | None | JSON, the faction | None |
| `internal.rmu-strategic.character.{created,updated,deleted}.v1` | None | JSON, the character | None |
| `internal.rmu-strategic.character.race-updated.v1` | None | JSON, the character and its race | None |
| `internal.rmu-strategic.item.{created,updated,deleted}.v1` | None | JSON, the item | None |

## Consumed topics

The consumer group is the value of `RMU_KAFKA_CONSUMER_GROUP_ID`, `rmu-api-strategic-consumer` in the example files.

| Topic | Consumer group | Schema | Purpose |
| --- | --- | --- | --- |
| `internal.rmu-core.realm.deleted.v1` | `rmu-api-strategic-consumer` | JSON | Deletes the games of a deleted realm. |
| `internal.rmu-core.race.updated.v1` | `rmu-api-strategic-consumer` | JSON | Publishes a `character.race-updated` event for each character of the race. |
| `internal.rmu-users.user.updated.v1` | `rmu-api-strategic-consumer` | JSON | Renames a user in the members and join requests of the games. |
| `internal.rmu-strategic.game.deleted.v1` | `rmu-api-strategic-consumer` | JSON | Deletes the factions, characters, items and chronicle of a deleted game. |
| `internal.rmu-strategic.game.updated.v1` | `rmu-api-strategic-consumer` | JSON | Keeps the players of the factions in step with the members of the game. |
| `internal.rmu-strategic.character.deleted.v1` | `rmu-api-strategic-consumer` | JSON | Deletes the items of a deleted character. |
| `internal.rmu-strategic.character.race-updated.v1` | `rmu-api-strategic-consumer` | JSON | Applies the changes of a race to one character. |

## Delivery and ordering

The producer waits for the acknowledgement of every in-sync replica (`acks=-1`) and retries five times. Messages have no key. The producer chooses the partition itself, from a hash of the entity id over `RMU_KAFKA_DEFAULT_PARTITIONS`, so the events of one entity keep their order.

Events are published after the change is saved, outside any transaction. A publication that still fails after the retries is logged as lost and the request succeeds, so a consumer can miss an event.

## Error handling

The service defines no dead letter topics and no retry topics. A consumer that fails logs the error with the id of the entity and does not throw it again, so a permanent error cannot block the partition. The commands the consumers run can be repeated, so a missed one is run again by hand.

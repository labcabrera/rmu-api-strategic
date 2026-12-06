# Persistence

This document describes how rmu-api-strategic stores its data. It is intended for developers and for whoever administers the database.

## Database

MongoDB, reached through Mongoose with the connection string of `RMU_MONGO_STRATEGIC_URI`. Locally it is the `rmu-mongo` container started from rmu-platform. The end-to-end tests use an in-memory server.

## Schema ownership

The service owns the `rmu-strategic` database. No other application reads or writes it: the other RMU APIs get this data through the REST API and its events.

## Data model

Stored aggregates carry `id`, `owner`, `version`, `createdAt` and `updatedAt`. Factions, characters, items and chapters carry the `gameId` of their game, which decides who reads and changes them.

| Collection | Content |
| --- | --- |
| `strategic-games` | Campaigns, with their members, join requests, options and calendar. |
| `factions` | Factions of a game, with their gold, players and NPCs. |
| `characters` | Characters, with their statistics, skills, traits, health and equipment. |
| `characters-level-dev` | What a character developed at each level, to undo a level. |
| `character-healing-log` | Treatments and recoveries of the injuries of a character. |
| `items` | Items of characters and factions. |
| `item-ledger` | Operations on items and gold. |
| `enchantment-projects` | Projects to enchant an item. |
| `chronicle-chapters` | Chapters of the chronicle of a game. |
| `game-time-log` | Passages of time in a campaign. |

Writes use optimistic concurrency: an update is applied only while the stored `version` is still the one that was loaded, and each write adds one to it.

## Migrations

The service runs no migrations at start-up. Mongoose creates the collections and indexes it declares. Changes to stored documents are scripts kept in rmu-platform and applied with its `make mongo-migrate`, which records the ones already run.

The export files of characters and factions are versioned apart from the database: each file carries its format version, and an older one is brought up to the current format when it is imported.

## Data retention

Data is kept until its owner, a game master or an administrator deletes it. Deleting a game deletes its factions, characters, items and chronicle, and deleting a realm in rmu-api-core deletes its games. There is no scheduled purge.

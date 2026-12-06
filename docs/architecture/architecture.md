# Architecture

This document describes how rmu-api-strategic is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the service.

## Overview

rmu-api-strategic keeps the campaigns of RMU Engine. A game is a campaign played in a realm, with its members, calendar and chronicle. Its factions group the characters and share gold, an armory and NPCs. The service creates and develops the characters, keeps their health, spells and equipment, and runs the economy of their items: buying, selling, crafting, enchanting and treasure. Characters and factions can be exported to files and imported again. The combats themselves are resolved by rmu-api-tactical, which reads the characters here and sends back their outcome.

## Architectural style

The service follows hexagonal architecture with CQRS, on the template of rmu-api-core. Each feature is a module under `src/modules/<feature>/` with four layers:

- `domain`: aggregates, value objects, domain services and events. It imports nothing from the other layers.
- `application`: commands, queries and their handlers under `cqrs/`, and the ports the handlers depend on under `ports/`.
- `infrastructure`: adapters of the ports, such as Mongo repositories and the clients of other APIs.
- `interfaces`: REST controllers with their DTOs under `http/`, and Kafka consumers under `messaging/`.

Dependencies point inwards. Ports are interfaces with a `Symbol` token exported next to them, and each module binds the token to its adapter. A module reacts to what happens in another through Kafka events, also when both are in this service: deleting a game publishes an event, and the modules of factions, characters, items and chronicle each delete what belonged to it.

`src/modules/shared/` holds what every module uses: the base aggregate and repository, the domain event publisher, RSQL search, the JWT strategy and guards, the service token, the HTTP client and the error filter.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). Players and game masters use the RMU Engine frontends, which call this API through the gateway. rmu-api-tactical reads characters and items and applies the outcome of a combat. The service reads the catalogs of the other RMU APIs, stores its data in MongoDB, validates tokens issued by Keycloak and exchanges events through Kafka.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| REST controllers | Expose the operations of the [OpenAPI contract](../apis/provided/rmu-api-strategic-v1.yaml), validate requests and map results to response DTOs. |
| Authentication and game access | Validate access tokens and check what the caller may do in a game. |
| Command and query handlers | Run the use cases of each module. |
| Domain model | Games, factions, characters and items, with the rules that change them. |
| Repository adapters | Load and save aggregates in MongoDB with a version check. |
| Domain event publisher | Publishes the events of the aggregates to Kafka. |
| Event consumers | Delete what belongs to a deleted game or realm and keep copies of other services in step. |
| API clients | Read the catalogs and users of other RMU APIs with the service token. |

The modules are `games`, `factions`, `characters`, `items`, `enchantments`, `treasure`, `chronicle`, `exports` and `stats`.

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js | 24 | Runtime. |
| TypeScript | 6 | Language, as ES modules. |
| NestJS | 12 | Application framework, with its CQRS, microservices, Swagger, Terminus and throttler modules. |
| Mongoose | 9 | MongoDB object modelling. |
| kafkajs | 2 | Kafka producer and consumer. |
| Passport JWT and jwks-rsa | 4 | Access token validation. |
| Joi | 18 | Validation of the environment at start-up. |
| SWC | 1 | Build, without type checking. |
| Vitest | 5 | Unit and end-to-end tests. |
| pnpm | 10 | Package manager. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| MongoDB | Database | Stores games, factions, characters, items and their logs. | [Persistence](persistence.md) |
| Kafka | Broker | Publishes the events of the aggregates and receives the events of other services. | [Messaging](messaging.md) |
| Keycloak | Identity provider | Issues the access tokens the service validates and its own service token. | [Security](security.md) |
| rmu-api-core, rmu-api-items, rmu-api-spells, rmu-api-npcs, rmu-api-users, rmu-api-media | REST APIs | Catalogs, users and images. | [Integrations](integrations.md) |

## Related decisions

The format of the export files is decided in ADR 0008 of rmu-platform. The project has no architectural decision records of its own under `docs/adr/` yet.

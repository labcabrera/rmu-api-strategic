# Integrations

This document describes the external APIs rmu-api-strategic consumes. It is intended for developers of the service and of the APIs it calls.

## Overview

The service owns the campaigns but not the catalogs they are built from, so it reads them from the other RMU APIs with synchronous REST calls. Every call carries the service token obtained from Keycloak with client credentials and has a timeout of `RMU_HTTP_TIMEOUT_MS`. A `400` or `422` of the other API is returned to the caller as a `400` with its reason, a missing answer as a `504`, and any other failure as a `502`. Nothing is cached between requests.

Each client is an adapter under `src/modules/<feature>/infrastructure/api-clients/`, behind a port of its module. They share `shared/infrastructure/http/http-client.ts` and `shared/infrastructure/security/token.service.ts`.

## Consumed APIs

| API | Purpose | Owner | Contract |
| --- | --- | --- | --- |
| rmu-api-core | Realms, races, cultures, professions, skills and their categories, traits, enumerations, fighting styles, maneuvers, and the healing and poison tables. | RMU Engine | `docs/apis/provided/rmu-api-core-v1.yaml` of rmu-api-core. |
| rmu-api-items | Items, materials, and the trading and treasure tables. | RMU Engine | Served by rmu-api-items at `/api-spec`. |
| rmu-api-spells | Spell lists and the alchemy tables. | RMU Engine | Served by rmu-api-spells at `/api-spec`. |
| rmu-api-npcs | The NPCs a faction refers to. | RMU Engine | Served by rmu-api-npcs at `/api-spec`. |
| rmu-api-users | Friendships and user names, for the members of a game. | RMU Engine | Served by rmu-api-users at `/api-spec`. |
| rmu-api-media | Deletes the images of the chronicle of a deleted game. | RMU Engine | Served by rmu-api-media at `/api-spec`. |

None of these contracts is copied to `docs/apis/consumed/`.

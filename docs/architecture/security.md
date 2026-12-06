# Security

This document describes how rmu-api-strategic authenticates and authorizes requests and protects secrets and sensitive data. It is intended for developers and security reviewers.

## Overview

The service exposes a REST API to the RMU Engine frontends and to rmu-api-tactical, consumes Kafka events and calls six other RMU APIs. Every REST operation needs a valid access token except `GET /v1/health`, an operational endpoint outside the contract. Requests pass through `helmet`, a request limit per client IP and, when `RMU_CORS_ORIGINS` is set, CORS for those origins only. Bodies are limited to 100 KB, and to `RMU_STRATEGIC_IMPORT_MAX_BYTES` in the import routes.

## Inbound authentication

REST requests carry an OAuth 2.0 bearer access token issued by the Keycloak realm of RMU. The service validates its RS256 signature against the JWKS of `RMU_IAM_JWK_URI`, its issuer (`RMU_IAM_ISSUER_URI`), its audience (`RMU_IAM_AUDIENCE`) and its expiry. The keys are cached.

Kafka events are not authenticated by the service: access to the broker is restricted by the network it runs in.

## Authorization

Permissions come from the `groups` claim of the token and from the game an entity belongs to:

| Who | What it allows |
| --- | --- |
| `rmu-user` | Create games, and take part in the ones it is a member of. |
| `rmu-admin` | Everything. |
| Service account of another RMU API | Everything, as an administrator. It is told apart from a person by an internal role. |

A game is read by its members and changed by its owner and its game masters. Its factions, characters, items and chapters follow the game: masters change them all, and a player changes the factions it plays and its own characters. Of a public game, the users who are not members read only its card. The checks live in the access service of the games module and in the guard adapter of each module.

The contract declares the scopes `read` and `write`, but the service does not check scopes.

## Outbound credentials

Calls to the other RMU APIs use a service token obtained from Keycloak with the client credentials flow (`RMU_IAM_TOKEN_URI`, `RMU_IAM_CLIENT_ID`, `RMU_IAM_CLIENT_SECRET`). The token is cached until it expires. The connections to MongoDB and Kafka use what their connection settings carry.

## Secrets management

| Secret | Store | Injection |
| --- | --- | --- |
| `RMU_IAM_CLIENT_SECRET` | Environment of the deployment | Environment variable at start-up |
| `RMU_MONGO_STRATEGIC_URI` | Environment of the deployment | Environment variable at start-up |

No rotation procedure is defined.

## Sensitive data

The service stores the Keycloak id of the owner of each entity and, in the members and join requests of a game, the id and the display name of each user. It stores no email addresses, passwords or payment data. Error responses carry a stable code and a message, never a stack trace. An export file holds the data of a character or a faction and no user identifiers.

## API security profile

Frontend-to-backend for the RMU Engine frontends, which sign in with Authorization Code and PKCE, and backend-to-backend for the calls between RMU APIs. No exceptions are recorded.

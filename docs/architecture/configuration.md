# Configuration

This document describes how rmu-api-strategic is configured and lists every configuration variable it reads. It is intended for developers and for whoever deploys the service.

## Configuration sources

From highest to lowest precedence:

1. Environment variables of the process.
2. The `.env` file in the working directory, when it exists. It is used for local development and is not part of the image.
3. The defaults of the Joi schema in `src/config/env.schema.ts`.

The schema is validated at start-up, and the service does not start when a required variable is missing or has the wrong type.

## Profiles and environments

The service has no profiles. The same image runs in every environment and only its environment variables change. Locally, `.env` is copied from `.env.example`, which points to the infrastructure started from rmu-platform as seen from the host. As a container on that network, `make compose-up` reads `.env.docker`, copied from `.env.docker.example`. In the full stack the variables come from the Compose files of rmu-platform. The image sets `NODE_ENV=production` and `PORT=3002`.

## Secrets

`RMU_IAM_CLIENT_SECRET` is a secret. `RMU_MONGO_STRATEGIC_URI` is a secret when it carries the database credentials. Both reach the process as environment variables set by the deployment and are never committed. The example files hold only the values of the local infrastructure.

## Configuration variables

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `PORT` | HTTP port. | Integer | No | `3002` | No |
| `LOG_LEVEL` | Lowest log level written: `error`, `warn`, `info`, `debug` or `verbose`. | String | No | `info` | No |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Base address of the OpenTelemetry collector. Empty turns telemetry off. The other `OTEL_*` variables are in [Observability](observability.md#telemetry). | URI | No | - | No |
| `RMU_MONGO_STRATEGIC_URI` | Connection string of the strategic database. | URI | Yes | - | Yes |
| `RMU_API_CORE_URI` | Base URL of rmu-api-core, version segment included. | URI | Yes | - | No |
| `RMU_API_ITEMS_URI` | Base URL of rmu-api-items, version segment included. | URI | Yes | - | No |
| `RMU_API_SPELLS_URI` | Base URL of rmu-api-spells, version segment included. | URI | Yes | - | No |
| `RMU_API_NPCS_URI` | Base URL of rmu-api-npcs, version segment included. | URI | Yes | - | No |
| `RMU_API_USERS_URI` | Base URL of rmu-api-users, version segment included. | URI | Yes | - | No |
| `RMU_API_MEDIA_URI` | Base URL of rmu-api-media, version segment included. | URI | Yes | - | No |
| `RMU_HTTP_TIMEOUT_MS` | Timeout of each call to another API, in milliseconds. | Integer | No | `10000` | No |
| `RMU_IAM_URI` | Address of Keycloak as the browser sees it. It only builds the OAuth URLs of the Swagger UI. | URI | No | `http://localhost/sso` | No |
| `RMU_IAM_REALM` | Keycloak realm of those OAuth URLs. | String | No | `rmu` | No |
| `RMU_IAM_JWK_URI` | JWKS endpoint with the keys that sign the access tokens. | URI | Yes | - | No |
| `RMU_IAM_ISSUER_URI` | Issuer an access token must carry. | URI | Yes | - | No |
| `RMU_IAM_AUDIENCE` | Audience an access token must carry. | String | Yes | - | No |
| `RMU_IAM_TOKEN_URI` | Token endpoint for the service token (client credentials). | URI | Yes | - | No |
| `RMU_IAM_CLIENT_ID` | Client the service gets its token with. | String | Yes | - | No |
| `RMU_IAM_CLIENT_SECRET` | Secret of that client. | String | Yes | - | Yes |
| `RMU_KAFKA_BROKERS` | Kafka brokers, separated by commas. | String | Yes | - | No |
| `RMU_KAFKA_CLIENT_ID` | Kafka client id, also the `producer` of the published events. | String | Yes | - | No |
| `RMU_KAFKA_CONSUMER_GROUP_ID` | Consumer group of the events the service reads. | String | Yes | - | No |
| `RMU_KAFKA_DEFAULT_PARTITIONS` | Number of partitions the producer spreads messages over, by key hash. | Integer | No | `1` | No |
| `RMU_CORS_ORIGINS` | Origins allowed by CORS, separated by commas. Empty turns CORS off. | String | No | empty | No |
| `RMU_THROTTLE_LIMIT` | Requests allowed per client IP in each window. `0` turns the limit off. | Integer | No | `300` | No |
| `RMU_THROTTLE_TTL_MS` | Length of the request limit window, in milliseconds. | Integer | No | `60000` | No |
| `RMU_TRUST_PROXY` | Express `trust proxy` setting: the proxies whose `X-Forwarded-For` gives the client IP. | String | No | `loopback, linklocal, uniquelocal` | No |
| `RMU_STRATEGIC_SALE_PERCENT` | Percentage of its price an item sells for. A request can override it. | Number | No | `50` | No |
| `RMU_STRATEGIC_MATERIALS_PERCENT` | Percentage of the price of an item that its crafting materials cost. A request can override it. | Number | No | `50` | No |
| `RMU_STRATEGIC_CONDITION_PERCENTS` | Three percentages of the price, separated by commas, by the condition of the item sold. | String | No | `100,50,10` | No |
| `RMU_STRATEGIC_JEWELER_PERCENT` | Commission of a jeweler who buys gems and jewelry, as a percentage. | Number | No | `3` | No |
| `RMU_STRATEGIC_IMPORT_MAX_BYTES` | Largest body the import routes accept, in bytes. The other routes accept 100 KB. | Integer | No | `5242880` | No |

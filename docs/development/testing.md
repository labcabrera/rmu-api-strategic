# Testing

This document describes how rmu-api-strategic is tested and how to run its test suites. It is intended for developers working on the service.

## Strategy

Unit tests cover the domain, the handlers and the shared module, without infrastructure. End-to-end tests start the whole application against an in-memory MongoDB and call it over HTTP, one file per resource, with real tokens checked against a local JWKS. The Kafka producer and the calls to other APIs are replaced. The export format has its own tests: example files of every past version are imported through the chain of upcasters, and a snapshot fails when the schema changes without a new version.

## Test types

| Type | Scope | Location | Tooling |
| --- | --- | --- | --- |
| Unit | Domain, handlers and shared module | `test/unit/` | Vitest |
| End-to-end | The whole application over HTTP | `test/e2e/` | Vitest, supertest, mongodb-memory-server |

## Running the tests

| Command | What it runs |
| --- | --- |
| `pnpm test` | Unit tests. |
| `pnpm test:e2e` | End-to-end tests. The first run downloads a `mongod` binary. |
| `pnpm test:cov` | Both suites with coverage. CI runs this. |
| `pnpm check` | Lint, type check and the unit tests. |
| `make check` | `pnpm check` and the end-to-end tests. |
| `make test` | `make test-unit` and `make test-integration`, which run `pnpm test` and `pnpm test:e2e`. |
| `make test-coverage` | `pnpm test:cov`. |
| `pnpm openapi:check` | Fails when the committed OpenAPI contract differs from the one the code generates. |
| `pnpm openapi:lint` | Validates the committed OpenAPI contract with Spectral and the rules of `.spectral.yaml`. |

## Test data

Tests create their own data with the builders of `test/e2e/support/builders.ts`. The example export files are under `test/fixtures/exports/v<N>/`, one folder per format version, and `UPDATE_FIXTURES=1` rewrites those of the current version. There is no `testdata/` directory.

## Quality criteria

Coverage of both suites together must stay at or above 81 % of lines, 80 % of statements, 88 % of functions and 71 % of branches (`vitest.config.ts`). The build fails on any test failure, on a lint or type error, and on a high or critical advisory in a production dependency.

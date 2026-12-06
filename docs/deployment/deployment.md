# Deployment

This document describes how rmu-api-strategic is built, versioned and deployed. It is intended for developers and for whoever deploys the service.

## Artifact

A container image, `labcabrera/rmu-api-strategic`, published on Docker Hub for `linux/amd64` and `linux/arm64`. It is built from the multi-stage `Dockerfile` on `node:24-bookworm-slim`, holds only `dist/` and the production dependencies, and runs as the `node` user. The version is computed by semantic-release from the Conventional Commits and is tagged in git without a `v` prefix.

## Pipeline

| Stage | Trigger | Purpose |
| --- | --- | --- |
| Check | Push and pull request to `develop` or `master` | Installs, audits the production dependencies, lints, type-checks, runs the unit and end-to-end tests with coverage, builds, and verifies that the committed OpenAPI contract matches the code. |
| Docker | Push and pull request to `develop` or `master` | Builds the image without pushing it. |
| Release | `make release-create`, run by hand from a clean `develop` | Merges into `master`, computes the version, tags it, updates `CHANGELOG.md` and moves `develop` to the next `-SNAPSHOT`. |
| Publish | `make push-image IMAGE_TAG=<version>`, run by hand | Builds the multi-platform image and pushes it to Docker Hub. |

## Environments

| Environment | Purpose | Promotion trigger |
| --- | --- | --- |
| Local | Development, with the Compose stack of rmu-platform. | Manual. |

No shared environment is defined in this repository. The stack is deployed from rmu-platform.

## Promotion

The image published for a version is the one every environment runs. Only its environment variables change.

## Rollback

Run the previous image tag. Stored documents are compatible with the previous version unless a migration of that release says otherwise.

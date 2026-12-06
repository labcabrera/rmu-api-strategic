.DEFAULT_GOAL := help

IMAGE_NAME     ?= labcabrera/rmu-api-strategic
IMAGE_TAG      ?= latest
PLATFORMS      ?= linux/amd64,linux/arm64
ENV_FILE       ?= .env.docker
HOST_PORT      ?= 3002
REMOTE         ?= origin
MASTER_BRANCH  ?= master
DEVELOP_BRANCH ?= develop
RELEASE_BUMP   ?=

export IMAGE_NAME IMAGE_TAG ENV_FILE HOST_PORT

COMPOSE := docker compose --profile application

##@ General

.PHONY: help
help: ## Show the available targets
	@awk 'BEGIN {FS = ":.*## "} /^##@ / {printf "\n%s\n", substr($$0, 5); next} /^[a-zA-Z0-9_-]+:.*## / {printf "  %-20s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

##@ Build

.PHONY: build lint format typecheck check clean create-image push-image
build: ## Compile the application to dist/
	pnpm run build

lint: ## Run ESLint without changing files
	pnpm run lint

format: ## Format the source code with Prettier
	pnpm run format

typecheck: ## Type-check the sources and the tests
	pnpm run typecheck

check: ## Run what CI checks before the build: lint, types and the tests
	pnpm run check
	pnpm run test:e2e

clean: ## Remove build and coverage outputs
	rm -rf dist coverage

create-image: ## Build the container image as IMAGE_NAME:IMAGE_TAG
	docker build --tag "$(IMAGE_NAME):$(IMAGE_TAG)" .

push-image: ## Build the image for PLATFORMS and push it as IMAGE_NAME:IMAGE_TAG
	docker buildx build --platform "$(PLATFORMS)" --tag "$(IMAGE_NAME):$(IMAGE_TAG)" --push .

##@ Testing

.PHONY: test test-unit test-integration test-coverage
test: test-unit test-integration ## Run the unit and integration tests

test-unit: ## Run the unit tests (test/unit)
	pnpm run test

test-integration: ## Run the tests of test/e2e: the whole application, in process, on an in-memory MongoDB
	pnpm run test:e2e

test-coverage: ## Run both suites with coverage and its thresholds
	pnpm run test:cov

##@ Local execution

.PHONY: compose-up compose-down compose-logs compose-ps
compose-up: ## Build the image and start the service on the rmu-platform network, with ENV_FILE
	@test -f "$(ENV_FILE)" || { echo "Missing $(ENV_FILE). Copy .env.docker.example to $(ENV_FILE) and provide local secret values." >&2; exit 1; }
	$(COMPOSE) up --build --detach

compose-down: ## Stop and remove the local container
	$(COMPOSE) down

compose-logs: ## Follow the logs of the local container
	$(COMPOSE) logs --follow

compose-ps: ## Show the local container and its status
	$(COMPOSE) ps

##@ Contracts

.PHONY: contract-export contract-check contract-lint
contract-export: ## Regenerate docs/apis/provided/rmu-api-strategic-v1.yaml from the controllers and DTOs
	pnpm run openapi:export

contract-check: ## Fail when docs/apis/provided/rmu-api-strategic-v1.yaml is not up to date with the code
	pnpm run openapi:check

contract-lint: ## Validate docs/apis/provided/rmu-api-strategic-v1.yaml with the Spectral rules of .spectral.yaml
	pnpm run openapi:lint

##@ Release

.PHONY: release-create
release-create: ## Release develop to master with semantic-release and move develop to the next -SNAPSHOT. Optional RELEASE_BUMP=patch|minor|major
	REMOTE="$(REMOTE)" MASTER_BRANCH="$(MASTER_BRANCH)" DEVELOP_BRANCH="$(DEVELOP_BRANCH)" RELEASE_BUMP="$(RELEASE_BUMP)" scripts/create-release.sh

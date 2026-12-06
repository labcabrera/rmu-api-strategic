import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import type { Request, Response } from 'express';

/** What the API is for and how it behaves, as the first thing a reader of the contract sees (Markdown). */
const DESCRIPTION = `
The Strategic API keeps the campaigns of RMU Engine: the games, their factions and the characters that play them,
between one combat and the next. RMU Engine is an online assistant for the Rolemaster Unified role-playing game: a fan
project, not affiliated with Iron Crown Enterprises.

## What it offers

- **Games**: the campaigns played in a realm, with their members, calendar and experience.
- **Factions**: the groups of characters of a game, with their shared gold, armory and NPCs.
- **Characters**: creation and development (statistics, skills, traits, levels), spells and power points, health
  and injuries, and the equipment they carry.
- **Items and economy**: the items of characters and factions, buying, selling, crafting and enchanting them, the
  ledger of those operations, and random treasure.
- **Chronicle**: the chapters that tell what happened in a game.
- **Export and import**: characters and factions as files that later versions still read.

The catalogs the characters are built from (races, professions, skills, items, spells) belong to other RMU APIs,
which this one reads.

## Access

Every operation needs an access token of the RMU realm of Keycloak. A game is read by its members and changed by
its game masters; its factions, characters and items follow it, and a player changes the characters and factions
that are theirs. Administrators (\`rmu-admin\`) reach everything.

## Conventions

- **Search**: collections take \`q\`, an RSQL expression (\`==\`, \`!=\`, \`<\`, \`<=\`, \`>\`, \`>=\`, \`=in=\`, \`=out=\`,
  \`=re=\` for a case-insensitive contains; \`;\` is and, \`,\` is or).
- **Paging**: \`page\` and \`size\`, up to 100 items.
- **Errors**: \`{ statusCode, error, code, message, timestamp, path }\`. \`code\` is stable and meant for clients.
- **Concurrent changes**: stored entities carry a \`version\`. A \`PATCH\` may send the one it read, and gets 409
  \`version-conflict\` when the entity has changed since.
- **Request limit**: requests are limited per client address, and answer 429 with \`Retry-After\` beyond the limit.
`.trim();

/** The tags of the operations, each with the resource it groups. */
const TAGS: Record<string, string> = {
  Games: 'Campaigns, their members, calendar and experience.',
  Factions: 'Groups of characters of a game, with their gold, armory and NPCs.',
  Characters: 'Creation, development and levels of the characters.',
  'Character skills': 'Skills of a character and their ranks.',
  'Character magic': 'Spell lists, known spells and power points of a character.',
  'Character health': 'Hits, injuries, treatment and recovery of a character.',
  'Character items': 'What a character carries and wears, and its gold.',
  Items: 'Items of characters and factions: buying, selling, crafting and magic.',
  'Item ledger': 'Record of the operations on items and gold, and the rules of the economy.',
  Enchantments: 'Projects to enchant an item.',
  Treasure: 'Random treasure and its award.',
  Chronicle: 'Chapters that tell what happened in a game.',
  'Export and import': 'Characters and factions as files.',
  Stats: 'Counts for the administration.',
};

/** Identifier of the contract: the name of its file under docs/apis/provided. */
export const OPENAPI_ID = 'rmu-api-strategic-v1';

/**
 * The OpenAPI document of the API, from its controllers and DTOs. The Swagger UI serves it and `pnpm openapi:export`
 * writes it to docs/apis/provided, so both come from here. It takes the Keycloak address as an argument because the
 * export reads the modules without starting them, and has no ConfigService.
 */
export function buildOpenApiDocument(app: INestApplication, iam: { uri: string; realm: string }): OpenAPIObject {
  const oidcUri = `${iam.uri}/realms/${iam.realm}/protocol/openid-connect`;
  const openApiConfig = new DocumentBuilder()
    .setTitle('RMU Strategic API')
    .setDescription(DESCRIPTION)
    .setOpenAPIVersion('3.1.0')
    // Version of the contract, not of the service: it changes when the published contract does.
    .setVersion('1.0.0')
    .setLicense('GPL-3.0', 'https://www.gnu.org/licenses/gpl-3.0.html')
    .addExtension('x-api-id', OPENAPI_ID, 'info')
    .addExtension('x-audience', 'internal', 'info')
    .addExtension('x-owner-team', 'rmu-engine', 'info')
    .addExtension('x-lifecycle', 'beta', 'info')
    .setExternalDoc('Project documentation', 'https://github.com/labcabrera/rmu-api-strategic/tree/master/docs')
    .addOAuth2(
      {
        type: 'oauth2',
        flows: {
          authorizationCode: {
            authorizationUrl: `${oidcUri}/auth`,
            tokenUrl: `${oidcUri}/token`,
            scopes: {
              read: 'Read',
              write: 'Write',
            },
          },
        },
      },
      'oauth2',
    )
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .build();
  // Every tag the controllers use, with what its resource is.
  openApiConfig.tags = Object.entries(TAGS).map(([name, description]) => ({ name, description }));
  const document = SwaggerModule.createDocument(app, openApiConfig);
  // DocumentBuilder.setContact() always writes an email: the contact has none.
  document.info.contact = { name: 'RMU Engine (Luis Cabrera)', url: 'https://github.com/labcabrera/rmu-api-strategic/issues' };
  // Every operation needs a token. The health check, which is public, is not part of the contract.
  for (const methods of Object.values(document.paths)) {
    for (const operation of Object.values(methods as Record<string, unknown>)) {
      if (operation && typeof operation === 'object' && 'responses' in operation) {
        (operation as { security?: Record<string, string[]>[] }).security = [{ oauth2: [], 'access-token': [] }];
      }
    }
  }
  moveParameterExamples(document);
  return document;
}

/**
 * The examples of a query DTO belong to the schema of its parameter, as a list (OpenAPI 3.1, where `example` is
 * deprecated in a schema). @nestjs/swagger writes that list on the parameter itself, where only a map is valid, and
 * the `example` of @ApiQuery inside the schema.
 */
function moveParameterExamples(document: OpenAPIObject) {
  type Parameter = { examples?: unknown; schema?: { example?: unknown; examples?: unknown[] } };
  for (const methods of Object.values(document.paths)) {
    for (const operation of Object.values(methods as Record<string, { parameters?: Parameter[] }>)) {
      for (const parameter of operation?.parameters ?? []) {
        if (!parameter.schema) continue;
        if (Array.isArray(parameter.examples)) {
          parameter.schema.examples = parameter.examples;
          delete parameter.examples;
        }
        if (parameter.schema.example !== undefined) {
          parameter.schema.examples = [parameter.schema.example];
          delete parameter.schema.example;
        }
      }
    }
  }
}

export function configureOpenApi(app: INestApplication) {
  const config = app.get(ConfigService);
  const document = buildOpenApiDocument(app, {
    uri: config.get<string>('RMU_IAM_URI')!,
    realm: config.get<string>('RMU_IAM_REALM')!,
  });
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      urls: [
        {
          url: '/api-spec',
          name: 'OpenAPI Specification',
        },
      ],
    },
  });
  app.use('/api-spec', (_req: Request, res: Response) => {
    res.json(document);
  });
}

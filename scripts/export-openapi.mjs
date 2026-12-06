// Writes the OpenAPI contract of the API to docs/apis/provided/<x-api-id>.yaml, from the controllers, DTOs and Swagger
// configuration the service itself uses (src/bootstrap/openapi.ts), as built in dist/.
//
// Usage: node scripts/export-openapi.mjs [--check]. Run `pnpm build` first (`pnpm openapi:export` does).
// --check writes nothing and exits with 1 when the committed file differs from the generated one.
//
// It starts no server and connects to nothing: Nest only reads the modules (`preview`), so neither Mongo, Kafka nor
// Keycloak is needed. The environment below is fixed so the contract is the same on every machine.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stringify } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

// AppModule validates the environment when it is imported, and reads .env: these values win over both.
Object.assign(process.env, {
  NODE_ENV: 'production',
  LOG_LEVEL: 'error',
  RMU_MONGO_STRATEGIC_URI: 'mongodb://localhost:27017/rmu-strategic',
  RMU_API_CORE_URI: 'http://localhost/api/core/v1',
  RMU_API_ITEMS_URI: 'http://localhost/api/items/v1',
  RMU_API_SPELLS_URI: 'http://localhost/api/spells/v1',
  RMU_API_NPCS_URI: 'http://localhost/api/npcs/v1',
  RMU_API_USERS_URI: 'http://localhost/api/users/v1',
  RMU_API_MEDIA_URI: 'http://localhost/api/media/v1',
  RMU_IAM_JWK_URI: 'http://localhost/sso/realms/rmu/protocol/openid-connect/certs',
  RMU_IAM_ISSUER_URI: 'http://localhost/sso/realms/rmu',
  RMU_IAM_AUDIENCE: 'rmu-api',
  RMU_IAM_TOKEN_URI: 'http://localhost/sso/realms/rmu/protocol/openid-connect/token',
  RMU_IAM_CLIENT_ID: 'rmu-client',
  RMU_IAM_CLIENT_SECRET: 'not-used',
  RMU_KAFKA_BROKERS: 'localhost:9092',
  RMU_KAFKA_CLIENT_ID: 'rmu-api-strategic',
  RMU_KAFKA_CONSUMER_GROUP_ID: 'rmu-api-strategic-consumer',
});

const dist = file => pathToFileURL(join(root, 'dist', file)).href;
if (!existsSync(join(root, 'dist', 'app.module.js'))) {
  console.error('dist/ is missing: run `pnpm build` first.');
  process.exit(1);
}

const { NestFactory } = await import('@nestjs/core');
const { AppModule } = await import(dist('app.module.js'));
const { buildOpenApiDocument, OPENAPI_ID } = await import(dist('bootstrap/openapi.js'));

const app = await NestFactory.create(AppModule, { preview: true, abortOnError: false, logger: ['error'] });
// The OAuth URLs of the contract are the ones of the local gateway, whatever the environment of who exports it.
const document = buildOpenApiDocument(app, { uri: 'http://localhost/sso', realm: 'rmu' });
await app.close();
// The contract names where a developer finds the API. A running service leaves the servers out: it is served from its own address.
document.servers = [
  { url: 'http://localhost/api/strategic', description: 'Local gateway of rmu-platform' },
  { url: 'http://localhost:3002', description: 'Service started on the host' },
];

const target = join(root, 'docs', 'apis', 'provided', `${OPENAPI_ID}.yaml`);
const content = stringify(document, { lineWidth: 0, aliasDuplicateObjects: false });
const name = relative(root, target);

if (check) {
  const committed = existsSync(target) ? readFileSync(target, 'utf8') : '';
  if (committed !== content) {
    console.error(`${name} is not up to date with the code: run \`pnpm openapi:export\` and commit the result.`);
    process.exit(1);
  }
  console.log(`${name} is up to date.`);
} else {
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log(`Wrote ${name} (${Object.keys(document.paths).length} paths).`);
}
process.exit(0);

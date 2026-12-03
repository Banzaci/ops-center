import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parse } from 'dotenv';

const testConfig = parse(readFileSync('.env.test'));
const databaseUrl = new URL(testConfig.DATABASE_URL);

if (
  databaseUrl.hostname !== '127.0.0.1' ||
  databaseUrl.port !== '5436' ||
  databaseUrl.pathname !== '/ops_center_test'
) {
  throw new Error('A dedicated test database is required');
}

const env = {
  ...process.env,
  ...testConfig,
  NODE_ENV: 'test',
  PORT: '3101',
};

execFileSync(
  'npm',
  ['exec', '--no', '--', 'prisma', 'migrate', 'deploy'],
  { env, stdio: 'inherit' },
);

execFileSync(
  'npm',
  ['exec', '--no', '--', 'nest', 'start'],
  { env, stdio: 'inherit' },
);
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import pg from 'pg';

const { Client } = pg;
const [action, email] = process.argv.slice(2);

const config = parse(readFileSync('.env.test'));
const url = new URL(config.DATABASE_URL);

if (
  url.hostname !== '127.0.0.1' ||
  url.port !== '5436' ||
  url.pathname !== '/ops_center_test'
) {
  throw new Error('A dedicated test database is required');
}

if (
  !['verify', 'delete'].includes(action) ||
  !/^e2e-[a-f0-9-]+@example\.com$/.test(email ?? '')
) {
  throw new Error('Invalid test fixture arguments');
}

const client = new Client({
  connectionString: config.DATABASE_URL,
});

await client.connect();

try {
  if (action === 'verify') {
    const result = await client.query(
      'UPDATE users SET "emailVerified" = true WHERE email = $1',
      [email],
    );

    if (result.rowCount !== 1) {
      throw new Error('Test account not found');
    }
  } else {
    await client.query('BEGIN');

    try {
      await client.query(
        `DELETE FROM services
        WHERE "projectId" IN (
          SELECT id FROM projects
          WHERE "ownerId" = (
            SELECT id FROM users WHERE email = $1
          )
        )`,
        [email],
      );
      await client.query(
        `DELETE FROM projects
        WHERE "ownerId" = (
          SELECT id FROM users WHERE email = $1
        )`,
        [email],
      );

      await client.query(
        'DELETE FROM users WHERE email = $1',
        [email],
      );

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
} finally {
  await client.end();
}
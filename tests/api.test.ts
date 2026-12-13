import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/server/index';

test('health endpoint returns SnyderAPI metadata', async () => {
  const response = await app.fetch(new Request('https://api.adamsnyder.my.id/health'));
  assert.equal(response.status, 200);
  const body = await response.json() as { service: string; version: string };
  assert.equal(body.service, 'SnyderAPI');
  assert.equal(body.version, '2.0.0');
});

test('unknown API route returns JSON 404', async () => {
  const response = await app.fetch(new Request('https://api.adamsnyder.my.id/v1/not-a-route'));
  assert.equal(response.status, 404);
  const body = await response.json() as { statusCode: number };
  assert.equal(body.statusCode, 404);
});

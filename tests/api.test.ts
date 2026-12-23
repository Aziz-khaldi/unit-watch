import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { createApp } from '../src/server/app.ts';
import { MemoryRepository } from '../src/shared/memoryRepository.ts';
import { Monitor } from '../src/shared/monitor.ts';
import { SENSORS } from '../src/shared/seed.ts';

type Send = (path: string, method?: string, body?: unknown, headers?: Record<string, string>) => Promise<Response>;

async function withServer(deviceKey: string | undefined, run: (send: Send) => Promise<void>) {
  const app = createApp(new Monitor(new MemoryRepository(SENSORS)), { deviceKey });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run((path, method = 'GET', body, headers = {}) =>
      fetch(`http://127.0.0.1:${port}${path}`, {
        method, headers: { 'content-type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }));
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('a reading opens a ticket that can be closed', () =>
  withServer(undefined, async (send) => {
    const created = await send('/api/readings', 'POST', { sensorId: '101-leak', value: 1 });
    assert.equal(created.status, 201);
    const { ticket } = (await created.json()) as { ticket: { id: number } };
    const closed = await send(`/api/tickets/${ticket.id}`, 'PATCH', { status: 'done' });
    assert.equal(((await closed.json()) as { status: string }).status, 'done');
  }));

test('bad input gives 400 and unknown ids give 404', () =>
  withServer(undefined, async (send) => {
    assert.equal((await send('/api/readings', 'POST', { sensorId: '101-leak', value: 'wet' })).status, 400);
    assert.equal((await send('/api/readings', 'POST', { sensorId: 'nope', value: 1 })).status, 404);
    assert.equal((await send('/api/tickets/99', 'PATCH', { status: 'done' })).status, 404);
  }));

test('readings need the device key when one is set', () =>
  withServer('secret', async (send) => {
    const body = { sensorId: '101-leak', value: 1 };
    assert.equal((await send('/api/readings', 'POST', body)).status, 401);
    assert.equal((await send('/api/readings', 'POST', body, { 'x-device-key': 'secret' })).status, 201);
  }));

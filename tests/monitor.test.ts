import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SqliteRepository } from '../src/server/sqliteRepository.ts';
import { MemoryRepository } from '../src/shared/memoryRepository.ts';
import { ConflictError, Monitor, NotFoundError } from '../src/shared/monitor.ts';
import { SENSORS } from '../src/shared/seed.ts';

const repositories = {
  memory: () => new MemoryRepository(SENSORS),
  sqlite: () => {
    const repo = new SqliteRepository(':memory:');
    repo.addSensors(SENSORS);
    return repo;
  },
};

// Both storage engines must behave the same way.
for (const [name, create] of Object.entries(repositories)) {
  test(`${name}: a leak that keeps reporting opens one urgent ticket`, () => {
    const repo = create();
    const monitor = new Monitor(repo);
    assert.equal(monitor.record('101-leak', 1)?.severity, 'urgent');
    assert.equal(monitor.record('101-leak', 1), null);
    assert.equal(repo.tickets().length, 1);
  });

  test(`${name}: a new problem after the repair opens a new ticket`, () => {
    const repo = create();
    const monitor = new Monitor(repo);
    const first = monitor.record('101-leak', 1)!;
    monitor.setStatus(first.id, 'done');
    monitor.record('101-leak', 1);
    assert.throws(() => monitor.setStatus(first.id, 'in_progress'), ConflictError);
    assert.deepEqual(repo.tickets().map((t) => t.status), ['open', 'done']);
  });

  test(`${name}: a cold room becomes urgent when pipes may freeze`, () => {
    const repo = create();
    const monitor = new Monitor(repo);
    assert.equal(monitor.record('201-temperature', 11)?.severity, 'normal');
    assert.equal(monitor.record('201-temperature', 4)?.severity, 'urgent');
    assert.equal(repo.tickets().length, 1);
  });

  test(`${name}: humidity must stay high for three readings`, () => {
    const monitor = new Monitor(create());
    assert.equal(monitor.record('301-humidity', 80), null);
    assert.equal(monitor.record('301-humidity', 80), null);
    assert.ok(monitor.record('301-humidity', 80));
  });

  test(`${name}: a silent sensor is reported as offline`, () => {
    let now = 1_000_000;
    const monitor = new Monitor(create(), () => now);
    monitor.record('101-leak', 0);
    const isOffline = () => monitor.overview(true).sensors.find((s) => s.id === '101-leak')!.offline;
    assert.equal(isOffline(), false);
    now += 16 * 60_000;
    assert.equal(isOffline(), true);
  });
}

test('an unknown sensor is rejected', () => {
  assert.throws(() => new Monitor(repositories.memory()).record('nope', 1), NotFoundError);
});

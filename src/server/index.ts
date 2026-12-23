import { Monitor } from '../shared/monitor.ts';
import { seedReadings, SENSORS } from '../shared/seed.ts';
import { createApp } from './app.ts';
import { SqliteRepository } from './sqliteRepository.ts';

const port = Number(process.env.PORT ?? 3001);
const repo = new SqliteRepository(process.env.DATABASE_PATH ?? 'unit-watch.db');

if (repo.sensors().length === 0) {
  repo.addSensors(SENSORS);
  seedReadings(repo, Date.now());
}

createApp(new Monitor(repo), {
  deviceKey: process.env.DEVICE_KEY,
  staticDir: 'dist',
}).listen(port, () => console.log(`Unit Watch API on http://localhost:${port}`));

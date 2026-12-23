// Plays the part of the sensors: sends each one's last value every minute.
import type { Overview } from '../src/shared/types.ts';

const url = process.env.API_URL ?? 'http://localhost:3001';
const headers = { 'content-type': 'application/json', 'x-device-key': process.env.DEVICE_KEY ?? '' };

async function sendAll() {
  const { sensors } = (await (await fetch(`${url}/api/overview`)).json()) as Overview;
  for (const { id, readings } of sensors) {
    const body = JSON.stringify({ sensorId: id, value: readings.at(-1)?.value ?? 0 });
    const response = await fetch(`${url}/api/readings`, { method: 'POST', headers, body });
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
  }
  console.log(`${new Date().toLocaleTimeString()} sent ${sensors.length} readings`);
}

const run = () => sendAll().catch((error: Error) => console.error(error.message));
await run();
setInterval(run, 60_000);

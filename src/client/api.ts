import { MemoryRepository } from '../shared/memoryRepository.ts';
import { Monitor } from '../shared/monitor.ts';
import { seedReadings, SENSORS } from '../shared/seed.ts';
import type { Overview, TicketStatus } from '../shared/types.ts';

export interface Api {
  overview(): Promise<Overview>;
  sendReading(sensorId: string, value: number): Promise<void>;
  setStatus(ticketId: number, status: TicketStatus): Promise<void>;
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json() as Promise<T>;
}

const serverApi: Api = {
  overview: () => request('/api/overview'),
  sendReading: async (sensorId, value) => void (await request('/api/readings', 'POST', { sensorId, value })),
  setStatus: async (id, status) => void (await request(`/api/tickets/${id}`, 'PATCH', { status })),
};

/** Runs the same monitor inside the browser, so the demo needs no server. */
function createDemoApi(): Api {
  const repo = new MemoryRepository(SENSORS);
  seedReadings(repo, Date.now());
  const monitor = new Monitor(repo);
  // Real sensors report regularly; repeat the last value so none looks offline.
  setInterval(() => {
    for (const { id, readings } of monitor.overview(true).sensors) {
      const last = readings.at(-1);
      if (last) monitor.record(id, last.value);
    }
  }, 60_000);
  return {
    overview: async () => monitor.overview(true),
    sendReading: async (sensorId, value) => void monitor.record(sensorId, value),
    setStatus: async (id, status) => void monitor.setStatus(id, status),
  };
}

export const isDemo = import.meta.env.MODE === 'demo';
export const api: Api = isDemo ? createDemoApi() : serverApi;

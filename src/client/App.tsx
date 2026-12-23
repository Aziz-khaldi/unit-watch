import { useCallback, useEffect, useState } from 'react';
import type { Overview, TicketStatus } from '../shared/types.ts';
import { api, isDemo } from './api.ts';
import { Building } from './Building.tsx';
import { Tickets } from './Tickets.tsx';
import { UnitPanel } from './UnitPanel.tsx';

const REFRESH_MS = 3000;

export function App() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState('302');

  const refresh = useCallback(async () => {
    try {
      setData(await api.overview());
      setError(null);
    } catch {
      setError('Cannot reach the server. Trying again every few seconds.');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      await refresh();
    } catch {
      setError('That change was not saved. Please try again.');
    }
  };

  return (
    <>
      <header>
        <h1>Unit Watch</h1>
        <p>12 Garden Street{isDemo && ' · Demo: sample data, reset when you reload'}</p>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!data ? !error && <p className="loading">Loading the building…</p> : (
        <main>
          <Building data={data} selected={unit} onSelect={setUnit} />
          <UnitPanel
            unit={unit}
            sensors={data.sensors.filter((s) => s.unit === unit)}
            canSimulate={data.canSimulate}
            onReadings={(sensorId, values) =>
              run(async () => { for (const v of values) await api.sendReading(sensorId, v); })}
          />
          <Tickets
            tickets={data.tickets}
            onSelectUnit={setUnit}
            onStatus={(id: number, status: TicketStatus) => run(() => api.setStatus(id, status))}
          />
        </main>
      )}
    </>
  );
}

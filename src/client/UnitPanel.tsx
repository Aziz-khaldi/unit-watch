import type { SensorKind, SensorView } from '../shared/types.ts';
import { Sparkline } from './Sparkline.tsx';

const NAME: Record<SensorKind, string> = { leak: 'Water', temperature: 'Temperature', humidity: 'Humidity' };

/** Readings that trigger each rule, then readings that show the problem is over. */
const SIMULATIONS: Record<SensorKind, { label: string; bad: number[]; good: number[] }> = {
  leak: { label: 'Simulate a leak', bad: [1], good: [0] },
  temperature: { label: 'Simulate heating failure', bad: [16, 11, 4], good: [20.5] },
  humidity: { label: 'Simulate damp', bad: [74, 78, 81], good: [55] },
};

function format(kind: SensorKind, value: number): string {
  if (kind === 'leak') return value >= 1 ? 'Wet' : 'Dry';
  return kind === 'temperature' ? `${value.toFixed(1)} °C` : `${Math.round(value)} %`;
}

interface Props {
  unit: string;
  sensors: SensorView[];
  canSimulate: boolean;
  onReadings: (sensorId: string, values: number[]) => void;
}

export function UnitPanel({ unit, sensors, canSimulate, onReadings }: Props) {
  return (
    <section aria-label={`Apartment ${unit}`} className="unit">
      <h2>Apartment {unit}</h2>
      {sensors.map((sensor) => {
        const last = sensor.readings.at(-1);
        const { label, bad, good } = SIMULATIONS[sensor.kind];
        return (
          <article key={sensor.id}>
            <div className="sensor">
              <h3>{NAME[sensor.kind]}</h3>
              <p>{sensor.room}{sensor.offline && ' · offline'}</p>
            </div>
            <Sparkline values={sensor.readings.map((r) => r.value)} />
            <output>{last ? format(sensor.kind, last.value) : 'No data'}</output>
            {canSimulate && (
              <div className="simulate">
                <button onClick={() => onReadings(sensor.id, bad)}>{label}</button>
                <button onClick={() => onReadings(sensor.id, good)}>Back to normal</button>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}

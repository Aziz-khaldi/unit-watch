import type { Repository } from './monitor.ts';
import type { Sensor, SensorKind } from './types.ts';

const KINDS: { kind: SensorKind; room: string }[] = [
  { kind: 'leak', room: 'Kitchen' },
  { kind: 'temperature', room: 'Living room' },
  { kind: 'humidity', room: 'Bathroom' },
];

/** A sample building: four floors, three apartments per floor, three sensors each. */
export const SENSORS: Sensor[] = [4, 3, 2, 1].flatMap((floor) =>
  [1, 2, 3].flatMap((door) =>
    KINDS.map(({ kind, room }) => ({
      id: `${floor}0${door}-${kind}`, unit: `${floor}0${door}`, floor, room, kind,
    })),
  ),
);

/** Adds two hours of calm sample readings, so the charts are not empty. */
export function seedReadings(repo: Repository, now: number): void {
  SENSORS.forEach((sensor, s) => {
    for (let i = 23; i >= 0; i--) {
      const wave = Math.sin((i + s * 5) / 3.5);
      const value =
        sensor.kind === 'leak' ? 0
        : sensor.kind === 'temperature' ? 20.5 + wave * 0.9
        : 52 + wave * 6;
      repo.addReading({ sensorId: sensor.id, value: Math.round(value * 10) / 10, at: now - i * 300_000 });
    }
  });
}

import type { Reading, SensorKind, Severity } from './types.ts';

export interface Problem {
  title: string;
  severity: Severity;
}

export const LIMITS = {
  frostRiskC: 5,
  coldRoomC: 14,
  highHumidity: 70,
  humidReadingsInARow: 3,
  offlineAfterMs: 15 * 60_000,
} as const;

/** Decides whether a sensor's recent readings (oldest first) describe a problem. */
export function findProblem(kind: SensorKind, readings: Reading[]): Problem | null {
  const latest = readings.at(-1);
  if (!latest) return null;

  switch (kind) {
    case 'leak':
      return latest.value >= 1 ? { title: 'Water leak detected', severity: 'urgent' } : null;

    case 'temperature':
      if (latest.value < LIMITS.frostRiskC) {
        return { title: 'Frost risk: pipes may freeze', severity: 'urgent' };
      }
      return latest.value < LIMITS.coldRoomC
        ? { title: 'Heating may have failed', severity: 'normal' }
        : null;

    case 'humidity': {
      // A shower also raises humidity, so one high reading is not enough.
      const recent = readings.slice(-LIMITS.humidReadingsInARow);
      const staysHigh =
        recent.length === LIMITS.humidReadingsInARow &&
        recent.every((r) => r.value > LIMITS.highHumidity);
      return staysHigh ? { title: 'Mould risk: humidity stays high', severity: 'normal' } : null;
    }
  }
}

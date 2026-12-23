import type { Overview } from '../shared/types.ts';

interface Props {
  data: Overview;
  selected: string;
  onSelect: (unit: string) => void;
}

type State = 'ok' | 'normal' | 'urgent' | 'offline';
const LABEL: Record<State, string> = { ok: 'OK', normal: 'Check', urgent: 'Urgent', offline: 'Offline' };

export function unitState(data: Overview, unit: string): State {
  const active = data.tickets.filter((t) => t.unit === unit && t.status !== 'done');
  if (active.some((t) => t.severity === 'urgent')) return 'urgent';
  if (active.length > 0) return 'normal';
  return data.sensors.some((s) => s.unit === unit && s.offline) ? 'offline' : 'ok';
}

export function Building({ data, selected, onSelect }: Props) {
  const units = [...new Set(data.sensors.map((s) => s.unit))];
  return (
    <section aria-label="Building" className="building">
      <div className="roof" aria-hidden="true" />
      <div className="facade">
        {units.map((unit) => {
          const state = unitState(data, unit);
          return (
            <button key={unit} className={`window ${state}`} aria-pressed={unit === selected} onClick={() => onSelect(unit)}>
              <strong>{unit}</strong>
              <span>{LABEL[state]}</span>
            </button>
          );
        })}
      </div>
      <div className="ground" aria-hidden="true"><i /></div>
    </section>
  );
}

import type { Ticket, TicketStatus } from '../shared/types.ts';

interface Props {
  tickets: Ticket[];
  onSelectUnit: (unit: string) => void;
  onStatus: (id: number, status: TicketStatus) => void;
}

const time = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const rank = (t: Ticket) => (t.status === 'done' ? 2 : t.severity === 'urgent' ? 0 : 1);

export function Tickets({ tickets, onSelectUnit, onStatus }: Props) {
  const sorted = [...tickets].sort((a, b) => rank(a) - rank(b) || b.id - a.id);
  const active = tickets.filter((t) => t.status !== 'done').length;
  return (
    <section aria-label="Repair tickets" className="tickets">
      <h2>Repair tickets <small>{active} active</small></h2>
      {sorted.length === 0 && (
        <p className="empty">No repairs needed. Pick an apartment and simulate a problem to see a ticket open.</p>
      )}
      <ul aria-live="polite">
        {sorted.map((t) => (
          <li key={t.id} className={t.status === 'done' ? 'done' : t.severity}>
            <div>
              <h3>{t.title}</h3>
              <p>
                <button className="link" onClick={() => onSelectUnit(t.unit)}>Apartment {t.unit}</button>
                {' · '}{time.format(t.createdAt)}
                {t.status === 'in_progress' && ' · In progress'}
                {t.status === 'done' && ' · Done'}
              </p>
            </div>
            {t.status === 'open' && <button onClick={() => onStatus(t.id, 'in_progress')}>Start repair</button>}
            {t.status === 'in_progress' && <button onClick={() => onStatus(t.id, 'done')}>Mark done</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

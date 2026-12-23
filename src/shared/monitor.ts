import { findProblem, LIMITS } from './rules.ts';
import type { Overview, Reading, Sensor, Ticket, TicketStatus } from './types.ts';

/** Storage used by the monitor. SQLite on the server, memory in the demo and tests. */
export interface Repository {
  sensors(): Sensor[];
  sensor(id: string): Sensor | undefined;
  addReading(reading: Reading): void;
  /** Oldest first. */
  recentReadings(sensorId: string, limit: number): Reading[];
  tickets(): Ticket[];
  ticket(id: number): Ticket | undefined;
  activeTicket(sensorId: string): Ticket | undefined;
  createTicket(ticket: Omit<Ticket, 'id'>): Ticket;
  updateTicket(ticket: Ticket): void;
}

export class NotFoundError extends Error {}
export class ConflictError extends Error {}

const HISTORY = 24;

export class Monitor {
  constructor(
    private readonly repo: Repository,
    private readonly now: () => number = Date.now,
  ) {}

  /** Stores a reading and returns the ticket it opened or escalated, if any. */
  record(sensorId: string, value: number): Ticket | null {
    const sensor = this.repo.sensor(sensorId);
    if (!sensor) throw new NotFoundError(`Unknown sensor: ${sensorId}`);

    const at = this.now();
    this.repo.addReading({ sensorId, value, at });

    const problem = findProblem(sensor.kind, this.repo.recentReadings(sensorId, HISTORY));
    if (!problem) return null;

    // One active ticket per sensor: a leak reporting every minute is still one repair.
    const active = this.repo.activeTicket(sensorId);
    if (!active) {
      return this.repo.createTicket({
        ...problem, sensorId, unit: sensor.unit, status: 'open', createdAt: at, updatedAt: at,
      });
    }
    if (active.severity === 'normal' && problem.severity === 'urgent') {
      const escalated: Ticket = { ...active, ...problem, updatedAt: at };
      this.repo.updateTicket(escalated);
      return escalated;
    }
    return null;
  }

  setStatus(ticketId: number, status: TicketStatus): Ticket {
    const ticket = this.repo.ticket(ticketId);
    if (!ticket) throw new NotFoundError(`Unknown ticket: ${ticketId}`);
    // Done is final: a problem that comes back opens a new ticket.
    if (ticket.status === 'done') throw new ConflictError(`Ticket ${ticketId} is already done`);
    const updated: Ticket = { ...ticket, status, updatedAt: this.now() };
    this.repo.updateTicket(updated);
    return updated;
  }

  overview(canSimulate: boolean): Overview {
    const now = this.now();
    const sensors = this.repo.sensors().map((sensor) => {
      const readings = this.repo.recentReadings(sensor.id, HISTORY);
      const last = readings.at(-1);
      return { ...sensor, readings, offline: !last || now - last.at > LIMITS.offlineAfterMs };
    });
    return { sensors, tickets: this.repo.tickets(), canSimulate };
  }
}

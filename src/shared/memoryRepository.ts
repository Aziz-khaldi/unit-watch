import type { Repository } from './monitor.ts';
import type { Reading, Sensor, Ticket } from './types.ts';

export class MemoryRepository implements Repository {
  private readonly readings: Reading[] = [];
  private readonly ticketList: Ticket[] = [];

  constructor(private readonly sensorList: Sensor[]) {}

  sensors = () => this.sensorList;
  sensor = (id: string) => this.sensorList.find((s) => s.id === id);
  addReading = (reading: Reading) => void this.readings.push(reading);
  recentReadings = (sensorId: string, limit: number) =>
    this.readings.filter((r) => r.sensorId === sensorId).slice(-limit);
  tickets = () => [...this.ticketList].reverse();
  ticket = (id: number) => this.ticketList.find((t) => t.id === id);
  activeTicket = (sensorId: string) =>
    this.ticketList.find((t) => t.sensorId === sensorId && t.status !== 'done');

  createTicket(data: Omit<Ticket, 'id'>): Ticket {
    const ticket = { ...data, id: this.ticketList.length + 1 };
    this.ticketList.push(ticket);
    return ticket;
  }

  updateTicket(ticket: Ticket): void {
    const index = this.ticketList.findIndex((t) => t.id === ticket.id);
    if (index >= 0) this.ticketList[index] = ticket;
  }
}

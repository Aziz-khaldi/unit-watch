import { DatabaseSync } from 'node:sqlite';
import type { Repository } from '../shared/monitor.ts';
import type { Reading, Sensor, Ticket } from '../shared/types.ts';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sensors (
    id TEXT PRIMARY KEY, unit TEXT NOT NULL, floor INTEGER NOT NULL,
    room TEXT NOT NULL, kind TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS readings (
    id INTEGER PRIMARY KEY, sensorId TEXT NOT NULL REFERENCES sensors(id),
    value REAL NOT NULL, at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS readings_by_sensor ON readings (sensorId, id DESC);
  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY, sensorId TEXT NOT NULL REFERENCES sensors(id),
    unit TEXT NOT NULL, title TEXT NOT NULL, severity TEXT NOT NULL,
    status TEXT NOT NULL, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
  );
  -- The database itself guarantees one active ticket per sensor.
  CREATE UNIQUE INDEX IF NOT EXISTS one_active_ticket ON tickets (sensorId) WHERE status <> 'done';
`;

// node:sqlite returns rows without a prototype; copying gives plain objects.
const plain = <T>(row: unknown): T => ({ ...(row as object) }) as T;

export class SqliteRepository implements Repository {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(SCHEMA);
  }

  addSensors(sensors: Sensor[]): void {
    const insert = this.db.prepare('INSERT OR IGNORE INTO sensors (id, unit, floor, room, kind) VALUES (?, ?, ?, ?, ?)');
    for (const s of sensors) insert.run(s.id, s.unit, s.floor, s.room, s.kind);
  }

  sensors(): Sensor[] {
    return this.db.prepare('SELECT * FROM sensors ORDER BY floor DESC, unit, rowid').all().map((r) => plain<Sensor>(r));
  }

  sensor(id: string): Sensor | undefined {
    const row = this.db.prepare('SELECT * FROM sensors WHERE id = ?').get(id);
    return row && plain<Sensor>(row);
  }

  addReading({ sensorId, value, at }: Reading): void {
    this.db.prepare('INSERT INTO readings (sensorId, value, at) VALUES (?, ?, ?)').run(sensorId, value, at);
  }

  recentReadings(sensorId: string, limit: number): Reading[] {
    return this.db
      .prepare('SELECT sensorId, value, at FROM readings WHERE sensorId = ? ORDER BY id DESC LIMIT ?')
      .all(sensorId, limit).map((r) => plain<Reading>(r)).reverse();
  }

  tickets(): Ticket[] {
    return this.db.prepare('SELECT * FROM tickets ORDER BY id DESC LIMIT 100').all().map((r) => plain<Ticket>(r));
  }

  ticket(id: number): Ticket | undefined {
    const row = this.db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    return row && plain<Ticket>(row);
  }

  activeTicket(sensorId: string): Ticket | undefined {
    const row = this.db.prepare("SELECT * FROM tickets WHERE sensorId = ? AND status <> 'done'").get(sensorId);
    return row && plain<Ticket>(row);
  }

  createTicket(t: Omit<Ticket, 'id'>): Ticket {
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO tickets (sensorId, unit, title, severity, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(t.sensorId, t.unit, t.title, t.severity, t.status, t.createdAt, t.updatedAt);
    return { ...t, id: Number(lastInsertRowid) };
  }

  updateTicket(t: Ticket): void {
    this.db.prepare('UPDATE tickets SET title = ?, severity = ?, status = ?, updatedAt = ? WHERE id = ?')
      .run(t.title, t.severity, t.status, t.updatedAt, t.id);
  }
}

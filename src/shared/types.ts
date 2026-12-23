export type SensorKind = 'leak' | 'temperature' | 'humidity';
export type Severity = 'normal' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'done';

export interface Sensor {
  id: string;
  unit: string;
  floor: number;
  room: string;
  kind: SensorKind;
}

export interface Reading {
  sensorId: string;
  value: number;
  /** Unix time in milliseconds. */
  at: number;
}

export interface Ticket {
  id: number;
  sensorId: string;
  unit: string;
  title: string;
  severity: Severity;
  status: TicketStatus;
  createdAt: number;
  updatedAt: number;
}

export interface SensorView extends Sensor {
  /** Oldest first. */
  readings: Reading[];
  offline: boolean;
}

export interface Overview {
  sensors: SensorView[];
  tickets: Ticket[];
  /** False when the server requires a device key, so the browser cannot post readings. */
  canSimulate: boolean;
}

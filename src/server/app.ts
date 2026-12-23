import { timingSafeEqual } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { ConflictError, NotFoundError, type Monitor } from '../shared/monitor.ts';

const readingBody = z.object({ sensorId: z.string().min(1), value: z.number().finite() });
const statusBody = z.object({ status: z.enum(['in_progress', 'done']) });
const ticketId = z.coerce.number().int().positive();

function sameKey(given: string | undefined, expected: string): boolean {
  const a = Buffer.from(given ?? '');
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createApp(monitor: Monitor, options: { deviceKey?: string; staticDir?: string } = {}) {
  const { deviceKey, staticDir } = options;
  const app = express();
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/overview', (_req, res) => {
    res.json(monitor.overview(!deviceKey));
  });

  app.post('/api/readings', (req, res) => {
    if (deviceKey && !sameKey(req.get('x-device-key'), deviceKey)) {
      res.status(401).json({ error: 'Invalid device key' });
      return;
    }
    const { sensorId, value } = readingBody.parse(req.body);
    res.status(201).json({ ticket: monitor.record(sensorId, value) });
  });

  app.patch('/api/tickets/:id', (req, res) => {
    const { status } = statusBody.parse(req.body);
    res.json(monitor.setStatus(ticketId.parse(req.params.id), status));
  });

  if (staticDir) app.use(express.static(staticDir));

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid request', details: error.issues.map((i) => i.message) });
    } else if (error instanceof NotFoundError) {
      res.status(404).json({ error: error.message });
    } else if (error instanceof ConflictError) {
      res.status(409).json({ error: error.message });
    } else if (error instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON' });
    } else {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return app;
}

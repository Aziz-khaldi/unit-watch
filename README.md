# Unit Watch

Unit Watch turns apartment sensor readings into repair tickets, so a property manager hears about a leak or a heating failure before the tenant calls.

![The building view, one apartment's sensors and the repair tickets](docs/screenshot.png)

## What it does

- Shows every apartment in the building and colours the ones that need attention.
- Opens a repair ticket when readings point to a problem.
- Keeps one active ticket per sensor, even if the sensor reports the same leak every minute.
- Raises a ticket to urgent when things get worse, for example when a cold room gets close to freezing.
- Marks a sensor as offline after 15 minutes without a reading.

| Sensor | Opens a ticket when | Priority |
|---|---|---|
| Water | the sensor is wet | Urgent |
| Temperature | below 14 °C | Normal |
| Temperature | below 5 °C | Urgent |
| Humidity | above 70 % for three readings in a row | Normal |

The building and its readings are sample data. The limits are my starting assumptions, not an industry standard.

## Run it

You need Node.js 22.13 or later.

```bash
npm install
npm run dev
```

Open http://localhost:5173, pick an apartment and press **Simulate a leak**.

To run it as one production server on http://localhost:3001:

```bash
npm run build
npm start
```

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run simulate` | Sends each sensor's last value every minute |
| `npm run build:demo` | Builds a version that runs in the browser without a server |

## Send a reading from a device

```bash
curl -X POST http://localhost:3001/api/readings \
  -H "Content-Type: application/json" \
  -H "X-Device-Key: $DEVICE_KEY" \
  -d '{"sensorId":"302-leak","value":1}'
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | Server port |
| `DATABASE_PATH` | `unit-watch.db` | SQLite file |
| `DEVICE_KEY` | not set | When set, readings need this key and the simulation buttons are hidden |

## How it works

The stack is TypeScript, React, Node.js with Express, and SQLite.

- `src/shared` holds the rules and the `Monitor` class. They know nothing about HTTP or the database.
- `src/server` adds the API and SQLite storage.
- `src/client` is the React interface. In the demo build it runs the same `Monitor` in the browser.

Two decisions worth knowing:

- **The database also enforces one active ticket per sensor**, through a partial unique index. A bug in the code cannot create duplicates.
- **The page asks for updates every three seconds.** That is simpler than WebSockets and enough for one building.

## Limits

- There is no login. Anyone who can open the page can change tickets, so don't put real data in it.
- It handles one building.
- Old readings are never deleted.

## How it was built

I built this project with Claude Code.

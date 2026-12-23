# Unit Watch

Sensor readings in, repair tickets out. TypeScript, React, Express, SQLite (`node:sqlite`).

- Rules live in `src/shared/rules.ts`, ticket behaviour in `src/shared/monitor.ts`. Keep both free of HTTP, database and browser code: the demo build runs them in the browser.
- `Repository` has two implementations (`sqliteRepository.ts`, `memoryRepository.ts`). Change both together; `tests/monitor.test.ts` runs every case against each.
- Validate all API input with zod in `src/server/app.ts`.
- Before finishing a change, run `npm run typecheck && npm test && npm run build:demo`.
- Explain each change in simple terms. The owner must be able to explain this code in an interview.

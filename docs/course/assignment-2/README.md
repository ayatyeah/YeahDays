# YeahGrind Assignment 2 implementation evidence

The project topic is Development of an Intelligent Social Learning Platform with a Personalized Learning Pathway. The Week 4 increment exposes server-calculated durations for the personalized daily plan; the browser uses those values for the step and budget display.

- [Frozen evaluation protocol](protocol.md)
- [Actual test evidence](results.md)
- [Course backlog and YouTrack mapping](backlog.md)
- [Architecture decisions](decisions.md)
- [AI use and key prompts](ai-use.md)
- [Existing YouTrack board](https://yeahgrind.youtrack.cloud/agiles/204-1)

## Reproduction

Use a supported Node version from package.json and PostgreSQL. This walkthrough assumes a local PostgreSQL role matching the OS user and permission to create a disposable database. Adapt the localhost credentials and port to the test instance. Never point these commands at the deployed database.

```bash
npm ci
npm test -- src/lib/path/assignment2.test.ts src/lib/path/pathway.test.ts src/lib/path/validate.test.ts --disableConsoleIntercept
npm run typecheck
```

Open a shell in the checkout and set up the local database and fake provider.

```bash
createdb yeahdays_assignment2_dev
export DATABASE_URL="postgresql://$(id -un)@localhost/yeahdays_assignment2_dev?host=/var/run/postgresql"
export AUTH_URL=http://localhost:3124
export AUTH_SECRET=assignment-2-local-test-secret-only
export AUTH_TRUST_HOST=true
export PATH_AI_FAKE=1
npx prisma migrate deploy
PATH_DB_TEST=1 npm test -- src/lib/path/service.db.test.ts
npx playwright install chromium
npm run dev -- --port 3124
```

Run the course scenario in a second shell from the same checkout.

```bash
E2E_DB=yeahdays_assignment2_dev E2E_ENGINE=chromium E2E_BASE=http://localhost:3124 \
  node e2e/run.mjs 'Assignment 2 pathway'
```

Use `E2E_BROWSER_PATH` with a compatible locally installed browser binary if the Playwright browser download is unavailable. The runner creates and cleans up a synthetic account. The screenshot goes to `e2e/.out/assignment2-pathway.png`. The fixture clock for the PoC is fixed. The browser scenario checks that two budgets persist on the local server's current Almaty day.

## Code entry points

- `src/lib/path/assignment2.test.ts` runs the frozen adaptive-versus-fixed comparison.
- `src/lib/path/pathway.ts` shares the effective duration between plan fitting and the response contract.
- `src/lib/path/service.ts` computes the per-step duration and used and remaining time.
- `src/components/path/GoalPage.tsx` renders the returned plan fields.
- `e2e/specs/46-assignment2-pathway.mjs` exercises the actual UI, API and disposable PostgreSQL through the first unit.

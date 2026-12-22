# Observed results

Run date: 22 December 2026, Asia/Almaty. Source baseline: 02e680e. The frozen protocol was committed as 899b9fb before testing. Validation ran locally using Node 24.19.0, Vitest 4.1.12, Next.js 16.4.5 and a disposable PostgreSQL 18.6 database. The browser check used locally installed Chromium headless with a 390px mobile emulation and fake content generation.

## PoC matrix

```json
{"cases":24,"feasible":20,"safeAdaptive":24,"safeFixed":4,"coveredAdaptive":20,"coveredFixed":12,"emptyControls":4}
```

All 24 adaptive plans matched the allowed skill sets. No step had a missing reason, exceeded the minute budget or repeated a unit ID. The four due-review runs put review first. The four all-current runs returned an empty plan. For the fixed syllabus prefix, only 4 plans contained exclusively eligible steps and 12 of the 20 feasible profiles started with an eligible step. No ranking parameters were tuned against the fixture.

```text
Test Files  3 passed (3)
     Tests  29 passed (29)
```

## Initial implementation

```text
✓ Assignment 2 pathway check-in and budget  (12 проверок, 21731 мс)
1/1 сценариев, 12 проверок, 22 с
```

The browser initialized a synthetic learner through the Auth.js credentials endpoint, created a goal through the real UI and saved 5-minute and 15-minute check-ins. The response minutes reconciled with the rendered plan after reload and the learner opened the recommended unit. The [captured mobile screen](check-in.png) shows one 3-minute step and 12 free minutes on a 15-minute check-in. The existing PostgreSQL service suite also passed its single test covering a seeded quiz, replay, access boundary, sharing and mock video. TypeScript and targeted ESLint passed.

The first browser setup hit a missing browser binary, and the generic login-screen shortcut hit a CSRF initialization race in the development environment. The passing run used an installed Chromium binary and the normal Auth.js CSRF and credentials endpoints through the browser context. No authentication code was changed. The course browser scenario covers the pathway flow. The login screen and quiz completion UI remain separate acceptance scenarios.

## Decision and limits

Keep the server-side deterministic planner and use the curated Week 5 fixture. The Week 4 evidence checks correctness and persistence for a small synthetic SQL graph. Production latency, broad graph validity, learning outcomes and provider reliability have separate validation gates.

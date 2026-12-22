# Week 4 proof of concept protocol

Question (R1, FR-02, FR-03): does the existing deterministic planner preserve prerequisites, the effective minute cap, repeatability and an explanation while choosing a useful next step?

Freeze six synthetic SQL learner states (cold start, partial mastery, exactly at the pass threshold, due review, review still in the future, all skills current). Cross each with 5, 10, 15 and 30 minutes at the fixed Almaty day 2026-12-22. Give the due-review profile energy 1, all others energy 3. Use a fixed six-unit branching graph. No personal data or model calls. Design fixtures manually and keep the expected legal IDs separate from the ranking implementation.

The comparison is a fixed syllabus prefix in position order, with the same minute cap and review cost for due items. It uses no mastery gating, reason, or review priority. Report both policies' eligible-plan rate and how often a safe next step is returned when an eligible item fits. Record the exact case count and results. The fixed sequence is a reference implementation for this experiment, supplied in addition to Assignment 1's 18 December HTTPS deployment baseline.

Pass gate: 24/24 deterministic plans, zero locked or mastered-not-due units, zero duplicate IDs and budget overflows, a reason on every selected item, and a next step on every feasible case. Inspect the empty control and low-energy review-first case individually. Review cost is min(nominal minutes, 3). Report the fixed baseline outcome descriptively. Do not tune ranking weights on this suite.

Thin slice: actual learner goal page -> authenticated Check-in POST -> existing PostgreSQL check-in -> planner -> duration and unused minutes in the rendered plan. Verify 5 and 15 minutes and persistence after reload with a seeded fake AI goal on a disposable local DB. Capture a Playwright result and mobile screenshot. Browser checks do not measure the Assignment 1 latency target. Production performance and educational effects are outside this run.

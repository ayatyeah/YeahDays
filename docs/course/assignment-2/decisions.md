# Course architecture decisions

## ADR 01  Deterministic planning over a validated skill graph

**Status:** Selected for the Week 5 demonstration. **Trace:** FR-01–03, QR-03, B01–03, T01–03, R1.
An eligible recommendation must respond to mastery, fit a time budget and expose a reason. A fixed syllabus is cheap and repeatable but ignores learner state. A live AI ranking request offers flexibility with added provider latency, costs and variation. Deterministic scoring uses reviewed material, prerequisite checks and the stored learner state. It produces a reproducible recommendation and supports an offline provider test. It requires fixture and content maintenance. Use a curated map if provider generation fails. If ranking invariants fail, preserve the API and use a prerequisite-safe curated order pending repair.

## ADR 02  Server-owned budget and assessment payloads

**Status:** Time contract implemented in Week 4. Assessment DTO coverage is tracked for Week 5–6. **Trace:** FR-03–04, QR-02, B03–04, T03/T05.
Client-only calculation is easy to prototype but cannot enforce grading confidentiality. Retaining the same budget formula in server and browser can create two different outcomes when review rules change. The planner exposes the computed duration and total. The assessment service controls what can leave the server before and after an answer. The trade-off is a slightly larger response and a need to check version compatibility. This increment adds fields to the goal view and uses the existing schema.

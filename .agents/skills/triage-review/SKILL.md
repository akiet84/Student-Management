---
name: triage-review
description: "Triage code-review findings into Red (fix now), Yellow (quick win), and Green (skip) before editing code. Use after /code-review, when deciding which review comments to fix, or to stop nitpick loops."
---

Classify every finding from a code-review report by real engineering impact so you fix what matters and skip noise.

Judge each finding by **runtime, data, security, and contract impact** — never blindly by the reviewer's `hard-violation` vs `judgement call` label (a `hard-violation` can be low-impact test style, while an unlabelled Spec bug can cause HTTP 500s).

## Process

### 1. Gather all findings
Collect every finding from the review report (both `Standards` and `Spec` axes, or the pasted list). Every finding must appear in the final triage; drop none silently.

### 2. Verify before classifying
For any finding whose impact or validity is unclear, read the cited file hunk and the cited spec/ADR line. Confirm whether the issue is real, whether a technical constraint justifies the code (false positive), and how cheaply it can be fixed.

### 3. Classify into three tiers

- **Red (Fix now)** — real defect affecting correctness, stability, security, or contracts:
  - Broken startup or runtime crash (e.g., fails out-of-the-box without undocumented flags/profiles).
  - Unexpected HTTP `500` on valid or malformed client inputs, or wrong HTTP status for error paths.
  - Wrong business logic, concurrency/locking flaw, or data corruption risk.
  - Auth/RBAC bypass, privilege leak, or exposed credentials/secrets.
  - Missing or mismatched DB constraint/index, broken API contract, or violated domain ADR.
  - Unimplemented ticket requirement, or a false-positive test that passes without verifying the behavior.

- **Yellow (Quick win, under 5 minutes)** — safe to run today, worth fixing to keep upcoming tickets clean:
  - Clear convention leak that compounds across tickets (e.g., wrong UI vs code language, wrong `GLOSSARY.md` term).
  - Obvious duplicated logic that upcoming tickets will copy.
  - Scope creep carrying production risk (e.g., demo credentials rendered outside dev mode).

- **Green (Skip)** — low-value churn or false positive:
  - False positive or overly literal rule reading where technical constraints require the current approach (e.g., DB init script creating a test database that Flyway cannot create).
  - Test-style nitpicks on secondary helpers when public-seam integration tests already cover the behavior.
  - Speculative abstractions or minor Fowler smells on small, readable files.

### 4. Output the triage and stop rule
Present three sections: `## Red (Fix now)`, `## Yellow (Quick win)`, and `## Green (Skip)`.

For every finding, include:
- The finding title + `file:line` (if given).
- A one-line impact rationale.
- For **Red** and **Yellow**: the minimal concrete fix. For **Green**: why skipping is safe.

End with:
1. A one-line count (`Red: N | Yellow: N | Green: N`).
2. The recommended next step: fix **Red** (plus any **Yellow** the user picks), run full tests/build, commit, and move to the next ticket — **one review pass per ticket** to avoid nitpick loops.

Stop after presenting the triage and wait for the user to confirm which items to fix, unless the user explicitly asked to apply Red fixes immediately.

**CLOSING-28 一审 r2: PASS**

Report written to `artifacts/closing-28/first-review-r2.md`.

- **F-01 closed**: `startup-discovery.js:314` passes `autoBind: !result.retry`; retry rounds only queue candidates, then defer via `:320`. Test `1098-artist-links.test.mjs:202` asserts round 1 binds only `Y/710` (candidate `610`), round 2 detects the `610/611` conflict and still does not bind P. Red log 9/11 → green 11/11; my targeted run 12/12.
- **F-02 closed**: `binding.js:178` adds the single `queueCandidate` write entry; conflict candidates now retain `homepage_link` / `cross_link`. Test `:234` asserts exact evidence; UI path (`candidateView` → `BindingCandidateDialog.vue:10-12`) renders it.
- **Gates**: full `node --test --test-concurrency=1` = `2777 tests / 2776 pass / 0 fail / 1 skipped`, `EXIT=0`; `CODE_COUNT=0`; four validators PASS; package `PASS_PACKAGE_CHECKS_ONLY`; snapshot `seq=274/1 missing=0 state=28`.
- **Observation O-03**: with two independent work backlinks agreeing on `611`, P is bound in `reconcile` before the artist-link stage, so a conflicting `artist.json` record (`610`) is never compared. This is outside the F-01 retry trigger and not introduced by this diff; flagged for separate triage, not blocking r2.
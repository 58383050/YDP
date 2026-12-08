F-01 and F-11 are fixed and verified; the report is written.

**Changes**
- F-01: `src/server/platform/adapters/yandere.js:105-114` — a catalog page with any unparseable entry (`null`/non-object/no positive integer id) now fails as `read_failed` instead of ending traversal on a short raw array.
- F-11: `src/server/platform/adapters/yandere.js:75,98,114,125` — each page’s `tags` table is stored with that page’s works; later pages no longer overwrite earlier works’ classifications (K inherits the fix; D/P unaffected).
- New regressions: `tests/integration/crawl/135-y-resume-boundary.test.mjs:168` and `tests/integration/crawl/609-page-tag-types.test.mjs:74,94`.

**Evidence**
- Red: 6 tests / 3 pass / 3 fail (`artifacts/closing-30/rem-r3-red.log`), failing exactly the three new cases.
- Green: 6/6 pass (`artifacts/closing-30/rem-r3-green.log`); reviewer-style probe shows `failed_retryable / unfinished / checked=null` for the broken page and correct per-page `work_meta` types (`artifacts/closing-30/probe-rem-r3.log`).
- Full serial suite: `2955 tests / 2954 pass / 0 fail / 1 skipped` (`artifacts/closing-30/rem-r3-full-tap.log`).
- `CODE_COUNT=0` (`CODE_FILES=1524`, `MAX=19926`); all four validators PASS; package check `PASS_PACKAGE_CHECKS_ONLY`.

Report: `artifacts/closing-30/rem-r3.md`, with the five-item statements at the end. Not committed to git, per the dispatch.
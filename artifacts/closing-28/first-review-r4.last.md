**CLOSING28_FIRST_R4: PASS** — report written to `artifacts/closing-28/first-review-r4.md`.

**C28-05 closed**
- The whole-HTML `href` regex is gone; `src/server/platform/artist-record-links.js:34-117` now reads one real start tag at a time, skips comments/CDATA/doctype/PI/end tags/bare `<`/raw-text elements, and only takes `href` from `tag.name === 'a'` (`:107-109`).
- Evidence filters preserved: absolute http(s) only, no credentials, malformed `%` rejected (`:66-76`).
- Red reproduced independently: the r2 regex implementation fails 7/11 pure-function tests; r3's integration log shows the three new cases auto-binding `P/610`. Green: 11/11 unit, 9/9 integration.
- Positive path intact: real anchors still produce candidates/bindings (C28-02, C28-07).

**Gates (my runs)**
- Targeted 22/22, identity 82/82, platform 41/41, full `2798 tests / 2797 pass / 0 fail / 1 pre-existing skip`, `EXIT=0`.
- `CODE_COUNT=0` (largest 19,926 B; changed module 4,407 B).
- `verify-batch-plan`, `verify-schedule`, `verify-batch-table B02`, `verify-readers` all PASS; package check `PASS_PACKAGE_CHECKS_ONLY` (`G 536`); contract snapshot identical to r3 (`modules=486 seq=274/1 missing=0 state=28`).
- No `extends`, no new `@state-holder`, no new exports.

**Non-blocking notes**
- W-01: `<!-->` / `--!>` comment terminators are not recognized, so a real anchor immediately after them is missed — conservative (cannot create a wrong binding); two-line follow-up if full HTML Standard alignment is wanted.
- W-02/W-03 carried over from r3 (transaction scope, missing in-repo cross-round merge test).
- O-01…O-05: `<noscript>` parsed as markup, double entity decode, malformed-percent policy, `startup-discovery.js` near 20 KB, and screenshot noise in `git status`.
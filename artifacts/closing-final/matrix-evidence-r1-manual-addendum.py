from pathlib import Path
import json
p=Path('artifacts/closing-final/matrix-evidence-r1-manual.json')
data=json.loads(p.read_text('utf8'))
r14 = {
 'disposition':'authority_behavior_mismatch',
 'authority':'artifacts/B12/rulings.md:311–313 (R-14); artifacts/closing-4/ui-align-review.md:42',
 'log':'matrix-evidence-r1-r14-probe.log',
 'finding':'Product path uses image P/Y/D, name Y/D/P, tag Y/D/P. Effective R-14 requires image Y/P/D, name Y/D/P, tag Y/P/D. src/server/platform/priority.js:14–29 consumes the same source for fixed subsequences.'
}
for rid in ['G-CAND-82','G-CAND-535','G-CAND-536']:
    data[rid] = r14.copy()
data['G-CAND-489'].update(log='matrix-evidence-r1-489-current.log', finding='The matrix points to an out-of-bounds line in the previous height rule. Current tests/unit/b03/468-popover-float-up.test.mjs:22 passed on this candidate, exit 0. Keep the original evidence-pointer gap.')
data['SUP-13'] = {
 'disposition':'anchor_followup',
 'finding':'Current browser test declares on line 82, not 77. It passed in the initial Playwright run; combine with the named Node five-snapshot result.',
 'log':'matrix-evidence-r1-playwright.json',
 'replay':'tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js:82'
}
data['REQ-D019-1'] = {
 'disposition':'anchor_followup',
 'finding':'The file-only 1066 reference has four actual passes at :11, :23, :42, :73. :11 and :23 directly cover threshold and same-size selection. :42 and :73 cover the fallback and byte/extension preservation where that obligation is included. Record the specific intended obligation and narrow the anchor.',
 'log':'matrix-evidence-r1-node.ndjson:1237–1240'
}
data['G-CAND-128'] = {
 'disposition':'alternate_behavior_evidence',
 'authority':'G_CURRENT_EFFECTIVE_CLEAN.json:785–786',
 'finding':'row-state.spec.js:116 expects shorter obsolete text. Candidate text matches the authority authorized safe feedback and existing RowStatus path. Current Node :95 and :181 test refusing unsafe targets and correct notification destination, but the browser did not reach assertions after its text check.',
 'log':'matrix-evidence-r1-playwright-run.log:66–92; matrix-evidence-r1-node.ndjson:102'
}
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

from pathlib import Path
import json
d = Path('artifacts/closing-final')
prefix = 'matrix-evidence-r1-'
rows = {r['id']:r for r in json.loads((d/(prefix+'rows.json')).read_text('utf8'))['rows']}
structural = json.loads((d/(prefix+'source-resolution.json')).read_text('utf8'))
web = 'src/web/artist-panel/'
health = 'src/server/account-health/'
corrections = {
  127: [(web+'ArtistRow.vue',153,158,'exception / scanning'),(web+'ArtistRow.vue',232,239,'transparent / exception / scanning styles'),(web+'ArtistPanel.vue',233,234,'theme-selected background variables'),('src/web/shell/tokens.json',37,42,'rowState')],
  129: [(web+'FastScroll.vue',57,59,'dark'),(web+'FastScroll.vue',77,87,'trackStyle'),(web+'FastScroll.vue',162,162,'track background'),(web+'FastScroll.vue',172,172,'thumb background'),(web+'FastScroll.vue',179,179,'hover background')],
  156: [(health+'probe-verdict.js',48,52,'classifyObservation rejects throttling'),(health+'probe-plan.js',76,79,'planAfterVerdict uncertain branch'),(health+'probe-runner.js',61,68,'recordTrusted404 only for still_not_recovered')],
  162: [(health+'probe-verdict.js',52,54,'classifyObservation cross-domain disposition'),('src/server/platform/profile.js',70,103,'parseHomepageUrl and same-account comparison')],
  164: [(health+'probe-verdict.js',109,112,'usableSession guard when the page requires login')],
  166: [(health+'human-actions.js',56,69,'applyProbeResult audit and version mismatch'),(health+'probe-runner.js',35,43,'appendVoidedAudit and immediate return'),(health+'scheduler.js',24,43,'runDue owns the dispatched request')],
  167: [(health+'faults.js',53,66,'appendVoidedAudit'),(health+'probe-runner.js',37,43,'audit-only write path')],
  170: [(health+'routes.js',126,143,'manual normal resolves the targeted shared issue'),(health+'repository.js',98,111,'resolved issue may reopen'),(health+'probe-runner.js',61,63,'recordTrusted404')],
  172: [(health+'human-actions.js',7,19,'decideAction disable branch'),(health+'human-actions.js',56,69,'applyProbeResult voids previous version'),(health+'probe-runner.js',37,43,'audit-only write path')],
  173: [(health+'probe-runner.js',58,60,'recoverByProbe and resolveIssue'),(health+'human-actions.js',88,91,'recoverByProbe')],
  174: [(health+'faults.js',24,38,'recordTrusted404'),(health+'repository.js',74,128,'putFaultState'),(health+'probe-runner.js',61,63,'trusted observation call site')],
  175: [(health+'human-actions.js',97,99,'autoCheckPaused'),(health+'probe-plan.js',95,97,'withinCooldown'),(health+'probe-runner.js',80,84,'runProbe checks pause before dispatch')],
  177: [(health+'probe-plan.js',95,97,'withinCooldown uses nowMs - normalSince'),(health+'probe-runner.js',80,84,'runProbe supplies request time')],
  179: [(health+'probe-runner.js',164,172,'archived check uses autoCheckPaused'),(health+'scheduler.js',19,28,'runDue skips accounts outside disabled state')],
  195: [(web+'ExceptionFilterBar.vue',8,8,'label rendering'),(web+'ExceptionFilterBar.vue',29,35,'label computed states'),(web+'ArtistPanel.vue',26,32,'error / loaded input bindings')],
  490: [(web+'panel-model.js',178,186,'popoverAfterToggle / popoverClosesOnDown'),(web+'ArtistPanel.vue',424,446,'toggleOther / onDocumentDown')],
  491: [(web+'panel-model.js',172,175,'popoverEntry matches current entries only'),(web+'ArtistPanel.vue',213,215,'passes visible entries to popoverEntry'),('src/web/shell/store.js',16,16,'single panelPopover value'),('src/web/shell/store.js',202,204,'setPanelPopover')],
  492: [(web+'panel-model.js',189,191,'anchorInsideBody'),(web+'ArtistPanel.vue',447,460,'reanchor uses measured trigger and scroller geometry')],
  522: [(web+'panel-model.js',172,175,'popoverEntry'),(web+'ArtistPanel.vue',258,265,'popoverRow watcher closes or reanchors')],
  528: [(web+'ArtistRow.vue',33,43,'focus / blur / touch bindings'),(web+'ArtistRow.vue',81,87,'artist-name-full rendering'),(web+'ArtistRow.vue',127,127,'LONG_PRESS_MS'),(web+'ArtistRow.vue',176,194,'showFullName and long-press handlers'),(web+'ArtistRow.vue',280,290,'artist-row__name-full styling')],
  534: [(web+'ArtistPanel.vue',476,483,'scrollToArtist / viewAdded'),(web+'PanelList.vue',16,19,'receipt / view-added / locator miss')]
}
entries = []
assert set(structural) == {f'G-CAND-{seq:03d}' for seq in corrections}
for seq, refs in corrections.items():
    rid = f'G-CAND-{seq:03d}'
    anchors = []
    for file, start, end, symbol in refs:
        lines = Path(file).read_text('utf8').splitlines()
        assert 1 <= start <= end <= len(lines)
        anchors.append(dict(path=file, start=start, end=end, symbol=symbol, first_line=lines[start-1].strip()))
    entries.append(dict(id=rid, matrix_anchor=rows[rid]['declared_implementation'], correction=anchors))
(d/(prefix+'source-corrections.json')).write_text(json.dumps(entries,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(f'rows={len(entries)} current_symbol_anchors={sum(len(x["correction"]) for x in entries)}')

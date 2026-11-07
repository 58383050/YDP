# readers.md —— TEST_ONLY 导出与键登记（tidy B3，方案 §5 / 预置单 §T5-1 口径）

登记来源：10 条 TEST_ONLY 导出 = `tidy-s2.json.testOnlyExports`（grep 实测）；47 条 TEST_ONLY 键 = `tools/verify-readers.mjs` 基线输出（`b3-verify-readers.log`）；1 条 hideButton 既有实例 = 现场 grep 复核。本文件**只登记、不改判定、不设白名单、不写配置绕过、不复制规则事实**；`ZERO_READER` 阻断、`TEST_ONLY` 登记不阻断（预置单 §T5-1）。

| 键/导出名 | 定义位置(path:line) | src 读点 | tests 读点 | 处置 |
|---|---|---|---|---|
| cumulativeCheckDays | src/server/account-health/probe-plan.js:24 | 0 | 2 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| planAfterCatchup | src/server/account-health/probe-plan.js:61 | 0 | 3 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| registerArtist | src/server/identity/binding.js:45 | 0 | 29 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| confirmArtist | src/server/identity/binding.js:55 | 0 | 4 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| autoAssociate | src/server/identity/binding.js:156 | 0 | 25 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| applyArtistNames | src/server/identity/names.js:22 | 0 | 21 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| renameArtist | src/server/identity/names.js:34 | 0 | 10 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| falsifyAlias | src/server/identity/names.js:68 | 0 | 7 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| restoreAlias | src/server/identity/names.js:78 | 0 | 5 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| buildRepairPlan | src/server/library/repair.js:22 | 0 | 3 | TEST_ONLY（不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证） |
| recordTrusted404.created | src/server/account-health/faults.js:36 | 0 | 8 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| recordTrusted404.created | src/server/account-health/faults.js:30 | 0 | 8 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| recordTrusted404.created | src/server/account-health/faults.js:25 | 0 | 8 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| decideAction.event | src/server/account-health/human-actions.js:34 | 0 | 3 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| decideAction.hideButton | src/server/account-health/human-actions.js:34 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| decideAction.event | src/server/account-health/human-actions.js:19 | 0 | 3 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| decideAction.hideButton | src/server/account-health/human-actions.js:19 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| initialPlan.anchorAt | src/server/account-health/probe-plan.js:39 | 0 | 12 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| initialPlan.lastVerdict | src/server/account-health/probe-plan.js:41 | 0 | 16 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| initialPlan.pending | src/server/account-health/probe-plan.js:43 | 0 | 19 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| planAfterCatchup.anchorAt | src/server/account-health/probe-plan.js:66 | 0 | 12 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| planAfterCatchup.lastVerdict | src/server/account-health/probe-plan.js:68 | 0 | 16 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| planAfterVerdict.anchorAt | src/server/account-health/probe-plan.js:95 | 0 | 12 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| planAfterVerdict.lastVerdict | src/server/account-health/probe-plan.js:97 | 0 | 16 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| planAfterVerdict.lastVerdict | src/server/account-health/probe-plan.js:89 | 0 | 16 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| planAfterVerdict.lastVerdict | src/server/account-health/probe-plan.js:86 | 0 | 16 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createProbeRunner.runProbe | src/server/account-health/probe-runner.js:125 | 0 | 26 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createProbeRunner.deliverResult | src/server/account-health/probe-runner.js:125 | 0 | 18 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createProbeRunner.checkArchivedAccounts | src/server/account-health/probe-runner.js:125 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createAccountHealthRepository.listActions | src/server/account-health/repository.js:148 | 0 | 9 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createAccountHealthRepository.countOpenFaults | src/server/account-health/repository.js:156 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createAccountHealthServices.runner | src/server/account-health/routes.js:13 | 0 | 45 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| listArtistPanel.counts | src/server/artist-panel/query.js:72 | 0 | 2 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| listArtistPanel.counts.total | src/server/artist-panel/query.js:72 | 0 | 2 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| listArtistPanel.pendingArchive | src/server/artist-panel/query.js:61 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createEventStream.subscriberCount | src/server/artist-panel/stream.js:28 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| autoAssociate.strength | src/server/identity/binding.js:163 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| autoAssociate.strength | src/server/identity/binding.js:160 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| autoAssociate.queued | src/server/identity/binding.js:160 | 0 | 3 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| autoAssociate.candidateId | src/server/identity/binding.js:160 | 0 | 10 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createIdentityRepository.countAccounts | src/server/identity/repository.js:41 | 0 | 18 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createIdentityRepository.listAllAccounts | src/server/identity/repository.js:156 | 0 | 7 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createIdentityRepository.getFetchScope | src/server/identity/repository.js:212 | 0 | 31 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createIdentityRepository.listSelection | src/server/identity/repository.js:231 | 0 | 3 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createIdentityRepository.listEvents | src/server/identity/repository.js:294 | 0 | 22 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| toFolderName.sourceName | src/server/library/naming.js:42 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| toFolderName.replacements | src/server/library/naming.js:42 | 0 | 5 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createRemoval.cleanupCount | src/server/library/removal.js:34 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createRenamer.renameArtistFolder | src/server/library/renamer.js:379 | 0 | 16 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createRenamer.retryPendingRename | src/server/library/renamer.js:380 | 0 | 4 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createRenamer.mergeArtistFolders | src/server/library/renamer.js:381 | 0 | 12 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createRenamer.pending | src/server/library/renamer.js:383 | 0 | 19 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| buildRepairPlan.count | src/server/library/repair.js:45 | 0 | 1 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| createLibraryRepository.listFiles | src/server/library/repository.js:90 | 0 | 35 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| httpGet.ok | src/server/platform/http-get.js:38 | 0 | 99 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| httpGet.ok | src/server/platform/http-get.js:28 | 0 | 99 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| httpGet.ok | src/server/platform/http-get.js:16 | 0 | 99 | TEST_ONLY（不删；仅 tests 读点，登记不阻断） |
| decideAction.hideButton（既有实例） | src/server/account-health/human-actions.js:19、:34 | 0 | 1 | TEST_ONLY（不删；现场 grep 复核读者 = human-actions.test.js:30 `assert.equal(d.hideButton, true)`；与上表工具报出的同键两行同指一事实，此处补读者证据） |

共 58 行 = 10 导出 + 47 键 + 1 既有实例（方案 §5 口径 10+47+1）。行序：先 10 导出（s2 顺序），后 47 键（工具输出顺序去重），末 hideButton 实例。

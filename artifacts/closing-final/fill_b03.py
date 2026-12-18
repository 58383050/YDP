# -*- coding: utf-8 -*-
"""CLOSING-FINAL：B03 剩余 45 行逐行复核回填。

口径：状态只回答「该行义务段现在是否已有可运行证据」。
证据 = 本轮实跑的 seq 命名用例（artifacts/closing-final/b03-evidence.log）
     + 生产链的真实调用面（文件:行）。
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FILL = os.path.join(ROOT, "artifacts", "B03", "fill.json")

RUN = "；本轮实跑通过（artifacts/closing-final/b03-evidence.log）"

# seq -> (loc, ev)
ROWS = {
    # ---- G-CAND 4 行：暗色段与任务目标已由后续批次闭合 ----
    "120": (
        "src/web/artist-panel/ArtistRow.vue:153-157（exception/scanning 派生：pendingArchive===true 或 tasks 含 ERROR_STATES；异常优先、扫描中排除异常、排队中不计扫描）＋:8-9 类名绑定＋:234-238 CSS；"
        "src/web/artist-panel/ArtistPanel.vue:219-234（暗色冷启动/运行时切换同一读取点 $vuetify.theme.dark，:233-234 绑 exceptionBackgroundDark/scanningBackgroundDark）；"
        "src/web/shell/tokens.json:34-39（rowState 明暗四键）；RowStatus.vue:7-20 在名称主行渲染",
        "tests/unit/b03/1005-row-state.test.mjs（含暗色键消费断言）" + RUN,
    ),
    "121": (
        "src/web/artist-panel/RowStatus.vue:7-20（v-for 全部真实状态主行直显，无 +N/第二行）＋:55-77 open（错误→entryActionOf('crawl-failure')，非错误→openTarget('task', id)，未注册返回 null 并如实提示）；"
        "src/web/shell/routes.js:43（TARGETS.task 已注册：#/dashboard/task/:id）＋:49-52 openTarget",
        "tests/unit/b03/1006-error-button-f13.test.mjs；tests/integration/b03/1006-error-entry-real-chain.test.mjs" + RUN,
    ),
    "122": (
        "src/web/artist-panel/FastScroll.vue:55-59（dark 取 $vuetify.theme.dark）＋:77-87（track/thumb 明暗键按 dark 取值）；"
        "src/web/shell/tokens.json fastScroll.thumb 明暗四键",
        "tests/unit/b03/1007-fast-scroll-dark.test.mjs" + RUN,
    ),
    "123": (
        "src/web/artist-panel/RowStatus.vue:55-77 open（非错误 state→openTarget('task', task.id)；未注册/排队无 id 返回 null，不假跳转）；"
        "src/web/shell/routes.js:43 TARGETS.task（B04 M4 已注册）",
        "tests/unit/b03/1008-task-target.test.mjs（4 例）" + RUN,
    ),
    # ---- identity / GM_F01 ----
    "539": (
        "src/server/identity/binding.js:213 autoAssociate（强证据落库、弱证据入候选）；生产链：identify.js:33（createIdentifyRoutes 经 src/server/http/routes.js:10 挂载）、startup-discovery.js:103（wiring/startup-identity.js 启动调用）",
        "tests/integration/identity/binding.test.js:65（2 例）" + RUN,
    ),
    "540": (
        "src/server/identity/binding.js:213 autoAssociate；强弱两路分流互斥（弱证据只入候选队列，不写绑定）；生产链同 539",
        "tests/integration/identity/binding.test.js:94" + RUN,
    ),
    "541": (
        "src/server/identity/binding.js:129/:150/:163 setSourceName（绑定唯一写路径把各平台显示名写入 artist_name）→ repository.js:114-117 ensureName；"
        "names.js:102 searchArtists ← artist-panel/query.js:104；标准名重算 names.js:12 resolveStandardName",
        "tests/integration/identity/names.test.js:15（各平台名全部作为别名保留且可检索）" + RUN,
    ),
    "542": (
        "src/server/identity/binding.js:281 unbindAccount ← identity/routes.js:76（DELETE /api/accounts/:id）；解除后 rebalanceArtist 重算，原始图片不动",
        "tests/integration/identity/binding.test.js:112" + RUN,
    ),
    "543": (
        "src/server/identity/binding.js:46 addFetchScope（writeBinding:84 ← identity/routes.js:45）；抓取侧消费：src/server/crawl/startup.js:15 decideFetchMode(firstFullDone)",
        "tests/integration/identity/binding.test.js:140；tests/integration/identity/repository.test.js:20；tests/unit/crawl/scope.test.js:23" + RUN,
    ),
    "544": (
        "src/server/identity/repository.js:252 setFirstFullDone（账号维度 first_full_done，互不覆盖）；抓取侧消费：src/server/crawl/startup.js:15 decideFetchMode",
        "tests/integration/identity/repository.test.js:33" + RUN,
    ),
    "545": (
        "src/server/identity/repository.js:209 addFetchScope＋binding.js:66 first_full_pending 事件；抓取侧消费：src/server/crawl/startup.js:15",
        "tests/integration/identity/repository.test.js:47" + RUN,
    ),
    "548": (
        "src/server/identity/binding.js:241 confirmCandidate ← identity/routes.js:38（POST /api/binding-candidates/:id/confirm）；弱证据只入候选，确认后写绑定并留痕",
        "tests/integration/identity/binding.test.js:159" + RUN,
    ),
    "550": (
        "src/server/identity/names.js:102 searchArtists ← artist-panel/query.js:104（当前名/曾用名/模糊三路，只读不写绑定）",
        "tests/integration/identity/names.test.js:49（4 例）" + RUN,
    ),
    "551": (
        "src/server/db/migrations/001_identity.sql:33 UNIQUE (artist_id, platform, account_uid)；repository.listAccounts 统一管理入口",
        "tests/integration/identity/repository.test.js:90" + RUN,
    ),
    "552": (
        "src/server/attribution/ownership.js:221-247（552 主来源判定唯一实现：同平台重复同图取 uploadedAt 较早者；跨平台 P>Y>D；其余关联保留）；"
        "优先级常量 :212-214；读回投影 :139-219；调用面 attribution/review.js 结论应用",
        "tests/integration/attribution/source-preference.test.js:27,66；tests/unit/attribution/ownership.test.js:16,27" + RUN,
    ),
    "553": (
        "src/server/identity/binding.js:84（新增同平台账号登记并触发该账号全部历史补扫）；抓取侧按账号范围：src/server/crawl/startup.js:15",
        "tests/integration/identity/repository.test.js:103" + RUN,
    ),
    "554": (
        "src/server/identity/binding.js:213 autoAssociate / repository 待识别保持；来源恢复未确认前不放开抓取（addFetchScope 只在确认绑定后触发，binding.js:46）",
        "tests/integration/identity/binding.test.js:193" + RUN,
    ),
    "555": (
        "src/server/identity/routes.js:52（POST /api/accounts 人工绑定）＋:36（POST /api/binding-candidates/:id/confirm）；恰两处人工绑定入口，无平行路径",
        "tests/integration/identity/routes.test.js:182 及其余 555 用例（6 例）" + RUN,
    ),
    "558": (
        "src/server/identity/repository.js:16 createIdentityRepository（账号待确认读模型）；UI：src/web/artist-panel/RowStatus.vue:7-20（名称主行显示，不落独立页面）；artist-panel/query.js:93 pendingArchive",
        "tests/integration/identity/repository.test.js:156" + RUN,
    ),
    "559": (
        "src/server/identity/repository.js（恢复后取消归档/回原画师/纳入抓取/不新建身份）；生产链：account-health/probe-runner.js recoverByProbe ← human-actions.js，经 account-health/routes.js 调用",
        "tests/integration/identity/repository.test.js:169" + RUN,
    ),
    "560": (
        "src/server/account-health/probe-plan.js:13 ARCHIVED_CHECK_INTERVAL_MS（内置低频常量）；probe-runner.js:156 checkArchivedAccounts ← account-health/routes.js:55/:72",
        "tests/integration/account-health/runner-core.test.js:159（2 例）" + RUN,
    ),
    "561": (
        "src/server/identity/binding.js:50 rebalanceArtist（恢复按有效账号数重算并重置账号级全量标记）；调用面：unbindAccount:286、绑定/恢复路径 :130/:151/:313/:328",
        "tests/integration/identity/repository.test.js:187" + RUN,
    ),
    "562": (
        "src/server/identity/names.js:12 resolveStandardName（YWiki 第一优先，缺失回退 Y>D>P）；生产链：src/server/wiring/artist-rename.js:147",
        "tests/unit/identity/names.test.js:13" + RUN,
    ),
    "563": (
        "src/server/identity/names.js:74 renameArtist（旧标准名转 former 并落改名审计）；repository.js:159 searchArtists 检索全部 kind、排除已证伪；生产改名路径：applyNameOrder/renamePlatformAccount 同走 setCurrentName",
        "tests/integration/identity/names.test.js:74" + RUN,
    ),
    "564": (
        "src/server/identity/names.js:132 hoverNames（formerNames＋platformNames，空值不入）；生产链：artist-panel/query.js:52 → ArtistRow.vue 悬停",
        "tests/integration/identity/names.test.js:87" + RUN,
    ),
    # ---- library / GM_F02 ----
    "565": (
        "src/server/library/renamer.js:22 createRenamer ← library/routes.js:21；renameArtistFolder:127 ← wiring/artist-rename.js:202、http/routes.js:112",
        "tests/integration/library/renamer-core.test.js:9（3 例）" + RUN,
    ),
    "566": (
        "src/server/library/naming.js:168 replaceArtistName ← rename-plan.js:32、package-link.js:48；旋转边车同步由 rename-plan 统一处理",
        "tests/unit/library/naming.test.js:31（2 例）" + RUN,
    ),
    "567": (
        "src/server/library/rename-plan.js:23/:50 filePlan ← renamer.js:296（安全重命名，允许覆盖人工名）；入口 renamer.js:22 createRenamer",
        "tests/integration/library/renamer-core.test.js:85" + RUN,
    ),
    "568": (
        "src/server/identity/binding.js:23 setArtistSelection ← identity/routes.js:33（POST /api/artists/:id/selection）；只写 artist_selection，不触碰抓取范围",
        "tests/integration/library/routes.test.js:13" + RUN,
    ),
    "575": (
        "src/server/library/scanner.js:21 createScanner ← library/routes.js:25；启动/手动刷新扫描，不注册监听",
        "tests/integration/library/scanner.test.js:88（2 例）" + RUN,
    ),
    "576": (
        "src/server/library/removal.js:10-16 cleanups（identityRepo.clearForArtist＋repo.deleteFilesForArtist/deleteFolder，不删本地原图）；缓存淘汰：cover/cache.js:140 purgeArtist ← cover/generator.js:280 ← cover/routes.js:65；preview/cache.js:35 evict",
        "tests/integration/library/removal.test.js:54；tests/integration/cover/741-cover-long-term-cache.test.js；743-purge-artist-only.test.js" + RUN,
    ),
    "579": (
        "src/server/library/backup-dir.js:5 deriveBackupDir ← path-config.js:66/:133/:183；备份记录读面 backup/list.js:34 listBackups ← backup/routes.js:19",
        "tests/integration/library/path-config.test.js:53；tests/integration/backup/53-daily-retention-config.test.js；766-import-snapshot-retention.test.js" + RUN,
    ),
    "580": (
        "src/server/library/path-config.js:70-84 gate（pause/resume/assertNotMigrating）；保存侧消费：src/server/http/routes.js:268 assertSaveOpen、library/routes.js:134",
        "tests/integration/library/path-config.test.js:73；tests/integration/migration/519-controlled-copy-and-manual-switch.test.js" + RUN,
    ),
    "581": (
        "src/server/library/removal.js:20-21（download.abortForArtist＋crawl.abortForArtist，各走本域唯一入口）；组合根注入 src/server/main.js:215-216；只作用于该画师",
        "tests/integration/library/removal.test.js:74；tests/integration/download/719-crawl-terminates.test.js；719-crawl-abort-inflight.test.js" + RUN,
    ),
    "582": (
        "src/server/library/removal.js:13 deleteFilesForArtist＋:17 attributionRepo.clearForArtist（作品元数据/参与/待核清理）；下载登记随库内文件记录清除；清理可重入 :28",
        "tests/integration/library/removal.test.js:97" + RUN,
    ),
    "583": (
        "src/server/library/removal.js:23-35（未确认不移除；确认后当前会话读模型即消失）；读面 artist-panel/query.js listArtistPanel",
        "tests/integration/library/removal.test.js:123" + RUN,
    ),
    "586": (
        "src/server/library/presence.js:19 createPresence ← library/routes.js:33；确认丢失后更新 present=0，不改作品记录与下载历史",
        "tests/integration/library/presence.test.js:56" + RUN,
    ),
    "587": (
        "src/server/library/presence.js:19 verifyPresence（统一存在性核查）；library/routes.js:50；软件内无删除原图路由（缺席型）",
        "tests/integration/library/routes.test.js:32" + RUN,
    ),
    "588": (
        "src/server/library/routes.js:50（缺失状态重下入口，无二次确认）；下载执行 download/redownload.js ← download/domain.js",
        "tests/integration/library/routes.test.js:59；tests/integration/download/588-redownload-triggers.test.js" + RUN,
    ),
    "589": (
        "src/server/library/renamer.js:127 renameArtistFolder ← wiring/artist-rename.js:202、http/routes.js:112（标准名变化时目录改名、图片随之改名）",
        "tests/integration/library/renamer-core.test.js:110" + RUN,
    ),
    "590": (
        "src/server/library/renamer.js:163 renameArtistFolderWithIdentity（改名期间保存闸门 pause/resume，成功后恢复）",
        "tests/integration/library/renamer-core.test.js:131" + RUN,
    ),
    "591": (
        "src/server/library/renamer.js:163/:203（失败继续旧目录、后台有界重试、成功后切新目录并迁移）",
        "tests/integration/library/renamer-core.test.js:150,175（2 例）" + RUN,
    ),
    "592": (
        "src/server/library/naming.js:44 toFolderName（本地目录名非法字符替换，映射可追溯）← download/naming.js:18、library/rename-plan.js",
        "tests/unit/library/naming.test.js:15" + RUN,
    ),
    "593": (
        "src/server/library/renamer.js:127/:205（目录名与已有图片名同步替换，保留编号/格式/内容并同步路径）",
        "tests/integration/library/renamer-core.test.js:190" + RUN,
    ),
    # ---- F17 引用行：跟随锚行 184 ----
    "1028": (
        "跟随锚行 seq 184（已实现）：src/web/artist-panel/SourceButtons.vue:40-44 悬停三行＋:179-189 视图模型；ReviewWorkbench.vue:190-200 按 issue 取 GET /api/accounts/faults/:issue；src/server/account-health/routes.js:156",
        "tests/unit/b03/184-account-fault-tooltip.test.mjs（锚行用例）" + RUN,
    ),
}


def main():
    with open(FILL, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    rows = data["rows"]
    changed = 0
    missing = []
    for seq, (loc, ev) in ROWS.items():
        if seq not in rows:
            missing.append(seq)
            continue
        row = rows[seq]
        row["loc"] = loc
        row["ev"] = ev
        row["status"] = "已实现"
        changed += 1
    counts = {}
    for row in rows.values():
        counts[row["status"]] = counts.get(row["status"], 0) + 1
    data.setdefault("notes", []).append(
        "CLOSING-FINAL（2026-12-11）：B03 剩余 %d 行逐行终局复核——%s；"
        "逐行以本轮实跑用例（artifacts/closing-final/b03-evidence.log）＋生产链文件:行 为证；"
        "rows 共 %d 行，status 分布＝%s。"
        % (changed, "、".join(sorted(ROWS)), len(rows), json.dumps(counts, ensure_ascii=False, sort_keys=True))
    )
    with open(FILL, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("changed=%d missing=%s" % (changed, missing))
    print("counts=%s" % json.dumps(counts, ensure_ascii=False, sort_keys=True))


if __name__ == "__main__":
    main()

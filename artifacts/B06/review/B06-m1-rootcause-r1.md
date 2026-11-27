# B06 M1 根因归并 r1

## §1 触发与原件

| 项 | 证据 |
|---|---|
| 触发 | PLAYBOOK.md:197；r4 R4-1 与 r5 N1／N3 均涉及同作品同页的新旧版本。归并来源为 r5 §5。 |
| 原件 | `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F08.json:1`，第 19、3、28 项。 |

> GM-207：同画师跨平台来源的原始文件若可靠验证内容完全一致，则共享已下载状态；不同版本分别管理，不因视觉相似就认同一文件。

> GM-024：本地已有完整相同图片时跳过重复下载，保留已下载状态。

> GM-287：自动跳过，不重复下载、复制或替换。

| 原件 | 要求 |
|---|---|
| GM-207 | 已证实同内容时共享已下载状态；内容版本不同时分别管理。 |
| GM-024 | 图库存在完整同图时跳过，保留已下载状态。 |
| GM-287 | 延续同内容情形的自动跳过，且无重复下载、复制或替换。 |


## §2 根因归并

表中 D＝`src/server/download`，V＝`src/web/waterfall`。三支探针仅改副本的临时目录，原始输出见 `D:/tmp/b06-rootcause/*.tap.txt`。

| 根因一句话 | 受影响 seq | 每处实测位置 | 复现命令与原始输出摘录 |
|---|---|---|---|
| 1．缺少同时约束任务复用与文件归属的版本身份权威。 | 726、728（N1、N3）。GM-207 后半。 | N1：`D/service.js:144,162,167–168` 已传新键，`D/repository.js:56–70` 同画师同页可命中旧任务。N3：`D/service.js:125–143,165` 仍给同一路径，`D/writer.js:18–21` 完成时写回该路径。 | N1：`node --test D:/tmp/b06-rootcause/version-in-flight.mjs` → `"newKey":"8524a49944ae7ba2fa9d88067a7b0235"`、`"reason":"task_exists"`、`"content_key":"df87a382d7f9a6103d0ff7c39b40b160"`。N3：`node --test D:/tmp/b06-rootcause/version-commit.mjs` → `COMMIT={"status":"completed","before":"df87a382d7f9a6103d0ff7c39b40b160","after":"8524a49944ae7ba2fa9d88067a7b0235","samePath":true}`。 |
| 2．缺少覆盖全部本地图项的完整同内容判定权威。 | 710、735（N2）。GM-024／GM-287 同内容跳过。 | `D/service.js:79–89` 目标文件异键即返回 false，跳过画师图库及实际字节核验；`:169–171` 随后建项。 | `node --test D:/tmp/b06-rootcause/shared-conflict.mjs` → `"relPath":"artist/302 artist.png"`、`"created":true`、`"content_key":"8524a49944ae7ba2fa9d88067a7b0235"`、`"tasks":1`。 |
| 3．来源行与下载徽标的输出缺乏独立权威边界。 | R4-2 结构项，关联 726 状态消费。 | `V/waterfall-model.js:10,19` 供来源展示及回链，`:28–31` 读下载态；`V/WaterfallCard.vue:32,35` 与 `V/external-links.js:23,31,40` 分别调用。 | `rg -n 'displaySourceRow\|sourceIdDisplay\|statusBadge' src/web/waterfall`（正则 alternation）→ `external-links.js:40:  const href = displaySourceRow(card)?.originUrl ?? '';`、`WaterfallCard.vue:35:      return statusBadge(this.card);`。 |

| 归并边界 | 判据与依据 |
|---|---|
| N1 与 N3 合并 | 两处共享同作品同页的身份缺口：旧任务与旧文件均未按异键区分。 |
| N2 独立 | 输入是图库现存文件与实际摘要；异键已识别，错误在提前结束查找。 |
| R4-2 独立 | 来源行取自 displaySource／sources，徽标取自 downloadState；两组消费者独立。 |
| R4-2 原件落点 | 徽标消费 GM-207 前半的共享状态。回链在三条原件中无对应义务。 |
| R4-2 结构落点 | 共享状态已由 `src/server/waterfall/repository.js:131–151` 出料。结构项涉及输出归属。 |


## §3 起讫对照与计数

| 项 | 实测 |
|---|---|
| 清单 | `python -B D:/tmp/b06-rootcause/manifest.py start` 与 `end`，各 788 件 src＋tests。 |
| 起讫 SHA-256 | 均为 `9b9768b0aac9ef2785098dc5c1e76110d457ab2ee1cadca3a1e32fd8fd3e606b`。 |
| 写入对照 | `DELTA=0 SAME=True`，路径／长度／mtime／内容哈希一致，未被写入。 |
| 复跑 | 三支副本均 `TEMP_ONLY=True`，各退出 0。 |
| 计数 | 3 条根因覆盖 r5 的 4 条阻断。r4 R4-1 仅为触发依据。 |

B06_M1_ROOTCAUSE: 3 / 4

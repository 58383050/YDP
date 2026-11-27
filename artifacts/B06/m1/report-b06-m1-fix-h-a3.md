# B06 整改 H2：A3 跨站同内容下载状态

## §1 红态

用例：`tests/integration/download/726-cross-site-shared-status.test.js:19`（seq 726，文件名以 seq 开头）。
该文件同时保留两条反例：`:48` 同号无内容键不共享，`:69` 内容键不同各自管理。

红态命令（实现前）：

```powershell
node --test --test-reporter=tap --test-timeout=120000 "tests/integration/download/726-cross-site-shared-status.test.js"
```

实际输出（`D:/tmp/b06-fix-h2/a3-red.txt`）：

```text
not ok 1 - 726 同画师 D/Y 同内容键：两卡共享已下载状态，路径仍归本卡
  error: |-
    同内容已下载状态跨站共享
    + actual - expected

    + 'not_downloaded'
    - 'downloaded'

# tests 3
# pass 2
# fail 1
```

红态定位与二审 §7 第 3 条一致：D 卡命中自身文件为 `downloaded`，Y 卡在 `matchLocalFile` 未命中后直接落到 `downloadStateOf(null)`，得到 `not_downloaded`。

## §2 实现

只改了授权的 `src/server/waterfall/repository.js`。

- 新增 `sharedLocalFileOf`：`src/server/waterfall/repository.js:83`。它从本页版本行的既有 `contentKey` 构造集合，只接受 `present === 1` 且 `contentKey` 全等的同画师本地文件；无内容键证据即返回 `null`。该函数是纯读，不写库、不改变文件归属。
- 卡片装配：`src/server/waterfall/repository.js:126` 先取本卡自身文件 `ownFile`，未命中时才取共享文件 `statusFile`；`:134—:136` 的 `relPath/present/owned` 仍只来自 `ownFile`，`:137` 的 `downloadState` 才消费 `statusFile`。因此跨站文件只共享状态，不冒充本卡路径（696 语义不变）。

同内容判定没有第二套实现：

- 内容键唯一计算入口是 `src/server/library/content-key.js:4`（`contentKeyOfBytes`）与 `:8`（`contentKeyOfFile`）。
- 正式写入时由 `src/server/download/writer.js:25` 计算并落 `contentKey`；扫描时由 `src/server/library/scanner.js:52` 计算并落 `contentKey`。
- 下载态唯一映射仍是 `src/server/library/download-state.js:3` 的 `downloadStateOf`，本次未复制三态判定。

`src/server/waterfall/repository.js` 当前 14,557 B，≤20000 B。

## §3 两卡实测

实测探针：`node D:/tmp/b06-fix-h2/a3-probe.mjs`，同一画师下建 D/Y 两张作品，两站 `work_version.content_key` 同为 `1a52e8a6d1b8a505323e61811cc71de1`，只在 D 卡路径落一个 `present=1, owned=1` 的本地文件，再读瀑布流卡片。

实际输出（`D:/tmp/b06-fix-h2/a3-two-cards.txt`）：

```json
{"contentKey":"1a52e8a6d1b8a505323e61811cc71de1","D":{"downloadState":"downloaded","relPath":"画师甲/D_910 画师甲.jpg"},"Y":{"downloadState":"downloaded","relPath":null}}
```

结论：两卡下载态一致为 `downloaded`；D 卡保留自身路径，Y 卡路径为 `null`。对应断言在 `tests/integration/download/726-cross-site-shared-status.test.js:39—:45`。

目标用例绿态（`D:/tmp/b06-fix-h2/a3-green.txt`）：

```text
1..3
# tests 3
# pass 3
# fail 0
# skipped 0
```

## §4 回归与 gate

1. 定向回归：`tests/unit/download/**`、`tests/integration/download/**`、`tests/unit/waterfall/**` 共 227 例，命令为显式文件列表加 `--test-concurrency=4`，结果 `pass 227 / fail 0 / skipped 0`（`D:/tmp/b06-fix-h2/a3-targeted-rerun.txt`）。
2. 全量回归：`node --test --test-reporter=tap --test-timeout=120000 --test-concurrency=4`，尾行：

```text
1..1618
# tests 1618
# pass 1617
# fail 0
# skipped 1
```

（`D:/tmp/b06-fix-h2/a3-full.txt`；唯一 skip 为既有端口环境检查。）

3. 单文件体积：12 类源码后缀且 `Length > 20000` 的文件数为 `CODE_COUNT=0`；`repository.js` 为 14,557 B。
4. 四校验器末行：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B06
PASS ZERO-READER keys=1326
```

（`D:/tmp/b06-fix-h2/a3-validators.txt`。）

观察：定向回归首次未带 `--test-concurrency=4` 时，`719 已终止的流式取件不提交正式文件` 出现一次临时文件清理失败；该用例单跑 `2/2` 通过，按 gate 并发 4 重跑 `227/227` 通过。本次改动未触及 `719` 链，最终 gate 以重跑结果和全量结果为准。

未执行 e2e、`npm test`，未做 git 写操作（按本单约束）。

## §5 五项自证

- **第 1 条 功能完整**：seq 726 的 GM-207 义务已有可运行证据——`tests/integration/download/726-cross-site-shared-status.test.js:19` 先红后绿，`:48` 无内容键反例、`:69` 不同内容键反例同时通过；两卡实测见 §3。没有把未交付项写成已实现。
- **第 2 条 模块化**：
  - 依赖接口不依赖实现：`waterfall/repository.js` 只消费 `libraryRepo.listFiles()` 的导出字段和 `library/download-state.js` 的导出函数，未深引用下载域内部路径或字段。
  - 单一职责：`sharedLocalFileOf` 只负责“按既有内容键找同画师共享状态文件”；移走该问题只会让跨站同内容的 `downloadState` 回落到 `not_downloaded`，不会影响 `relPath/present/owned`，也不会影响其他卡片输出。
  - 组合优先于继承：没有新增 `extends`；新增逻辑是纯函数，由 `cardOf` 直接调用。
  - 状态纪律：没有新增模块级/全局可变状态，也没有新增 `@state-holder`；函数输入到输出，不写外部。
  - 单文件上限：`repository.js` 14,557 B，≤20000 B。
- **第 3 条 禁止补丁套补丁**：没有覆写、旁路或兼容层；同内容证据直接复用 `content-key.js` 的既有摘要事实，下载态仍只有 `download-state.js` 一处权威实现，`cardOf` 只有一条装配链。
- **第 4 条 禁止给不存在的东西加判定**：没有新增公开面、没有新增不可达分支；`contentKeys.size === 0` 对无内容键卡片可达，`present === 1` 是对“共享已下载状态”的必要条件；没有为未来场景写回退。
- **第 5 条 必须留下良好的修改空间**：改动集中在一个纯函数和一个调用点；卡片路径事实与下载态事实分开表示，后续若调整同内容判定只需改 `sharedLocalFileOf`，不需要改 UI、路径构造或其他状态消费方。

## §6 交付状态

| 项 | 状态 | 证据 |
|---|---|---|
| A3（seq 726 / GM-207） | DONE | `tests/integration/download/726-cross-site-shared-status.test.js:19`；`src/server/waterfall/repository.js:83`、`:126`、`:137` |

`B06_M1_FIX_H_A3: DONE 1 / PARTIAL 0`

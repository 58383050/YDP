本轮二审 **FAIL，4 项阻断**。F1-E01 已闭合，但存在一审遗漏的功能判定和证据缺口。本会话只读，未修改或落盘任何文件。

1. **SR2-E01：seq 513 / G-CAND-534 的“新画师成功入库”回执未接线，却判已实现。**

   原件要求真实新画师入库成功后出现“已添加〔真实画师名〕· 查看画师”。实际链为 `SearchCandidates.confirm → confirmed → ArtistPanel.onConfirmed`，最后只清候选并刷新，不传递新增回执。直接执行源码中的 `onConfirmed`，结果只有 `refresh`，没有 `added` 事件。

   当前回执来源是给**已有画师添加账号**：[SourceManagerModal.vue](/D:/program%20files/tools/codeg-YDP/src/web/artist-panel/SourceManagerModal.vue:202) 使用既有 `artistId`，随后发出 `added`。现有 `126(5)/513` 用例也只测添加来源账号，不能证明新画师入库行为。

   必须补齐真实新画师成功事件的生产消费链，或按分支 D 撤销“已实现/已验收”，同步账目与勾选表。

2. **SR2-E02：seq 186、194 / G-CAND-194、202 的下一位定位存在可复现反例。**

   [ArtistPanel.vue](/D:/program%20files/tools/codeg-YDP/src/web/artist-panel/ArtistPanel.vue:612) 优先采用 `viewingArtistId`，会覆盖刚退出异常集合的画师位置。直接执行现有方法：

   ```text
   before=[1,2,3]，after=[1,3]，被解决者=2
   viewingArtistId=null → 定位3
   viewingArtistId=1    → 定位1
   ```

   独立查看对象仍为 1、左侧处理位置在 2 时，应按相邻关系定位 3；当前却回到 1。另一个实测反例：集合 `[1,2,3] → [1,3,4]` 时，[watcher](/D:/program%20files/tools/codeg-YDP/src/web/artist-panel/ArtistPanel.vue:305) 因长度相等直接返回，完全不定位。

   两行不能据当前证据判完整实现；须在既有定位职责内修正并验证这些反例。

3. **SR2-E03：seq 507 / G-CAND-528 漏验无悬停环境的全文查看义务。**

   原件明确要求“触摸等无悬停环境应提供合法的查看全文方式”。[ArtistRow.vue](/D:/program%20files/tools/codeg-YDP/src/web/artist-panel/ArtistRow.vue:28) 只有截断文本、`title` 和 `aria-label`；点击名称只触发单独查看，没有可见全文查看路径。`aria-label` 能提供辅助技术名称，不能证明普通触摸用户可查看全文。

   现有用例只检查省略样式和属性值，未覆盖该义务。须提供真实可操作证据或撤销整行“已实现/已验收”。

4. **SR2-E04：全部 44 条待依赖行未满足“loc 写明交付到哪一步”。**

   44 行均有结构化 `depends`，但至少以下行的 `loc` 仍只有定位：

   ```text
   544  src/server/identity/repository.js:220
   553  src/server/identity/binding.js:84；src/server/db/migrations/001_identity.sql:31
   583  src/server/library/removal.js:19
   ```

   `ev` 中存在局部交付说明，不能替代本次派单及 §6.1 对 `loc` 的明确要求。这些是既有遗留，但本轮明确要求逐条核查全部 44 行，不能据此宣称“44/44 三条件齐”。应按实际证据补明交付阶段，无须重做已有实现。

已完成的独立核查：

| 核查项 | 实测结果 |
|---|---|
| 原件抽验 | 25 条已实现 seq：26、45、66、119、126、127、129、143、185—187、189、192—194、196、480、505—510、512—513；原件全部义务段与所审文本一致 |
| 字面锚 | 23 条正向样本的具体源码字面均唯一命中；其余为缺席型核查。锚存在不代表义务完整 |
| 分支 D | 否定义务按甲类、正向交互按乙类检查；上述前三项不能用缺席证明或局部渲染代替完整生产行为 |
| 待依赖深查 | 覆盖 3、10、74、120—123、188、190、465—471、500、501、511，超过 8 条；另逐条检查全部 44 行字段 |
| fill 守恒 | 196 键不变；相对回填前恰变更 51 行；整改前后恰变更 8 个 loc/ev 字段 |
| 状态分布 | 86 已实现 / 44 待依赖 / 66 未实现 |
| CSV | 556 行、每行 10 列；变更 46 行，仅第 7/9/10 列；B02 22 行零触碰 |
| F1-E01 | fill、rule-table 指定裸行号均为 0；6 个新字面各唯一命中 |
| 派生表 | 在内存执行既有导出器，与现件逐字节相等 |
| 四项机检 | 全部通过，末行为下列结果 |

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=542
```

候选哈希与一审 r2 一致：fill `f630b622…`、CSV `3019ae5a…`、rule-table `fc6786a6…`。未重跑完整浏览器套件；行为反例来自直接执行当前源码方法，触摸全文查看项来自原件、组件及现有测试的对照。

五项判据中，第 1 项因上述缺口不成立；本轮账目差异未发现新增违反第 2—5 项的问题。机检通过不能抵消功能与证据缺口。

FINAL: FAIL/4
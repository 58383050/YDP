# B05 施工 M2 · 记录层补正 r1c（一审增量 r2 的 M2R2-01/02/03）

判据＝项目最高要求五项（功能完整／模块化·单文件≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。
性质：**只改三处文本，零代码改动**。`src/`、`tests/`、`sources/frozen/`、`fill.json`、`rule-table.md`、既有审核报告均未触碰。指纹应保持 `d4cbf3af…021b`。

---

## 1. 三处改动

| 项 | 改前原文（摘录） | 改后原文（摘录） | 行号 |
|---|---|---|---|
| **M2R2-01** | `- **O-09 登记不动作**：整改单补正版裁定 O-09 复核不成立（…§0），本轮对 \`--wf-gap\` 未做任何代码动作。` | `- **O-09（r1b 已删除，不阻断）**：…故 r1 轮未对 \`--wf-gap\` 做代码动作；但 r1 后实查两处死声明仍在（\`WaterfallPage.vue\` 的 \`cssVars()\` 与 \`WaterfallMasonry.vue\` 的 \`gridStyle()\` 各一处），已由整改 r1b 删除（见 \`m2-fix-r1b.md\` §1），当前全仓 \`grep -- "--wf-gap" src tests\` **0 命中**，间距权威仍为 \`tokens.waterfall.cardGapPx\`。本项为非阻断观察项，不改变 M2 判定。` | `artifacts/B05/m2-report.md:87`（同一条目原位改写，**未删该条登记**） |
| **M2R2-02** | `…external-links.js:10` `sourceWorkHref`、`:22` `tagHref`… | `…external-links.js:13` `sourceWorkHref`、`:21` `tagHref`… | `artifacts/B05/m2-seq-table.md:9`（seq 2 行，仅改两个行号，判定 `partial` 与其余文字未动） |
| **M2R2-03** | （无该节） | 新增 `## 6. 证据可复跑性说明（记录层补正 r1c／M2R2-03）`：探针 `_tmp-m2f03-probe.spec.js` 采集后已删、`waterfall.spec.js:218` 现为 `:231`、before 证据属历史输出（事实有效、命令字面不可原样复跑）、复跑以 `m2-first-review-r2.md` §3 现行命令为准 | `artifacts/B05/m2-fix-r1b.md:55-62`（**文末追加**，上文零字节改动） |

### 1.1 M2R2-02 行号实测依据

```
$ grep -n "export function" src/web/waterfall/external-links.js
13:export function sourceWorkHref(card) {
21:export function tagHref(tag, originUrl) {
```

### 1.2 M2R2-03 现行行号实测依据

```
$ grep -n "122 刷新失败" tests/e2e/waterfall/waterfall.spec.js
231:test('122 刷新失败保留旧已提交页面可用并给出错误提示', async ({ page }) => {
```

---

## 2. 核验（原文 `evidence/m2-fix-r1c-check.txt`）

| 检查 | 期望 | 实测 |
|---|---|---|
| `node D:/tmp/b05-fp.cjs` | `d4cbf3af…021b` | `FILE=398 BYTES=26332 SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b` **一致** |
| `git status --porcelain -- src tests \| wc -l` | 与本轮前一致 | **109**（＝ `m2-first-review-r2.md` §1 记录的基线值）；清单 sha256 `7a9a7183…86ff` 供下轮比对漂移 |
| `grep -rn -- "--wf-gap" src tests` | 0 | **0**（exit=1） |
| `external-links.js` 导出行号 | 13 / 21 | **13 / 21** |

指纹脚本遍历 `src`＋`tests` 全部文件内容，SHA 未变即字节级证明这两棵树零改动（`git status` 只证明工作区状态清单未变，二者互为旁证）。

---

## 3. §五项自证

1. **功能完整**：本轮无义务段新增或撤销，只把 M2R2-01/02/03 三条记录层偏差改到与代码事实一致；M2 的 25 seq 判定、gate、红绿证据均未改。O-09 登记**保留**并更新为「r1b 已删、0 命中、不阻断」，登记本身未丢失。**成立。**
2. **模块化**：零代码改动，无依赖/分层变化；三个被改文件均为 `artifacts/` 下 md，不属 20 KB 机检扩展名清单（最大 `m2-report.md` 14047 B）。**成立。**
3. **禁止补丁套补丁**：本轮是修正记录与事实的不一致，不是给旧结论打补丁；未新增第二套表述——O-09 一条同时说明「r1 未动／r1b 已删／当前 0 命中／权威仍为 tokens」，取代原先与事实矛盾的单一说法。**成立。**
4. **禁止给不存在的东西加判定**：未新增任何代码面、校验、分支；新增的 §6 是既有证据文件的复跑说明，不引入新的验收口径（并显式声明 before 证据的「命令字面不可复跑」不改变其「证据事实有效」）。**成立。**
5. **必须留下良好的修改空间**：三处均为原位最小改写（一处段落改写、两处字符替换、一节文末追加），未重排、未重写全篇；后续核对只需按上表行号定位。**成立。**

---

FIX_M2_R1C: PASS

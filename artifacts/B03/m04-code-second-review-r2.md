# M4 施工代码二审 r2

**结论：FAIL（4 项阻断）**

阻断为：**B05、B06、B07 未完全闭合，以及新增发现 N01**。13 个文件的实算哈希均与一审 r3 记录前缀一致。

本次未写文件、未连接生产、未运行 Playwright 或构建。勾选表回填不计入本轮代码判据。

## 一、B01—B09 逐条复核

下列行为复核使用当前模块和内存 SQLite，不以整改报告或一审结论为证据；未执行实际文件移动。

| 编号 | 上轮问题 | 当前实现位置 | 可证伪证据及本轮结果 | 判定 |
|---|---|---|---|---|
| B01 | 无真实操作参数；空确认也能结项；筛选隐藏深链目标 | `src/web/review/ReviewItem.vue:49`、`:129`、`:197`；`src/server/attribution/review.js:168`、`:225`、`:264`；`ReviewWorkbench.vue:135` | 六类缺参数确认分别返回 `missing_main_artist`、`invalid_label_action`、`invalid_link_action`、`missing_artist`、`missing_society`，事项保持 open；合法主作者确认实际写入归属。深链查询具有不受当前筛选限制的查找和清筛选路径。若恢复空确认结项，上述状态断言会失败 | **闭合**；UI交互仅静态核对 |
| B02 | relink 撤销遗漏新 PID；文件执行后假报恢复成功 | `review.js:151`、`:229`、`:333`、`:343`、`:349` | 实测连续重关联后撤销末次操作：旧目标关联恢复，新目标关联清空。追加执行回执后撤销返回 `409 repair_executed_not_undoable`，不返回假恢复成功 | **闭合** |
| B03 | 归属、事项状态、审计不在同一事务 | `review.js:129`、`:145`、`:348` | 内存数据库以触发器强制审核审计插入失败：归属仍为空、事项仍 open、决定数为 0、无变更事件；去掉触发器后同一合法确认成功 | **闭合** |
| B04 | 重关联漏查目标冲突；合法解除、社团纠正被闸门阻止 | `review.js:225`、`:229`、`:236`、`:277`、`:286`、`:299` | 目标 PID 有 open 冲突时 relink 返回 `409 conflict_paused`；unlink 可成功；人工确认冲突可关闭；指定社团后归属写入且对应冲突事项关闭 | **闭合** |
| B05 | 自身导出格式不能导回 | `review.js:459`、`:472`、`:492`、`:501` | 格式现在可接受，但导出含历史决定的记录导入空数据库后，历史决定既未成为决定也未成为参考证据；再次导出决定数为 0。同键合并仅保存 `importedDecisions`，丢弃传入的原始 evidence、备注 | **未闭合**：格式修复，历史保留仍失败 |
| B06 | 批准前只有项数，没有具体清单、范围和风险 | `src/web/review/EvidencePanel.vue:31`、`:90`；`review.js:73`、`:310`、`:314`；`ReviewItem.vue:230` | 路径、身份、依据、风险已展示。但实测先展示清单 A，再向同一事项追加清单 B，原页面按当前空批准载荷提交，服务端批准 B。请求未携带用户看到的清单版本或摘要 | **未完全闭合**：展示已补，具体范围批准仍可错配 |
| B07 | 网络失败无反馈 | `ReviewItem.vue:232`、`:241`、`:260`、`:276`；`EvidencePanel.vue:130` | 执行真实确认后，让响应 JSON 解析失败：数据库已 resolved、主作者已写入，界面却显示“操作未送达……结论未保存”。捕获异常已补，但反馈仍不真实 | **未完全闭合** |
| B08 | 主题注册错误，暗色白底白字 | `src/web/shell/theme.js:6`、`:9`、`:27`；`ReviewItem.vue:314`、`:380`；`ReviewWorkbench.vue:225` | 四个实际使用的 Vuetify 构件已注册；暗色开关位于正确层级；卡片、输入和按钮具备暗色规则。恢复原注册方式或删除暗色背景规则，会破坏对应静态条件 | **原阻断闭合**；未宣称浏览器实测通过 |
| B09 | URL 派生重复校验调用方已保证的类型 | `src/server/attribution/source-links.js:19`；`review.js:439`；`tests/unit/attribution/source-links.test.js:18` | 唯一产品调用方仍在 `e.type === 'source'` 分支调用；派生函数已移除重复类型判断。测试传入不含 type 的合法来源，要求生成正确链接，恢复重复判断即失败 | **闭合** |

## 二、四项阻断的具体证据

### B05：导入成功仍会无声丢失审核历史

原件 G-CAND-513 要求导入历史 JSON 不得无声丢失证据；G-CAND-519 要求历史作为可追溯参考，并保留审计。

当前两条分支均不完整：

- **新事项**：`review.js:501` 仅复制 `record.evidence`，未保留 `decisionsByItem` 中的历史决定。
- **已有事项**：`:494–498` 只追加历史决定引用，未保留传入的来源证据、备注等历史资料。

内存往返实测中，含 7 条决定的导出文件可以导入，但新数据库再次导出的决定为 0，相关事项也没有这些决定的参考证据。这里不要求复活旧结论或覆盖当前状态，要求的是保留历史参考。

### B06：批准快照没有绑定用户实际看到的清单

G-CAND-518 要求用户对**具体清单及范围**明确批准。

当前界面展示最新 `repair_plan`，批准请求不包含该清单的身份或摘要；服务端 `review.js:310` 在处理请求时重新选择最新清单。

内存实测：

| 步骤 | 清单 |
|---|---|
| 页面取得预览 | A：`A/a.jpg → B/a.jpg` |
| 同一事项随后收到证据 | B：`C/b.jpg → D/b.jpg` |
| 原页面提交批准 | 当前界面载荷 |
| 实际批准快照 | **B** |

批准后的摘要封印及执行端按批准快照读取，不能补足“预览 A、批准 B”的缺口。此次复核没有执行文件操作。

### B07：结果未知被错误表述为未提交

独立复核执行了当前 `ReviewItem.vue` 的真实方法，并由真实审核服务完成写入，再令响应解析抛错：

```text
committed: true
status: resolved
mainArtist: 1
feedback: 操作未送达（网络失败或响应无法解析），结论未保存。
```

响应丢失或解析失败不能证明请求没有提交。当前反馈与持久状态相反，不满足 G-CAND-513、514 的真实失败反馈要求。备注、撤销及 AI 操作中也存在同类确定性措辞。

### N01：可信社团归属存在两套不同判定

位置：

- `src/server/attribution/ownership.js:104`：`resolveArchiveTarget`
- 同文件 `:118`：`societyWorksForArtist`

前者只检查社团归属及社团名称；后者额外排除 open `source_conflict`。两者没有共用注释所称的同一可信谓词。

实测同一作品已有社团归属，随后出现未解决的冲突证据：

```text
open conflict: true
resolveArchiveTarget: 仍返回社团目录
societyWorksForArtist: 排除此作品
```

这使归档目标与包含查询对同一持久事实得出不同可信性结论；归档解析也未兑现其“证据矛盾时不会拿到目标”的契约。涉及 G-CAND-500 及最高要求第 3、5 项。

**这是本轮新增发现；未据此断言它由本轮整改引入。**

## 三、候选哈希核对

一审 r3 表中记录的是 SHA256 的 **12 位前缀**。本次独立计算完整 SHA256，以下逐条比较其前缀；不能将此表解释为与一审未给出的完整摘要逐字比对。

| 文件 | 一审 r3 记录值 | 本次实算 SHA256 | 判定 |
|---|---|---|---|
| `src/web/review/ReviewWorkbench.vue` | `17bf521f9762` | `17bf521f9762481e47d0c6008918a233653de9982281ebd3fcf408afe140a914` | 一致 |
| `src/web/review/ReviewItem.vue` | `cf4fd6c1958a` | `cf4fd6c1958a99ced40bdc1f0eadf194892102a7aee9bf3f9a6b22b5c90e0cc0` | 一致 |
| `src/web/review/EvidencePanel.vue` | `b4fcc7ba6414` | `b4fcc7ba6414e19bb57eb24c9ec4ab6b8f5bed83c7a6f54adc52a5698f80f779` | 一致 |
| `src/server/attribution/review.js` | `003704042f13` | `003704042f1384e1fcafdd04a5c2d7cacd3017a76fb490af45e30fa1ef04f25b` | 一致 |
| `src/server/attribution/source-links.js` | `003c15bb193c` | `003c15bb193c90ad820acf846ca73a333bdcaa2270eaf603c568b14c0c7f76ca` | 一致 |
| `tests/unit/attribution/source-links.test.js` | `4c4b5887bdeb` | `4c4b5887bdeb4e12e574b34923ba37252f17031beacc0e1398d90c2e14e36883` | 一致 |
| `tests/e2e/review-workbench.spec.js` | `e348313cfb92` | `e348313cfb92ff4b4d5cea307c372c2d791cd988f09697608d9d402ed2750306` | 一致 |
| `src/web/shell/theme.js` | `8069f06ced78` | `8069f06ced783c82bda397dbb4f0a66a66259db79bdd081593bcd8823849934f` | 一致 |
| `playwright.config.js` | `5cd838500572` | `5cd83850057294c64510ff5253e3d2259b36ba8c561c0bdb13d95d00bede7d5c` | 一致 |
| `src/server/attribution/ownership.js` | `e50decf138b6` | `e50decf138b6de187ed29ef543987a279edf70723a21f4a2ec06ac2272003bbc` | 一致 |
| `src/server/identity/societies.js` | `bf0a8a380798` | `bf0a8a38079804b1dee65877f0c9639183dca59138605c4ff50587ece4a994e7` | 一致 |
| `tests/integration/_listen.js` | `c15fe6125c6a` | `c15fe6125c6ad26eac1d5aa4a7b7aaeb8b98c5330c68252e765ec4b9083ea4d2` | 一致 |
| `src/web/shell/tokens.json` | `e0ec7276a73b` | `e0ec7276a73b31cf8bfee3e6041a6d73652e06e94e38ef2d89e77a9ef9ea7312` | 一致 |

未发现这 13 个文件与一审记录前缀不一致。

## 四、结构回归与 UI 继承

整改中的归属快照恢复仍集中于 ownership，审核状态与审计由现有审核事务处理；未发现本轮另建覆盖层或修补模块。B09 的重复类型校验已移除。结构校验通过不能消除 N01 的语义重复判定。

样式实际对照冻结原件第 63、64、66 行及现有 tokens，主要颜色、圆角、字体、按钮尺寸、暗色背景与边框均有来源。以下声明不是原件完整声明的逐字复用：

| 位置 | 当前声明 | 对照及裁定 |
|---|---|---|
| `ReviewItem.vue:372` | `padding: 5px 10px` | 原件第 66 行为 `5px 44px 5px 10px`；取既有分量组合，非完整同值声明。未新增间距数值，记非阻断 |
| `ReviewWorkbench.vue:285`、`:298` | `margin: 0 8px 8px` | 以既有 8px 节奏组合，非完整原件声明，记非阻断 |
| `ReviewWorkbench.vue:313` | `padding: 0 8px 8px` | 同上，记非阻断 |

另记非阻断观察：`EvidencePanel.vue:207`、`:226` 的次级灰 `#5f6368` 来源是原件浅色作用域，当前没有对应暗色覆盖。不能用“色号存在”证明暗色可读性；本次未运行浏览器，不作视觉验收结论。

## 五、测试复跑与校验

### 三次测试

执行命令：

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

| 次数 | 结果及末尾摘要 |
|---|---|
| 1 | exit 1；输出因体积被工具截断，未取得可靠的末尾统计。已见临时目录 `mkdtemp` 被拒绝的 EPERM |
| 2 | `tests 364 / pass 129 / fail 235 / cancelled 0 / skipped 0 / todo 0 / duration_ms 2532.6197` |
| 3 | `tests 364 / pass 129 / fail 235 / cancelled 0 / skipped 0 / todo 0 / duration_ms 2353.8802` |

后两次均记录到 470 次 EPERM 文本，涉及只读沙箱下的临时目录创建。**不能据此声称三次测试稳定通过，也不能将这些环境失败直接计为产品阻断。** 上述阻断有独立静态或内存行为证据。

扫描测试文件，未发现 `test/it/describe.skip`、`.only`、`.todo`，也未发现直接 `assert(true)`、`expect(true)` 等字面恒真断言。

### 四支结构校验

均独立执行，退出码为 0，末行如下：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=443
```

### e2e 静态判读

未执行 Playwright。

| 文件／位置 | 判读 |
|---|---|
| `review-workbench.spec.js:202–210` | 缺参数确认应失败且保持状态，断言可失败 |
| `:213–226` | 提交真实参数，但最终仅检查 resolved，未核验实际归属，无法单独证明 B01 完整行为 |
| `:230–239` | 检查目标可见及选中，非恒真断言；仅改变 hash 的导航不能直接认定为清空页面状态 |
| `:242–270` | 检查路径、身份、依据及风险展示，但不覆盖预览与批准之间清单变化 |
| `:273–288` | 覆盖请求被中止，不覆盖“已提交、响应解析失败” |
| `:290–303` | 检查卡片主题样式，不能覆盖所有输入和修复清单文字 |
| `:305–317` | 仅检查导入完成及无格式错误，未检查历史、来源证据、备注保留；B05 可漏检 |
| `account-buttons-interaction.spec.js` | 请求次数、状态及导航目标断言具有失败条件；未发现字面恒真替代 |

这些测试有真实断言，但现有覆盖不足以检出本轮四项阻断。

## 六、五项最高要求逐条表态

| 最高要求 | 本轮裁定 |
|---|---|
| 1. 功能完整 | **不成立。** 导入历史保留、具体清单批准及真实反馈仍有行为缺口。本轮按指令不评价勾选表回填 |
| 2. 模块化 | 审核服务可脱离 UI 在内存数据库中复核，现有职责分层基本成立；不据此替代功能验收 |
| 3. 禁止补丁套补丁 | **不成立。** N01 对同一可信社团归属形成不同判定，尚无唯一权威谓词 |
| 4. 禁止给不存在的东西加判定、校验 | B09 已闭合；本轮未确认新增的无调用方公开面或同类重复校验。ZERO-READER 通过仅作结构证据 |
| 5. 必须留下良好的修改空间 | **不成立。** N01 使同一可信性规则需分别维护；B06 的展示与批准也未绑定同一清单事实 |

**最终：FAIL（4 项阻断）。**

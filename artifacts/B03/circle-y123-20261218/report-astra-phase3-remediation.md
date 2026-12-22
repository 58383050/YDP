# R275 第三阶段下载整改报告（Astra）

日期：2026-12-20
批次：B03，第三阶段 03-01～03-05

## 结论

第三阶段本轮整改已完成，定向测试与直接消费方验证全绿。第三阶段定向集合 93/93 通过，结构守卫与 L0 通过。

本轮没有提交或推送，没有启动或重启生产服务，没有修改 `.data/r275.db`。测试使用自建临时目录、临时数据库和临时端口。

## 03-01～03-05 闭包

- 03-01 封面与详情下载共用目标和落盘链。直接重下在新图根目录原位覆盖，old 不移动。根目录、2、3、4、5 的已有图只移动单份，`.rot`、`.mpkg`、数据库路径和失败回滚保持一致。合作归属取个人首位，纯社团进入归档。
- 03-02 新增 `POST /api/download/stop`。等待中、在途和失败重试中的任务都能单独停止。任务级 AbortSignal 已贯通，临时文件清理，迟到结果不提交，其他任务和服务继续。
- 03-03 删除固定 1700×770 门槛。保留可解码、静态格式、流式完整性和 expected 同尺寸校验。合法小尺寸静态原图可成功落盘。
- 03-04 下载命名统一使用 Y/D/G/R34/S 正式站点名，Y 使用 `yande.re`。general 从显示名过滤，未知分类保留，标签和画师按统一序列排序并使用下划线形态，旧短前缀与旧 gallery 身份继续可识别。
- 03-04 历史 gallery 图片和 mpkg 改名已补齐。旧 hash 文件通过已有 `work_source` 与 `work_meta` 事实进入现有命名权威链。嵌套包文件只在与本次图片移动一一对应时同步改名，其余深层包文件继续保留原名。
- 03-05 保留 429 退避、失败重试和重启恢复。相同内容跳过，用户主动重下可执行，静态大图采用流式保护。没有增加主动旧作更新追踪。

## 产品改动

- 下载准入、传输、任务停止和面板单任务停止按钮已闭合。
- `local-placement` 负责已有图的档位移动、配套文件同步、DB 同步和回滚。
- 统一命名链补充了正式站点名、旧 gallery 解析、分类过滤、UTF-8 字节上限和存量识别。
- library 改名链消费 `work_meta` 标签事实。历史图片、mpkg、旋转记录和数据库路径保持同一改名事务。
- 未新增 `extends`，未新增未登记可变状态，未使用压缩、生成绕过或 `--no-verify`。

## 实测结果

### 第三阶段定向集合

命令覆盖 `593-booru-history`、119 全站回归、1030 标签与访问命名、1066 版本绑定、708 old/直接重下/local-placement、1030 命名单测、1031 单任务停止、720 尺寸与完整性、714/737/1070 重试和重启恢复。

结果为 93/93 通过，0 fail，0 skip。

### 关键新增与归档回归

- 历史 gallery 五站与 mpkg 对齐 10/10
- 合作归属和纯社团归档 9/9
- 单任务停止 3/3
- 面板停止按钮 2/2
- 尺寸与完整性相关用例全部通过
- old、2、3、4、5、本地移动和回滚全部通过
- 429、失败重试和重启恢复相关用例全部通过

### 结构守卫与 L0

命令如下。

```text
node tools/validate.mjs l0 --path src/server/download --path src/server/library/naming.js --path src/server/library/package-link.js --path src/server/library/rename-plan.js --path src/server/library/renamer.js --path src/server/library/routes.js --path src/server/platform/works/metadata.js --path src/server/platform/http-get.js --path src/server/wiring/artist-rename.js --path src/web/waterfall/DownloadPanel.vue --evidence artifacts/B03/circle-y123-20261218/phase3-remediation-validation
```

结果如下。

- git diff check PASS
- cached diff check PASS
- 代码尺寸检查 PASS，34 个文件均低于 20 KB
- verify-readers PASS
- no-detail-shell PASS
- L0 PASS
- 证据路径为 `artifacts/B03/circle-y123-20261218/phase3-remediation-validation/validation.json`

## 变更边界与剩余事项

工作树仍保留其他并行未提交改动，本轮没有批量暂存、清理或覆盖。报告和 L0 证据写入本轮新路径。

本轮为闭合历史 gallery mpkg，新增了按图片移动映射同步深层配套包文件的逻辑。该逻辑只作用于与图片移动直接对应的 `.mpkg` 或 `.bin`，没有改变无对应关系的深层包文件处理规则。

当前没有第三阶段剩余未验收事项。

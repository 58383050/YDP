# 静态 JXL 运行依赖

静态 JPEG XL（`.jxl`）是正式支持格式（`seq 80 / G-CAND-86`）。运行期 sharp/libvips
通常未编入 libjxl，因此项目通过本机 `ffmpeg` 的 `libjxl` 解码器把 JXL 转成 PNG，
再交给既有 sharp 链路做尺寸准入、缩放、封面与相似度。

## 要求

- `ffmpeg` 可执行文件在 `PATH` 中，且 `ffmpeg -hide_banner -decoders` 列出 `libjxl`。
- 或设置环境变量 `R275_JXL_DECODER` 指向带 `libjxl` 的 `ffmpeg`。

## 核验

```bash
npm run preflight:jxl
```

末行 `JXL_DECODER_READY` 表示可执行程序、JXL 能力与真实解码均通过。该命令只做显式预检，
`npm start` 不再预跑它：正常态由 `src/server/main.js` 做同一准入，恢复模式在准入之前完成引导。
`npm start` 与桌面入口 `启动R275.bat`（`node src/server/main.js`）因此共用同一准入：
缺失时输出 `JXL_DECODER_UNAVAILABLE command=… reason=…` 并以非 0 退出，
不监听端口、不打开页面，不进入支持 JXL 的正常运行态。恢复模式只做备份恢复，不受此限制。

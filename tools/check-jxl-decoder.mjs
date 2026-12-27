#!/usr/bin/env node
// JXL 运行依赖预检（seq 80 / F-03）：与启动装配共用同一真实解码准入（能力 + 一次实际转换），
// 不各自解析一遍 ffmpeg 输出。缺失即退出 1，不静默降级。
// 可用 R275_JXL_DECODER 指向带 libjxl 的 ffmpeg。本命令只做预检；`npm start` 不预跑它，
// 由 main.js 在正常态前做同一准入，恢复模式不受此限。
import { admitJxlDecoder } from '../src/server/image/jxl-decoder.js';

const admission = await admitJxlDecoder();
if (!admission.available) {
  console.error(`JXL_DECODER_UNAVAILABLE command=${admission.command} reason=${admission.reason}`);
  console.error('Install ffmpeg with libjxl or set R275_JXL_DECODER to such an executable.');
  process.exit(1);
}
console.log(`JXL_DECODER_READY command=${admission.command}`);

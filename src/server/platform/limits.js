// 并发/限速参数表（seq 819 GM-189、seq 821 GM-196；方案卷一 §2 文件表）。
// seq 819 (1)：每一取值必须溯源到冻结原件条款或本条后发例外所列编号（R09-PORT-01 seq 92/1083、
// R09-IMAGE-SHARED-03 seq 93/1084），不存在访谈新造数值——出处逐项写在本文件注释里。
// seq 819 (3)：例外只覆盖 Pixiv 全链路端口上限与共用图片池每口合计——本表全部键均为该两条例外
// 与其引用的既有取值，不把例外扩大到其他域（adapters/refresh 各自的取值各自溯源，不经本表转发）。
// seq 819 (4)/821 (2)：不产生新的可配置项——本表 Object.freeze、无 setter、不进 loadConfig
//（tests/unit/platform/limits.test.js 断言 loadConfig 键集不含并发/限速项）。
// GM-196（seq 821）＝限速与节流保持既有机制、无新造数值：冷却时长一律取平台 Retry-After
//（http-get 只采集不判定，见 http-get.js collectHeaders），退避/重试由既有可恢复机制承载——
// 因此本表不含任何限速秒数/退避秒数（limits.test.js 以键集枚举断言 0 命中）。
export const LIMITS = Object.freeze({
  // R09-PORT-01：「最多8个候选专用代理端口（旧源码候选7911～7918，实际可用数可能少于8）」
  PORT_CANDIDATES: Object.freeze([7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]),
  // R09-PORT-01：「依次尝试最多4个不同备用端口」
  MAX_ALTERNATE_PORTS: 4,
  // R09-IMAGE-SHARED-03（GM-189 后发例外，定点覆盖旧「每口2个传输槽」）：「每个经过身份、
  // Cookie/权限、网络与冷却验证的端口，合计最多允许3个正在进行的图片传输」——封面/预览/原图
  // 共争总额，不是各类各3。
  IMAGE_SLOTS_PER_PORT: 3,
  // R09-IMAGE-SHARED-03：「八口均可用时图片传输理论槽总数最多24」——8×3 推导值，仅作上界，
  // 不承诺 24 路同时活动或吞吐量。
  THEORETICAL_SLOT_CAP: 24,
  // R09-PORT-01：「每出口常规Ajax最多3个在途」
  AJAX_CONCURRENCY_PER_PORT: 3,
  // R09-PORT-01 慢批阈值与重叠上限，间隔按 2026-12-14 裁定。
  AJAX_SLOW_BATCH_MIN_SIZE: 100,
  AJAX_SLOW_BATCH_MAX_OVERLAP: 2,
  AJAX_SLOW_BATCH_MIN_INTERVAL_MS: 1600,
  // R09-PORT-01：「>150图片批次起始间隔至少1秒」
  IMAGE_LARGE_BATCH_MIN_SIZE: 150,
  IMAGE_LARGE_BATCH_MIN_INTERVAL_MS: 1000,
});

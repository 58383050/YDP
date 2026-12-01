// seq 819 GM-189 / 821 GM-196 判定：参数表逐项溯源、无第二套数值、无新增设置项。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { loadConfig } from '../../../src/server/config.js';

test('819(1) 键集封闭：每一取值都在 R09-PORT-01 / R09-IMAGE-SHARED-03 原文内有名有据', () => {
  assert.deepEqual(Object.keys(LIMITS).sort(), [
    'AJAX_CONCURRENCY_PER_PORT',
    'AJAX_SLOW_BATCH_MAX_OVERLAP',
    'AJAX_SLOW_BATCH_MIN_INTERVAL_MS',
    'AJAX_SLOW_BATCH_MIN_SIZE',
    'IMAGE_LARGE_BATCH_MIN_INTERVAL_MS',
    'IMAGE_LARGE_BATCH_MIN_SIZE',
    'IMAGE_SLOTS_PER_PORT',
    'MAX_ALTERNATE_PORTS',
    'PORT_CANDIDATES',
    'THEORETICAL_SLOT_CAP',
  ]);
});

test('819(1)(2) 取值与后发例外原文一一对应，不另立第二套数值', () => {
  // R09-PORT-01：「最多8个候选专用代理端口（旧源码候选7911～7918）」
  assert.deepEqual([...LIMITS.PORT_CANDIDATES], [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]);
  // R09-PORT-01：「最多4个不同备用端口」
  assert.equal(LIMITS.MAX_ALTERNATE_PORTS, 4);
  // R09-IMAGE-SHARED-03（后发覆盖旧每口2槽）：「合计最多允许3个正在进行的图片传输」
  assert.equal(LIMITS.IMAGE_SLOTS_PER_PORT, 3);
  // R09-IMAGE-SHARED-03：「八口均可用时图片传输理论槽总数最多24」
  assert.equal(LIMITS.THEORETICAL_SLOT_CAP, 24);
  assert.equal(LIMITS.THEORETICAL_SLOT_CAP, LIMITS.PORT_CANDIDATES.length * LIMITS.IMAGE_SLOTS_PER_PORT);
  // R09-PORT-01：「每出口常规Ajax最多3个在途、>100批次slow最多2个重叠和间隔1.8秒」
  assert.equal(LIMITS.AJAX_CONCURRENCY_PER_PORT, 3);
  assert.equal(LIMITS.AJAX_SLOW_BATCH_MIN_SIZE, 100);
  assert.equal(LIMITS.AJAX_SLOW_BATCH_MAX_OVERLAP, 2);
  assert.equal(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS, 1800);
  // R09-PORT-01：「>150图片批次起始间隔至少1秒」
  assert.equal(LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE, 150);
  assert.equal(LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS, 1000);
});

test('819(3) 例外不扩大适用面：表内无 Pixiv 端口池/图片池之外的并发项', () => {
  for (const key of Object.keys(LIMITS)) {
    assert.match(
      key,
      /^(PORT_CANDIDATES|MAX_ALTERNATE_PORTS|IMAGE_SLOTS_PER_PORT|THEORETICAL_SLOT_CAP|AJAX_|IMAGE_LARGE_BATCH_)/,
      key,
    );
  }
});

test('819(4)+821(2) 无新增可配置项：LIMITS 冻结、loadConfig 键集不含并发/限速项', async () => {
  assert.equal(Object.isFrozen(LIMITS), true);
  assert.equal(Object.isFrozen(LIMITS.PORT_CANDIDATES), true);
  const cfg = loadConfig({ R275_DATA_DIR: undefined }, { configFile: fileURLToPath(new URL('./no-such-config.json', import.meta.url)) });
  assert.deepEqual(Object.keys(cfg).sort(), [
    'credentialKey',
    'dataDir',
    'dbFile',
    'host',
    'libraryRoot',
    'platformBaseUrl',
    'port',
    'staticRoot',
  ]);
});

test('821(1) 限速/退避秒数 0 命中：GM-196 无新造数值，冷却时长只来自 Retry-After', () => {
  for (const key of Object.keys(LIMITS)) {
    assert.doesNotMatch(key, /COOLDOWN|BACKOFF|RETRY|THROTTLE|RATE_/, key);
  }
  // 慢批/大批次间隔是调度间隔参数（R09-PORT-01 原文明文），非限速冷却参数——上面键名负向 +
  // 下面值域正向双证：表内不存在以「冷却秒数」身份出现的取值。
  assert.deepEqual(
    Object.values(LIMITS)
      .filter((v) => typeof v === 'number')
      .sort((a, b) => a - b),
    [2, 3, 3, 4, 24, 100, 150, 1000, 1800],
  );
});

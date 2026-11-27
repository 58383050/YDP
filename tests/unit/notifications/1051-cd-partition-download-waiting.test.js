// seq 1051 (G27): C01—C03、D01—D03 不入栏；C04 无网络时的下载等待恢复进普通区。
import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneOf } from '../../../src/server/notifications/zone-registry.js';
import { buildCards } from '../../../src/server/notifications/cards.js';

const failed = (workId, error) => ({ workId, pageIndex: 0, status: 'failed', attempts: 2, error });

test('B08-1051 C01—C03、D01—D03 不入栏，C04 入普通区', () => {
  for (const code of ['C01', 'C02', 'C03', 'D01', 'D02', 'D03']) assert.equal(zoneOf(code), 'none', code);
  assert.equal(zoneOf('C04'), 'normal');
});

test('B08-1051 网络类错误的失败待重试行出 C04', () => {
  const errors = [
    'download_http_connection', 'download_http_timeout', 'download_http_200',
    'download_connection', 'download_timeout', 'download_idle_timeout', 'download_read_failed',
  ];
  const cards = buildCards({ downloadRows: errors.map((error, i) => failed(i + 1, error)) });
  assert.equal(cards.length, errors.length);
  assert.deepEqual([cards[0].code, cards[0].key, cards[0].count, cards[0].state], ['C04', 'C04:1#0', 2, 'failed']);
});

test('B08-1051 C04_DISK_ERROR 写盘、验图、尺寸与 HTTP 拒绝不投影为 C04', () => {
  const errors = [
    'ENOSPC', 'EACCES', 'EPERM', 'download_http_404', 'download_http_403', 'download_http_503',
    'download_alternate_not_smaller', 'download_size_mismatch', 'download_failed',
  ];
  assert.deepEqual(buildCards({ downloadRows: errors.map((error, i) => failed(i + 1, error)) }), []);
});

test('B08-1051 断网的来源等待行出 C04，无尝试次数按一次计', () => {
  const cards = buildCards({
    downloadRows: [{ workId: 9, pageIndex: 2, status: 'waiting', error: 'download_connection' }],
  });
  assert.deepEqual(cards.map((card) => [card.key, card.count, card.state]), [['C04:9#2', 1, 'waiting']]);
});

test('B08-1051 在传、排队与非断网的来源等待行不出卡', () => {
  assert.deepEqual(buildCards({
    downloadRows: [
      { workId: 1, pageIndex: 0, status: 'running', attempts: 1, error: 'download_http_connection' },
      { workId: 2, pageIndex: 0, status: 'pending', attempts: 1, error: 'download_http_connection' },
      { workId: 3, pageIndex: 0, status: 'waiting' },
    ],
  }), []);
});

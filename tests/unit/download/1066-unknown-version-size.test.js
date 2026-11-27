// 1066：没有体积证据的小版不得被选为「更小」——缺失不能折算成 0。
import test from 'node:test';
import assert from 'node:assert/strict';
import { selectDownloadVersion } from '../../../src/server/download/source-selection.js';

test('1066 小版缺体积证据时不误选，按原图安全流式', () => {
  const selected = selectDownloadVersion({
    candidates: [
      { type: 'original', url: 'https://yande.re/900.png', size: 40 * 1024 * 1024, width: 2000, height: 1000 },
      { type: 'jpeg', url: 'https://yande.re/900.jpg', size: null, width: 2000, height: 1000 },
    ],
  });
  assert.equal(selected.url, 'https://yande.re/900.png', '无体积证据的小版不得被选中');
  assert.equal(selected.lossy, false);
  assert.equal(selected.stream, true, '超阈值原图走安全流式');
});

test('1066 小版体积缺失（空串/NaN）同样不构成更小依据', () => {
  for (const size of ['', undefined, Number.NaN, 'unknown']) {
    const selected = selectDownloadVersion({
      candidates: [
        { type: 'original', url: 'https://yande.re/901.png', size: 40 * 1024 * 1024, width: 2000, height: 1000 },
        { type: 'jpeg', url: 'https://yande.re/901.jpg', size, width: 2000, height: 1000 },
      ],
    });
    assert.equal(selected.url, 'https://yande.re/901.png', `size=${String(size)} 不得被当成更小`);
  }
});

test('1066 有体积证据的同尺寸小版仍优先（正例不退化）', () => {
  const selected = selectDownloadVersion({
    candidates: [
      { type: 'original', url: 'https://yande.re/902.png', size: 40 * 1024 * 1024, width: 2000, height: 1000 },
      { type: 'jpeg', url: 'https://yande.re/902.jpg', size: 10 * 1024 * 1024, width: 2000, height: 1000 },
    ],
  });
  assert.equal(selected.url, 'https://yande.re/902.jpg');
  assert.equal(selected.lossy, true);
});

// seq 34 (G-CAND-39=B): 不新增任务完成声音提示。负向：src/ 音频面 0 命中。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dirname, '../../../src');
const AUDIO = /\bAudio\b|AudioContext|playSound|\.mp3\b|\.wav\b|<audio\b/;

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : [full];
  });
}

test('B08-34 src/ 无音频构造、播放调用与音频资源', () => {
  const all = files(SRC);
  assert.ok(all.length > 0);
  assert.deepEqual(all.filter((file) => /\.(mp3|wav|ogg)$/i.test(file)), []);
  assert.deepEqual(
    all.filter((file) => /\.(js|mjs|vue|html|css|json)$/.test(file) && AUDIO.test(fs.readFileSync(file, 'utf8'))),
    [],
  );
});

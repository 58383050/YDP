// 第4阶段（用户 2026-12-19 裁决）：三站依次实际完成且都无结果后，把杂图移到
// 「该杂图目录的 not found 子文件夹」；区分网络/配额/请求失败与真正无结果，
// 保持文件和记录一致，避免重复/覆盖；确认同簇成员一起移动，近似成员不冒充同簇。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/misc-search/not-found-move.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const MODULE = new URL('../../../src/server/misc-search/not-found-move.js', import.meta.url);
const load = () => import(MODULE.href);

const attempt = (sourceId, status = 'ok', verdict = 'none') => ({ sourceId, status, verdict, candidates: [] });
const completedNoMatch = (imageId, extra = {}) => ({
  imageId,
  relPath: `${imageId}.png`,
  status: 'no_match',
  attempts: [attempt('yande'), attempt('iqdb'), attempt('saucenao')],
  notQueried: [],
  ...extra,
});

test('第4阶段 not found：只有三站都实际完成且都无结果才移动', async () => {
  const { planNotFoundMoves } = await load();
  const images = [
    completedNoMatch(1),
    completedNoMatch(2, { status: 'failed', attempts: [attempt('yande'), attempt('iqdb', 'error'), attempt('saucenao')] }),
    completedNoMatch(3, { status: 'conflict' }),
    completedNoMatch(4, { status: 'verified' }),
    completedNoMatch(5, { status: 'pending', attempts: [] }),
    completedNoMatch(6, { attempts: [attempt('yande'), attempt('iqdb')] }), // 第三站未实际查询
    completedNoMatch(7, { notQueried: [{ sourceId: 'saucenao', reason: 'stopped_after_verified' }] }),
  ];
  const plan = planNotFoundMoves({ images });
  assert.deepEqual(plan.map((move) => move.imageId), [1], '网络失败/冲突/已核实/未完成/少一站都不移动');
  assert.equal(plan[0].from, '1.png');
  assert.equal(plan[0].to, 'not found/1.png');
});

test('第4阶段 not found：确认同簇成员一起移动；任一成员未完成则整簇不动', async () => {
  const { planNotFoundMoves } = await load();
  const images = [completedNoMatch(11), completedNoMatch(12), completedNoMatch(13), completedNoMatch(14)];
  const clusters = [
    { id: 'c1', memberImageIds: [11, 12] },
    { id: 'c2', memberImageIds: [13, 14] },
  ];
  // c2 里 14 只有两站结果 → 不能代表整簇「三站均无结果」，整簇保持原状。
  images[3] = completedNoMatch(14, { attempts: [attempt('yande'), attempt('iqdb')] });
  const plan = planNotFoundMoves({ images, clusters });
  assert.deepEqual(plan.map((move) => move.imageId).sort(), [11, 12], '确认同簇一起移动，未确认整簇不动');
});

test('第4阶段 not found：真实文件移动到 not found 子目录，保留相对层级且不改内容', async (t) => {
  const { applyNotFoundMoves } = await load();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-notfound-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'sub'));
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#123456' } }).png().toBuffer();
  fs.writeFileSync(path.join(root, 'sub', 'a.png'), png);
  const results = applyNotFoundMoves({ rootPath: root, moves: [{ imageId: 21, from: 'sub/a.png', to: 'not found/sub/a.png' }] });
  assert.deepEqual(results, [{ imageId: 21, moved: true, to: 'not found/sub/a.png' }]);
  assert.equal(fs.existsSync(path.join(root, 'sub', 'a.png')), false, '原位置不得残留');
  assert.deepEqual(fs.readFileSync(path.join(root, 'not found', 'sub', 'a.png')), png, '内容必须原样');
});

test('第4阶段 not found：目标已存在时绝不覆盖，返回真实原因并保留原文件', async (t) => {
  const { applyNotFoundMoves } = await load();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-notfound-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'not found'), { recursive: true });
  fs.writeFileSync(path.join(root, 'a.png'), 'new-content');
  fs.writeFileSync(path.join(root, 'not found', 'a.png'), 'existing-content');
  const [result] = applyNotFoundMoves({ rootPath: root, moves: [{ imageId: 31, from: 'a.png', to: 'not found/a.png' }] });
  assert.deepEqual(result, { imageId: 31, moved: false, reason: 'target_exists' });
  assert.equal(fs.readFileSync(path.join(root, 'a.png'), 'utf8'), 'new-content');
  assert.equal(fs.readFileSync(path.join(root, 'not found', 'a.png'), 'utf8'), 'existing-content', '既有文件不得被覆盖');
});

test('第4阶段 not found：重复执行幂等——已移动到同一目标的文件不再次移动', async (t) => {
  const { applyNotFoundMoves } = await load();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-notfound-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'b.png'), 'done');
  fs.mkdirSync(path.join(root, 'not found'));
  fs.writeFileSync(path.join(root, 'not found', 'b.png'), 'done');
  const [result] = applyNotFoundMoves({ rootPath: root, moves: [{ imageId: 32, from: 'b.png', to: 'not found/b.png' }] });
  assert.deepEqual(result, { imageId: 32, moved: false, reason: 'already_moved' });
  assert.equal(fs.readFileSync(path.join(root, 'not found', 'b.png'), 'utf8'), 'done');
});

test('第4阶段 not found：源文件缺失且目标不存在时报文件缺失，不制造假移动', async (t) => {
  const { applyNotFoundMoves } = await load();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-notfound-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const [result] = applyNotFoundMoves({ rootPath: root, moves: [{ imageId: 33, from: 'gone.png', to: 'not found/gone.png' }] });
  assert.deepEqual(result, { imageId: 33, moved: false, reason: 'file_missing' });
  assert.equal(fs.existsSync(path.join(root, 'not found', 'gone.png')), false);
});

// 第4阶段（用户 2026-12-19 裁决）：杂图相似簇的「送反查代表」选择。
// 规则原文：复用瀑布流相似度算法及同一阈值；同一簇只选择分辨率最高的图片发送三站反查，
// 保存簇成员与实际检索结果的对应关系，避免重复消耗外站配额。
// 「分辨率最高」按总像素（宽×高）比较；总像素相同必须有稳定唯一结果，不能随枚举顺序漂移。
// 阈值只有一份：相似判定仍读 similarity/comparator.js 的 CONSTANTS，本模块不另立配置。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/misc-search/cluster-representative.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONSTANTS } from '../../../src/server/similarity/comparator.js';

const MODULE = new URL('../../../src/server/misc-search/cluster-representative.js', import.meta.url);
const load = () => import(MODULE.href);

const image = (imageId, width, height) => ({ imageId, relPath: `${imageId}.png`, width, height });

test('第4阶段 簇代表：按总像素选最大，不按长边或单边', async () => {
  const { pickRepresentative } = await load();
  const members = [
    image(1, 1600, 900), // 1,440,000
    image(2, 1000, 1600), // 1,600,000
    image(3, 2000, 700), // 1,400,000
  ];
  assert.equal(pickRepresentative(members).imageId, 2);
  assert.equal(pickRepresentative([image(4, 800, 600), image(5, 900, 900)]).imageId, 5);
});

test('第4阶段 簇代表：总像素相同也只有一个稳定结果，且与输入顺序无关', async () => {
  const { pickRepresentative } = await load();
  const a = image(11, 1200, 800);
  const b = image(12, 800, 1200);
  const first = pickRepresentative([a, b]).imageId;
  const second = pickRepresentative([b, a]).imageId;
  assert.equal(first, second, '同像素时不得随数组顺序改选');
  assert.ok([11, 12].includes(first));
  const repeated = Array.from({ length: 5 }, () => pickRepresentative([b, a]).imageId);
  assert.equal(new Set(repeated).size, 1);
});

test('第4阶段 簇代表：未知尺寸不冒充最大；整簇未知时才按稳定序选一张', async () => {
  const { pickRepresentative } = await load();
  const known = image(21, 1000, 1000);
  const unknown = image(22, null, null);
  assert.equal(pickRepresentative([unknown, known]).imageId, 21);
  const onlyUnknown = [image(31, null, null), image(32, null, null)];
  const chosen = pickRepresentative(onlyUnknown).imageId;
  assert.ok([31, 32].includes(chosen));
  assert.equal(pickRepresentative([image(32, null, null), image(31, null, null)]).imageId, chosen);
});

test('第4阶段 簇代表：一簇一次查询，簇成员映射随结果一起交出', async () => {
  const { planClusterQueries } = await load();
  const clusters = [
    { id: 'c1', members: [image(41, 1000, 800), image(42, 1600, 900)] },
    { id: 'c2', members: [image(43, 700, 700)] },
  ];
  const plan = planClusterQueries(clusters);
  assert.equal(plan.length, 2, '每簇只发一次查询');
  assert.deepEqual(plan.map((entry) => entry.imageId), [42, 43]);
  assert.deepEqual(plan[0].memberImageIds, [41, 42], '簇成员映射必须保留');
  assert.deepEqual(plan[1].memberImageIds, [43]);
  assert.equal(new Set(plan.map((entry) => entry.imageId)).size, plan.length, '同一图片不得重复发送');
});

test('第4阶段 簇代表：复用 comparator 的同一份阈值，不出现第二套相似配置', () => {
  const text = fs.readFileSync(new URL('../../../src/server/misc-search/cluster-representative.js', import.meta.url), 'utf8');
  assert.match(text, /similarity\/comparator\.js/, '阈值来源必须是既有 comparator');
  assert.doesNotMatch(text, /maxPhashDistance\s*:/, '不得在本模块重新声明相似阈值');
  assert.equal(CONSTANTS.schema, 'gm085-legacy-similarity-v1');
  assert.ok(Object.isFrozen(CONSTANTS));
});

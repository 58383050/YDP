// B06 M3 seq 749 (GM-307): 占位态仍可点进详情，先显示已有元数据，图片加载后自动呈现。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('749 WaterfallCard 占位态保持 click open 进详情，且来源/角标元数据独立于 coverUrl 渲染', () => {
  const cardVue = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  // 占位 div 保留 data-testid="card-cover" 与 @click="$emit('open', card)"
  assert.match(cardVue, /<div[\s\S]*v-else[\s\S]*data-testid="card-cover"[\s\S]*@click="\$emit\('open',\s*card\)"/);
  // 来源与角标元数据直接渲染，不以 coverUrl 为前提
  assert.match(cardVue, /<div v-if="sourceId" class="posts-image-type"[^>]*data-testid="card-source"/);
  assert.match(cardVue, /<div v-if="badge" class="posts-image-wh" data-testid="card-status"/);
});

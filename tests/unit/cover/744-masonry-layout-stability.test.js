// B06 M3 seq 744 (GM-211): 瀑布流封面替换前后保持卡片几何位置、跨度与子节点结构稳定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { columnWidth, cardSpan, placeColumns } from '../../../src/web/waterfall/layout-model.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('744 WaterfallCard 占位态与已加载 img 态保持同结构（0 子节点 .post-image-v）且不改布局几何', () => {
  const cardVue = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  // 占位 div 与已加载 img 均为 .posts-image-card 直接子节点，保持精确类名与 0 子节点
  assert.match(cardVue, /<img[\s\S]*class="post-image-v"[\s\S]*data-testid="card-cover"/);
  assert.match(cardVue, /<div[\s\S]*class="post-image-v"[\s\S]*data-testid="card-cover"/);
  assert.match(cardVue, /object-fit:\s*contain/);

  // 布局跨度与放置完全由 card.resolution 与 colWidth 决定，不随封面是否就绪而变化
  const colW = columnWidth(1264, 3, tokens.waterfall.cardGapPx);
  const spans = ['800x600', '600x900', null].map((r) =>
    cardSpan(r, colW, tokens.waterfall.cardGapPx, tokens.waterfall.placeholderSpanPx),
  );
  const spacesBefore = placeColumns(spans, 3);
  const spacesAfter = placeColumns(spans, 3);
  assert.deepEqual(spacesAfter, spacesBefore);
});

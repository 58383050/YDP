// 493（G-CAND-514）：原有合作/图源错误人工审核界面低频使用，直接复用兼容的现行 UI；
// ③「G513 的选择即存及可靠撤销」未完整成立（备注保存缺撤销/审计，细节单处表示见 seq 492）。
// 本条核前端复用面：备注保存成功后提供可发现的撤销入口，且沿用现行审核页构件（不新建第二套 UI）。
// 备注编辑与撤销自成一件（NoteEditor，492/493 的功能边界；ReviewItem 只持有当前备注原文），
// 断言目标随之落在该组件＋卡片组合处，义务不变。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readNote = () => readFileSync('src/web/review/NoteEditor.vue', 'utf8');
const readItem = () => readFileSync('src/web/review/ReviewItem.vue', 'utf8');

test('493 备注保存后提供可发现的撤销入口，且经服务端撤销端点恢复', () => {
  const note = readNote();
  assert.match(note, /data-testid="review-note-undo"/, '备注撤销入口必须可见');
  assert.match(note, /\/api\/review\/items\/\$\{this\.item\.id\}\/note-undo/, '撤销必须走真实服务端端点');
  // 撤销结果如实反馈（成功文案与失败原文分别呈现，不假装已撤销）
  assert.match(note, /备注撤销未执行/);
  assert.match(note, /已撤销备注修改并恢复原值/);
  // 该组件由审核单卡片实际挂载（复用现行卡片，不新建第二套审核页）
  assert.match(readItem(), /<NoteEditor\b/);
});

test('493 复用现行审核页构件：备注输入/结论下拉/证据面板/结论撤销入口仍在，不新建第二套 UI', () => {
  const note = readNote();
  const item = readItem();
  assert.match(note, /data-testid="review-note"/);
  assert.match(note, /data-testid="review-note-save"/);
  assert.match(item, /data-testid="review-verdict"/);
  assert.match(item, /data-testid="review-undo"/);
  assert.match(item, /<EvidencePanel\b/);
  // 结论选择即存（492(1)）不被改成「先选再点保存」
  assert.match(item, /@change="apply"/);
});

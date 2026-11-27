import fs from 'node:fs';
import crypto from 'node:crypto';

const path = 'artifacts/B05/m5-plan.md';
let text = fs.readFileSync(path, 'utf8');
const before = crypto.createHash('sha256').update(text, 'utf8').digest('hex');

const edits = [
  [
    '允许逐对推进（写配对、物化簇、簇集合变化时发 similarity-group（消费动作＝§2.6））',
    '允许逐对推进（写配对、物化簇、live 投影相对上一次已发投影变化时发 similarity-group（消费动作＝§2.6））',
  ],
  [
    '每簇演进落账即发 group 信号（消费动作＝§2.6）',
    '每次 live 投影相对上一次已发投影变化即发 group 信号（消费动作＝§2.6）',
  ],
  [
    '每簇演进落账恰发一条 `similarity-group`',
    '每次 live 投影相对上一次已发投影变化恰发一条 `similarity-group`',
  ],
  [
    '写配对、物化簇、簇集合变化时发 similarity-group（消费动作＝§2.6；合法逐对进展不被吞）',
    '写配对、物化簇、live 投影相对上一次已发投影变化时发 similarity-group（消费动作＝§2.6；合法逐对进展不被吞）',
  ],
  [
    'group 按真实簇事件发出（消费动作＝§2.6）',
    'group 按 live 投影相对上一次已发投影变化发出（消费动作＝§2.6）',
  ],
  [
    '两者均判 true（不再出现「恢复只认 (a)」的第二判据）',
    '两者均判 true（recovery_d=true／derivation_d=true／same=true；不再出现「恢复只认 (a)」的第二判据）',
  ],
  [
    'WaterfallPage 卸载后 session 仍消费完成事件 → notify 恰 1 次、游标推进、无页面 refresh；重新进入不重放',
    'WaterfallPage 卸载后 session 仍消费完成事件 → mounted=false、cursorAdvanced=1、replay=0（notify 恰 1 次、游标推进、无页面 refresh；重新进入不重放）',
  ],
];

let applied = 0;
let already = 0;
for (const [oldText, newText] of edits) {
  const oldHits = text.split(oldText).length - 1;
  const newHits = text.split(newText).length - 1;
  if (oldHits === 1) {
    text = text.replace(oldText, newText);
    applied += 1;
  } else if (newHits === 1) {
    already += 1;
  } else {
    throw new Error(`neither old nor new text found exactly once: ${oldText.slice(0, 48)}`);
  }
}

fs.writeFileSync(path, text, 'utf8');
const after = crypto.createHash('sha256').update(text, 'utf8').digest('hex');
console.log(`R9_APPLY edits=${edits.length} applied=${applied} already=${already} before=${before} after=${after} bytes=${Buffer.byteLength(text, 'utf8')}`);

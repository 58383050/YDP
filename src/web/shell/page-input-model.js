// B05 M3 页码草稿解析（seq 114/117；方案 §5.2 两阶段有界解析）。
// 阶段一 · 整串白名单：一次性扫全串（不受 17 位限），每个字符都必须是 ASCII 0-9；
//   出现任何其他字符（e/E、+、-、.、空白、字母、汉字、Unicode 数字、标点、零宽字符）一律
//   invalid，不做字符抽取或清洗——「11111111111111111e1」必须整段拒绝，不静默取前 17 位。
// 阶段二 · 有界数值转换：跳过前导零（不计位数），从首个非零位起最多比 16 位有效位：
//   ≤15 位，或 16 位且字典序 ≤ '9007199254740991' → valid；更多有效位 → overflow。
//   overflow 不是非法输入：提交时映射 Number.MAX_SAFE_INTEGER，由服务端夹到真末页。
const MAX_SAFE_TEXT = '9007199254740991';

export function acceptsDraftText(text) {
  return /^[0-9]*$/.test(text);
}

export function parseDraft(text) {
  const raw = typeof text === 'string' ? text : '';
  // 阶段一：整串白名单（空串单独为可编辑、不可提交的 empty）。
  if (raw === '') return { kind: 'empty' };
  if (!acceptsDraftText(raw)) return { kind: 'invalid' };

  // 阶段二：前导零不参与计数；全零＝页码从 1 起，判 invalid。
  const digits = raw.replace(/^0+/, '');
  if (digits === '') return { kind: 'invalid' };
  if (digits.length > 16) return { kind: 'overflow' };
  if (digits.length === 16 && digits > MAX_SAFE_TEXT) return { kind: 'overflow' };
  // 到这里有效位 ≤16 且不超过安全整数上界，Number 转换精确（不读第 17/18 位）。
  return { kind: 'valid', page: Number(digits) };
}

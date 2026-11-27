// 发射口闸门（第 1／4 层的唯一实现）：两个 codex 启动器在 spawn 之前调用这里。
// 判据 = tools/check-dispatch.mjs --strict（五项头 + 范围块三判 + 非引用行改法词）。
// R6：不提供任何跳过开关——没有环境变量、没有参数、没有文件名约定能关掉它。
// R10 只表示「不追判旧单的历史」：旧单不被改写、不被补块、不被事后判罪；
//      但一旦有人拿旧单再发起一次启动，它同样要过闸——R7 明确写了首轮生效会让旧派单发不出去，这是预期行为。
const { spawnSync } = require('child_process');
const path = require('path');

const GATE = path.join(__dirname, '..', 'check-dispatch.mjs');

// 返回 { ok, output }：ok=false 时调用方必须不 spawn 并以非 0 退出。
function enforceLaunchGate(promptFile) {
  const abs = path.resolve(promptFile);
  const r = spawnSync(process.execPath, [GATE, '--strict', abs], { encoding: 'utf8' });
  const output = (r.stdout || '') + (r.stderr || '');
  return { ok: r.status === 0, output };
}

module.exports = { enforceLaunchGate };

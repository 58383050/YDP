// 平台事实日志（seq 812/813/90/1081 的可读事实载体；二审 r4 D5、r5 B2）。
// 登录失效/恢复、启动查新轮次与未完成核验（pending）等进程内事实的唯一持久载体：
// 追加写 JSONL，一行一条。生产写入方：main.js 组合根、refresh.js；读取面由恢复链
// （refresh.js 启动轮）消费 pending 事实。
// 不是第二事实源：会话状态在 sessions、账号状态在 platform_account——本件只落
// 「事实发生过」的事件流（同一事实不在多处重复表示，§2.3 不落盘运行态不违反）。
import fs from 'node:fs';
import path from 'node:path';

export function createFactJournal({ file }) {
  function append(fact) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify({ at: Date.now(), ...fact })}\n`);
  }

  function read() {
    try {
      return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  return { append, read };
}

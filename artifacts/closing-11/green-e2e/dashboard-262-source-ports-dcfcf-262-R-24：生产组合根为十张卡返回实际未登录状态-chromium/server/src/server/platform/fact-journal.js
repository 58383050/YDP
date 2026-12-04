// 平台事实日志（seq 812/813/90/1081 的可读事实载体；二审 r4 D5、r5 B2）。
// 登录失效/恢复、启动查新轮次与未完成核验（pending）等进程内事实的唯一持久载体：
// 追加写 JSONL，一行一条。本批交付的是写入侧（生产写入方：main.js 组合根、refresh.js）；
// 消费侧（恢复重试 RUN-04、失效提示面）属 B06/B08——读取面待其承接时随消费者落盘
// （r5 B2：不存在无生产读者的 read 公开面；文件本身就是可读载体，消费方直接按行读）。
// 不是第二事实源：会话状态在 sessions、账号状态在 platform_account——本件只落
// 「事实发生过」的事件流（同一事实不在多处重复表示，§2.3 不落盘运行态不违反）。
import fs from 'node:fs';
import path from 'node:path';

export function createFactJournal({ file }) {
  function append(fact) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify({ at: Date.now(), ...fact })}\n`);
  }

  return { append };
}

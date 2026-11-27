// B05 M5 整改 r16-b01（二审 r9 F-01）：整轮完成刷新的重取策略。
// 完成刷新被并发的保位刷新抢先时，服务端已提交的是更新的版本，本次完成的响应只是「已被取代」，
// 不等于「本次完成已应用」——页面可能停在保位刷新落下的页（如 page=2），违反 GM-319 回第 1 页。
// 这里只回答一个问题：这次完成要不要再发一次刷新。退出一看提交成功、二看调用方的「仍属本视图」。
// 「是否已应用」的唯一判据仍是刷新通道的提交结果，本模块不另存已应用标记、不轮询定时器。
export async function runCompletionRefresh({ refresh, stillOurs }) {
  for (;;) {
    const result = await refresh();
    if (result === 'applied') return true;
    // 失败不重取：由正常入口（下一次事件／勾选变化）重试，与本策略无关。
    if (result !== 'superseded' || !stillOurs()) return false;
  }
}

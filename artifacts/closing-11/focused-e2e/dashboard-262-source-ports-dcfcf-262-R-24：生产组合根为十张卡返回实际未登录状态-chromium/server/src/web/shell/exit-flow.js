// B05 M3 S12 前端（seq 109；方案 §5.4）：确认框开合 + 先退订 SSE 再 POST。
// 不直接杀进程、不按进程名匹配；收到 {ok:true} 才算退出，失败/断连如实报错并保持界面可操作。
// 状态是本流程唯一持有（confirmOpen/phase/error），组件只读；取消＝不发请求、不动任何状态。
import Vue from 'vue';
import { close as closeStream, stream as openStream } from './panel-stream.js';

const state = Vue.observable({
  confirmOpen: false,
  phase: 'idle', // idle | exiting | failed | exited
  error: '',
});

export function getExitState() {
  return state;
}

// 一次明确点击：只打开确认框，不发请求。
export function requestExit() {
  if (state.phase === 'exiting') return;
  state.error = '';
  state.confirmOpen = true;
}

// 取消：不动页面、勾选、筛选、任务、锚点；失败后取消也回到可操作态。
export function cancelExit() {
  if (state.phase === 'exiting') return;
  state.confirmOpen = false;
  state.phase = 'idle';
  state.error = '';
}

// 确认：先退订 EventSource（避免排空窗口内自动重连产生新在途请求），再 POST /api/exit。
// {ok:false} → 重开推送并显示原因；连接中断 → 不判成功。
export async function confirmExit() {
  if (state.phase === 'exiting') return { ok: false, error: 'exit_in_progress' };
  state.phase = 'exiting';
  state.error = '';
  closeStream();
  try {
    const res = await fetch('/api/exit', { method: 'POST' });
    const body = await res.json().catch(() => null);
    if (!res.ok || body?.ok !== true) {
      const error = body?.error ?? `HTTP ${res.status}`;
      openStream(); // 按登记表重放三个监听：推送恢复生效
      state.phase = 'failed';
      state.error = error;
      return { ok: false, error };
    }
    state.confirmOpen = false;
    state.phase = 'exited';
    return { ok: true };
  } catch {
    openStream();
    state.phase = 'failed';
    state.error = '已失去连接，请检查退出结果';
    return { ok: false, error: state.error };
  }
}

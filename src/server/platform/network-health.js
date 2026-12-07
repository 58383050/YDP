// S06 网络自愈四件（seq 1094；49 自愈替代能力；方案卷一 §1.1）。
// 四件能力在同一子系统：健康监测（verifyLine）、故障分类（行 11：与 failure 同一分类器——
// 源站资源授权 403/429 ≠ 出口故障）、线路验证与切换（pickHealthyLine）、安全回退（无健康线→null，
// 不采用故障线；绝不为通过检查放宽 403/429 判定）。
// 1094 (2) 无守护进程：本模块无定时器、无常驻循环——验证由调用方（adapters/refresh）在请求时刻触发。
// 1094 (3) 无专属操作页面：不注册任何路由。1094 (4) 无硬编码环境：线路与目标全由参数传入，
// 模块内无写死主机/端口（静态扫描断言）。
// 线路验证与端口池选口分属两规则族（行 11）：本模块只服务 egress={kind:'proxy'} 线路，
// 不替代 port-pool 的 {kind:'port'} 选口；两者共用唯一通道 http-get 与同一分类器。

import { httpGet } from './http-get.js';
import { outcomeFromResponse } from './failure.js';

// 线路故障（出口侧）＝连接建立失败/超时/读失败；源站授权/限流不是线路故障（不得因此换线）。
export function isLineFault(outcome) {
  return outcome === 'connection' || outcome === 'timeout' || outcome === 'read_failed';
}

// 健康监测＋故障分类：验证单条代理线路是否可达目标源站（CONNECT 隧道→源站→响应全程真实发生）。
// 返回 { ok, outcome, lineFault }：源站 403/429 → ok=false 但 lineFault=false（线路本身健康）。
export async function verifyLine(line, targetUrl) {
  const egress = line.egress ?? { kind: 'proxy', url: line.url };
  const res = await httpGet(targetUrl, { timeoutMs: 8000, egress });
  const outcome = outcomeFromResponse(res);
  return { ok: outcome === 'ok', outcome, lineFault: isLineFault(outcome) };
}

// 线路验证与切换：按候选顺序验证，取第一条健康线路；遇到源站授权/限流等非线路故障立即
// 停在当前线路（403/429 不得靠换线绕过）；只有线路故障才继续尝试下一条。全部线路故障时
// 返回 line=null（安全回退：不采用已验证故障的线路），由调用方交既有失败/恢复路径。
export async function pickHealthyLine(lines, targetUrl, { verify = verifyLine } = {}) {
  let last = null;
  for (const line of lines) {
    const verdict = await verify(line, targetUrl);
    if (verdict.ok) return { line, verdict };
    last = { line, verdict };
    if (!verdict.lineFault) return last;
  }
  return { line: null, verdict: last?.verdict ?? null };
}

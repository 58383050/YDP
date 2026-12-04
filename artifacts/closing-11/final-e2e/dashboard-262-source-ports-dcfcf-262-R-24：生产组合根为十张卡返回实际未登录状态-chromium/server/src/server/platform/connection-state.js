// 连接状态通道（seq 815/816，方案卷一 §1.1）：服务侧唯一职责＝ping 端点语义。
// 可达即应答 {connected:true}；「断链异常可见/恢复自动消隐」由前端轮询本端点承载
// （src/web/platform/ConnectionBanner.vue），服务端不建第二套连接状态机、无定时器
// （同 1094 (2) 无守护进程纪律）。
// 816 禁止面：不维护离线指令队列、不缓存重放、不代判任务完成——断链期间的点击由前端
// api.js「失败明示」路径处理，重连后不补发。
export function createConnectionState() {
  return {
    ping() {
      return { connected: true };
    },
  };
}

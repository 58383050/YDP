// B07：写请求响应丢失只证明结果未知（服务端可能已生效），不断言「未保存/未执行/失败」。
// ReviewItem / EvidencePanel / ReviewWorkbench 三处写链共用同一文案常量——同一事实
// 只有一个表示（项目最高要求第 5 项），不各自复制字符串。
export const UNKNOWN_RESULT = '提交结果未知（网络失败或响应无法解析），可能已生效；请刷新核对。';

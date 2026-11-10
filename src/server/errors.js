// 中性错误构造：与 http.js 的 err.status ?? 500 对齐，供身份域共用，避免各文件各写一份。
export function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

export function notFound(message) {
  const err = new Error(message);
  err.status = 404;
  return err;
}

// 409＝批准前提已变化（冲突暂停 / 不可撤销 / 批准清单失效 / 重复执行）；错误名透传可追溯。
export function conflict(message) {
  const err = new Error(message);
  err.status = 409;
  return err;
}

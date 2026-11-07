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

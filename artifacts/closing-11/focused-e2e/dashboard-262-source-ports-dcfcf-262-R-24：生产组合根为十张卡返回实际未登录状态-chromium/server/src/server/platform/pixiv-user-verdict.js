// R-07：Pixiv 画师存在性判定的唯一实现。适配器（反查）与存在性探测（多口复核）
// 都把各自的响应映射到同一纯函数，不各自重写「什么算存在」。
// 存在＝200 + error:false + body.userId 与请求 UID 精确相等；
// 查无＝404 + error:true + 站点专属正文；challenge / 其它一律不可判。
const PIXIV_MISSING_BODY = 'User has left pixiv or the user ID does not exist.';

// 站点风控信号：403/429 或 cf-mitigated:challenge 一律不作存在性结论。
// Y/D 的名称探测同样用这一判定，避免两处各写一遍。
export function isChallenge({ status, headers } = {}) {
  return status === 403 || status === 429 || headers?.cfMitigated === 'challenge';
}

function missingBody(body, message) {
  if (body === PIXIV_MISSING_BODY) return true;
  return message === PIXIV_MISSING_BODY && Array.isArray(body) && body.length === 0;
}

export function pixivUserVerdict({ uid, status, error, message, userId, body, headers }) {
  // R-05／R-06：登录受限优先于专属缺失正文；受限响应不得再看正文。
  if (headers?.requiresLogin) return { verdict: 'uncertain', reason: 'requires_login' };
  if (isChallenge({ status, headers })) return { verdict: 'uncertain', reason: 'challenge' };
  if (status === 404 && error === true && missingBody(body, message)) {
    return { verdict: 'absent', reason: 'pixiv_missing_user' };
  }
  if (status === 200 && error === false && String(userId ?? '') === String(uid)) {
    return { verdict: 'present', reason: 'user_id_match' };
  }
  return { verdict: 'uncertain', reason: status === 404 ? 'generic_404' : 'identity_mismatch' };
}

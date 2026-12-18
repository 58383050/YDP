import { activateSession, sessionAccountUid } from '../sessions.js';
import { decryptCredential } from './credential-cipher.js';

export function createStoredSessionVerifier({ repo, credentialKey, verify, isExiting, markSessionInvalid, now, publish, lapseOf }) {
  // @state-holder verified-account-credentials — online success for the current credential of each account.
  const verified = new Map();

  function recordVerified(platform, accountUid, iv) {
    if (!verified.has(platform)) verified.set(platform, new Map());
    verified.get(platform).set(accountUid, iv);
  }

  function forgetVerified(platform, accountUid) {
    if (accountUid == null) verified.delete(platform);
    else verified.get(platform)?.delete(accountUid);
  }

  function hasVerifiedAccount(platform, accountUid) {
    const iv = verified.get(platform)?.get(accountUid);
    if (!iv) return false;
    const account = repo.findActiveAccount(platform, accountUid);
    return Boolean(account && repo.loadCredential(account.id)?.iv === iv);
  }
  // 存储凭据的在线核验（复用路径；M5 refresh 逐账号核验也经此）：
  // 通过→激活（恢复时发布恢复事实）；requires_login→失效事实（812）＋会话失效。
  async function verifyStored(platform) {
    let result = { ok: false, reason: 'no_credential' };
    for (const account of repo.listStoredAccounts(platform)) {
      // Pixiv 保留首个成功会话并继续核验其他账号。D/Y 沿用首个成功即结束的恢复规则。
      const verdict = await verifyStoredAccount(platform, account, { preserveActive: result.ok });
      if (verdict.reason === 'verification_interrupted') return verdict;
      if (verdict.ok && platform !== 'P') return verdict;
      if (!result.ok) result = verdict;
    }
    return result;
  }

  async function verifyStoredAccount(platform, { id, accountUid }, { preserveActive = false } = {}) {
    const cred = repo.loadCredential(id);
    if (!cred) return { ok: false, reason: 'no_credential' };
    let cookies;
    try {
      cookies = decryptCredential(credentialKey, cred);
    } catch {
      markSessionInvalid(platform, accountUid);
      return { ok: false, reason: 'credential_unreadable' };
    }
    const activeUid = sessionAccountUid(platform);
    const verdict = await verify(platform, { cookies, uid: accountUid });
    if (isExiting() || sessionAccountUid(platform) !== activeUid) {
      return { ok: false, reason: 'verification_interrupted' };
    }
    if (repo.loadCredential(id)?.iv !== cred.iv) return { ok: false, reason: 'credential_changed' };
    if (verdict.ok && verdict.uid !== accountUid) return { ok: false, reason: 'identity_mismatch' };
    if (verdict.ok) {
      recordVerified(platform, accountUid, cred.iv);
      const keepActive = preserveActive && activeUid !== null && activeUid !== accountUid;
      const outcome = keepActive ? null : activateSession({
        platform,
        accountUid: verdict.uid,
        username: verdict.username,
        cookies,
        activatedAt: now(),
      });
      if (outcome === 'recovered' || lapseOf?.(platform, verdict.uid)) {
        publish({ type: 'login_restored', platform, accountUid: verdict.uid });
      }
      return { ok: true };
    }
    if (verdict.reason === 'requires_login') {
      // 812：实际登录状态失效→失效事实；展示面 B08（接缝，本批只落事实层）。
      markSessionInvalid(platform, accountUid);
    }
    return { ok: false, reason: verdict.reason };
  }

  async function restorePlatformSessions() {
    const platforms = new Set(repo.listAccounts().map(({ platform }) => platform));
    const results = await Promise.allSettled([...platforms].map(verifyStored));
    const failure = results.find(({ status }) => status === 'rejected');
    if (failure) throw failure.reason;
  }

  return { verifyStored, verifyStoredAccount, restorePlatformSessions, recordVerified, forgetVerified, hasVerifiedAccount };
}

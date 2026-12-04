import crypto from 'node:crypto';

export function encryptCredential(credentialKey, plaintext) {
  const key = crypto.createHash('sha256').update(credentialKey, 'utf8').digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return { cipher: Buffer.concat([enc, cipher.getAuthTag()]).toString('base64'), iv: iv.toString('base64') };
}

export function decryptCredential(credentialKey, { cipher, iv }) {
  const key = crypto.createHash('sha256').update(credentialKey, 'utf8').digest();
  const raw = Buffer.from(cipher, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(raw.subarray(raw.length - 16));
  return Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString('utf8');
}

import { setTimeout as delay } from 'node:timers/promises';

export async function retryImportWrite(write) {
  for (const backoff of [1000, 5000, 15000]) {
    try {
      return write();
    } catch (error) {
      if (error.errcode == null || (error.errcode & 0xff) !== 5) throw error;
      await delay(backoff);
    }
  }
  return write();
}

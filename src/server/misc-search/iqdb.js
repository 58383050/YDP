import { openAsBlob } from 'node:fs';
import { extname } from 'node:path';
import { httpPostForm } from '../platform/http-get.js';
import { outcomeFromResponse } from '../platform/failure.js';
import { workLinkOf } from '../platform/source-url.js';

const MAX_BYTES = 8 * 1024 * 1024;

function yandeMatches(html) {
  const posts = new Map();
  for (const anchor of html.matchAll(/<a\s[^>]*>/gi)) {
    const href = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(anchor[0]);
    const url = (href?.[1] ?? href?.[2] ?? href?.[3] ?? '').replace(/&amp;/g, '&');
    const work = workLinkOf(url);
    if (work?.source === 'Y') posts.set(work.workId, { kind: 'similar', workId: work.workId, url });
  }
  return [...posts.values()];
}

export function createIqdbSource(endpoint = 'https://yandere.iqdb.org/') {
  return {
    id: 'iqdb',
    async query(image) {
      let field;
      if (image.url) {
        field = ['url', image.url];
      } else {
        let blob;
        try {
          blob = await openAsBlob(image.path);
        } catch {
          return { status: 'error', reason: 'image_unreadable', candidates: [] };
        }
        if (blob.size > MAX_BYTES) return { status: 'error', reason: 'image_too_large', candidates: [] };
        field = ['file', blob, `image${extname(image.path)}`];
      }
      const response = await httpPostForm(endpoint, [field], { timeoutMs: 15_000 });
      const outcome = outcomeFromResponse(response);
      if (outcome !== 'ok') return { status: 'error', reason: outcome, candidates: [] };
      if (/botcheck=failed|search\s+failed|<div\s+class=["']err["']/i.test(response.body)) {
        return { status: 'error', reason: 'search_rejected', candidates: [] };
      }
      return { status: 'ok', candidates: yandeMatches(response.body) };
    },
  };
}

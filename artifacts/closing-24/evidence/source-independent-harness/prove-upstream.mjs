import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import sharp from 'sharp';
import { listenFree } from '../../../../tests/integration/_listen.js';

const frame = (size, background) => sharp({ create: { width: size, height: size, channels: 3, background } });
const prefix = { P: '', D: 'D_', Y: 'yande.re ' };
export const folderOf = (artist) => `cohort-${artist}`;

export async function startUpstream(cohort, library, stage, { ambiguousWork } = {}) {
  const [sample, jpeg, webp, red, blue, local] = await Promise.all([
    frame(64, 'red').jpeg().toBuffer(), frame(1024, 'blue').jpeg().toBuffer(),
    frame(1024, 'green').webp().toBuffer(), frame(160, 'red').png().toBuffer(),
    frame(160, 'blue').png().toBuffer(), frame(8, 'orange').jpeg().toBuffer(),
  ]);
  const animated = await sharp([red, blue], { join: { animated: true } }).webp({ delay: [100, 100] }).toBuffer();
  const images = {
    jpeg: { bytes: jpeg, mime: 'image/jpeg', allowed: true },
    webp: { bytes: webp, mime: 'image/webp', allowed: true },
    animated: { bytes: animated, mime: 'image/webp', allowed: false },
    'stall-static': { bytes: jpeg, mime: 'image/jpeg', allowed: true, limit: jpeg.length - 2 },
    'stall-animated': { bytes: animated, mime: 'image/webp', allowed: false, limit: 96 },
    'stall-unknown': { bytes: animated, mime: 'image/webp', allowed: false, limit: 12 },
  };
  const catalog = new Map();
  const works = new Map();
  const counts = {};
  const detailRequests = new Set();
  const catalogRequests = new Set();
  const imageRequests = new Map();
  const unexpected = new Set();
  const retryingWorks = new Set();
  let pixivRecovered = stage !== 'single';
  let seededRecords = 0;
  for (const { artist, works: inputs } of cohort) {
    const name = folderOf(artist);
    const directory = join(library, name);
    mkdirSync(directory, { recursive: true });
    if (!inputs.length) writeFileSync(join(directory, 'unidentified.jpg'), Buffer.concat([local, Buffer.from(name)]));
    const sources = new Set();
    for (const [index, { source, sourcePid }] of inputs.entries()) {
      assert.match(sourcePid, /^\d+$/);
      const key = `${source}:${sourcePid}`;
      if (!works.has(key)) works.set(key, { id: sourcePid, artist, source, kind: 'jpeg' });
      sources.add(source);
      const page = source === 'P' ? ' p0' : '';
      writeFileSync(join(directory, `${prefix[source]}${sourcePid}${page} ${name}-${index}.jpg`),
        Buffer.concat([local, Buffer.from(`${artist}:${index}`)]));
      seededRecords++;
    }
    for (const source of sources) {
      const baseKinds = ['jpeg', 'webp', 'animated'];
      const kinds = stage === 'single' && source === 'Y' ? Object.keys(images) :
        source === 'Y' && artist % 17 === 0 ? ['stall-static', 'stall-animated', 'stall-unknown'] :
          [baseKinds[artist % baseKinds.length]];
      const entries = kinds.map((kind, index) => {
        const id = String(80000000000 + artist * 10 + index);
        const entry = { artist, source, id, kind, allowed: images[kind].allowed };
        assert.ok(!works.has(`${source}:${id}`));
        works.set(`${source}:${id}`, entry);
        return entry;
      });
      catalog.set(`${source}:${artist}`, entries);
    }
  }

  function post(entry) {
    const { artist, source, id, kind } = entry;
    const tags = `cohort_${artist}`;
    const file = `${origin}/image/${kind}/${source}/${id}`;
    return {
      id: Number(id), tags, tag_string: tags, tag_string_artist: tags,
      width: 1024, height: 1024, image_width: 1024, image_height: 1024,
      md5: createHash('md5').update(`${source}:${id}`).digest('hex'),
      file_url: file, sample_url: `${origin}/sample/${source}/${id}`, created_at: 1720000000,
    };
  }
  const json = (res, value) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(value));
  function selectCatalog(source, artist) {
    catalogRequests.add(`${source}:${artist}`);
    return catalog.get(`${source}:${artist}`) ?? [];
  }
  function selectWork(source, id) {
    detailRequests.add(`${source}:${id}`);
    return works.get(`${source}:${id}`);
  }

  const server = createServer((req, res) => {
    const url = new URL(req.url, origin);
    const [, root, arg, sub, last] = url.pathname.split('/');
    counts[root] = (counts[root] ?? 0) + 1;
    if (root === 'sample') return res.writeHead(200, { 'content-type': 'image/jpeg' }).end(sample);
    if (root === 'image') {
      const entry = images[arg];
      const key = `${sub}:${last}`;
      imageRequests.set(key, (imageRequests.get(key) ?? 0) + 1);
      res.writeHead(200, { 'content-type': entry.mime, 'content-length': entry.bytes.length });
      if (entry.limit) return res.write(entry.bytes.subarray(0, entry.limit));
      return res.end(entry.bytes);
    }
    if (root === 'post.json' || root === 'posts.json') {
      const source = root === 'post.json' ? 'Y' : 'D';
      const tags = url.searchParams.get('tags') ?? '';
      const match = /(?:^| )id:(\d+)/.exec(tags);
      const single = match && selectWork(source, match[1]);
      const entries = match ? (single ? [single] : []) : selectCatalog(source, Number(tags.slice(7)));
      const rows = entries.map(post);
      return json(res, source === 'Y'
        ? { posts: rows, tags: Object.fromEntries(rows.map((row) => [row.tags, 'artist'])) }
        : rows);
    }
    if (root === 'posts' && arg?.endsWith('.json')) {
      const entry = selectWork('D', arg.slice(0, -5));
      if (entry) return json(res, post(entry));
    }
    if (root === 'artist.json' || root === 'artists.json') {
      const name = url.searchParams.get('name') ?? url.searchParams.get('search[name]');
      return json(res, [{ id: Number(name.slice(7)), name }]);
    }
    if (root === 'artists' && arg?.endsWith('.json')) {
      const id = Number(arg.slice(0, -5));
      return json(res, { id, name: `cohort_${id}` });
    }
    if (root === 'ajax' && arg === 'illust') {
      const entry = selectWork('P', sub);
      if (entry && last === 'pages') {
        const file = `${origin}/image/${entry.kind}/P/${entry.id}`;
        return json(res, { error: false, body: [{ urls: { original: file }, width: 1024, height: 1024 }] });
      }
      if (entry) {
        if (!pixivRecovered && !Object.hasOwn(entry, 'allowed')) {
          retryingWorks.add(sub);
          return res.writeHead(503).end();
        }
        const userId = sub === ambiguousWork ? 990000001 : entry.artist;
        return json(res, { error: false, body: {
          id: Number(sub), userId, userName: `cohort_${userId}`, pageCount: 1,
        } });
      }
    }
    if (root === 'ajax' && arg === 'user') {
      if (last === 'profile') {
        return json(res, { error: false, body: { illustIds: selectCatalog('P', Number(sub)).map((entry) => entry.id) } });
      }
      return json(res, { error: false, body: { userId: String(sub), name: `cohort_${sub}` } });
    }
    unexpected.add(url.pathname);
    res.writeHead(404).end();
  });
  const origin = `http://127.0.0.1:${await listenFree(server)}`;
  const close = () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); });
  return { origin, close, catalog, counts, detailRequests, catalogRequests, imageRequests, unexpected, seededRecords,
    retryingWorks, restorePixiv() { pixivRecovered = true; } };
}

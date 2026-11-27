// B05 M5 二审 r11 反例 C（§2.6 第 684 行）：两个会话共享同一持久游标、收到同一次广播，
// 消费以 roundId 为会话内唯一键，不以游标为过滤器；串行与并发到达都必须各会话交付一次。
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createEventStream, WATERFALL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function bench() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  db.exec('INSERT INTO artist (id) VALUES (1)');
  const repository = createSimilarityStores(db);
  const store = new Map([['similarity_cursor_1', '0']]);
  const pub = createEventStream();
  const clients = [];

  const open = () => {
    const notices = [];
    const sine = [];
    let views = 0;
    const session = createSimilaritySession({
      fetchRound: (artistId, roundId) => repository.view.getRoundById({ artistId, roundId }),
      fetchSince: (artistId, after, limit) => {
        sine.push([after, limit]);
        return repository.view.listCompletedRoundsAfter(artistId, { afterCompletedSeq: after, limit });
      },
      storage: {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, String(value)),
      },
      selectedArtists: () => [1],
      subscribeSelectionChanged: () => () => {},
      notify: (fact) => notices.push(fact.completedSeq),
    });
    const client = { session, notices, sine, views: () => views };
    client.subscribe = (apply) => session.subscribeApplied(() => {
      views += 1;
      return apply();
    });
    client.handlers = createStreamHandlers({
      session,
      refresh: () => {},
      bumpReviewRevision: () => {},
      bumpCrawlRevision: () => {},
      bumpNotificationsRevision() {},
      onDownload: () => {},
    });
    session.start();
    const frames = [];
    const res = Object.assign(new EventEmitter(), {
      writeHead() {},
      end() { this.emit('close'); },
      write(x) {
        if (x.startsWith('event: ')) frames.push(x.split('\ndata: ')[1].trim());
      },
    });
    pub.subscribe(res);
    client.frames = frames;
    clients.push(client);
    return client;
  };

  const complete = () => {
    const { roundId } = repository.rounds.startRound({ artistId: 1, cards: [] });
    repository.commit.completeRound({ roundId, build: () => [], decide: () => false });
    return roundId;
  };

  return {
    open,
    complete,
    publish(roundId) {
      pub.publish(WATERFALL_CHANGED, { kind: 'similarity-complete', artistId: 1, roundId });
    },
    cursor: () => store.get('similarity_cursor_1'),
    close() {
      for (const client of clients) client.session.stop();
      pub.close();
      db.close();
    },
  };
}

const enter = (client, index) => client.handlers[WATERFALL_CHANGED]({ data: client.frames[index] });

test('684 两会话共享游标：串行到达各交付一次、无丢轮', async () => {
  const env = bench();
  try {
    const a = env.open();
    const b = env.open();
    a.subscribe(() => true);
    b.subscribe(() => true);
    const roundId = env.complete();

    env.publish(roundId);
    await enter(a, 0);
    await enter(b, 0);

    assert.deepEqual([a.views(), b.views()], [1, 1], '第二会话不得因共享游标先写而丢轮');
    assert.deepEqual([a.notices, b.notices], [[1], [1]], '每个会话内该轮只通知一次');
    assert.equal(env.cursor(), '1');
  } finally {
    env.close();
  }
});

test('684 两会话共享游标：并发到达各应用一次、无重复应用', async () => {
  const env = bench();
  try {
    const a = env.open();
    const b = env.open();
    let release;
    const barrier = new Promise((resolve) => { release = resolve; });
    a.subscribe(() => barrier);
    b.subscribe(() => barrier);
    const roundId = env.complete();

    env.publish(roundId);
    const running = [enter(a, 0), enter(b, 0)];
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual([a.views(), b.views()], [1, 1], '两会话各进入一次视图应用');
    assert.equal(env.cursor(), '0', '应用完成前游标未写入');
    release(true);
    await Promise.all(running);

    assert.deepEqual([a.views(), b.views()], [1, 1], '每个会话内该轮只应用一次');
    assert.deepEqual([a.notices, b.notices], [[1], [1]], '每个会话内该轮只通知一次');
    assert.equal(env.cursor(), '1');
  } finally {
    env.close();
  }
});

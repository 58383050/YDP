// 侧栏检索：提交形态判定、请求发起与异步结果归属（seq 525／526）。
// 与侧栏只经本模块导出的会话接口交互：会话持有检索状态；组件把宿主能力（行命中索引、
// 滚动定位、下一 tick、刷新）以函数注入，模块不读取组件实例的任何字段。
// 行数据投影在 artist-panel/panel-model.js，本模块不反向依赖组件。

import { parseIdentifyId } from '../../shared/identify-id.js';
import { bindingFailureMessage } from '../artist-panel/binding-error.js';

export function asHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

const ERROR_IDENTIFY = '识别失败，请重试';
const ERROR_LOCAL = '检索失败，请重试';

export function createSearchSession(deps) {
  // 出网口：测试注入替身，生产走全局 fetch。两处调用都以 '/api/…' 字面量发起，
  // 供 src/web 静态守卫（egress-whitelist.test.js）直接看见并约束同源路径。
  const fetch = deps.fetch ?? globalThis.fetch;
  const { uidMatchIds, artists, searchIds, scrollToArtist, nextTick, refresh } = deps;
  // 渲染面读取的唯一状态；seq、形态与挂载作用域留在闭包内，外部不可写。
  const state = {
    term: '',
    hits: null,
    uidHits: null,
    focusId: null,
    busy: false,
    error: '',
    note: '',
    identify: null,
  };
  let seq = 0;
  let form = null;
  let initialPending = true;

  const fresh = (own) => own === seq;

  function reveal(own) {
    if (!fresh(own)) return;
    const target = state.focusId;
    const uid = state.uidHits ?? new Set();
    const ids = searchIds();
    if (target !== null) {
      if (scrollToArtist(target) === false) state.note = `点击的画师 #${target} 不在当前结果中`;
      return;
    }
    if (uid.size > 1) {
      state.note = `稳定 ID 命中 ${uid.size} 位，无法唯一定位`;
      return;
    }
    if (uid.size === 1) {
      const [id] = [...uid];
      if (scrollToArtist(id) === false) {
        state.note = `按稳定 ID 找到画师 #${id}，但当前结果中不可见`;
        return;
      }
      const extra = ids === null ? 0 : ids.size - 1;
      state.note = extra > 0 ? `已按稳定 ID 定位 1 位；名称另命中 ${extra} 位` : '';
      return;
    }
    if (ids === null) return;
    if (ids.size === 1) {
      const [id] = [...ids];
      if (scrollToArtist(id) === false) state.note = `已找到画师 #${id}，但当前结果中不可见`;
      return;
    }
    state.note = ids.size > 1 ? `命中 ${ids.size} 位，无法唯一定位` : '';
  }

  function local(text, focusId, own, revealMatch = true) {
    state.error = '';
    state.note = '';
    state.focusId = focusId;
    state.term = text;
    state.identify = null;
    if (text === '') {
      state.hits = null;
      state.uidHits = null;
      state.busy = false;
      return Promise.resolve();
    }
    state.uidHits = uidMatchIds(artists(), text);
    const id = parseIdentifyId(text);
    if (id && !id.bare) {
      state.hits = new Set();
      if (id.kind === 'account') {
        state.busy = false;
        if (revealMatch) nextTick(() => reveal(own));
        return Promise.resolve();
      }
    }
    state.busy = revealMatch;
    return fetch(`/api/artist-panel?q=${encodeURIComponent(text)}`)
      .then((res) => {
        if (!fresh(own)) return null;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!fresh(own)) return;
        state.hits = new Set(data.artists.map((row) => row.artistId));
        if (revealMatch) nextTick(() => reveal(own));
      })
      .catch(() => {
        if (!fresh(own)) return;
        state.hits = new Set();
        state.error = ERROR_LOCAL;
      })
      .then(() => {
        if (fresh(own)) state.busy = false;
      });
  }

  async function requestIdentification(input, own) {
    const res = await fetch('/api/identify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = await res.json();
    if (!fresh(own) || res.ok || body.conflict !== 'folder_owner') return { ok: res.ok, body };
    const { folder, ownerArtistId } = body;
    if (ownerArtistId && !input.artistId && window.confirm(
      `「${folder}」已属于画师 #${ownerArtistId}。同一人请确认复用，不同人请取消后另选目录。`
    )) {
      return requestIdentification({ ...input, artistId: ownerArtistId, createArtist: false }, own);
    }
    const folderName = window.prompt(`「${folder}」已被占用。输入其他目录名，或取消本项导入。`);
    if (!folderName?.trim()) return { ok: false, body: { error: '已取消本项导入' } };
    return requestIdentification({ ...input, folderName }, own);
  }

  function identify(term, body, own) {
    state.error = '';
    state.note = '';
    state.hits = null;
    state.uidHits = null;
    state.focusId = null;
    state.term = term;
    state.identify = null;
    state.busy = true;
    return requestIdentification(body, own)
      .then(({ ok, body }) => {
        if (!fresh(own)) return;
        if (!ok) {
          state.error = `识别失败（${body.error ?? 'unknown'}）`;
          return;
        }
        state.identify = body;
        if (body.candidates.some((candidate) => candidate.account)) refresh();
      })
      .catch(() => {
        if (!fresh(own)) return;
        state.error = ERROR_IDENTIFY;
      })
      .then(() => {
        if (fresh(own)) state.busy = false;
      });
  }

  function run(nextForm, wire) {
    form = nextForm;
    seq += 1;
    return wire(seq);
  }

  const trim = (text) => String(text).trim();

  function submit(text, focusId = null) {
    const term = trim(text);
    if (asHttpUrl(term) !== null) return identifyTerm(term, { url: term });
    const id = parseIdentifyId(term);
    if (id?.kind === 'work' && !id.bare) {
      return run(null, async (own) => {
        await local(term, focusId, own);
        if (fresh(own) && state.error === '' && state.hits.size === 0) {
          return identifyTerm(term, { text: term });
        }
      });
    }
    if (id && (!id.bare || uidMatchIds(artists(), term).size === 0)) return identifyTerm(term, { text: term });
    return run(null, (own) => local(term, focusId, own));
  }

  function identifyTerm(term, input) {
    return remote(term, artists().length === 0 ? { ...input, createArtist: true } : input);
  }

  function remote(term, body) {
    return run(body, (own) => identify(term, body, own));
  }

  return {
    state,
    filter(text) {
      return run(null, (own) => local(trim(text), null, own, false));
    },
    // 用户显式提交：形态判定只在此处产生一次，并随该次请求保存供重试沿用。
    submit,
    async importCandidate(result, candidate, artistId) {
      if (state.identify !== result) throw new Error('搜索结果已变化，请重新选择');
      const selection = { uid: candidate.accountUid, platform: candidate.platform, tag: candidate.displayName };
      const request = { ...form, selection, artistId, createArtist: artistId == null };
      const { ok, body } = await requestIdentification(request, seq);
      const account = body.candidates?.[0]?.account;
      if (!ok || !account) throw new Error(bindingFailureMessage(body.error, '导入'));
      refresh();
      return account;
    },
    associate(artistId) {
      const target = artistId === null ? { createArtist: true } : { artistId };
      return remote(state.term, { ...form, ...target });
    },
    // 点击交接：本地动作，不按词形改判形态；并宣告本次挂载的初始请求已由本入口完成。
    focus(request) {
      initialPending = false;
      return run(null, (own) => local(trim(request.term), request.artistId, own));
    },
    // initial=true 为挂载恢复（每挂载至多一次，且已被点击交接占用时跳过）；
    // initial=false 为异常清零等会话内恢复，不受本次挂载判重影响。
    restore(draft, mode, initial) {
      if (initial) {
        if (!initialPending) return undefined;
        initialPending = false;
      }
      if (mode !== 'search' || draft === '') return undefined;
      return run(null, (own) => local(trim(draft), null, own, initial));
    },
    // 取消/清空同样是一次归属宣告：在途响应与忙态一并失效。
    cancel() {
      seq += 1;
      state.busy = false;
      state.hits = null;
      state.uidHits = null;
      state.identify = null;
      state.focusId = null;
      state.error = '';
      state.note = '';
    },
    clear() {
      this.cancel();
      form = null;
      state.term = '';
    },
    closeCandidates() {
      state.identify = null;
    },
    // 重试沿用该次请求的来源（形态），不重新解析词形。
    retry() {
      if (state.error === '') return refresh();
      return form === null
        ? run(null, (own) => local(state.term, state.focusId, own))
        : remote(state.term, form);
    },
  };
}

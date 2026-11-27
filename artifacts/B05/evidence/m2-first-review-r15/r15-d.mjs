// r15 · r13 反证语义对照（旧表达式 vs 现行表达式，纯内存，不改源码）
const out = (k, v) => console.log(k + '=' + JSON.stringify(v));
const run = (fn) => { try { return { value: fn() }; } catch (e) { return { threw: e.constructor.name }; } };

// r13 §5.1 引用的旧写法（逐字）
const oldAnchor = (items) => { const first = (items ?? []).find((c) => c.workId != null); return first ? first.workId : null; };
const oldSource = (card) => (card.sources ?? []).find((s) => s.source === card.displaySource) ?? null;
const oldBlacklist = (cards, blacklist) => { const words = (blacklist ?? []).map((w) => String(w).toLowerCase()); return cards.filter((c) => !c.tags.some((t) => words.includes(String(t).toLowerCase()))); };
const oldColumns = (spans, columns) => { const count = Math.max(1, columns | 0); const tops = new Array(count).fill(0); return spans.map((span) => { let column = 0; for (let i = 1; i < count; i += 1) if (tops[i] < tops[column]) column = i; const top = tops[column]; const bottom = top + span; tops[column] = bottom; return { column, top, bottom }; }); };

out('OLD_ANCHOR_NULL', run(() => oldAnchor(null)));
out('OLD_ANCHOR_UNDEF', run(() => oldAnchor(undefined)));
out('OLD_SOURCE_UNDEF', run(() => oldSource({ displaySource: 'Y', sources: undefined })));
out('OLD_BLACKLIST_NULL_KEPT', run(() => oldBlacklist([{ tags: ['x'] }, { tags: ['y'] }], null).length));
out('OLD_COLUMNS_ZERO', run(() => oldColumns([10, 20], 0)));
out('OLD_COLUMNS_NEGATIVE', run(() => oldColumns([10, 20], -2)));

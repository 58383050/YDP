<template>
  <!-- seq 72：某位画师的名称历史只读面 + 人工「证伪 / 撤销证伪」入口。
       数据来自真实持久历史（GET /api/artists/:id/names），每行带稳定别名 ID；用户先核对
       具体历史事实，再对准确的那一条作决定。写操作复用既有证伪/撤销端点，不新建第二套别名历史。 -->
  <div class="name-history" data-testid="name-history">
    <div class="name-history__head">
      <span class="name-history__title">名称历史</span>
      <button type="button" class="name-history__btn" data-testid="name-history-close" aria-label="关闭名称历史" @click="$emit('close')">×</button>
    </div>
    <div v-if="error" class="name-history__error" role="alert" data-testid="name-history-error">{{ error }}</div>
    <ul v-else class="name-history__list">
      <li v-for="row in rows" :key="row.id" class="name-history__row" data-testid="name-history-row" :data-name-id="row.id">
        <span class="name-history__name">{{ row.name }}</span>
        <span class="name-history__meta">{{ kindLabel(row) }}<template v-if="row.at"> · {{ row.at.slice(0, 10) }}</template></span>
        <span v-if="row.isFalsified" class="name-history__flag" data-testid="name-history-falsified">已证伪</span>
        <button
          type="button"
          class="name-history__btn"
          :data-testid="'name-history-' + (row.isFalsified ? 'restore' : 'falsify') + '-' + row.id"
          @click="decide(row)"
        >{{ row.isFalsified ? '撤销证伪' : '证伪' }}</button>
      </li>
    </ul>
    <div v-if="!error && rows.length === 0" class="name-history__meta" data-testid="name-history-empty">暂无可核对的历史名称</div>
  </div>
</template>

<script>
import { UNKNOWN_RESULT } from '../review/feedback.js';

const KIND_LABEL = Object.freeze({ former: '曾用名', alias: '别名' });

export default {
  name: 'NameHistory',
  props: {
    artistId: { type: Number, required: true },
  },
  data() {
    return { rows: [], error: '', busy: false };
  },
  mounted() {
    this.load();
  },
  methods: {
    kindLabel(row) {
      return KIND_LABEL[row.kind] ?? row.kind;
    },
    load() {
      this.error = '';
      return fetch(`/api/artists/${this.artistId}/names`)
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.error = `名称历史读取失败（${body.error}）`;
            return;
          }
          this.rows = Array.isArray(body.history) ? body.history : [];
        })
        .catch(() => {
          this.error = UNKNOWN_RESULT;
        });
    },
    // 只改这一条稳定别名 ID 的状态；成功后按服务端返回的同一历史重绘（单一事实源）。
    decide(row) {
      if (this.busy) return;
      this.busy = true;
      this.error = '';
      const action = row.isFalsified ? 'restore' : 'falsify';
      return fetch(`/api/artists/${this.artistId}/names/${row.id}/${action}`, { method: 'POST' })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.error = `操作未生效（${body.error}）`;
            return;
          }
          this.rows = Array.isArray(body.history) ? body.history : this.rows;
        })
        .catch(() => {
          this.error = UNKNOWN_RESULT;
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style scoped>
/* 构件取自原件同类面（边框/圆角/字号与画师行按钮同族），不引入新配色刻度。 */
.name-history {
  display: flex;
  flex-direction: column;
  gap: var(--ap-gap);
  width: 100%;
  padding: var(--ap-gap);
  font-size: var(--ap-control-size);
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: var(--ap-bg);
}
.name-history__head {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
}
.name-history__title {
  font-size: var(--ap-body-size);
}
.name-history__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.name-history__row {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
}
.name-history__name {
  overflow-wrap: anywhere;
}
.name-history__meta {
  opacity: 0.7;
  white-space: nowrap;
}
.name-history__flag {
  white-space: nowrap;
}
.name-history__btn {
  padding: 0 4px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: transparent;
  cursor: pointer;
}
.name-history__error {
  color: inherit;
  opacity: 0.8;
}
</style>

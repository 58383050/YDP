<template>
  <!-- A04 人工关联确认入口（seq 1046）：展示弱关联候选的账号事实与依据，由用户接受或否认；
       否认后是否为该账号独立建画师由用户决定。打开本页只读取，不合并、不改身份。 -->
  <NotificationDialog title="账号关联确认" :error="error" @close="$emit('close')">
    <template v-if="identity">
      <div data-testid="binding-candidate-target">目标画师：{{ identity.artistName }}（#{{ identity.artistId }}）</div>
      <div data-testid="binding-candidate-account">
        疑似账号：{{ identity.platform }} · {{ identity.accountUid }} · {{ identity.displayName || '（无显示名）' }}
      </div>
    </template>
    <div v-if="!candidate && !error" role="status">正在读取关联依据…</div>
    <template v-if="candidate">
      <div v-if="candidate.evidence.length === 0">未获得可核实的匹配依据</div>
      <ul v-else class="bcd__evidence">
        <li v-for="item in evidenceRows" :key="item.key">
          {{ item.kind }}：<a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.url }}</a>
          <template v-else>{{ item.url }}</template><span v-if="item.works.size">（<span
            v-for="([label, href], index) in [...item.works]" :key="label"
          >{{ index ? '、' : '' }}<a v-if="href" :href="href" target="_blank" rel="noopener noreferrer">{{ label }}</a>
            <template v-else>{{ label }}</template></span>）</span>
        </li>
      </ul>
      <template v-if="candidate.status === 'pending'">
        <label>
          <input v-model="independent" type="checkbox" data-testid="binding-candidate-independent" />
          否认时为该账号独立建立画师
        </label>
        <div class="bcd__actions">
          <button type="button" class="nf-btn" data-testid="binding-candidate-accept" :disabled="busy" @click="accept">确认关联</button>
          <button type="button" class="nf-btn" data-testid="binding-candidate-deny" :disabled="busy" @click="deny">否认关联</button>
        </div>
      </template>
      <div v-else data-testid="binding-candidate-settled">该候选已处理</div>
    </template>
  </NotificationDialog>
</template>

<script>
import NotificationDialog from './NotificationDialog.vue';
import { fetchBindingCandidate, confirmBindingCandidate, denyBindingCandidate } from './notification-api.js';

export default {
  name: 'BindingCandidateDialog',
  components: { NotificationDialog },
  props: {
    preview: Object,
    candidateId: { type: Number, required: true },
  },
  data() {
    return { candidate: null, independent: false, busy: false, error: '' };
  },
  computed: {
    identity() {
      return this.candidate || this.preview;
    },
    evidenceRows() {
      const rows = new Map();
      for (const { kind, url, source, workId, workHref } of this.candidate.evidence) {
        const key = JSON.stringify([kind, url]);
        if (!rows.has(key)) {
          const href = /^https?:\/\//i.test(url) ? url : null;
          rows.set(key, { key, kind, url, href, works: new Map() });
        }
        if (source && workId !== undefined) rows.get(key).works.set(`${source} ${workId}`, workHref);
      }
      return [...rows.values()];
    },
  },
  created() {
    this.load();
  },
  methods: {
    load() {
      return fetchBindingCandidate(this.candidateId)
        .then((candidate) => {
          this.candidate = candidate;
        })
        .catch((err) => {
          this.error = `候选读取失败：${err.message}`;
        });
    },
    accept() {
      return this.decide(confirmBindingCandidate(this.candidateId));
    },
    deny() {
      return this.decide(denyBindingCandidate(this.candidateId, this.independent));
    },
    decide(request) {
      this.busy = true;
      this.error = '';
      return request
        .then(() => {
          this.$emit('changed');
          this.$emit('close');
        })
        .catch((err) => {
          this.error = `未生效：${err.message}`;
        })
        .then(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style scoped>
.bcd__evidence {
  margin: 0;
  word-break: break-all;
}
.bcd__actions {
  display: flex;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
}
</style>

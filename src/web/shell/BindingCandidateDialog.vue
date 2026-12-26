<template>
  <!-- A04 人工关联确认入口（seq 1046）：展示弱关联候选的账号事实与依据，由用户接受或否认；
       否认后是否为该账号独立建画师由用户决定。打开本页只读取，不合并、不改身份。 -->
  <NotificationDialog title="账号关联确认" :error="error" @close="$emit('close')">
    <template v-if="identity">
      <div v-if="identity.artistId" data-testid="binding-candidate-target">目标画师：<a :href="`#/artist/${identity.artistId}`" target="_blank" rel="noopener noreferrer">{{ identity.artistName }}（#{{ identity.artistId }}）</a></div>
      <div v-if="identity.accountUid" data-testid="binding-candidate-account">
        {{ manualSplit ? '手动绑定账号' : '疑似账号' }}：<a v-if="profile" :href="profile" target="_blank" rel="noopener noreferrer">{{ accountLabel }}</a><template v-else>{{ accountLabel }}</template>
      </div>
    </template>
    <div v-if="!candidate && !error" role="status">正在读取关联依据…</div>
    <template v-if="candidate">
      <div v-if="candidate.evidence.length === 0">未获得可核实的匹配依据</div>
      <ul v-else class="bcd__evidence">
        <li v-for="item in evidenceRows" :key="item.key">
          {{ item.label }}<template v-if="item.value">：<a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.value }}</a>
            <template v-else>{{ item.value }}</template></template><span v-if="item.works.size">（<span
            v-for="([label, href], index) in [...item.works]" :key="label"
          >{{ index ? '、' : '' }}<a v-if="href" :href="href" target="_blank" rel="noopener noreferrer">{{ label }}</a>
            <template v-else>{{ label }}</template></span>）</span>
        </li>
      </ul>
      <template v-if="candidate.status === 'pending'">
        <p v-if="manualSplit">作品首位署名与当前目录不一致。保留手动绑定会维持原目录。确认拆分后，该账号和核实的作品将移到独立画师目录。</p>
        <label v-else>
          <input v-model="independent" type="checkbox" data-testid="binding-candidate-independent" />
          否认时为该账号独立建立画师
        </label>
        <div class="bcd__actions">
          <button type="button" class="nf-btn" data-testid="binding-candidate-accept" :disabled="busy" @click="accept">{{ manualSplit ? '保留手动绑定' : '确认关联' }}</button>
          <button type="button" class="nf-btn" data-testid="binding-candidate-deny" :disabled="busy" @click="deny">{{ manualSplit ? '确认拆分' : '否认关联' }}</button>
        </div>
      </template>
      <div v-else data-testid="binding-candidate-settled">该候选已处理</div>
    </template>
  </NotificationDialog>
</template>

<script>
import NotificationDialog from './NotificationDialog.vue';
import { candidateProfile } from '../../shared/artist-profile.js';
import { fetchBindingCandidate, confirmBindingCandidate, denyBindingCandidate } from './notification-api.js';

const evidenceLabels = Object.freeze({
  circle_tag: '作品社团署名',
  work_credit: '作品作者署名',
  manual_split: '手动绑定与作品归属冲突',
  split_work: '待核实拆分作品',
  folder_name: '本地文件夹名匹配',
  empty_folder_exact: '本地空文件夹名完全匹配',
  catalog_tag: '站点标签匹配',
  local_work_candidate: '本地作品回链（作者待核实）',
  local_work_author: '本地作品回链（作者已核实）',
  cross_link: '作品或画师页外链',
  homepage_link: '账号主页链接',
});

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
    manualSplit() {
      return this.candidate?.evidence.some(item => item.kind === 'manual_split');
    },
    identity() {
      return this.candidate || this.preview;
    },
    profile() {
      return candidateProfile(this.identity);
    },
    accountLabel() {
      const { platform, accountUid, displayName } = this.identity;
      return `${platform} · ${accountUid} · ${displayName || '（无显示名）'}`;
    },
    evidenceRows() {
      const rows = new Map();
      for (const { kind, url, name, tag, source, workId, workHref } of this.candidate.evidence) {
        const value = url ?? name ?? tag;
        const key = JSON.stringify([kind, value]);
        if (!rows.has(key)) {
          const label = Object.hasOwn(evidenceLabels, kind) ? evidenceLabels[kind] : '其他关联依据';
          const href = /^https?:\/\//i.test(url) ? url : null;
          rows.set(key, { key, label, value, href, works: new Map() });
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
          this.error = err.message || '操作未生效?请稍后重试?';
        });
    },
    accept() {
      return this.decide(confirmBindingCandidate(this.candidateId));
    },
    deny() {
      return this.decide(denyBindingCandidate(this.candidateId, this.manualSplit || this.independent));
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
          this.error = err.message || '操作未生效?请稍后重试?';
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

<template>
  <div class="candidates" data-testid="search-candidates" :style="cssVars"
    tabindex="0" @keydown.ctrl.a.stop="selectAll">
    <div class="candidates__head">
      <span class="candidates__title" data-testid="candidates-title">识别结果（{{ result.candidates.length }}）</span>
      <button type="button" class="yd-action candidates__btn" data-testid="candidates-close" @click="$emit('close')">关闭</button>
    </div>
    <p v-if="result.outcome !== 'ok'" class="candidates__note" data-testid="candidates-outcome">{{ outcomeText }}</p>
    <div v-if="canChooseTarget" class="candidates__head">
      <label>
        目标画师
        <select v-model.number="targetId" :disabled="busy" data-testid="candidate-target">
          <option disabled :value="null">请选择</option>
          <option value="new">{{ cooperative ? '分别新建画师' : '新建画师' }}</option>
          <option v-for="artist in targets" :key="artist.artistId" :value="artist.artistId">
            {{ artist.name }} #{{ artist.artistId }}
          </option>
        </select>
      </label>
      <button type="button" class="yd-action candidates__btn" v-if="!cooperative" data-testid="candidate-associate"
        :disabled="targetId === null" @click="$emit('associate', targetId === 'new' ? null : targetId)">关联至画师</button>
    </div>
    <div v-if="cooperative" class="candidates__head">
      <button type="button" class="yd-action" data-testid="candidate-select-all" :disabled="busy" @click="selectAll">全选 (Ctrl+A)</button>
      <button type="button" class="yd-action" data-testid="candidate-batch-import"
        :disabled="busy || !chosen.length" @click="batchImport()">导入已选（{{ chosen.length }}）</button>
      <span v-if="batchSiteLimit()">同一画师每个分类站只能绑定一个账号，请分别新建或调整勾选。</span>
    </div>
    <ul class="candidates__list">
      <li v-for="(c, i) in ordered" :key="i" class="candidates__item" data-testid="candidate-item">
        <div class="candidates__summary">
          <input v-if="cooperative" type="checkbox" data-testid="candidate-checkbox" v-model="chosen"
            :value="i" :aria-label="'选择 ' + c.displayName" :disabled="busy || !!completed[i]">
          <span v-if="c.evidence.some(isCircle)">社团</span>
          <span class="candidates__name" data-testid="candidate-name">{{ c.displayName || '（无显示名）' }}</span>
          <span class="candidates__field" data-testid="candidate-platform">{{ c.platform }}</span>
          <span class="candidates__field" data-testid="candidate-uid">{{ c.accountUid || '账号待核实' }}</span>
          <span class="candidates__field" data-testid="candidate-home">{{ c.homepageUrl || '主页未核实' }}</span>
          <button type="button" class="yd-action candidates__btn" data-testid="candidate-evidence-toggle" @click="toggle(i)">
            {{ expanded[i] ? '收起依据' : '查看依据' }}
          </button>
        </div>
        <div v-if="expanded[i]" class="candidates__evidence" data-testid="candidate-evidence">
          <div>证据强度：{{ c.strength === 'strong' ? '强证据（平台主页互链）' : '弱证据（需人工确认）' }}</div>
          <div v-if="c.evidence.length === 0" data-testid="candidate-evidence-empty">未获得可核实的匹配依据</div>
          <ul v-else>
            <li v-for="(e, j) in c.evidence" :key="j" data-testid="candidate-evidence-item">{{ e.kind }}：{{ e.tag || e.name }} {{ e.url }}</li>
          </ul>
          <div v-if="c.conflicts && c.conflicts.length" class="candidates__conflict" data-testid="candidate-conflict">
            与已有账号存在只读冲突（不自动合并）
          </div>
        </div>
        <div class="candidates__actions">
          <span v-if="completed[i]" data-testid="candidate-associated">已导入画师 #{{ completed[i].artist_id }}</span>
          <span v-if="failures[i]" role="alert">{{ failures[i] }}</span>
          <button v-if="cooperative" v-show="failures[i]" type="button" class="yd-action"
            data-testid="candidate-retry" :disabled="busy" @click="batchImport([i])">重试此项</button>
          <button
            v-if="c.candidateId && !completed[i]"
            type="button"
            class="yd-action candidates__btn"
            data-testid="candidate-confirm"
            :disabled="busy"
            @click="confirm(c.candidateId)"
          >确认绑定</button>
          <span v-else-if="c.account" data-testid="candidate-associated">已关联至画师 #{{ c.account.artist_id }}</span>
          <span v-else-if="c.skipped" class="candidates__hint">账号已绑定，跳过自动关联</span>
          <span v-else-if="!canChooseTarget && !cooperative" class="candidates__hint" data-testid="candidate-no-queue">未产生待确认候选（无目标画师）</span>
        </div>
      </li>
    </ul>
    <div v-if="error" class="candidates__error" data-testid="candidate-error" role="alert">{{ error }}</div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { bindingFailureMessage } from './binding-error.js';

const OUTCOME_TEXT = {
  uncertain: '无法确认该地址对应哪位画师，未产生候选。',
  unreachable: '该地址当前不可访问，未产生候选。',
};

export default {
  name: 'SearchCandidates',
  props: {
    result: { type: Object, required: true },
    importCandidate: Function,
    targets: { type: Array, required: true },
  },
  data() {
    const cooperative = this.result.candidates.length > 1 || this.result.candidates.some(c => c.rank !== undefined);
    return { expanded: {}, busy: false, error: '', targetId: cooperative ? 'new' : null,
      cooperative, chosen: [], completed: {}, failures: {} };
  },
  mounted() {
    if (this.cooperative) this.$el.focus();
  },
  computed: {
    ordered() {
      return [...this.result.candidates].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
    },
    canChooseTarget() {
      const { candidates } = this.result;
      return this.targets.length > 0 && candidates.length > 0 && candidates.every((c) => c.queued === undefined);
    },
    outcomeText() {
      return OUTCOME_TEXT[this.result.outcome] ?? '未产生候选。';
    },
    cssVars() {
      return {
        '--sc-border': tokens.colors.light.border,
        '--sc-bg': tokens.colors.light.background,
        '--sc-radius': `${tokens.layout.radiusPx}px`,
      };
    },
  },
  methods: {
    isCircle(item) {
      return item.kind === 'circle_tag';
    },
    selectAll(event) {
      event.preventDefault();
      if (!this.cooperative || this.busy) return;
      this.chosen = this.ordered.map((_, i) => i).filter(i => !this.completed[i]);
    },
    batchSiteLimit(indices = this.chosen) {
      if (this.targetId === 'new') return false;
      const target = this.targets.find(artist => artist.artistId === this.targetId);
      const sites = indices.map(i => this.ordered[i].platform);
      if (indices.some(i => target?.accounts?.some(account => account.status !== 'archived'
        && account.platform === this.ordered[i].platform && account.accountUid !== this.ordered[i].accountUid))) return true;
      return new Set(sites).size !== sites.length;
    },
    async batchImport(indices = this.chosen) {
      this.busy = true;
      const target = this.targetId === 'new' ? null : this.targetId;
      try {
        for (const i of [...indices].sort((a, b) => a - b)) {
          if (this.completed[i]) continue;
          try {
            const account = await this.importCandidate(this.result, this.ordered[i], target);
            this.$set(this.completed, i, account);
            this.$delete(this.failures, i);
            this.chosen = this.chosen.filter(index => index !== i);
          } catch (error) {
            this.$set(this.failures, i, error.message);
          }
        }
      } finally {
        this.busy = false;
      }
    },
    toggle(index) {
      this.$set(this.expanded, index, !this.expanded[index]);
    },
    async confirm(candidateId) {
      if (this.busy) return;
      this.busy = true;
      this.error = '';
      try {
        const res = await fetch(`/api/binding-candidates/${candidateId}/confirm`, { method: 'POST' });
        const payload = await res.json();
        if (res.ok && payload?.account) {
          this.$emit('confirmed', payload);
          return;
        }
        const reason = payload?.error;
        this.error = bindingFailureMessage(reason);
      } catch {
        this.error = '确认失败，请核对候选状态后重试。';
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
.candidates {
  padding: var(--ap-gap);
  border-bottom: 1px solid var(--ap-border);
  background: var(--sc-bg);
  font-size: var(--ap-control-size);
}
.candidates__head {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
}
.candidates__title {
  font-size: var(--ap-body-size);
}
.candidates__btn {
  margin-left: auto;
}
.candidates__list {
  margin: var(--ap-gap) 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--ap-gap);
}
.candidates__item {
  padding: var(--ap-gap);
  border: 1px solid var(--sc-border);
  border-radius: var(--sc-radius);
}
.candidates__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ap-gap);
}
.candidates__field {
  opacity: 0.75;
  word-break: break-all;
}
.candidates__evidence {
  margin-top: 4px;
  opacity: 0.85;
}
.candidates__conflict {
  color: inherit;
  font-weight: 600;
}
.candidates__actions {
  margin-top: 4px;
}
.candidates__hint {
  opacity: 0.7;
}
.candidates__error {
  margin-top: var(--ap-gap);
}
</style>

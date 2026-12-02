<template>
  <!-- seq 10 / 505（绑定入口①）：搜索框下方候选区。默认只显示可信名称、来源平台、稳定账号 UID
       与可靠主页（没有就写「未核实」，不伪造），「查看依据」按需展开真实已有的匹配依据/冲突说明；
       收起不影响候选选择。确认只经 POST /binding-candidates/:id/confirm（固定写路径），
       失败如实报错不重试；无候选编号时如实说明未产生待确认候选，不假成功。 -->
  <div class="candidates" data-testid="search-candidates" :style="cssVars">
    <div class="candidates__head">
      <span class="candidates__title" data-testid="candidates-title">识别结果（{{ result.candidates.length }}）</span>
      <button type="button" class="candidates__btn" data-testid="candidates-close" @click="$emit('close')">关闭</button>
    </div>
    <p v-if="result.outcome !== 'ok'" class="candidates__note" data-testid="candidates-outcome">{{ outcomeText }}</p>
    <div v-if="canChooseTarget" class="candidates__head">
      <label>
        目标画师
        <select v-model.number="targetId" data-testid="candidate-target">
          <option disabled :value="null">请选择</option>
          <option value="new">新建画师</option>
          <option v-for="artist in targets" :key="artist.artistId" :value="artist.artistId">
            {{ artist.name }} #{{ artist.artistId }}
          </option>
        </select>
      </label>
      <button type="button" class="candidates__btn" data-testid="candidate-associate"
        :disabled="targetId === null" @click="$emit('associate', targetId === 'new' ? null : targetId)">关联至画师</button>
    </div>
    <ul class="candidates__list">
      <li v-for="(c, i) in result.candidates" :key="i" class="candidates__item" data-testid="candidate-item">
        <div class="candidates__summary">
          <span class="candidates__name" data-testid="candidate-name">{{ c.displayName || '（无显示名）' }}</span>
          <span class="candidates__field" data-testid="candidate-platform">{{ c.platform }}</span>
          <span class="candidates__field" data-testid="candidate-uid">{{ c.accountUid }}</span>
          <span class="candidates__field" data-testid="candidate-home">{{ c.homepageUrl || '主页未核实' }}</span>
          <button type="button" class="candidates__btn" data-testid="candidate-evidence-toggle" @click="toggle(i)">
            {{ expanded[i] ? '收起依据' : '查看依据' }}
          </button>
        </div>
        <div v-if="expanded[i]" class="candidates__evidence" data-testid="candidate-evidence">
          <div>证据强度：{{ c.strength === 'strong' ? '强证据（平台主页互链）' : '弱证据（需人工确认）' }}</div>
          <div v-if="c.evidence.length === 0" data-testid="candidate-evidence-empty">未获得可核实的匹配依据</div>
          <ul v-else>
            <li v-for="(e, j) in c.evidence" :key="j" data-testid="candidate-evidence-item">{{ e.kind }}：{{ e.url }}</li>
          </ul>
          <div v-if="c.conflicts && c.conflicts.length" class="candidates__conflict" data-testid="candidate-conflict">
            与已有账号存在只读冲突（不自动合并）
          </div>
        </div>
        <div class="candidates__actions">
          <button
            v-if="c.candidateId"
            type="button"
            class="candidates__btn"
            data-testid="candidate-confirm"
            :disabled="busy"
            @click="confirm(c.candidateId)"
          >确认绑定</button>
          <span v-else-if="c.account" data-testid="candidate-associated">已关联至画师 #{{ c.account.artist_id }}</span>
          <span v-else-if="c.skipped" class="candidates__hint">账号已绑定，跳过自动关联</span>
          <span v-else-if="!canChooseTarget" class="candidates__hint" data-testid="candidate-no-queue">未产生待确认候选（无目标画师）</span>
        </div>
      </li>
    </ul>
    <div v-if="error" class="candidates__error" data-testid="candidate-error" role="alert">{{ error }}</div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

const OUTCOME_TEXT = {
  uncertain: '无法确认该地址对应哪位画师，未产生候选。',
  unreachable: '该地址当前不可访问，未产生候选。',
};

export default {
  name: 'SearchCandidates',
  props: {
    result: { type: Object, required: true },
    targets: { type: Array, required: true },
  },
  data() {
    return { expanded: {}, busy: false, error: '', targetId: null };
  },
  computed: {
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
    toggle(index) {
      this.$set(this.expanded, index, !this.expanded[index]);
    },
    confirm(candidateId) {
      this.busy = true;
      this.error = '';
      fetch(`/api/binding-candidates/${candidateId}/confirm`, { method: 'POST' })
        .then((res) => res.json())
        .then((payload) => {
          if (payload && payload.account) {
            this.$emit('confirmed', payload);
            return;
          }
          this.error = '确认未生效，请核对候选状态。';
        })
        .catch(() => {
          this.error = '确认失败，请重试。';
        })
        .then(() => {
          this.busy = false;
        });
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
  padding: 2px 8px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid var(--sc-border);
  border-radius: var(--sc-radius);
  background: transparent;
  cursor: pointer;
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

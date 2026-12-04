<template>
  <!-- seq 524/525（G545 第 3 段、G546 第 4 段）：候选与冲突证据逐条可见。
       本组件只渲染模型给出的候选数组；不判级、不指认作者。 -->
  <ul v-if="candidates.length" class="cand" data-testid="misc-candidates">
    <li
      v-for="(candidate, index) in candidates"
      :key="`${candidate.sourceId}-${index}`"
      class="cand__row"
      data-testid="misc-candidate"
      :data-source="candidate.sourceId"
      :data-conflict="candidate.conflict ? '1' : '0'"
    >
      <span class="cand__source">{{ candidate.sourceLabel }}</span>
      <span class="cand__kind">{{ candidate.kindLabel }}</span>
      <a
        v-if="candidate.workUrl"
        class="cand__link"
        :href="candidate.workUrl"
        target="_blank"
        rel="noreferrer"
        data-testid="misc-candidate-link"
      >{{ candidate.workUrl }}</a>
      <span v-if="candidate.artistName" class="cand__artist" data-testid="misc-candidate-artist">
        {{ candidate.artistName }}<template v-if="candidate.artistId">（{{ candidate.artistId }}）</template>
      </span>
      <span v-if="candidate.originalUrl" class="cand__origin" data-testid="misc-candidate-origin">
        原始链接：{{ candidate.originalUrl }}
      </span>
      <span v-if="candidate.conflict" class="cand__conflict" data-testid="misc-candidate-conflict">作者冲突</span>
    </li>
  </ul>
</template>

<script>
export default {
  name: 'MiscCandidateList',
  props: {
    candidates: { type: Array, default: () => [] },
  },
};
</script>

<style scoped>
.cand {
  display: flex;
  flex-direction: column;
  gap: 8px; /* 原件 L66 `.justified-container{gap:8px}` */
  margin: 0;
  padding: 0;
  list-style: none;
}
.cand__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  border-radius: 4px; /* 原件 L66 `.post-image{border-radius:4px}` */
  background: #dcdcdc; /* 原件 L66 `.posts-image-card{background-color:#dcdcdc}` */
  color: #000000de;
}
.cand__link,
.cand__origin {
  word-break: break-all;
}
</style>

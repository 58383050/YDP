<template>
  <!-- seq 524（G545 第 3 段）单图详情：本地路径/文件标识、缩略图、逐来源状态、可信链接、
       候选与冲突证据。只读展示；关闭由页面持有 selected 状态。 -->
  <div class="detail" data-testid="misc-search-detail" role="dialog" aria-modal="true">
    <div class="detail__head">
      <MiscThumb :batch-id="batchId" :image-id="image.imageId" />
      <img data-testid="misc-search-detail-original" :src="image.originalUrl || localPath" alt="原图" />
      <span class="detail__title" data-testid="misc-search-detail-path">{{ image.relPath }}</span>
      <button type="button" class="detail__close" data-testid="misc-search-detail-close" @click="$emit('close')">关闭</button>
    </div>
    <div class="detail__path" data-testid="misc-search-detail-local">{{ localPath }}</div>
    <div class="detail__fields">
      <span data-testid="misc-search-detail-status">状态：{{ image.statusLabel }}</span>
      <span v-if="image.trustedUrl" data-testid="misc-search-detail-url">可信链接：{{ image.trustedUrl }}</span>
      <span v-if="image.failureLabel" data-testid="misc-search-detail-failure">失败原因：{{ image.failureLabel }}</span>
      <span data-testid="misc-search-detail-hash">文件标识：{{ image.sha256 }}</span>
      <a v-if="image.artistUrl" data-testid="misc-search-detail-artist" :href="image.artistUrl" target="_blank" rel="noreferrer">查看画师主页</a>
      <button v-if="image.artistId" type="button" data-testid="misc-search-import-artist" @click="$emit('import-artist', image)">导入到画师列表</button>
    </div>
    <ul class="detail__sources">
      <li
        v-for="source in image.sources"
        :key="source.sourceId"
        class="detail__source"
        data-testid="misc-search-source"
        :data-source="source.sourceId"
        :data-state="source.state"
      >
        <span class="detail__source-name">{{ source.label }}</span>
        <span>{{ source.statusLabel }}</span>
        <span v-if="source.verdictLabel">{{ source.verdictLabel }}</span>
        <span v-if="source.reasonLabel">{{ source.reasonLabel }}</span>
        <MiscCandidateList class="detail__candidates" :candidates="source.candidates" />
      </li>
    </ul>
    <div v-if="image.status === 'conflict'" class="detail__conflict" data-testid="misc-search-detail-conflict">
      候选冲突：同一来源出现多个可核实原创作者，未指认任何一位。
    </div>
    <button
      v-if="image.verifyAction"
      type="button"
      class="detail__verify"
      data-testid="misc-search-detail-verify"
      :title="image.verifyAction.hint"
      @click="$emit('verify', image)"
    >{{ image.verifyAction.label }}</button>
  </div>
</template>

<script>
import MiscThumb from './MiscThumb.vue';
import MiscCandidateList from './MiscCandidateList.vue';

export default {
  name: 'MiscImageDetail',
  components: { MiscThumb, MiscCandidateList },
  props: {
    batchId: { type: [Number, String], required: true },
    image: { type: Object, required: true },
    localPath: { type: String, required: true },
  },
};
</script>

<style scoped>
/* 视觉取值同页面：8px 间距、4px 圆角、#dcdcdc 底色、#000000de 文字（原件 L64/L66）。 */
.detail {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: var(--ms-bg);
}
.detail__head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.detail__title {
  flex: 1 1 auto;
  word-break: break-all;
}
.detail__close {
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}
.detail__close:hover {
  opacity: 0.8; /* 原件 L63 `#enter-masonry:hover{opacity:.8}` */
}
.detail__path {
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  border-radius: 4px;
  background: #dcdcdc; /* 原件 L66 `.posts-image-card{background-color:#dcdcdc}` */
  color: #000000de;
  word-break: break-all;
}
.detail__fields,
.detail__sources {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.detail__sources {
  margin: 0;
  padding: 0;
  list-style: none;
}
.detail__source {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ms-border);
}
.detail__candidates {
  flex: 1 1 100%;
}
.detail__conflict {
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  border-radius: 4px;
  background: #dcdcdc;
  color: #000000de;
}
.detail__verify {
  align-self: flex-start;
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}
.detail__verify:hover {
  opacity: 0.8;
}
</style>

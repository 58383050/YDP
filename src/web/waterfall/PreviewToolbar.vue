<template>
  <!-- B05 M4 详情工具条（方案 §4.1／§5.4；B05-R3 seq 41/51/1040）：标签区（原文＋译文）、作品 ID
       链接、原站链接、缩放四档/旋转/退出放大/关闭、下载悬停菜单 2/3/4、序号指示。
       **本文件不拼 URL、不读 origin_url**：三类外链分别取自 external-links 的 openTagPage／
       openPostPage／openSourceWork（href 为 null 时不渲染可点元素）。类名分母件 L66
       （.img-detail-toolbar／.img-detail-tags／.img_detail_tag／.img_detail_btn_color）。 -->
  <div class="img_detail_btn_color" data-testid="preview-toolbar">
    <div class="img-detail-toolbar">
      <button v-if="postHref" type="button" class="pt_btn" data-testid="preview-post-id" @click.stop="openPost">
        {{ card.displaySource }} {{ sourcePid }}
      </button>
      <button v-if="sourceHref" type="button" class="pt_btn" data-testid="preview-source-work" @click.stop="openSource">
        原站
      </button>
      <span class="pt_index" data-testid="preview-index">{{ index + 1 }} / {{ total }}</span>
      <span class="pt_spacer"></span>
      <button
        v-for="mode in modes"
        :key="mode"
        type="button"
        class="pt_btn"
        :class="{ 'pt_btn--active': mode === currentMode }"
        :data-testid="'preview-scale-' + mode"
        @click.stop="$emit('zoom', mode)"
      >
        {{ modeLabel(mode) }}
      </button>
      <button type="button" class="pt_btn" data-testid="preview-zoom-out" @click.stop="$emit('zoom-out')">退出放大</button>
      <button
        type="button"
        class="pt_btn"
        data-testid="preview-rotate"
        aria-label="旋转"
        title="旋转"
        @click.stop="$emit('rotate')"
      >
        <RotateIcon />
      </button>
      <DownloadTierMenu
        direction="down"
        testid-prefix="preview-download"
        button-class="pt_btn"
        @select="$emit('download', $event)"
      />
      <!-- PF-079/907：已拥有作品的人工重下入口（详情页与卡片共用同一重下语义）。 -->
      <button
        v-if="card.relPath"
        type="button"
        class="pt_btn"
        data-testid="preview-redownload"
        @click.stop="$emit('redownload')"
      >重下</button>
      <button type="button" class="pt_btn" data-testid="preview-close" @click.stop="$emit('close')">关闭</button>
    </div>
    <!-- B05-R3 标签区：文本只读（不可编辑、原文不被译文覆盖）；点击＝平台站点标签列表页；
         无站点事实/无该站分支（P）时不渲染可点元素。 -->
    <div v-if="tagRows.length" class="img-detail-tags" data-testid="preview-tags">
      <button
        v-for="row in tagRows"
        :key="row.tag"
        type="button"
        class="img_detail_tag"
        :data-testid="'preview-tag-' + row.tag"
        @click.stop="onTag(row.tag)"
      >
        {{ row.tag }}<template v-if="row.cn"> [ {{ row.cn }} ]</template>
      </button>
    </div>
  </div>
</template>

<script>
import DownloadTierMenu from './DownloadTierMenu.vue';
import RotateIcon from './RotateIcon.vue';
import { postPageHref, sourceWorkHref, openPostPage, openSourceWork, openTagPage, tagHref } from './external-links.js';
import { displaySourceRow } from './source-display.js';
import { translate } from './tag-cn.js';

const MODES = ['FitToPage', 'FitToWidth', 'FitToHeight', 'Original'];
const MODE_LABEL = { FitToPage: '适应页面', FitToWidth: '适应宽度', FitToHeight: '适应高度', Original: '原始' };

export default {
  name: 'PreviewToolbar',
  components: { DownloadTierMenu, RotateIcon },
  props: {
    card: { type: Object, required: true },
    index: { type: Number, required: true },
    total: { type: Number, required: true },
    currentMode: { type: String, required: true },
  },
  data() {
    return { modes: MODES };
  },
  computed: {
    sourcePid() {
      return displaySourceRow(this.card)?.sourcePid ?? '';
    },
    postHref() {
      return postPageHref(this.card);
    },
    sourceHref() {
      return sourceWorkHref(this.card);
    },
    // 标签行：原文恒显；译名为空（未映射/取表失败）时只显原文（不伪造译名）。
    tagRows() {
      return (this.card.tags ?? []).map((tag) => ({ tag, cn: translate(tag) }));
    },
  },
  methods: {
    modeLabel(mode) {
      return MODE_LABEL[mode];
    },
    openPost() {
      openPostPage(this.card);
    },
    openSource() {
      openSourceWork(this.card);
    },
    onTag(tag) {
      if (tagHref(this.card, tag)) openTagPage(this.card, tag);
    },
  },
};
</script>

<style scoped>
.img_detail_btn_color {
  position: absolute;
  inset: 0;
  z-index: 10;
  pointer-events: none;
  color: var(--pt-text);
}
.img-detail-toolbar {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 8px;
  pointer-events: auto;
  background: var(--pt-panel-bg);
  --dl-menu-bg: var(--pt-panel-bg);
  --dl-menu-text: var(--pt-text);
  --dl-menu-border: var(--pt-border);
  --dl-menu-hover: var(--pt-btn-bg);
  --dl-menu-radius: var(--pt-radius);
}
.pt_index {
  font-size: 12px;
  opacity: 0.75;
}
.pt_spacer {
  flex: 1 1 auto;
}
.pt_btn {
  padding: 2px 8px;
  font: inherit;
  font-size: 13px;
  color: var(--pt-btn-text);
  border: 1px solid var(--pt-btn-bg);
  border-radius: var(--pt-radius);
  background: var(--pt-btn-bg);
  cursor: pointer;
}
.pt_btn--active {
  outline: 1px solid var(--pt-btn-text);
}
.pt_dl {
  position: relative;
}
.pt_dl_menu {
  position: absolute;
  top: 100%;
  right: 0;
  min-width: 6em;
  margin: 4px 0 0;
  padding: 4px;
  list-style: none;
  border: 1px solid var(--pt-border);
  border-radius: var(--pt-radius);
  background: var(--pt-panel-bg);
}
.pt_dl_item {
  display: block;
  width: 100%;
  padding: 4px 8px;
  font: inherit;
  font-size: 13px;
  text-align: left;
  color: var(--pt-text);
  border: 0;
  background: transparent;
  cursor: pointer;
}
.img-detail-tags {
  position: absolute;
  bottom: 12px;
  left: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  max-height: 30vh;
  padding: 0 12px;
  overflow-y: auto;
  pointer-events: auto;
}
/* L66 .img_detail_tag 基样式（不套 tag_type_*：库内无标签类型事实，不伪造着色） */
.img_detail_tag {
  padding: 2px 8px;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: var(--pt-btn-text);
  border: 1px solid var(--pt-btn-bg);
  border-radius: var(--pt-radius);
  background: var(--pt-btn-bg);
  cursor: pointer;
}
</style>

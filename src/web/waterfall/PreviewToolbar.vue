<template>
  <!-- B05 M4 详情工具条（方案 §4.1／§5.4；B05-R3 seq 41/51/1040）：标签区（原文＋译文）、作品 ID
       链接、原站链接、缩放四档/旋转/退出放大/关闭、下载悬停菜单、来源页码。
       **本文件不拼 URL、不读 origin_url**：三类外链分别取自 external-links 的 openTagPage／
       openPostPage／openSourceWork（href 为 null 时不渲染可点元素）。类名分母件 L66
       （.img-detail-toolbar／.img-detail-tags／.img_detail_tag／.img_detail_btn_color）。 -->
  <div class="img_detail_btn_color" data-testid="preview-toolbar">
    <div class="pt_metadata">
      <button v-if="postHref" type="button" class="pt_chip" data-testid="preview-post-id" @click.stop="openPost">
        {{ card.displaySource }} {{ sourcePid }}
      </button>
      <button v-if="sourceHref" type="button" class="pt_chip" data-testid="preview-source-work" @click.stop="openSource">
        {{ siteName }}
      </button>
      <span class="pt_chip" data-testid="preview-time">
        <time v-if="postedDate" :datetime="postedDate.toISOString()">{{ postedDate.toLocaleString() }}</time>
        <template v-else>上传时间未知</template>
      </span>
      <span v-if="postPage" class="pt_chip" data-testid="preview-post-page">{{ postPage.position }} / {{ postPage.total }}</span>
    </div>
    <div class="img-detail-toolbar">
      <button
        v-for="mode in modes"
        :key="mode"
        type="button"
        class="pt_btn"
        :class="{ 'pt_btn--active': zoomed && mode === currentMode }"
        :data-testid="'preview-scale-' + mode"
        :aria-label="modeLabel(mode)"
        :title="modeLabel(mode)"
        @click.stop="$emit('zoom', mode)"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" :class="{ pt_vertical: mode === 'FitToHeight' }"><path :d="scaleIcons[mode]" /></svg>
      </button>
      <button v-if="zoomed" type="button" class="pt_btn" data-testid="preview-zoom-out" aria-label="缩小" title="缩小" @click.stop="$emit('zoom-out')"><svg aria-hidden="true" viewBox="0 0 24 24"><path :d="zoomOutIcon" /></svg></button>
      <button v-else type="button" class="pt_btn" data-testid="preview-scale-Original" aria-label="查看大图" title="查看大图" @click.stop="$emit('zoom', 'Original')"><svg aria-hidden="true" viewBox="0 0 24 24"><path :d="scaleIcons.Original" /></svg></button>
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
      ><svg aria-hidden="true" viewBox="0 0 24 24"><path :d="downloadIcon" /></svg></DownloadTierMenu>
      <button type="button" class="pt_btn" data-testid="preview-close" aria-label="关闭" title="关闭" @click.stop="$emit('close')"><svg aria-hidden="true" viewBox="0 0 24 24"><path :d="closeIcon" /></svg></button>
    </div>
    <div v-if="displayRows.length" class="img-detail-tags" data-testid="preview-tags">
      <template v-for="row in displayRows">
        <a v-if="row.href" :key="row.name" class="img_detail_tag tag_type_artist" data-testid="preview-artist"
          :href="row.href" :title="row.title" target="_blank" rel="noopener" @click.stop>[ 画师 ] {{ row.name }}</a>
        <button v-else :key="row.tag" type="button" class="img_detail_tag" :class="'tag_type_' + row.type"
          :data-testid="'preview-tag-' + row.tag" @click.stop="onTag(row.tag)">
          [ {{ row.label }} ] {{ row.tag }}<template v-if="row.cn"> [ {{ row.cn }} ]</template>
        </button>
      </template>
    </div>
  </div>
</template>

<script>
import DownloadTierMenu from './DownloadTierMenu.vue';
import RotateIcon from './RotateIcon.vue';
import { sourceSiteName, artistProfiles, postPageHref, sourceWorkHref, openPostPage, openSourceWork, openTagPage, tagHref } from './external-links.js';
import { displaySourceRow } from './source-display.js';
import { translate } from './tag-cn.js';
import { downloadIcon, tableSplitIcon } from '../material-icons.js';


const MODE_LABEL = { FitToPage: '适应页面', FitToWidth: '适应宽度', FitToHeight: '适应高度' };
// 冻结原件 getPostDetail 的 tagSortOrder（circle→artist→copyright→character→general）。
const TAG_LABEL = { circle: '社团', artist: '画师', copyright: '版权', character: '角色' };
const TAG_ORDER = Object.keys(TAG_LABEL);

const FIT_PAGE_ICON = 'M17 4H20C21.1 4 22 4.9 22 6V8H20V6H17V4M4 8V6H7V4H4C2.9 4 2 4.9 2 6V8H4M20 16V18H17V20H20C21.1 20 22 19.1 22 18V16H20M7 18H4V16H2V18C2 19.1 2.9 20 4 20H7V18M16 10V14H8V10H16M18 8H6V16H18V8Z';
const ORIGINAL_ICON = 'M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22H20A2,2 0 0,0 22,20V12A10,10 0 0,0 12,2M13,7H11V11H7V13H11V17H13V13H17V11H13V7Z';
const ZOOM_OUT_ICON = 'M15.5,14H14.71L14.43,13.73C15.41,12.59 16,11.11 16,9.5A6.5,6.5 0 0,0 9.5,3A6.5,6.5 0 0,0 3,9.5A6.5,6.5 0 0,0 9.5,16C11.11,16 12.59,15.41 13.73,14.43L14,14.71V15.5L19,20.5L20.5,19L15.5,14M9.5,14C7,14 5,12 5,9.5C5,7 7,5 9.5,5C12,5 14,7 14,9.5C14,12 12,14 9.5,14M7,9H12V10H7V9Z';
const CLOSE_ICON = 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z';
const SCALE_ICONS = Object.freeze({
  FitToPage: FIT_PAGE_ICON,
  FitToWidth: tableSplitIcon,
  FitToHeight: tableSplitIcon,
  Original: ORIGINAL_ICON,
});

export default {
  name: 'PreviewToolbar',
  components: { DownloadTierMenu, RotateIcon },
  props: {
    card: { type: Object, required: true },
    artist: Object,
    zoomed: Boolean,
    currentMode: { type: String, required: true },
  },
  data() {
    return { scaleIcons: SCALE_ICONS, closeIcon: CLOSE_ICON, zoomOutIcon: ZOOM_OUT_ICON, downloadIcon };
  },
  computed: {
    siteName() {
      return sourceSiteName(this.sourceHref);
    },
    profiles() {
      const names = new Set(this.card.tags?.filter(tag => this.card.tagTypes?.[tag] === 'circle'));
      return artistProfiles(this.artist?.accounts ?? [], this.card.displaySource).filter(({ name }) => {
        if (names.has(name)) return false;
        names.add(name);
        return true;
      });
    },
    modes() {
      return ['FitToPage', 'FitToWidth', 'FitToHeight'];
    },
    sourcePid() {
      return displaySourceRow(this.card)?.sourcePid ?? '';
    },
    postPage() {
      return displaySourceRow(this.card)?.postPage;
    },
    postedDate() {
      const postedAt = this.card.postedAt ?? displaySourceRow(this.card)?.postedAt;
      return postedAt == null ? null : new Date(postedAt);
    },
    postHref() {
      return postPageHref(this.card);
    },
    sourceHref() {
      const href = sourceWorkHref(this.card);
      return this.card.displaySource === 'P' && href === this.postHref ? null : href;
    },
    tagRows() {
      const types = this.card.tagTypes ?? {};
      const linked = new Set(this.profiles.map(profile => profile.name));
      const showArtist = !this.card.tagSource || this.card.tagSource === this.card.displaySource;
      return [...new Set(this.card.tags)]
        .filter(tag => TAG_ORDER.includes(types[tag]) && !linked.has(tag)
          && (types[tag] !== 'artist' || (showArtist && this.profiles.length === 0)))
        .map(tag => ({ tag, cn: translate(tag), type: types[tag], label: TAG_LABEL[types[tag]] }))
        .sort((a, b) => TAG_ORDER.indexOf(a.type) - TAG_ORDER.indexOf(b.type));
    },
    displayRows() {
      const rows = this.tagRows.slice();
      const start = rows.findIndex(row => row.type !== 'circle');
      rows.splice(start < 0 ? rows.length : start, 0, ...this.profiles);
      return rows;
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
  display: grid;
  grid-template: auto 1fr / minmax(0, 1fr) auto;
  align-items: start;
  gap: 4px var(--pt-gap);
  padding: var(--pt-gap);
  pointer-events: none;
  color: var(--pt-text);
}
.pt_metadata,
.img-detail-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.pt_metadata {
  column-gap: 0;
}
.pt_chip + .pt_chip {
  margin-left: 4px;
}
.img-detail-toolbar {
  grid-area: 1 / 2 / 3 / 3;
  justify-content: flex-end;
  pointer-events: auto;
}
.pt_chip,
.img-detail-toolbar ::v-deep .pt_btn,
.img_detail_tag {
  color: var(--pt-btn-text);
  border: 0;
  background: var(--pt-btn-bg);
  font-size: 12px;
  font-weight: 500;
  pointer-events: auto;
}
.img_detail_tag.tag_type_circle {
  background: var(--pt-tag-circle-background);
  color: var(--pt-tag-circle-text);
}
.pt_chip,
.img_detail_tag {
  min-height: 24px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  border-radius: var(--pt-radius);
}
.img-detail-toolbar ::v-deep .pt_btn {
  display: inline-grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 50%;
  cursor: pointer;
}
.img-detail-toolbar ::v-deep .dl-menu .pt_btn {
  font-size: 24px;
  font-weight: 700;
}
.img-detail-toolbar ::v-deep .dl-menu .pt_btn:hover,
.img-detail-toolbar ::v-deep .dl-menu .pt_btn:focus-visible {
  background: var(--tier-hover);
}
.img-detail-toolbar ::v-deep svg {
  width: 24px;
  height: 24px;
  fill: currentColor;
}
.pt_vertical {
  transform: rotate(90deg);
}
.pt_btn--active {
  background: var(--tier-hover);
}
.img-detail-tags {
  grid-column: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-self: start;
  gap: 4px;
  max-width: min(45vw, 100%);
  max-height: 72vh;
  overflow-y: auto;
  pointer-events: auto;
}
.img_detail_tag {
  max-width: 100%;
  text-decoration: none;
  color: var(--pt-tag-text);
  background: var(--pt-tag-bg);
  overflow-wrap: anywhere;
  text-align: left;
  cursor: pointer;
}
.img_detail_tag.tag_type_artist {
  color: var(--artist-tag-text);
  background: var(--artist-tag-background);
}
.img_detail_tag.tag_type_copyright {
  background: var(--pt-tag-copyright-background);
  color: var(--pt-tag-copyright-text);
}
.img_detail_tag.tag_type_character {
  background: var(--pt-tag-character-background);
  color: var(--pt-tag-character-text);
}
@media (max-width: 600px) {
  .img_detail_btn_color {
    grid-template: auto auto 1fr / minmax(0, 1fr);
  }
  .img-detail-toolbar {
    grid-area: 1 / 1;
  }
}
</style>

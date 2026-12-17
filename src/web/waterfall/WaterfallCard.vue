<template>
  <!-- B05 M2 单卡（方案 §6.1 WaterfallCard.vue）：固有长宽比（跨度由 Masonry 计算）、状态角标、
       已删除态、站点简称展示位（seq 668 沿用旧版位）；封面占位保持同跨度。
       类名逐字沿用冻结原件 L66 同类构件；封面点击与 open 事件随 M4 真实预览
       消费者同批建立（第 4 项：不留零读者公开面与无动作的可交互外观）。卡片无多选
       （seq 85 甲段：瀑布流不接多选）→ 无 checkbox 构件。
       层级同冻结原件 L9865：来源/状态/动作是 .posts-image-card 的直接子节点，与封面本体同层；
       旋转 transform 只作用于封面本体（REQ-D019-1），覆盖层不随图转动、不被裁掉（G-CAND-37）。
       B05 M4：封面单击 emit open(card)（seq 690 站内预览的唯一触发点）；右键与动作条行为不变。 -->
  <div class="posts-image-card elevation-3" data-testid="waterfall-card" tabindex="0" @contextmenu.prevent="$emit('ctx', $event)">
    <div class="post-image-frame">
      <img
        v-if="coverUrl"
        ref="cover"
        class="post-image-v"
        data-testid="card-cover"
        :src="coverUrl"
        :style="coverStyle"
        alt=""
        draggable="false"
        @load="onCoverLoad"
        @click="$emit('open', card)"
      />
      <div v-else class="post-image-v" data-testid="card-cover" :style="coverStyle" @click="$emit('open', card)">
        <button v-if="coverFailed" type="button" class="cover-retry" :disabled="coverLoading" @click.stop="loadCover">
          封面加载失败 · 重试
        </button>
      </div>
    </div>
    <div v-if="card.clusterSize != null" class="posts-image-type cluster-badge" data-testid="cluster-badge">{{ card.clusterSize }}</div>
    <!-- 473：合作参与关联入口的标识——同一作品不冒充该画师的个人作品。 -->
    <div v-if="card.association" class="posts-image-type association-badge" :class="{ 'below-status': badge }" data-testid="association-badge">合作参与</div>
    <div v-if="sourceId" class="posts-image-type" :title="card.displaySource" data-testid="card-source">{{ sourceId }}</div>
    <div v-if="badge" class="dl-badge" data-testid="card-status" :data-status="badge.kind">{{ badge.label }}</div>
    <div v-if="showResolution && card.resolution" class="posts-image-wh"
      data-testid="card-resolution">{{ card.resolution }}</div>
    <CardActions
      :card="card"
      :foreground="rotateForeground"
      @open-external="openExternal"
      @download="$emit('download', { card, tier: $event })"
    />
  </div>
</template>

<script>
import CardActions from './CardActions.vue';
import { openPostPage } from './external-links.js';
import { sourceIdDisplay } from './source-display.js';
import { submissionState } from './download-actions.js';
import { statusBadge } from './download-badge.js';
import { bindCover, fetchCoverBlob } from './cover-api.js';
import { onCoverChanged } from '../shell/cover-events.js';
import { adaptiveForeground } from './foreground-color.js';
import tokens from '../shell/tokens.json';

export default {
  name: 'WaterfallCard',
  components: { CardActions },
  props: {
    card: { type: Object, required: true },
    angle: { type: Number, default: 0 }, // REQ-D019-1 实时角度（单一事实 rotation-model rotationState）
    eager: { type: Boolean, default: true },
    showResolution: Boolean,
    thumbSample: Boolean,
  },
  data() {
    return {
      coverUrl: null,
      coverSeq: 0,
      coverLoading: false,
      coverFailed: false,
      coverRetryPending: false,
      rotateForeground: null,
    };
  },
  watch: {
    card(next, prev) {
      bindCover(prev, null);
      if (next.localOriginal !== prev.localOriginal || next.workId !== prev.workId || (next.pageKey ?? null) !== (prev.pageKey ?? null)) {
        this.revokeCover();
        this.coverFailed = false;
        this.loadCover();
      } else {
        bindCover(next, this.coverUrl);
      }
    },
    eager(next) {
      if (next && !this.coverUrl && !this.coverLoading && !this._isDestroyed) {
        this.loadCover();
      }
    },
    thumbSample() {
      if (!this._isDestroyed) this.loadCover();
    },
  },
  mounted() {
    if (this.eager !== false) this.loadCover();
    this.offCover = onCoverChanged((detail) => this.onCoverEvent(detail));
  },
  beforeDestroy() {
    this.coverSeq += 1;
    this.coverRetryPending = false;
    this.revokeCover();
    if (this.offCover) this.offCover();
  },
  computed: {
    sourceId() {
      return sourceIdDisplay(this.card);
    },
    badge() {
      return statusBadge(this.card, submissionState(this.card));
    },
    coverStyle() {
      return {
        transform: this.angle ? `rotate(${this.angle}deg)` : null,
      };
    },
  },
  methods: {
    // seq 2 乙段（origin_url → href 生产链）：新标签打开来源作品页；无来源依据不动作。
    // R-13：悬停「新建标签打开」指平台作品页（postView），与内容回链（右键「打开原站页面」）分离。
    openExternal() {
      openPostPage(this.card);
    },
    // REQ-D019-1 断言 7：封面实际像素平均色 → 旋转图标前景（全白/全黑封面得到不同前景）。
    onCoverLoad(event) {
      const image = event?.target;
      if (!image?.naturalWidth || !image.naturalHeight) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0, 1, 1);
        const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
        this.rotateForeground = adaptiveForeground({ r, g, b }, {
          onLightBackground: tokens.waterfall.actionButtonText,
          onDarkBackground: tokens.waterfall.maskTextColor,
        });
      } catch {
        this.rotateForeground = null;
      }
    },
    revokeCover() {
      if (this.coverUrl) {
        bindCover(this.card, null);
        URL.revokeObjectURL(this.coverUrl);
        this.coverUrl = null;
      }
    },
    async loadCover() {
      const seq = ++this.coverSeq;
      this.coverLoading = true;
      this.coverRetryPending = false;
      this.rotateForeground = null;
      let needRefetch = false;
      try {
        const blob = await fetchCoverBlob(this.card, { sample: this.thumbSample });
        if (seq !== this.coverSeq || this._isDestroyed) return;
        this.coverFailed = !blob;
        if (!blob) {
          this.revokeCover();
          needRefetch = this.coverRetryPending;
        } else {
          const nextUrl = URL.createObjectURL(blob);
          this.revokeCover();
          this.coverUrl = nextUrl;
          bindCover(this.card, nextUrl);
        }
      } finally {
        if (seq === this.coverSeq) this.coverLoading = false;
      }
      if (needRefetch && !this._isDestroyed) {
        await this.loadCover();
      }
    },
    onCoverEvent(detail) {
      if (detail?.kind === 'ready') {
        if (detail.workId === this.card.workId && (detail.pageKey ?? null) === (this.card.pageKey ?? null) && !this.coverUrl) {
          if (this.coverLoading) this.coverRetryPending = true;
          else if (!this._isDestroyed) this.loadCover();
        }
        return;
      }
      if (detail?.kind === 'reconnect') {
        if (!this.coverUrl) {
          if (this.coverLoading) this.coverRetryPending = true;
          else if (!this._isDestroyed) this.loadCover();
        }
        return;
      }
      if (detail?.kind === 'artist-purged' && detail.artistId === this.card.artistId) {
        this.coverSeq += 1;
        this.coverLoading = false;
        this.coverFailed = false;
        this.coverRetryPending = false;
        this.revokeCover();
        this.$nextTick(() => {
          if (!this._isDestroyed && this.eager !== false) this.loadCover();
        });
      }
    },
  },
};
</script>

<style scoped>
.posts-image-card {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--wf-card-bg);
  border-radius: var(--wf-radius);
}
.posts-image-card:focus-visible {
  outline: 2px solid var(--wf-action-bg);
  outline-offset: 2px;
}
/* L66 .posts-image-card:hover .posts-image-actions：悬停显隐（动作条在子组件内，
   经 ::v-deep 穿透；规则取值与其余遮罩常量同源 tokens.waterfall）。 */
.posts-image-card:hover,
.posts-image-card:focus-visible,
.posts-image-card:has(:focus-visible) {
  z-index: 1;
}
.posts-image-card:hover ::v-deep .posts-image-actions,
.posts-image-card:focus-visible ::v-deep .posts-image-actions,
.posts-image-card:has(:focus-visible) ::v-deep .posts-image-actions {
  opacity: 1;
  visibility: visible;
}
.post-image-frame {
  position: relative;
  height: 100%;
  overflow: hidden;
  border-radius: var(--wf-radius);
}
.post-image-v {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: var(--wf-radius);
}
div.post-image-v,
.wf-grid:not(.justified-container) .post-image-v {
  background: var(--wf-card-bg);
}
.justified-container .post-image-v {
  object-fit: cover;
}
.cover-retry {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 0 8px;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.cover-retry:disabled {
  cursor: wait;
}
.posts-image-type {
  position: absolute !important;
  top: 0;
  right: 0;
  padding: 2px 4px;
  font-size: 12px;
  background: var(--wf-mask); /* L66 .posts-image-type rgba(0,0,0,.4) */
  border-top-right-radius: var(--wf-radius);
  border-bottom-left-radius: 4px;
  backdrop-filter: blur(10px);
}
.cluster-badge {
  top: auto;
  bottom: 0;
  right: 0;
}
/* 473 参与关联标识：左上角，同一 .posts-image-type 构件（不新增视觉体系）。 */
.association-badge {
  top: 0;
  right: auto;
  left: 0;
  border-top-left-radius: var(--wf-radius);
  border-top-right-radius: 0;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 4px;
}
.association-badge.below-status {
  top: 26px;
}
/* L66 `.theme--light .posts-image-type{background:rgba(255,255,255,.4)}`：浅色主题取白遮罩。
   文字色原件该构件不设值（只继承主题文本色），故此处不设 color，也不新增原件没有的文字色令牌。 */
.theme--light .posts-image-type {
  background: var(--wf-mask-light);
}
.posts-image-wh {
  position: absolute;
  bottom: 0;
  left: 0;
  padding: 0 8px;
  font-size: 14px;
  color: var(--wf-mask-text);
  background: var(--wf-mask); /* L66 .posts-image-wh rgba(0,0,0,.4) */
  border-top-right-radius: 4px;
}
.dl-badge {
  position: absolute;
  top: 4px;
  left: 4px;
  z-index: 50;
  padding: 2px 8px;
  border-radius: 8px;
  font: 700 11px/1.4 system-ui;
  color: var(--wf-status-text);
  background: var(--wf-status-pending);
  pointer-events: none;
}
.dl-badge[data-status="downloaded"] {
  background: var(--wf-status-success);
}
.dl-badge[data-status="exists"] {
  background: var(--wf-status-exists);
}
.dl-badge[data-status="failed"] {
  background: var(--wf-status-failure);
}
.dl-badge[data-status="paused"],
.dl-badge[data-status="cancelled"],
.dl-badge[data-status="deleted"] {
  background: var(--wf-status-inactive);
}
</style>

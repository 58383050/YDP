<template>
  <!-- B05 M2 悬停动作条（方案 §6.1 CardActions.vue；类名/悬停显隐/遮罩逐字沿用冻结原件
       L66 .posts-image-actions 同类构件）。本 M 交付有消费端的动作：新标签打开（seq 2）、
       定位原图（seq 24/696 次落点）、旋转（REQ-D019-1 断言 7 前半：实时 +90°、只改显示）。
       下载动作随其执行链接线（@B06，§10.4）——不预置无执行链的死按钮（第 4 项）。 -->
  <div class="posts-image-actions" data-testid="card-actions">
    <button
      v-if="href"
      type="button"
      class="card-act"
      data-testid="card-open-external"
      @click="$emit('open-external')"
    >打开</button>
    <button type="button" class="card-act" data-testid="card-reveal" @click="$emit('reveal')">定位</button>
    <!-- REQ-D019-1：旋转按钮紧邻下载按钮左侧；图形取自冻结原件 :2469 mdiRotateRight path，
         前景色按封面明暗自适应。 -->
    <button
      type="button"
      class="card-act card-act--rotate"
      data-testid="card-rotate"
      aria-label="旋转"
      title="旋转"
      :style="{ color: rotateColor }"
      @click="rotate"
    >
      <RotateIcon />
    </button>
    <DownloadTierMenu
      direction="up"
      testid-prefix="card-download"
      button-class="card-act"
      @select="$emit('download', $event)"
    />
    <!-- PF-079/907：已拥有作品的人工重下入口；自动路径仍走上面的档位下载（local_complete 跳过）。 -->
    <button
      v-if="card.relPath"
      type="button"
      class="card-act"
      data-testid="card-redownload"
      @click="$emit('redownload')"
    >重下</button>
  </div>
</template>

<script>
import DownloadTierMenu from './DownloadTierMenu.vue';
import RotateIcon from './RotateIcon.vue';
import { rotate90 } from './rotation-model.js';
import { sourceWorkHref } from './external-links.js';
import { adaptiveForeground } from './foreground-color.js';
import tokens from '../shell/tokens.json';

const WF = tokens.waterfall;

export default {
  name: 'CardActions',
  components: { DownloadTierMenu, RotateIcon },
  props: {
    card: { type: Object, required: true },
  },
  computed: {
    // seq 2：卡片 hover 动作「打开」＝来源作品页直达（origin_url 事实；null 不渲染按钮）。
    href() {
      return sourceWorkHref(this.card);
    },
    // REQ-D019-1 断言 7：封面旋转按钮前景随封面明暗自适应（色号来自既有原件取值 tokens）。
    rotateColor() {
      return adaptiveForeground(WF.cardBackground, {
        onLightBackground: WF.actionButtonText,
        onDarkBackground: WF.maskTextColor,
      });
    },
  },
  methods: {
    // REQ-D019-1：点击实时旋转 90°，`.rot` 不变（下载时写入属 B06，本按钮只改显示角度）。
    // 角度单一事实＝rotation-model rotationState（Vue.observable），按卡片身份（workId＋pageKey）
    // 读写——同作品不同图片页各持角度，封面 transform 随读随更。
    rotate() {
      rotate90(this.card);
    },
  },
};
</script>

<style scoped>
.posts-image-actions {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 100%;
  padding: 2px;
  text-align: center;
  background: var(--wf-mask); /* L66 rgba(0,0,0,.4) */
  backdrop-filter: blur(10px);
  opacity: 0;
  visibility: hidden;
  transition: 0.4s;
  --dl-menu-bg: var(--wf-mask);
  --dl-menu-text: var(--wf-mask-text);
  --dl-menu-hover: var(--wf-mask);
  --dl-menu-radius: var(--wf-radius);
}
.card-act {
  margin: 0 2px;
  padding: 2px 8px;
  border: 0;
  border-radius: var(--wf-radius);
  background: transparent;
  color: var(--wf-mask-text); /* L66 v-btn color:#fff */
  font-size: 13px;
  cursor: pointer;
}
.card-act:hover {
  background: var(--wf-mask);
}
/* 图标按钮：与文字按钮同高，前景色由组件按封面明暗自适应（style 覆盖 .card-act 的默认色）。 */
.card-act--rotate {
  padding: 0 6px;
  line-height: 0;
}
.card-act__icon {
  display: inline-block;
  vertical-align: middle;
}
</style>

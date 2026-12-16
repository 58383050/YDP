<template>
  <!-- B05 M4 预览宿主（方案 §4.1／§5.4）：开合、导航序列消费与索引、缩放态唯一持有者
       （scaleOn＋scaleMode）、键/滚轮意图分派（含放大态导航守卫与两通道各自 500 ms 前导门）、
       退出放大归零角度（resetAngle 唯一调用点）、提示文案唯一写点、HD 地址/角度/档位下发。
       关闭只由本组件 $emit('close')，宿主置 preview=null 使本组件销毁（角度不归零，原件同）。 -->
  <v-dialog :value="true" fullscreen persistent content-class="preview-dialog-full">
    <div class="img_detail_cont" :style="cssVars" data-testid="preview-dialog">
      <PreviewImage
        ref="image"
        :card="card"
        :angle="angle"
        :mode="scaleMode"
        :zoomed="scaleOn"
        @error="onImageError"
        @toggle-toolbar="dispatch('toggle-toolbar')"
        @backdrop="dispatch('close')"
      />
      <div v-if="notice !== ''" class="img_detail_notice" role="status" data-testid="preview-notice">
        {{ notice }}
      </div>
      <PreviewToolbar
        v-show="toolbarVisible"
        :card="card"
        :artist="artist"
        @view-artist="viewArtist"
        :index="index"
        :total="cards.length"
        :current-mode="scaleMode"
        @zoom="dispatch('zoom', $event)"
        @zoom-out="dispatch('zoom-out')"
        @rotate="dispatch('rotate')"
        @close="dispatch('close')"
        @download="dispatch('download', $event)"
        @redownload="dispatch('redownload')"
      />
      <!-- 侧边上一张/下一张（原件 :9683/:9686 的 .poa_left_center/.poa_right_center 同层构件；
           显式点击动作，不套键/轮前导门） -->
      <button type="button" class="poa_left_center pt_nav" aria-label="上一张" data-testid="preview-prev" @click.stop="dispatch('prev')">
        ‹
      </button>
      <button type="button" class="poa_right_center pt_nav" aria-label="下一张" data-testid="preview-next" @click.stop="dispatch('next')">
        ›
      </button>
    </div>
  </v-dialog>
</template>

<script>
import { getWaterfallUi, setViewingArtist } from '../shell/store.js';
import PreviewImage from './PreviewImage.vue';
import PreviewToolbar from './PreviewToolbar.vue';
import { resolveKey } from '../shell/hotkeys.js';
import { rotationOf, rotate90, resetAngle } from './rotation-model.js';
import { stepOf, keyIntent, canNavigate, downloadRequest } from './preview-model.js';
import { submitDownload, submitRedownload } from './download-actions.js';
import tokens from '../shell/tokens.json';

// 前导门窗口（原件 :9535 onWheel／:9556 onKeyup 各自 debounce(...,500,true)）。
const GATE_MS = 500;

export default {
  name: 'PreviewDialog',
  components: { PreviewImage, PreviewToolbar },
  props: {
    cards: { type: Array, required: true }, // 导航序列快照（seq 707：打开时的浅拷贝，不随 items 更新）
    artists: { type: Array, required: true },
    start: { type: Number, required: true }, // 起始索引（按卡片实例身份定位，宿主算好）
    preloadCount: { type: Number, required: true },
  },
  data() {
    return {
      index: this.start,
      scaleOn: false, // 是否进入放大
      scaleMode: 'Original', // 四档（原件 imgScaleState 默认 Original）
      notice: '', // 提示文案唯一持有者（关闭即销毁；重开必为空）
      toolbarVisible: true,
      keyGateTimer: null, // 键盘通道前导门（非 null＝窗口内，关门中）
      wheelGateTimer: null, // 滚轮通道前导门（与键盘各持一个，原件两处 debounce 各自独立）
    };
  },
  computed: {
    card() {
      return this.cards[this.index];
    },
    artist() {
      return this.artists.find(({ artistId }) => artistId === this.card.artistId);
    },
    angle() {
      return rotationOf(this.card);
    },
    cssVars() {
      const c = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;
      return {
        '--wf-radius': `${tokens.waterfall.cardRadiusPx}px`,
        '--pt-radius': `${tokens.layout.pillRadiusPx}px`,
        '--wf-card-bg': tokens.waterfall.cardBackground,
        '--pv-bg': c.background, // L66 .img_detail_cont：#212121 / .theme--light：#fff
        '--pv-text': c.text,
        '--pt-btn-bg': this.$vuetify.theme.dark ? tokens.waterfall.previewButtonBackgroundDark : c.accent,
        '--pt-btn-text': this.$vuetify.theme.dark ? c.text : c.primary,
        '--pt-text': c.text,
        '--pt-gap': `${tokens.layout.gapPx}px`,
        '--pt-tag-copyright-text': tokens.waterfall.tagTypeCopyrightText,
        '--pt-tag-copyright-background': tokens.waterfall.tagTypeCopyrightBackground,
        '--pt-tag-character-text': tokens.waterfall.tagTypeCharacterText,
        '--pt-tag-character-background': tokens.waterfall.tagTypeCharacterBackground,
        '--pt-tag-circle-background': tokens.waterfall.tagTypeCircleBackground,
        '--pt-tag-faults-background': tokens.waterfall.tagTypeFaultsBackground,
        '--pt-tag-accent-text': tokens.waterfall.maskTextColor,
        // 提示条复用原件遮罩构件取值（同一套暗底/白字，不新造第二组色值）
        '--pv-notice-text': tokens.waterfall.maskTextColor,
        '--pv-notice-bg': tokens.waterfall.maskBackground,
      };
    },
  },
  watch: {
    preloadCount() {
      this.prefetchNext();
    },
  },
  mounted() {
    window.addEventListener('keyup', this.onKeyup);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    this.prefetchNext();
  },
  beforeDestroy() {
    window.removeEventListener('keyup', this.onKeyup);
    window.removeEventListener('wheel', this.onWheel);
    clearTimeout(this.keyGateTimer); // 销毁后不再有门的回调落在已销毁实例上
    clearTimeout(this.wheelGateTimer);
    this.leaveDetail(this.card);
  },
  methods: {
    viewArtist() {
      getWaterfallUi().societyId = null;
      setViewingArtist(this.artist.artistId);
      this.dispatch('close');
    },
    // 意图分派唯一入口：键/滚轮/工具条/图像点击都汇到这里（守卫与门只在两条通道入口各判一次）。
    dispatch(intent, payload) {
      switch (intent) {
        case 'prev':
        case 'next':
          this.step(intent);
          return;
        case 'close':
          this.leaveDetail(this.card);
          this.$emit('close');
          return;
        case 'toggle-toolbar':
          this.toolbarVisible = !this.toolbarVisible;
          return;
        case 'zoom':
          this.scaleOn = true;
          this.scaleMode = payload;
          return;
        case 'zoom-out':
          this.scaleOn = false;
          resetAngle(this.card); // 归零唯一调用点（原件 zoomOutImg）
          this.$refs.image.resetOffset(); // 位移同一写点归零（原件 zoomOutImg 的元素复位）
          return;
        case 'rotate':
          rotate90(this.card);
          this.scaleMode = 'FitToPage'; // 原件 rotateImg 同行为
          return;
        case 'download':
          this.onDownload(payload);
          return;
        case 'redownload':
          this.onRedownload();
      }
    },
    step(dir) {
      const next = stepOf(this.cards, this.index, dir);
      if (next === this.index) return; // 首/尾停住（不循环、不自动加载下一页）
      // seq 95/98：离开旧详情时通知服务端转入专属 LIFO 队列（已开始的任务不中断）。
      this.leaveDetail(this.card);
      this.index = next;
      this.notice = '';
      // 切图不改缩放态（原件 showNextPost 不动 imgScaleState）：FitToPage 放大态切图后仍可继续导航，
      // Original 放大态仍按 canNavigate 拦下（seq 698）。
      this.prefetchNext();
    },
    async onDownload(tier) {
      const req = downloadRequest(this.card, tier, rotationOf);
      const outcome = await submitDownload(req);
      this.notice = outcome.notice; // 699：不前进、不关闭、如实回执
    },
    async onRedownload() {
      const outcome = await submitRedownload(this.card?.relPath);
      this.notice = outcome.notice;
    },
    leaveDetail(card) {
      if (!card) return;
      fetch('/api/preview/detail/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workId: card.workId, pageKey: card.pageKey ?? null }),
      }).catch(() => {
        /* 离开通知失败不影响关闭/切换；服务端仍按下一次 open 自动让旧详情转入后台 */
      });
    },
    // 691/695 的提示唯一写点（PreviewImage.error(reason) 映射）；关闭即随组件销毁。
    onImageError(reason) {
      this.notice = reason === 'animatable_excluded'
        ? '动画类图片已排除，不提供预览'
        : '高清原图获取失败，已保留占位';
    },
    // 前导门（原件 debounce(fn,500,true) 语义，S-04）：每个事件都重设静默窗口且不放行；
    // 最后一次事件后静默满 500 ms 才重新武装。两通道各持一个计时值（原件两处 debounce 各自独立）。
    passGate(field) {
      const armed = this[field] === null;
      clearTimeout(this[field]);
      this[field] = setTimeout(() => {
        this[field] = null;
      }, GATE_MS);
      return armed;
    },
    onKeyup(event) {
      const intent = keyIntent(event, resolveKey('preview', event).action);
      if (intent === 'close') {
        event.preventDefault();
        this.dispatch('close');
        return;
      }
      // 原件 debounce(fn,500,true) 包住整个 keyup 回调（:9540-9555）：任何 keyup 都先重设导航门的
      // 静默窗口，再在回调内判具体键——无动作键（q 等）不导航，但同样延长窗口。
      const armed = this.passGate('keyGateTimer');
      if (intent !== 'prev' && intent !== 'next') return;
      if (!armed) return;
      if (!canNavigate({ zoomed: this.scaleOn, mode: this.scaleMode })) return; // 放大非 FitToPage 不换图
      event.preventDefault();
      this.dispatch(intent);
    },
    onWheel(event) {
      if (!this.passGate('wheelGateTimer')) return;
      if (!canNavigate({ zoomed: this.scaleOn, mode: this.scaleMode })) return;
      this.dispatch(event.deltaY > 0 ? 'next' : 'prev');
    },
    // 694/532：只登记当前预览序列中位于后方、且落在偏好张数内的作品页。
    prefetchNext() {
      for (const target of this.cards.slice(this.index + 1, this.index + 1 + this.preloadCount)) {
        fetch('/api/preview/prefetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workId: target.workId, pageKey: target.pageKey ?? null }),
        }).catch(() => {
          /* 预取失败不打扰浏览（真实取图仍会在打开该张时如实报错） */
        });
      }
    },
  },
};
</script>

<style scoped>
/* L66 .img_detail_cont：深色 #212121 / 浅色 #fff（值取自 tokens 同一来源） */
.img_detail_cont {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  color: var(--pv-text);
  background: var(--pv-bg);
}
.img_detail_notice {
  position: absolute;
  bottom: 48px;
  left: 50%;
  padding: 4px 12px;
  font-size: 13px;
  color: var(--pv-notice-text);
  border-radius: var(--wf-radius);
  background: var(--pv-notice-bg);
  transform: translateX(-50%);
}
/* L66 .poa_left_center / .poa_right_center */
.poa_left_center {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
}
.poa_right_center {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
}
.pt_nav {
  z-index: 10;
  width: 40px;
  height: 40px;
  font-size: 22px;
  line-height: 1;
  color: var(--pt-btn-text);
  border: 1px solid var(--pt-btn-bg);
  border-radius: 50%;
  background: var(--pt-btn-bg);
  cursor: pointer;
}
</style>

<template>
  <!-- B05 M2 右键菜单（方案 §6.1 CardContextMenu.vue；单一 v-menu——L9752—9763 onCtxMenu 同构件：
       页面级一个菜单，卡片只上报坐标与被点的卡；DPY 项随 M5、下载项随 B06 加入同一菜单，不建
       第二套右键菜单 §8.8）。本 M 交付有消费端的项：打开原站页面（seq 2 外链；无来源依据不渲染）。 -->
  <v-menu
    v-model="open"
    :position-x="x"
    :position-y="y"
    absolute
    offset-y
    content-class="waterfall-ctx-menu"
    @input="onToggle"
  >
    <v-list data-testid="context-menu">
      <v-list-item v-if="href" data-testid="ctx-open-external" @click="openExternal">
        <v-list-item-title>打开原站页面</v-list-item-title>
      </v-list-item>
      <v-list-item data-testid="ctx-reveal" @click="localAction('reveal')">
        <v-list-item-title>定位已下载原图</v-list-item-title>
      </v-list-item>
      <v-list-item v-if="card.relPath" data-testid="ctx-redownload" @click="localAction('redownload')">
        <v-list-item-title>重下</v-list-item-title>
      </v-list-item>
      <v-list-item data-testid="menu-mark-dpy" @click="markDpy">
        <v-list-item-title>设置 DPY 历史标记点</v-list-item-title>
      </v-list-item>
      <v-list-item data-testid="ctx-purge-artist-cover" @click="purgeArtistCovers">
        <v-list-item-title>清理该画师封面缓存</v-list-item-title>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script>
import { sourceWorkHref, openSourceWork } from './external-links.js';
import { dpyAnchor as dpyAnchorOf } from './dpy-model.js';
import { purgeArtistCover } from './cover-api.js';
import { showOperationNotice } from '../shell/operation-notice.js';

export default {
  name: 'CardContextMenu',
  props: {
    card: { type: Object, required: true },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
  },
  data() {
    return { open: false };
  },
  computed: {
    href() {
      return sourceWorkHref(this.card);
    },
    dpyAnchor() {
      return dpyAnchorOf(this.card);
    },
    // 锚点变化即重开（同一张卡连续右键不同位置也要跟着换坐标）。
    anchor() {
      return `${this.x},${this.y}`;
    },
  },
  watch: {
    // 原件 onCtxMenu：先置 false 让菜单换锚，再于下一 tick 打开（同一实例连续右键另一张卡）。
    anchor() {
      this.reopen();
    },
  },
  mounted() {
    this.reopen();
    // Esc 关闭（与黑名单模态同为「Esc 只关当前浮层」的既有交互；VMenu 自身只处理点击外部）。
    this.onKey = (e) => {
      if (e.key === 'Escape') this.close();
    };
    document.addEventListener('keydown', this.onKey);
  },
  beforeDestroy() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    // seq 2 乙段：与 hover 动作条同一动作本体（external-links.openSourceWork）。
    openExternal() {
      openSourceWork(this.card);
    },
    localAction(action) {
      this.$emit(action, this.card);
      this.close();
    },
    markDpy() {
      if (this.dpyAnchor == null) return;
      this.$emit('mark-dpy', this.dpyAnchor);
      this.close();
    },
    async purgeArtistCovers() {
      const purged = await purgeArtistCover(this.card.artistId);
      showOperationNotice(purged ? 'coverPurged' : 'coverPurgeFailed');
      this.close();
    },
    reopen() {
      this.open = false;
      this.$nextTick(() => {
        this.open = true;
      });
    },
    close() {
      this.open = false;
      this.$emit('close');
    },
    // 菜单被 Vuetify 关闭（点击空白/选中项）：上报页面清掉锚点，菜单容器随之销毁。
    onToggle(value) {
      if (!value) this.$emit('close');
    },
  },
};
</script>

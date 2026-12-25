<template>
  <!-- 行结构（seq 119/507/508/511/512/CLOSING-27）：名称与全部真实状态同在主行；账号快捷按钮与
       来源管理「＋」整组贴行最右侧、真实溢出时整组移到下一行并仍靠右；名称单行省略但完整名可读；
       勾选框表示持久勾选集合，中性细轮廓标记当前单独查看的画师。 -->
  <div
    class="artist-row"
    :class="{
      'artist-row--exception': exception,
      'artist-row--scanning': scanning,
      'artist-row--solo': solo,
    }"
    :data-testid="'artist-row-' + entry.rowKey"
    :data-kind="entry.type || 'artist'"
    @contextmenu="openRescanMenu"
  >
    <label class="artist-row__select">
      <input
        type="checkbox"
        class="artist-row__checkbox"
        :checked="selected"
        :data-testid="'artist-select-' + entry.rowKey"
        :aria-label="'勾选 ' + entry.name"
        @click="toggle"
      />
    </label>

    <div class="artist-row__main">
      <button
        v-if="entry.societyId"
        type="button"
        class="artist-row__society"
        title="查看社团作品"
        :data-testid="'society-name-' + entry.rowKey"
        @click="$emit('society', { societyId: entry.societyId })"
      >社团</button>
      <button
        type="button"
        class="artist-row__name"
        tabindex="0"
        @mouseenter="hovered = true"
        @mouseleave="hovered = false"
        @keydown.f2.prevent="namesOpen = !namesOpen"
        aria-keyshortcuts="F2"
        :aria-label="entry.name"
        :data-testid="'artist-name-' + entry.rowKey"
        :data-name="entry.name"
        @click="$emit('solo', { artistId: entry.artistId })"
        @focus="nameFocus = true"
        @blur="nameFocus = false"
        @touchstart.passive="startLongPress"
        @touchend="endLongPress"
        @touchcancel="endLongPress"
      >{{ entry.name }}</button>
      <span v-if="folderSource" class="artist-row__date" title="文件夹名称来源" data-testid="folder-source">{{ folderSource }}</span>
      <RowStatus
        :tasks="tasks"
        :pending-archive="entry.pendingArchive === true"
      />
      <button
        v-if="newSiteBadge"
        type="button"
        class="artist-row__new-site"
        data-testid="artist-new-site-badge"
        title="只看该画师新站点刚入流的作品"
        @click.stop="$emit('new-site', { artistId: entry.artistId })"
      >{{ newSiteBadge }}</button>
    </div>

    <NameHistory
      v-if="namesOpen"
      class="artist-row__names-panel"
      :artist-id="entry.artistId"
      @close="namesOpen = false"
    />

    <!-- G-CAND-528：无悬停环境（键盘聚焦 / 触摸长按）下的完整真实名称。
         放在主行容器之外，避开 .artist-row__main 的溢出裁剪；不拦截指针、不参与勾选与来源按钮。 -->
    <span
      v-if="showFullName"
      class="artist-row__name-full"
      data-testid="artist-name-full"
      role="note"
    >{{ nameTitle }}</span>

    <div class="artist-row__sources">
      <SourceButtons mode="row" :accounts="entry.accounts" />
      <button
        type="button"
        class="yd-action artist-row__manage"
        :data-testid="'manage-' + entry.rowKey"
        :title="hasOtherSources ? '来源管理，右键查看其他来源' : '来源管理'"
        :aria-expanded="hasOtherSources ? String(popoverOpen) : null"
        @contextmenu="showSources"
        @click="$emit('manage', entry)"
      >＋</button>
    </div>
  </div>
</template>

<script>
import SourceButtons from './SourceButtons.vue';
import RowStatus, { ERROR_STATES } from './RowStatus.vue';
import NameHistory from './NameHistory.vue';
import { formatNewSiteBadge } from '../waterfall/new-site-api.js';

// [选择] G-CAND-528 只要求「触摸等无悬停环境应提供合法的查看全文方式」，未给时长；
// 500ms 与系统长按习惯一致，短于此不触发，避免正常滑动/轻点闪出完整名。
const LONG_PRESS_MS = 500;

export default {
  name: 'ArtistRow',
  components: { SourceButtons, RowStatus, NameHistory },
  props: {
    // 读取面行记录（query.js）＋ B04 接缝字段（tasks / lastSuccessAt / otherSources 本批不产出）。
    entry: { type: Object, required: true },
    selected: { type: Boolean, default: false },
    solo: { type: Boolean, default: false },
    popoverOpen: { type: Boolean, default: false },
  },
  data() {
    return { hovered: false, nameFocus: false, longPressReveal: false, namesOpen: false };
  },
  computed: {
    folderSource() {
      return this.entry.folderSource;
    },
    newSiteBadge() {
      return formatNewSiteBadge(this.entry.newSiteWorks);
    },
    tasks() {
      return this.entry.tasks ?? [];
    },
    // 异常优先于扫描中（seq 120）：账号待确认与失败类任务都算异常行；排队中不是扫描中。
    exception() {
      return this.entry.pendingArchive === true || this.tasks.some((t) => ERROR_STATES.includes(t.state));
    },
    scanning() {
      return !this.exception && this.tasks.some((t) => t.state === 'scanning');
    },
    // seq 26：当前站点用户名与历史名称分组显示，不带改名时间/证据；完整名始终可读。
    nameTitle() {
      const platformNames = [...new Set(this.entry.platformNames ?? [])]
        .filter((name) => name && name !== this.entry.name);
      const historicalNames = [...new Set([...(this.entry.formerNames ?? []), ...(this.entry.aliases ?? [])])]
        .filter((name) => name && name !== this.entry.name && !platformNames.includes(name));
      const lines = [this.entry.name];
      if (platformNames.length > 0) lines.push(`各站点用户名：${platformNames.join('、')}`);
      if (historicalNames.length > 0) lines.push(`其他名称：${historicalNames.join('、')}`);
      return lines.join('\n');
    },
    hasOtherSources() {
      return (this.entry.otherSources ?? []).length > 0;
    },
    // G-CAND-528：完整名的按需查看路径——键盘聚焦或触摸长按任一成立即显示；
    showFullName() {
      return this.hovered || this.nameFocus === true || this.longPressReveal === true;
    },
  },
  methods: {
    // 触摸长按的计时入口（抬手/取消/失焦/销毁都走同一个 endLongPress，不留残留计时器）。
    startLongPress() {
      this.clearLongPress();
      this.longPressTimer = setTimeout(() => {
        this.longPressReveal = true;
      }, LONG_PRESS_MS);
    },
    endLongPress() {
      this.clearLongPress();
      this.longPressReveal = false;
    },
    clearLongPress() {
      if (this.longPressTimer) clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    },
    showSources(event) {
      if (!this.hasOtherSources) return;
      event.stopPropagation();
      event.preventDefault();
      this.$emit('other', { entry: this.entry, el: event.currentTarget });
    },
    openRescanMenu(event) {
      event.preventDefault();
      this.$emit('rescan-menu', {
        artistId: this.entry.artistId,
        name: this.entry.name,
        x: event.clientX,
        y: event.clientY,
      });
    },
    // 修饰键只在事件产生点可取：change 是普通 Event（无 shiftKey/ctrlKey），click 由鼠标与
    // 键盘 Space 共同触发，一次动作仍只发一次 select（seq 85；v11 B-01）。
    toggle(event) {
      this.$emit('select', {
        artistId: this.entry.artistId,
        selected: event.target.checked,
        event,
        shiftKey: event.shiftKey === true,
        ctrlKey: event.ctrlKey === true,
      });
    },
  },
  beforeDestroy() {
    this.clearLongPress();
  },
};
</script>

<style scoped>
.artist-row {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ap-gap);
  padding: var(--ap-gap);
  border-bottom: 1px solid var(--ap-border);
  background: transparent;
}
.artist-row--exception {
  background: color-mix(in srgb, var(--ap-exception-bg) 42%, transparent);
  box-shadow: inset 3px 0 0 rgba(217, 48, 37, 0.55);
}
.artist-row--scanning {
  background: color-mix(in srgb, var(--ap-scanning-bg) 42%, transparent);
  box-shadow: inset 3px 0 0 rgba(26, 115, 232, 0.45);
}
/* seq 511：中性焦点语义的轻薄轮廓（currentColor＝行文字色，不用红/蓝表达故障/扫描）。 */
.artist-row--solo {
  outline: 1px solid;
  outline-offset: -1px;
}
.artist-row__select {
  display: inline-flex;
  align-items: center;
}
.artist-row__checkbox {
  margin: 0;
}
.artist-row__main {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
  /* 名称可压缩到可读下限；不足时让账号按钮整组换到次行（seq 508），而不是压掉按钮。 */
  min-width: 8em;
  flex: 0 1 auto;
  overflow: hidden;
}
.artist-row__name {
  padding: 0;
  font: inherit;
  font-size: var(--ap-body-size);
  color: inherit;
  border: 0;
  background: transparent;
  cursor: pointer;
  /* seq 507：名称最多一行，超宽尾部省略；完整名经 title/aria-label 可读。 */
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}
.artist-row__name--static {
  cursor: default;
}
/* G-CAND-528：无悬停环境（键盘聚焦 / 触摸长按）下的完整真实名称，行内可见、不拦截指针。 */
.artist-row__name-full {
  position: absolute;
  left: var(--ap-gap);
  top: 100%;
  z-index: 2;
  white-space: pre-line;
  max-width: 100%;
  padding: 0 4px;
  font-size: var(--ap-control-size);
  color: inherit;
  background: var(--ap-bg);
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  overflow-wrap: anywhere;
  pointer-events: none;
}
.artist-row__society {
  padding: 0 4px;
  font-size: var(--ap-control-size);
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  white-space: nowrap;
}
.artist-row__date {
  font-size: var(--ap-control-size);
  opacity: 0.7;
  white-space: nowrap;
}
.artist-row__new-site {
  padding: 0 5px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid currentColor;
  border-radius: var(--ap-radius);
  background: transparent;
  white-space: nowrap;
  cursor: pointer;
}
.artist-row__sources {
  display: flex;
  max-width: 100%;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ap-gap);
  flex: 0 0 auto;
  /* CLOSING-27：Y/D/P 与「＋」整组贴行最右侧；换行后同样靠右。 */
  margin-left: auto;
}
.artist-row__manage {
  white-space: nowrap;
}
/* seq 72：名称历史面板占整行宽度（与行同一容器、同一间距），不挤压主行。 */
.artist-row__names-panel {
  flex: 1 1 100%;
  min-width: 0;
}
</style>

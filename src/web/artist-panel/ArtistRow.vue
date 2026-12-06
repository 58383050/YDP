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
    <label v-if="isArtist" class="artist-row__select">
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
      <span v-if="isSociety" class="artist-row__society">社团</span>
      <button
        v-if="isArtist"
        type="button"
        class="artist-row__name"
        :title="nameTitle"
        :aria-label="entry.name"
        :data-testid="'artist-name-' + entry.rowKey"
        :data-name="entry.name"
        @click="$emit('solo', { artistId: entry.artistId })"
      >{{ entry.name }}</button>
      <span v-else class="artist-row__name artist-row__name--static" :title="entry.name">{{ entry.name }}</span>
      <span v-if="isArtist" class="artist-row__date" :data-testid="'fetch-date-' + entry.rowKey" :title="dateTitle">{{ fetchDate }}</span>
      <RowStatus
        v-if="isArtist"
        :tasks="tasks"
        :pending-archive="entry.pendingArchive === true"
      />
    </div>

    <div v-if="isArtist" class="artist-row__sources">
      <SourceButtons mode="row" :accounts="entry.accounts" />
      <button
        v-if="hasOtherSources"
        type="button"
        class="artist-row__other"
        :data-testid="'other-sources-' + entry.rowKey"
        :aria-expanded="popoverOpen ? 'true' : 'false'"
        title="其他来源"
        @click="$emit('other', { entry, el: $event.currentTarget })"
      >其他来源</button>
      <button
        type="button"
        class="artist-row__manage"
        :data-testid="'manage-' + entry.rowKey"
        title="来源管理"
        @click="$emit('manage', entry)"
      >＋</button>
    </div>
  </div>
</template>

<script>
import SourceButtons from './SourceButtons.vue';
import RowStatus, { ERROR_STATES } from './RowStatus.vue';

// seq 74：最近一次成功抓取日期固定 YY.MM.DD（两位年、月日补零、不附时分）；无可靠记录显示「--」。
// 取值只来自行记录里的成功终态字段（B04 写入），不由前端推断、不拿排队/运行/下载/文件夹时间顶替。
function formatFetchDate(value) {
  if (value === null || value === undefined || value === '') return '--';
  const at = new Date(value);
  if (Number.isNaN(at.getTime())) return '--';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(at.getFullYear() % 100)}.${pad(at.getMonth() + 1)}.${pad(at.getDate())}`;
}

export default {
  name: 'ArtistRow',
  components: { SourceButtons, RowStatus },
  props: {
    // 读取面行记录（query.js）＋ B04 接缝字段（tasks / lastSuccessAt / otherSources 本批不产出）。
    entry: { type: Object, required: true },
    selected: { type: Boolean, default: false },
    solo: { type: Boolean, default: false },
    popoverOpen: { type: Boolean, default: false },
  },
  computed: {
    isArtist() {
      return (this.entry.type || 'artist') === 'artist';
    },
    isSociety() {
      return this.entry.type === 'society';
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
    // seq 26：悬停显示已知其他名称（曾用名＋其他平台名），不带改名时间/证据；完整名始终可读。
    nameTitle() {
      const names = [...(this.entry.formerNames ?? []), ...(this.entry.platformNames ?? [])]
        .filter((name) => name && name !== this.entry.name);
      return names.length === 0 ? this.entry.name : `${this.entry.name}\n其他名称：${names.join('、')}`;
    },
    fetchDate() {
      return formatFetchDate(this.entry.lastSuccessAt);
    },
    dateTitle() {
      return this.fetchDate === '--' ? '无可靠成功记录' : `最近一次成功抓取：${this.fetchDate}`;
    },
    hasOtherSources() {
      return (this.entry.otherSources ?? []).length > 0;
    },
  },
  methods: {
    openRescanMenu(event) {
      if (!this.isArtist) return;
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
};
</script>

<style scoped>
.artist-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ap-gap);
  padding: var(--ap-gap);
  border-bottom: 1px solid var(--ap-border);
  background: transparent;
}
.artist-row--exception {
  background: var(--ap-exception-bg);
}
.artist-row--scanning {
  background: var(--ap-scanning-bg);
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
.artist-row__sources {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ap-gap);
  flex: 0 0 auto;
  /* CLOSING-27：Y/D/P 与「＋」整组贴行最右侧；换行后同样靠右。 */
  margin-left: auto;
}
.artist-row__other,
.artist-row__manage {
  padding: 2px 8px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
}
</style>

<template>
  <!-- B09 第三段 seq 524/525（G-CAND-545/546）：库外杂图反查结果页，只负责装配与页面状态。
        分区渲染在 MiscGroupPanel / MiscPendingZone / MiscUndecidedZone，单图证据在 MiscImageDetail，
       缩略图与候选列表各自独立；本页不判身份、不判候选级别、不拼地址。
       本页只读：没有改名/移动/删除原图、批量导入、批量建画师入口。 -->
  <div class="ms" :style="cssVars" data-testid="misc-search-page">
    <div class="ms__bar">
      <input
        v-model.trim="root"
        class="ms__input"
        data-testid="misc-search-root"
        placeholder="杂图文件夹本地路径"
        aria-label="杂图文件夹本地路径"
        @keydown.enter.prevent="startBatch"
      />
      <button type="button" class="ms__btn" data-testid="misc-search-start" :disabled="busy" @click="startBatch">开始反查</button>
      <button
        type="button"
        class="ms__btn"
        data-testid="misc-search-advance"
        :disabled="busy || data === null || !data.canContinue"
        @click="advance"
      >继续反查</button>
      <button
        type="button"
        class="ms__btn"
        data-testid="misc-search-close"
        :disabled="busy || data === null || data.status !== 'open'"
        @click="close"
      >关闭批次</button>
      <span class="ms__meta" data-testid="misc-search-meta">{{ metaText }}</span>
    </div>

    <div v-if="error" class="ms__error" data-testid="misc-search-error" role="alert">{{ error }}</div>
    <div v-if="busy" class="ms__hint" data-testid="misc-search-busy">正在处理…</div>
    <div v-if="disputeNote" class="ms__note" data-testid="misc-search-dispute" role="status">{{ disputeNote }}</div>

    <div class="ms__zones">
      <MiscGroupPanel
        :batch-id="batchId"
        :title="titles.groups"
        :total="totals.verified"
        :groups="zones.groups"
        :open-keys="openKeys"
        @toggle="toggle"
        @select="select"
        @view-artist="onViewArtist"
        @import-artist="onImportArtist"
      />
      <template v-for="zone in sideZones">
        <MiscPendingZone
          v-if="zone.key === 'pending'"
          :key="zone.key"
          :batch-id="batchId"
          :title="zone.title"
          :count="zone.count"
          :images="zone.images"
          @select="select"
        />
        <MiscUndecidedZone
          v-else
          :key="zone.key"
          :batch-id="batchId"
          :zone-key="zone.key"
          :title="zone.title"
          :count="zone.count"
          :images="zone.images"
          @select="select"
          @verify="onVerify"
        />
      </template>
    </div>

    <MiscImageDetail
      v-if="selected"
      :batch-id="batchId"
      :image="selected"
      :local-path="localPathOf(selected)"
      @close="selected = null"
      @verify="onVerify"
      @import-artist="onImportArtist"
    />
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { ZONE_TITLES } from './misc-search-labels.js';
import { resultZones, zoneTotals } from './result-model.js';
import { resumableBatchOf } from './page-restore.js';
import { openArtistTarget } from './open-artist.js';
import { closeAndReload } from './batch-close.js';
import { advanceBatch, closeBatch, createBatch, listBatches, readBatch } from './misc-search-api.js';
import MiscGroupPanel from './MiscGroupPanel.vue';
import MiscUndecidedZone from './MiscUndecidedZone.vue';
import MiscPendingZone from './MiscPendingZone.vue';
import MiscImageDetail from './MiscImageDetail.vue';

const EMPTY_ZONES = { groups: [], pending: [], unknown: [], conflict: [], failed: [] };

export default {
  name: 'MiscSearchPage',
  components: { MiscGroupPanel, MiscUndecidedZone, MiscPendingZone, MiscImageDetail },
  data() {
    return {
      root: '',
      data: null,
      // 恢复会话的范围（图 id）：恢复首帧由服务端读面下发，续跑并入本会话推进会处理的图。
      // null＝当前是完整结果页，不是恢复会话。
      restoreScope: null,
      busy: false,
      error: '',
      // 绑定冲突的可见提示：候选画师 ID 来自服务端 view.disputed，点击存疑组时明示，不能只存在 target 里。
      disputeNote: '',
      // 展开状态按来源限定 rowKey 记：同 ID 不同来源互不影响。
      openKeys: [],
      selected: null,
      titles: ZONE_TITLES,
    };
  },
  computed: {
    batchId() {
      return this.data === null ? null : this.data.batchId;
    },
    zones() {
      return this.data === null ? EMPTY_ZONES : resultZones(this.data);
    },
    totals() {
      return this.data === null
        ? { verified: 0, pending: 0, unknown: 0, conflict: 0, failed: 0 }
        : zoneTotals(this.data);
    },
    sideZones() {
      return [
        { key: 'pending', title: ZONE_TITLES.pending, images: this.zones.pending, count: this.totals.pending },
        { key: 'unknown', title: ZONE_TITLES.unknown, images: this.zones.unknown, count: this.totals.unknown },
        { key: 'conflict', title: ZONE_TITLES.conflict, images: this.zones.conflict, count: this.totals.conflict },
        { key: 'failed', title: ZONE_TITLES.failed, images: this.zones.failed, count: this.totals.failed },
      ];
    },
    metaText() {
      if (this.data === null) return '尚未开始反查';
      return `批次 ${this.data.batchId} · ${this.data.status === 'open' ? '进行中' : '已关闭'}`;
    },
    cssVars() {
      const palette = this.$vuetify.theme.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--ms-control-size': `${tokens.layout.controlFontSizePx}px`,
        '--ms-title-size': `${tokens.layout.titleFontSizePx}px`,
        '--ms-border': palette.border,
        '--ms-bg': palette.background,
        '--ms-text': palette.text,
      };
    },
  },
  mounted() {
    this.restore();
  },
  methods: {
    // 跨会话恢复：先发现批次，再按服务端 canRestore 挑一个回读；没有待恢复项就保持空页。
    // 「继续反查」按钮另按 canContinue 判定——恢复给人判断与再发查询是两件事。
    restore() {
      return this.run(() => listBatches()).then((payload) => {
        if (payload === null) return null;
        const batch = resumableBatchOf(payload.batches);
        if (batch === null) return null;
        return this.refresh(batch.batchId, { restore: true });
      });
    },
    toggle(rowKey) {
      const index = this.openKeys.indexOf(rowKey);
      if (index >= 0) this.openKeys.splice(index, 1);
      else this.openKeys.push(rowKey);
    },
    select(image) {
      this.selected = image;
    },
    localPathOf(image) {
      const root = this.data === null ? '' : this.data.root;
      return root === '' ? image.relPath : `${root}/${image.relPath}`;
    },
    run(task) {
      this.busy = true;
      this.error = '';
      return task()
        .catch((cause) => {
          this.error = `操作未生效（${cause.message}）`;
          return null;
        })
        .then((payload) => {
          this.busy = false;
          return payload;
        });
    },
    startBatch() {
      if (this.root === '') {
        this.error = '请填写杂图文件夹路径';
        return;
      }
      return this.run(() => createBatch(this.root)).then((created) => {
        if (created === null) return null;
        this.openKeys = [];
        this.selected = null;
        this.disputeNote = '';
        if (created.reused && this.data !== null && created.batchId === this.data.batchId && this.restoreScope !== null) {
          return this.refresh(created.batchId, { restore: true, scope: this.restoreScope });
        }
        return this.refresh(created.batchId);
      });
    },
    refresh(batchId = this.batchId, options = undefined) {
      if (batchId === null) return Promise.resolve(null);
      return this.run(() => readBatch(batchId, options)).then((payload) => {
        if (payload !== null) {
          this.data = payload;
          this.root = payload.root;
          this.disputeNote = '';
          this.restoreScope = options?.restore ? payload.scope : null;
        }
        return payload;
      });
    },
    advance() {
      return this.run(() => advanceBatch(this.data.batchId, 20)).then((result) => {
        if (result === null) return null;
        if (this.restoreScope !== null) {
          const scope = [...new Set([...this.restoreScope, ...result.touchedImageIds])];
          return this.refresh(result.batchId, { restore: true, scope });
        }
        return this.refresh(result.batchId);
      });
    },
    close() {
      const batchId = this.data.batchId;
      return this.run(() => closeAndReload({
        closeBatch,
        readBatch,
        batchId,
        apply: (payload) => {
          this.data = payload;
          this.restoreScope = null;
          this.selected = null;
          this.openKeys = [];
          this.disputeNote = '';
        },
      }));
    },
    onViewArtist(group) {
      // 存疑态只展开本组已有证据（逐图来源状态与候选），不提供任何身份确认落点；
      // 服务端交来的绑定冲突候选 ID 必须在此明示，不能让 target 里的证据无人读取。
      if (group.action.target.kind === 'evidence') {
        const candidates = group.action.target.candidates ?? [];
        this.disputeNote = candidates.length === 0
          ? '绑定冲突：服务端未给出候选画师，已展开本组证据供人工判断'
          : `绑定冲突：候选画师 ${candidates.map((id) => `#${id}`).join('、')}，已展开本组证据供人工判断`;
        if (!this.openKeys.includes(group.rowKey)) this.toggle(group.rowKey);
        return undefined;
      }
      this.disputeNote = '';
      return openArtistTarget(group.action.target);
    },
    onVerify(image) {
      return openArtistTarget(image.verifyAction.target);
    },
  },
};
</script>

<style scoped>
/* 视觉取值全部来自冻结原件：间距 8px（L66 `.justified-container{gap:8px}`、
   `.posts-image-card{margin-bottom:8px}`）、圆角 4px（`.post-image{border-radius:4px}`）、
   底色 #dcdcdc（`.justified-container .posts-image-card`）、文字 #000000de（L66
   `.nav_drawer .v-icon` 等同值）、悬停 opacity:.8（L63 `#enter-masonry:hover`）。 */
.ms {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  font-size: var(--ms-control-size);
  color: var(--ms-text);
}
.ms__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.ms__input {
  flex: 1 1 20em;
  min-width: 0;
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: var(--ms-bg);
}
.ms__btn {
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}
.ms__btn:disabled {
  cursor: default;
}
.ms__btn:hover:not(:disabled) {
  opacity: 0.8;
}
.ms__zones {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ms__error {
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  border: 1px solid var(--ms-border);
  border-radius: 4px;
}
.ms__note {
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  border: 1px solid var(--ms-border);
  border-radius: 4px;
}
</style>

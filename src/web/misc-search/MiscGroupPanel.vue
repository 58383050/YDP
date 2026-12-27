<template>
  <!-- seq 524/525 画师分组面板：分组键＝来源限定 rowKey（同 ID 不同来源各自成块、各自展开）。 -->
  <section class="panel" data-testid="misc-search-zone-groups">
    <div class="panel__head">
      <span class="panel__title">{{ title }}</span>
      <span class="panel__count" data-testid="misc-search-count-groups">{{ total }}</span>
    </div>
    <article
      v-for="group in groups"
      :key="group.rowKey"
      class="panel__group"
      data-testid="misc-search-group"
      :data-group-key="group.rowKey"
      :data-artist-id="group.artist.id"
    >
      <div class="panel__group-head">
        <button
          type="button"
          class="panel__name"
          data-testid="misc-search-group-toggle"
          :data-group-key="group.rowKey"
          @click="$emit('toggle', group.rowKey)"
        >{{ group.name }}</button>
        <span class="panel__id" data-testid="misc-search-group-id">{{ group.artist.id }}</span>
        <span class="panel__count" data-testid="misc-search-group-count">{{ group.count }}</span>
        <button
          v-if="group.action"
          type="button"
          class="panel__action"
          :data-state="group.action.state"
          :title="group.action.hint ?? ''"
          @click="$emit('view-artist', group)"
          data-testid="misc-search-view-artist">
        {{ group.action.label }}</button>
        <button v-if="group.artist" type="button" data-testid="misc-search-import-artist" @click="$emit('import-artist', group)">导入到画师列表</button>
        <span v-if="group.action?.hint" class="panel__hint" data-testid="misc-search-view-artist-hint">
          {{ group.action.hint }}
        </span>
      </div>
      <div v-if="openKeys.includes(group.rowKey)" class="panel__body">
        <MiscImageRow
          v-for="image in group.images"
          :key="image.imageId"
          :batch-id="batchId"
          :image="image"
          @select="$emit('select', $event)"
        />
      </div>
    </article>
    <div v-if="groups.length === 0" class="panel__empty" data-testid="misc-search-groups-empty">
      本批次暂无可核实画师分组
    </div>
  </section>
</template>

<script>
import MiscImageRow from './MiscImageRow.vue';

export default {
  name: 'MiscGroupPanel',
  components: { MiscImageRow },
  props: {
    batchId: { type: [Number, String], default: null },
    title: { type: String, required: true },
    total: { type: Number, required: true },
    groups: { type: Array, required: true },
    openKeys: { type: Array, required: true },
  },
};
</script>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: var(--ms-bg);
}
.panel__head,
.panel__group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
}
.panel__title {
  font-size: var(--ms-title-size);
}
.panel__count {
  margin-left: auto;
}
.panel__group {
  padding-top: 8px;
  border-top: 1px solid var(--ms-border);
}
.panel__name {
  padding: 0;
  font: inherit;
  color: inherit;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-decoration: underline;
}
.panel__name:hover {
  opacity: 0.8;
}
.panel__action {
  margin-left: auto;
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}
.panel__action:hover {
  opacity: 0.8;
}
.panel__hint {
  flex: 1 1 100%;
}
.panel__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0 0 8px;
}
</style>

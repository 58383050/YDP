<template>
  <div class="dm-modal" :style="cssVars" data-testid="data-management-page" role="dialog" aria-modal="true" aria-labelledby="dm-title">
    <div class="dm-modal__mask" @click="$emit('close')"></div>
    <div ref="dialog" class="dm-modal__dialog">
      <div class="dm-modal__head">
        <span id="dm-title" class="dm-modal__title">数据管理</span>
        <button type="button" class="dm__btn" data-testid="data-management-close" @click="$emit('close')">关闭</button>
      </div>
      <div v-if="loadError" class="dm__message" role="alert">{{ loadError }}</div>
      <BackupPanel :key="rootRevision" :items="items" @updated="loadList" />
      <section class="dm__section" aria-labelledby="import-title">
        <h3 id="import-title" class="dm__section-title">导入与恢复</h3>
        <ImportPanel :items="items" @updated="loadList" />
        <BackupRestoreList :items="items" />
      </section>
      <CheckPanel :items="items" />
      <DiffPanel :items="items" />
      <MigrationPanel @finished="onMigrationFinished" />
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import BackupPanel from './BackupPanel.vue';
import ImportPanel from './ImportPanel.vue';
import BackupRestoreList from './BackupRestoreList.vue';
import CheckPanel from './CheckPanel.vue';
import DiffPanel from './DiffPanel.vue';
import MigrationPanel from './MigrationPanel.vue';

export default {
  name: 'DataManagementPage',
  components: { BackupPanel, ImportPanel, BackupRestoreList, CheckPanel, DiffPanel, MigrationPanel },
  data() {
    return {
      items: [],
      rootRevision: 0,
      loadError: '',
    };
  },
  computed: {
    cssVars() {
      const c = this.$vuetify.theme.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--dm-border': c.border,
        '--dm-bg': c.background,
        '--dm-text': c.text,
        '--dm-mask': c.text,
        '--dm-radius': `${tokens.layout.radiusPx}px`,
        '--dm-gap': `${tokens.layout.gapPx}px`,
        '--dm-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--dm-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
  mounted() {
    this.loadList();
    window.addEventListener('keydown', this.onKeydown);
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  methods: {
    async loadList() {
      this.loadError = '';
      try {
        const res = await fetch('/api/backup/list');
        if (!res.ok) {
          this.loadError = `加载备份列表失败：HTTP ${res.status}`;
          return;
        }
        const body = await res.json();
        this.items = body.items ?? [];
      } catch {
        this.loadError = '加载备份列表失败';
      }
    },
    // 图库迁移结束后默认备份目录可能已跟随新根：重读备份配置与列表。
    onMigrationFinished() {
      this.rootRevision += 1;
      this.loadList();
    },
    onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.$emit('close');
      }
    },
  },
};
</script>

<style>
.dm-modal {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.dm-modal__mask {
  position: absolute;
  inset: 0;
  background: var(--dm-mask);
  opacity: 0.35;
}
.dm-modal__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--dm-gap);
  width: min(94vw, 56em);
  max-height: 85vh;
  overflow-y: auto;
  padding: var(--dm-gap);
  color: var(--dm-text);
  border: 1px solid var(--dm-border);
  border-radius: var(--dm-radius);
  background: var(--dm-bg);
  font-size: var(--dm-control-size);
}
.dm-modal__head,
.dm__section-head,
.dm__row,
.dm__item-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--dm-gap);
}
.dm-modal__title,
.dm__section-title {
  font-size: var(--dm-body-size);
  font-weight: 600;
  margin-right: auto;
}
.dm__group {
  display: flex;
  flex-direction: column;
  gap: var(--dm-gap);
}
.dm__section {
  display: flex;
  flex-direction: column;
  gap: var(--dm-gap);
  padding: var(--dm-gap);
  border: 1px solid var(--dm-border);
  border-radius: var(--dm-radius);
}
.dm__input {
  padding: 2px 6px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--dm-border);
  border-radius: var(--dm-radius);
  background: transparent;
}
.dm__input--wide {
  flex: 1 1 18em;
}
.dm__btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--dm-border);
  border-radius: var(--dm-radius);
  background: transparent;
  cursor: pointer;
}
.dm__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--dm-gap);
}
.dm__item {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--dm-gap);
  padding: var(--dm-gap);
  border: 1px solid var(--dm-border);
  border-radius: var(--dm-radius);
}
.dm__item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dm-gap);
}
.dm__mono {
  font-family: monospace;
}
.dm__hint,
.dm__empty {
  opacity: 0.75;
}
.dm__table-counts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dm-gap);
}
.dm__chip {
  padding: 1px 6px;
  border: 1px solid var(--dm-border);
  border-radius: var(--dm-radius);
}
</style>

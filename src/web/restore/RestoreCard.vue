<template>
  <!-- B07 M3（503）：一张卡＝一条真实待补回记录。封面只读本地既有缓存（localOnly=1），
       清单按可读性给出候选档（thumb → sample）及其缓存内容身份 revision，某档读不出/解不开才退到下一档；
       全部不可用就如实占位，不联网取图、不借用其他作品的图。 -->
  <li class="rs-card" data-testid="restore-missing-item">
    <div class="rs-card__thumb">
      <img
        v-if="candidate"
        class="rs-card__img"
        :src="thumbnailSrc"
        :alt="`作品 ${item.workId} 的缓存缩略图`"
        loading="lazy"
        data-testid="restore-item-thumb"
        @error="nextVariant"
      />
      <span v-else class="rs-card__placeholder" data-testid="restore-item-no-thumb">无可用缩略图</span>
    </div>
    <label class="rs-card__line">
      <input type="checkbox" :checked="checked" data-testid="restore-item-check" @change="$emit('toggle', item)" />
      <span>#{{ item.workId }} {{ item.pageKey || '' }}</span>
    </label>
    <span data-testid="restore-item-artist">{{ item.artistName || '画师名未知' }}</span>
    <span class="rs-card__missing" data-testid="restore-item-missing">本地无原图</span>
    <span data-testid="restore-item-history">{{ item.recorded ? '库内有历史记录' : '从未登记' }}</span>
    <span v-for="s in item.sources" :key="s.source + s.sourcePid" class="rs-card__line" data-testid="restore-item-source">
      <a v-if="linkOf(s)" :href="linkOf(s)" target="_blank" rel="noopener noreferrer">{{ s.source }} {{ s.sourcePid }}</a>
      <span v-else>{{ s.source }} {{ s.sourcePid }}</span>
    </span>
  </li>
</template>

<script>
import { thumbnailCandidatesKey, thumbnailVariantAt } from './card-variants.js';

export default {
  name: 'RestoreCard',
  props: {
    item: { type: Object, required: true },
    checked: { type: Boolean, default: false },
  },
  data() {
    return { attempt: 0 };
  },
  computed: {
    // 清单报告的候选顺序即尝试顺序：优先档读不出/解不开才退到下一档。
    candidate() {
      return thumbnailVariantAt(this.item, this.attempt);
    },
    // 候选身份含缓存内容 revision，不是档位名串。
    candidatesKey() {
      return thumbnailCandidatesKey(this.item);
    },
    thumbnailSrc() {
      const { workId, pageKey } = this.item;
      const page = pageKey ? `&pageKey=${encodeURIComponent(pageKey)}` : '';
      // URL 带内容 revision：同一档字节被修复后就是新 URL，浏览器不会复用旧失败响应。
      return `/api/cover/${encodeURIComponent(workId)}?localOnly=1&variant=${this.candidate.variant}`
        + `&rev=${encodeURIComponent(this.candidate.revision)}${page}`;
    },
  },
  watch: {
    // 清单刷新后候选身份变了（损坏档被剔除，或同一档字节被修复），从新的优先档重新尝试，不沿用旧失败。
    candidatesKey() {
      this.attempt = 0;
    },
  },
  methods: {
    nextVariant() {
      this.attempt += 1;
    },
    linkOf: (s) => (/^https?:\/\//.test(s.originUrl ?? '') ? s.originUrl : null),
  },
};
</script>

<style scoped>
.rs-card {
  display: flex;
  flex-direction: column;
  gap: var(--rs-gap);
  min-width: 0;
  padding: var(--rs-gap);
  border: 1px solid var(--rs-border);
  border-radius: var(--rs-radius);
}
.rs-card__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 12em;
  overflow: hidden;
  border-radius: var(--rs-radius);
}
.rs-card__img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.rs-card__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border: 1px dashed var(--rs-border);
  border-radius: var(--rs-radius);
  opacity: 0.75;
}
.rs-card__line {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rs-gap);
  overflow-wrap: anywhere;
}
.rs-card__missing {
  font-weight: 600;
}
</style>

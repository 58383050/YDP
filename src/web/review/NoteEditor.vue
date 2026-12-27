<template>
  <!-- seq 492/493 备注编辑与撤销：保存走 #3（可追溯写入：前值＋新值＋操作者入 evidence），
       撤销走 #3b（恢复最近一次保存前值并追加审计）。备注值由父卡持有（结论动作也携当前备注原文），
       本组件是受控输入，只负责备注的编辑、保存与撤销呈现，不做归属判定与证据合并。 -->
  <div class="review-note" data-testid="review-note-editor">
    <textarea
      class="review-note__input"
      rows="2"
      placeholder="备注（原始来源链接、疑点等，随记录保存）"
      data-testid="review-note"
      aria-label="备注"
      :value="value"
      @input="$emit('input', $event.target.value)"
    ></textarea>
    <button class="review-note__btn" data-testid="review-note-save" @click="save">保存备注</button>
    <!-- 492(2)：保存后提供明确可发现的撤销路径（同一反馈行如实呈成功/失败原文）。 -->
    <button v-if="undoable" class="review-note__btn" data-testid="review-note-undo" @click="undo">撤销备注修改</button>
    <span
      v-if="feedback"
      class="review-note__feedback"
      :class="{ 'review-note__feedback--error': error }"
      data-testid="review-note-feedback"
    >{{ feedback }}</span>
  </div>
</template>

<script>
import { UNKNOWN_RESULT } from './feedback.js';

// B07：响应丢失只证明结果未知——文案常量＝feedback.js 唯一定义（三组件共用）。
export default {
  name: 'NoteEditor',
  props: {
    item: { type: Object, required: true },
    // 当前备注原文（父卡 v-model；结论动作同一值入 decision payload）。
    value: { type: String, default: '' },
  },
  data() {
    return { feedback: null, error: false };
  },
  computed: {
    // 最近一次备注保存仍是当前备注版本且未撤销时可撤销（服务端按 noteVersion 判同一次写入，
    // 此处只据此显隐入口——被审核备注结论覆盖后不再显示一个注定失败的入口）。
    undoable() {
      const evidence = this.item.evidence ?? [];
      const edits = evidence.filter((e) => e.type === 'note_edit');
      if (edits.length === 0) return false;
      const last = edits[edits.length - 1];
      if (evidence.some((e) => e.type === 'note_edit_undo' && e.editIndex === last.editIndex)) return false;
      return last.noteVersion === this.item.noteVersion && this.item.note === last.after;
    },
  },
  methods: {
    say(text, isError = false) {
      this.feedback = text;
      this.error = isError;
    },
    save() {
      this.say(null);
      fetch(`/api/review/items/${this.item.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ note: this.value }),
      })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.say(`备注未保存（${body.error}）`, true);
            return;
          }
          // F-06：与当前值相同的重复提交如实反馈「未变更」，不声称保存了一次新编辑。
          this.say(body.changed === false ? '备注未变更。' : '备注已保存。');
        })
        .catch(() => {
          this.say(UNKNOWN_RESULT, true);
        });
    },
    // 492(2)(3)：撤销真实恢复（服务端写回前值）；409 原文透传，不假装已撤销。
    undo() {
      this.say(null);
      fetch(`/api/review/items/${this.item.id}/note-undo`, { method: 'POST' })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.say(body.error === 'note_changed'
              ? '备注撤销未执行（该次修改已被后续审核写入更新）'
              : `备注撤销未执行（${body.error}）`, true);
            return;
          }
          this.$emit('input', body.item.note); // 输入框回到服务端已恢复的原值
          this.say('已撤销备注修改并恢复原值。');
        })
        .catch(() => {
          this.say(UNKNOWN_RESULT, true);
        });
    },
  },
};
</script>

<style scoped>
/* 样式出处对冻结原件 / tokens.json（逐条见注释，与 ReviewItem 同一构件族）；明暗两套成对（B08）。 */
.review-note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}
.review-note__input {
  flex: 1;
  min-width: 0;
  padding: 5px 10px; /* 原件 66 行 `.app-bar-tag-input .v-input input{padding:5px 44px 5px 10px}`（取其 5px/10px 分量） */
  font: inherit;
  border: 1px solid rgba(0, 0, 0, 0.2); /* tokens.json colors.light.border（既有键） */
  border-radius: 20px; /* 原件 66 行 `.v-text-field--outlined{border-radius:20px}` */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input input{background-color:#eaf1fb}` */
  color: inherit;
}
/* B08 暗色输入成对：底/边取 tokens.json colors.dark 既有键（#121212 / rgba(255,255,255,.3)）。 */
.theme--dark .review-note__input {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
  border-color: rgba(255, 255, 255, 0.3); /* tokens.json colors.dark.border（既有键） */
}
.review-note__btn {
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}`（按钮构件） */
  font: inherit;
  border: 0;
  border-radius: 10px; /* 原件 66 行 `.theme--light .v-btn{border-radius:10px}` */
  background-color: #c2e7ff; /* 原件 66 行 `.theme--light .v-btn{background-color:#c2e7ff}` */
  color: #001d35; /* 原件 66 行 `.theme--light .v-btn{color:#001d35}` */
  cursor: pointer;
}
/* B08 暗色按钮成对：原件 66 行 `.theme--dark .img_detail_btn_color .v-btn{background-color:#ba68c8b3!important}`。 */
.theme--dark .review-note__btn {
  background-color: #ba68c8b3; /* 原件 66 行暗色按钮构件 */
  color: inherit;
}
.review-note__feedback {
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}` */
}
.review-note__feedback--error {
  color: #a54438; /* tokens.json accountButtons.fault.main（M3 既有故障反馈色，G-CAND-183） */
}
.theme--dark .review-note__feedback--error {
  color: #ffaaae; /* 原件 64 行 ydStyle `a.thumb:visited{border-color:#ffaaae}`（原件暖红构件值，暗色下错误反馈可见） */
}
</style>

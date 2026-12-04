<template>
  <!-- seq 493 单事项卡片：结论下拉切换即 POST（492 选择即存）、按 kind 携带必要参数（B01：主作者/
       参与者/PID/画师/UID/社团/action 由本卡片输入，服务端校验缺失即 400 如实反馈）、备注保存（PATCH）、
       撤销（#5）、file_repair 批准（携界面所见清单摘要，G518）后执行（携批准 decision id，§9.2-5）；
       HTTP 失败原文透传，响应丢失＝结果未知并可刷新核对（B07），不自动重放写请求；证据与 AI 闸门在
       EvidencePanel。本组件不做归属判定与证据合并。 -->
  <div class="review-item" :class="{ 'review-item--selected': selected }" data-testid="review-item">
    <div class="review-item__head">
      <span class="review-item__kind" :class="badgeClass(entry.item.kind)" data-testid="review-item-kind">{{ entry.item.kind }}</span>
      <span class="review-item__subject" data-testid="review-item-subject">{{ entry.item.subjectKey }}</span>
      <span class="review-item__status" data-testid="review-item-status">{{ statusLabel }}</span>
      <span class="review-item__id">#{{ entry.item.id }}</span>
    </div>

    <EvidencePanel :item="entry.item" :ai="entry.ai" :author-uid="entry.authorUid" />

    <div class="review-item__note">
      <textarea
        v-model="note"
        class="review-item__note-input"
        rows="2"
        placeholder="备注（原始来源链接、疑点等，随记录保存）"
        data-testid="review-note"
        aria-label="备注"
      ></textarea>
      <button class="review-item__btn" data-testid="review-note-save" @click="saveNote">保存备注</button>
    </div>

    <!-- 悬停显隐动作层：原件 66 行 `.posts-image-actions` 同款构件（opacity 0→hover 1）。 -->
    <div class="review-item__actions" data-testid="review-item-actions">
      <template v-if="entry.item.status === 'open'">
        <label class="review-item__verdict">
          结论
          <select
            v-model="verdict"
            class="review-item__select"
            data-testid="review-verdict"
            aria-label="结论"
            @change="apply"
          >
            <option value="">选择结论…</option>
            <option value="confirm">确认</option>
            <option value="reject">拒绝</option>
            <option value="pause">暂不处理</option>
            <option value="other_note">其他，见备注</option>
          </select>
        </label>
        <!-- B01：按 kind 的必要参数（选结论前已可见，随选择即存一并提交；缺参由服务端 400 反馈）。
             source_conflict（裁决关闭）与 file_repair（清单批准，EvidencePanel 展示）无参数。 -->
        <template v-if="paramGroup === 'work'">
          <input
            v-model.number="params.mainArtistId"
            class="review-item__field"
            data-testid="review-param-main-artist"
            placeholder="主作者画师ID"
            aria-label="主作者画师ID"
          />
          <input
            v-model="params.participants"
            class="review-item__field"
            data-testid="review-param-participants"
            placeholder="参与者画师ID（逗号分隔）"
            aria-label="参与者画师ID"
          />
        </template>
        <template v-else-if="paramGroup === 'label'">
          <select v-model="params.labelAction" class="review-item__select" data-testid="review-param-label-action" aria-label="标签动作">
            <option value="confirm_artist">确认正确画师</option>
            <option value="block">仅屏蔽错误画师</option>
          </select>
          <input v-model.number="params.correctArtistId" class="review-item__field" data-testid="review-param-correct-artist" placeholder="正确画师ID" aria-label="正确画师ID" />
          <input v-model.number="params.wrongArtistId" class="review-item__field" data-testid="review-param-wrong-artist" placeholder="错误画师ID" aria-label="错误画师ID" />
        </template>
        <template v-else-if="paramGroup === 'link'">
          <select v-model="params.linkAction" class="review-item__select" data-testid="review-param-link-action" aria-label="来源动作">
            <option value="relink">改链到正确PID</option>
            <option value="unlink">仅解除错链</option>
            <option value="dispute">标记争议</option>
            <option value="restore">恢复可信</option>
          </select>
          <input v-model="params.yid" class="review-item__field" data-testid="review-param-yid" placeholder="YID（relink 必填）" aria-label="YID" />
          <input v-model.number="params.pid" class="review-item__field" data-testid="review-param-pid" placeholder="当前PID" aria-label="当前PID" />
          <input v-model.number="params.correctPid" class="review-item__field" data-testid="review-param-correct-pid" placeholder="正确PID（relink 必填）" aria-label="正确PID" />
        </template>
        <template v-else-if="paramGroup === 'account'">
          <input v-model.number="params.artistId" class="review-item__field" data-testid="review-param-artist" placeholder="画师ID" aria-label="画师ID" />
          <input v-model="params.platform" class="review-item__field" data-testid="review-param-platform" placeholder="平台" aria-label="平台" />
          <input v-model="params.accountUid" class="review-item__field" data-testid="review-param-account-uid" placeholder="账号UID" aria-label="账号UID" />
          <input v-model="params.displayName" class="review-item__field" data-testid="review-param-display-name" placeholder="显示名（可空）" aria-label="显示名" />
        </template>
        <template v-else-if="paramGroup === 'society'">
          <input v-model.number="params.societyId" class="review-item__field" data-testid="review-param-society" placeholder="唯一归档社团ID" aria-label="唯一归档社团ID" />
        </template>
      </template>
      <button
        v-if="canUndo"
        class="review-item__btn"
        data-testid="review-undo"
        @click="undo"
      >撤销上次结论</button>
      <button
        v-if="canRepair"
        class="review-item__btn"
        data-testid="review-repair-apply"
        @click="applyRepair"
      >执行修复（批准 #{{ entry.latestDecision.id }}）</button>
    </div>

    <div v-if="feedback" class="review-item__feedback" :class="{ 'review-item__feedback--error': feedbackError }" data-testid="review-item-feedback">
      {{ feedback }}
      <!-- B07：结果未知（响应丢失）时由列表真实状态核对，不自动重放写请求。 -->
      <button
        v-if="needsVerify"
        class="review-item__btn"
        data-testid="review-verify-refresh"
        @click="$emit('refresh')"
      >刷新核对</button>
    </div>
  </div>
</template>

<script>
import EvidencePanel from './EvidencePanel.vue';
import { UNKNOWN_RESULT } from './feedback.js';
import {
  badgeClass as kindBadgeClass,
  buildDecisionPayload,
  canRepair as canRepairDecision,
  canUndo as canUndoDecision,
  paramGroupOf,
  statusLabelOf,
} from './item-model.js';

// kind 展示分组/参数组映射/撤销与执行可见性判定/结论 payload 组装＝item-model.js 唯一表示；
// 本组件只保留渲染与事件接线。

// B07：写请求响应丢失只证明结果未知——文案常量＝feedback.js 唯一定义（三组件共用）。

export default {
  name: 'ReviewItem',
  components: { EvidencePanel },
  props: {
    entry: { type: Object, required: true },
    selected: { type: Boolean, default: false },
  },
  data() {
    return {
      verdict: '',
      note: this.entry.item.note,
      feedback: null,
      feedbackError: false,
      needsVerify: false,
      params: {
        mainArtistId: '', participants: '',
        labelAction: 'confirm_artist', correctArtistId: '', wrongArtistId: '',
        linkAction: 'relink', yid: '', pid: '', correctPid: '',
        artistId: '', platform: '', accountUid: '', displayName: '',
        societyId: '',
      },
    };
  },
  computed: {
    statusLabel() {
      return statusLabelOf(this.entry.item.status);
    },
    paramGroup() {
      return paramGroupOf(this.entry.item.kind);
    },
    canUndo() {
      return canUndoDecision(this.entry.latestDecision);
    },
    canRepair() {
      return canRepairDecision(this.entry.item.kind, this.entry.latestDecision);
    },
  },
  methods: {
    badgeClass(kind) {
      return kindBadgeClass(kind);
    },
    say(text, isError = false, unknown = false) {
      this.feedback = text;
      this.feedbackError = isError;
      this.needsVerify = unknown;
    },
    // B01：本卡参数 → 结论 payload（组装在 item-model.js，与服务端 applyConfirm 各 case 契约对应）。
    buildPayload() {
      return buildDecisionPayload(this.entry.item.kind, this.paramGroup, this.params, this.entry.item.repairPlan);
    },
    // 出网守卫（§5.3）：fetch 首参一律 '/api/…' 相对路径字面量；各动作端点各自直写，
    // 不抽共用 helper（避免变量首参绕过静态扫描口径）。
    // B07：HTTP 非成功＝真实失败；网络拒绝/响应解析失败＝结果未知（可能已生效），提示刷新核对，
    // 失败保留本卡未完成编辑（v-model 状态不动），不自动重放写请求。
    apply() {
      if (!this.verdict) return; // 回到占位项不触发
      this.say(null);
      fetch(`/api/review/items/${this.entry.item.id}/decision`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ verdict: this.verdict, payload: this.verdict === 'reject' ? {} : this.buildPayload(), note: this.note }),
      })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.say(`未生效（${body.error}）`, true); // 400 missing_main_artist / 409 conflict_paused 等原文透传
            return;
          }
          this.verdict = '';
          this.say('结论已保存。'); // SSE review-changed → 列表重取
        })
        .catch(() => {
          this.say(UNKNOWN_RESULT, true, true);
        });
    },
    saveNote() {
      this.say(null);
      fetch(`/api/review/items/${this.entry.item.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ note: this.note }),
      })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.say(`备注未保存（${body.error}）`, true);
            return;
          }
          this.say('备注已保存。');
        })
        .catch(() => {
          this.say(UNKNOWN_RESULT, true, true);
        });
    },
    // 492(2)(3)：撤销真实恢复；不可撤销（409 not_undoable）如实反馈。
    undo() {
      this.say(null);
      fetch(`/api/review/decisions/${this.entry.latestDecision.id}/undo`, { method: 'POST' })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.say(`撤销未执行（${body.error}）`, true);
            return;
          }
          this.say('已撤销并恢复原状态。');
        })
        .catch(() => {
          this.say(UNKNOWN_RESULT, true, true);
        });
    },
    // 497：批准后执行（携批准 decision id）；409 plan_changed / repair_already_executed 原文透传。
    applyRepair() {
      this.say(null);
      fetch(`/api/library/repair/${this.entry.latestDecision.id}/apply`, { method: 'POST' })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.say(`执行未完成（${body.error}）`, true);
            return;
          }
          this.say(`修复执行完成：迁移 ${body.applied} 个文件。`);
        })
        .catch(() => {
          this.say(UNKNOWN_RESULT, true, true);
        });
    },
  },
};
</script>

<style scoped>
/* 样式出处对冻结原件 / tokens.json（逐条见注释）；不新造刻度；明暗两套成对（B08）。 */
.review-item {
  position: relative;
  margin-bottom: 8px; /* 原件 66 行 `.posts-image-card{margin-bottom:8px}` */
  padding: 8px; /* 原件 66 行 8px 间距节奏（.justified-container gap:8px） */
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}` */
  background: #ffffff; /* tokens.json colors.light.surface（既有键） */
  overflow: hidden;
  transition: 0.4s; /* 原件 66 行 `.posts-image-actions{transition:.4s}` */
}
/* B08 暗色成对：surface 取 tokens.json colors.dark.surface（既有键 #1E1E1E），
   文字继承 Vuetify 暗色主题（原件 66 行 `.theme--dark` 应用底 #121212 白字）。 */
.theme--dark .review-item {
  background: #1e1e1e; /* tokens.json colors.dark.surface（既有键） */
}
.review-item--selected {
  outline: 2px solid #232322; /* 原件 64 行 ydStyle `a.thumb{border-bottom:2px solid;border-color:#232322}`（选中描边取同构件） */
}
.theme--dark .review-item--selected {
  outline-color: rgba(255, 255, 255, 0.3); /* tokens.json colors.dark.border（既有键；暗色下亮描边可见） */
}
.review-item__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.review-item__kind {
  padding: 0 8px; /* 原件 66 行 `.posts-image-wh{padding:0 8px}`（卡片上小标签构件） */
  border-radius: 4px; /* 原件 66 行 `.sel_menu_btn{border-radius:4px}` */
  font-weight: 500; /* 原件 66 行 `.img_detail_btn_color .v-chip.img_detail_tag{font-weight:500}` */
}
.review-item__kind--artist {
  color: var(--artist-tag-text); /* 原件 66 行 `.img_detail_tag.tag_type_artist{color:#c97000;background-color:#ffdcb0}` */
  background-color: var(--artist-tag-background);
}
.review-item__kind--source {
  color: #ae3fc1; /* 原件 66 行 `.img_detail_tag.tag_type_copyright{color:#ae3fc1;background-color:#f9d5ff}` */
  background-color: #f9d5ff;
}
.review-item__kind--other {
  color: #0c9312; /* 原件 66 行 `.img_detail_tag.tag_type_character{color:#0c9312;background-color:#c4ffc7}` */
  background-color: #c4ffc7;
}
.review-item__subject {
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600!important}` */
  word-break: break-all;
}
.review-item__status {
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}` */
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（原件次级灰） */
}
.review-item__id {
  margin-left: auto;
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}` */
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（原件次级灰） */
}
/* B08：原件暗色未定义次级灰，暗色下继承主题文字色（不新造色值）。 */
.theme--dark .review-item__status,
.theme--dark .review-item__id {
  color: inherit;
}
.review-item__note {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.review-item__note-input,
.review-item__field {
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
.theme--dark .review-item__note-input,
.theme--dark .review-item__field,
.theme--dark .review-item__select {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
  border-color: rgba(255, 255, 255, 0.3); /* tokens.json colors.dark.border（既有键） */
}
.review-item__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 2px; /* 原件 66 行 `.posts-image-actions{padding:2px}` */
  background: rgba(0, 0, 0, 0.4); /* 原件 66 行 `.posts-image-actions{background:rgba(0,0,0,.4)}` */
  backdrop-filter: blur(10px); /* 原件 66 行 `.posts-image-actions{backdrop-filter:blur(10px)}` */
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}` */
}
.review-item__actions button,
.review-item__btn {
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}`（按钮构件） */
  font: inherit;
  border: 0;
  border-radius: 10px; /* 原件 66 行 `.theme--light .v-btn{border-radius:10px}` */
  background-color: #c2e7ff; /* 原件 66 行 `.theme--light .v-btn{background-color:#c2e7ff}` */
  color: #001d35; /* 原件 66 行 `.theme--light .v-btn{color:#001d35}` */
  cursor: pointer;
}
/* B08 暗色按钮成对：原件 66 行 `.theme--dark .img_detail_btn_color .v-btn{background-color:#ba68c8b3!important}`，
   文字继承暗色主题白字（原件暗色未定义按钮文字色）。 */
.theme--dark .review-item__actions button,
.theme--dark .review-item__btn {
  background-color: #ba68c8b3; /* 原件 66 行暗色按钮构件 */
  color: inherit;
}
.review-item__select {
  min-height: 32px; /* 原件 66 行 `.sel_menu_btn{min-height:32px}`（控件高度） */
  margin-left: 8px; /* 8px 间距节奏（原件 66 行 `.justified-container{gap:8px}`） */
  padding: 0 8px; /* 原件 66 行 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  border: 1px solid rgba(0, 0, 0, 0.2); /* tokens.json colors.light.border */
  border-radius: 20px; /* 原件 66 行 `.v-text-field--outlined{border-radius:20px}`（同 note-input 构件） */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input input{background-color:#eaf1fb}` */
  color: inherit;
}
.review-item__feedback {
  margin-top: 8px;
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}` */
}
.review-item__feedback--error {
  color: #a54438; /* tokens.json accountButtons.fault.main（M3 既有故障反馈色，G-CAND-183） */
}
.theme--dark .review-item__feedback--error {
  color: #ffaaae; /* 原件 64 行 ydStyle `a.thumb:visited{border-color:#ffaaae}`（原件暖红构件值，暗色下错误反馈可见） */
}
</style>

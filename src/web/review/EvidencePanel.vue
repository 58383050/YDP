<template>
  <!-- seq 493 证据引用展示（方案卷 1 §137 + G-CAND-514 §3）：任务原文、AI 建议+证据+不确定性（491）、
       approve/reject 闸门（#7）、处理结果与失败反馈；Y/P 来源＝可点击真实作品页链接（href 由服务端
       读面派生，attribution/source-links.js 唯一实现，本组件不拼 URL），作者 UID＝逐条记录字段
       （authorUid prop，服务端读面派生），生效归属＝服务端 ownership.effectiveOwnership 读面（484）。
       file_repair 的批准预览（B06/G518）：完整纠错清单（原/目标路径、作品身份、归属依据、摘要、
       预期大小、冲突风险）与批准范围说明。只读 item.evidence（append-only 唯一持久位置，S7）与服务端
       最新建议行，本组件不做证据合并、不做归属判定、不重算清单。 -->
  <div class="evidence-panel" data-testid="evidence-panel">
    <!-- 逐条记录的作者 UID 字段（G-CAND-514 §3）：有 coop 证据才有字段位；缺值如实呈不可用，不猜测。 -->
    <div v-if="authorUid.present" class="evidence-panel__uid" data-testid="evidence-author-uid">
      作者 UID：{{ authorUid.value ?? '不可用' }}
    </div>
    <div v-if="item.evidence.length === 0 && !authorUid.present && !ai" class="evidence-panel__empty">无证据条目。</div>
    <!-- 484/542 生效归属读面：服务端 ownership.effectiveOwnership 唯一派生（账号级继承读时派生，
         解除绑定即反映），本组件只渲染，不做归属判定、不回写任何行。 -->
    <div v-if="ownership" class="evidence-panel__ownership" data-testid="review-ownership">
      <span data-testid="review-ownership-main">
        主作者：{{ ownership.mainArtist
          ? `#${ownership.mainArtist.artistId}（${ownership.mainArtist.status}，绑定账号 ${ownership.mainArtist.boundAccounts}）`
          : '未定' }}
      </span>
      <span data-testid="review-ownership-participants">参与画师 {{ ownership.participants.length }} 位</span>
      <span data-testid="review-ownership-plink">P 链接状态 {{ ownership.pLinkState }}</span>
    </div>
    <ul class="evidence-panel__list">
      <li v-for="(e, i) in item.evidence" :key="i" class="evidence-panel__entry" data-testid="evidence-entry">
        <span class="evidence-panel__type">{{ e.type }}</span>
        <a
          v-if="e.href"
          class="evidence-panel__detail evidence-panel__link"
          :href="e.href"
          target="_blank"
          rel="noopener"
          data-testid="evidence-source-link"
        >{{ entryLine(e) }}</a>
        <span v-else class="evidence-panel__detail" :data-testid="e.type === 'source' ? 'evidence-source-unavailable' : null">{{ entryLine(e) }}</span>
      </li>
    </ul>
    <!-- B06（497/G518 §1）：批准前完整清单与风险。数据＝服务端读面派生的当前清单（同为批准
         快照 digest 的引用对象），本组件只渲染不重算；清单摘要随面板展示并由批准载荷回传校验。 -->
    <div v-if="repairPlan" class="evidence-panel__repair" data-testid="evidence-repair-plan">
      <div class="evidence-panel__repair-scope" data-testid="evidence-repair-scope">
        批准范围：以下 {{ repairPlan.plan.items.length }} 项清单（执行只引用本清单，批准后不作变更）
      </div>
      <div class="evidence-panel__repair-sub" data-testid="evidence-repair-digest">清单摘要：{{ repairPlan.digest }}</div>
      <ul class="evidence-panel__repair-list">
        <li v-for="(r, i) in repairPlan.plan.items" :key="i" class="evidence-panel__repair-row" data-testid="evidence-repair-row">
          <div class="evidence-panel__repair-path">{{ r.sourceRelPath }} → {{ r.targetRelPath }}</div>
          <div class="evidence-panel__repair-sub">
            作品身份 {{ r.workIdentity ?? '未知' }}；依据 {{ r.originalBasis ?? '未知' }} → {{ r.correctBasis ?? '未知' }}
          </div>
          <div class="evidence-panel__repair-sub">
            预期 {{ r.expectedSize ?? '未知' }} 字节；摘要 {{ r.expectedDigest ?? '未知' }}
          </div>
          <div
            v-if="!r.sourceExists || r.targetConflict"
            class="evidence-panel__repair-risk"
            data-testid="evidence-repair-risk"
          >{{ riskText(r) }}</div>
        </li>
      </ul>
    </div>
    <div v-if="ai" class="evidence-panel__ai" data-testid="evidence-ai">
      <div class="evidence-panel__ai-task" data-testid="evidence-ai-task">任务原文：{{ ai.taskText }}</div>
      <template v-if="ai.proposal">
        <div data-testid="evidence-ai-suggestion">AI 建议：{{ ai.proposal.suggestion }}</div>
        <div v-if="ai.proposal.scope" class="evidence-panel__ai-sub">作用范围：{{ ai.proposal.scope }}</div>
        <div v-if="ai.proposal.uncertainty" class="evidence-panel__ai-sub">不确定性：{{ ai.proposal.uncertainty }}</div>
        <div v-if="ai.proposal.evidence" class="evidence-panel__ai-sub">引用证据：{{ ai.proposal.evidence }}</div>
      </template>
      <div class="evidence-panel__ai-status" data-testid="evidence-ai-status">{{ aiStatus }}</div>
      <div v-if="ai.status === 'proposed' && !ai.withdrawn" class="evidence-panel__ai-actions">
        <button class="evidence-panel__btn" data-testid="evidence-ai-approve" @click="decide('approve')">批准执行</button>
        <button class="evidence-panel__btn" data-testid="evidence-ai-reject" @click="decide('reject')">驳回建议</button>
      </div>
      <div v-if="aiFeedback" class="evidence-panel__ai-feedback" data-testid="evidence-ai-feedback">{{ aiFeedback }}</div>
    </div>
  </div>
</template>

<script>
// AI 建议永不自动写入（491(2)）：本组件只有 approve/reject 两个显式人工动作（#7），
// approve 执行路径在服务端经注入 applyDecision（与人工结论同一唯一路径）。
// B07：响应丢失只证明结果未知，不断言「未执行」——文案常量＝feedback.js 唯一定义（三组件共用）。
import { UNKNOWN_RESULT } from './feedback.js';
export default {
  name: 'EvidencePanel',
  props: {
    item: { type: Object, required: true },
    ai: { type: Object, default: null },
    // 服务端读面派生的逐条作者 UID 字段（{present,value}，attribution/source-links.js 唯一实现）。
    authorUid: { type: Object, default: () => ({ present: false, value: null }) },
  },
  data() {
    return { aiFeedback: null, ownership: null };
  },
  computed: {
    // 484：只有 subject 就是作品 PID 的 kind 有生效归属可读（YID/账号 UID 形态不请求）。
    ownershipPid() {
      if (!['work_owner_pending', 'work_coop', 'society_tag_conflict'].includes(this.item.kind)) return null;
      const pid = Number(this.item.subjectKey);
      return Number.isInteger(pid) && pid > 0 ? pid : null;
    },
    aiStatus() {
      const map = {
        pending_ai: '待 AI 处理',
        proposed: 'AI 建议待人工闸门',
        approved: '已批准执行',
        rejected: '建议已驳回',
      };
      if (this.ai.withdrawn) return '结论已撤销，建议仅作历史（不可再批准）';
      return map[this.ai.status] ?? this.ai.status;
    },
    // 当前待纠错清单（服务端读面派生：最后一条 repair_plan 与批准 digest，唯一选取点；无则不渲染）。
    repairPlan() {
      return this.item.repairPlan ?? null;
    },
  },
  watch: {
    ownershipPid: {
      immediate: true,
      handler(pid) {
        this.loadOwnership(pid);
      },
    },
  },
  methods: {
    // 484：展示作品归属时实际调用生效归属读面；无 pid 不请求，读取失败如实清空（不伪造归属）。
    loadOwnership(pid) {
      if (!pid) {
        this.ownership = null;
        return;
      }
      fetch(`/api/attribution/works/${pid}/ownership`)
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          this.ownership = ok ? body : null;
        })
        .catch(() => {
          this.ownership = null;
        });
    },
    // evidence 条目只做事实字段直陈（不做解释/合并）；未知 type 原样展示，不猜测语义。
    entryLine(e) {
      if (e.type === 'coop') return `合作线索 authorUid=${e.authorUid}`;
      if (e.type === 'source') {
        // 493：文案与 href 同源（服务端派生 href 存在＝可回查来源；平台不在册/缺 ID 无 href，
        // 如实呈「不可用」，不拼假标识）。
        return e.href ? `来源 ${e.platform}:${e.sourceWorkId}（上传 ${e.uploadedAt ?? '未知'}）` : '来源（不可用）';
      }
      if (e.type === 'participant_update') return `参与画师更新 ${e.participants === undefined ? '' : JSON.stringify(e.participants)}`;
      if (e.type === 'repair_plan') return `纠错清单 ${e.plan?.count ?? '?'} 项`;
      if (e.type === 'repair_execution') return `修复回执 decision=${e.decisionId} applied=${e.applied ?? 0}${e.reason ? ` reason=${e.reason}` : ''}`;
      if (e.type === 'ai_gate') return `AI 闸门 proposal=${e.proposalId} decision=${e.decisionId}`;
      if (e.type === 'import_reference') return `导入引用（并入 ${e.importedDecisions?.length ?? 0} 条历史结论）`;
      if (e.type === 'decision') return `结论 ${e.verdict}`;
      return JSON.stringify(e);
    },
    // B06：冲突风险文案逐字段直陈（与清单同一事实，不另造判定）。
    riskText(r) {
      const parts = [];
      if (!r.sourceExists) parts.push('源文件缺失');
      if (r.targetConflict) parts.push('目标路径已存在文件（名称冲突）');
      return `风险：${parts.join('；')}`;
    },
    // B07：网络拒绝/响应解析失败＝结果未知（请求可能已提交），如实呈现并要求刷新核对；不自动重放。
    decide(verdict) {
      this.aiFeedback = null;
      fetch(`/api/ai-proposals/${this.ai.id}/${verdict}`, { method: 'POST' })
        .then(async (res) => ({ ok: res.ok, body: await res.json() }))
        .then(({ ok, body }) => {
          if (!ok) {
            this.aiFeedback = `未执行（${body.error}）`; // 409 already_decided 等原文透传
            return;
          }
          this.aiFeedback = verdict === 'approve' ? '已批准：按建议携带方案执行。' : '建议已驳回，事项回到待核。';
        })
        .catch(() => {
          this.aiFeedback = UNKNOWN_RESULT;
        });
    },
  },
};
</script>

<style scoped>
/* 出处：列表构件与 tag 三色同 ReviewItem（原件 66 行）；辅助文字 13px（原件 63 行 prepareStyle）；
   明暗两套成对（B08）。 */
.evidence-panel {
  margin-top: 8px;
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}` */
}
.evidence-panel__uid {
  margin-bottom: 8px; /* 8px 间距节奏（原件 66 行 `.posts-image-card{margin-bottom:8px}`） */
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600!important}` */
}
.evidence-panel__empty {
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（原件次级灰） */
}
/* 484/542：生效归属读面（与证据条目同一 8px 间距节奏与 13px 辅助字号）。 */
.evidence-panel__ownership {
  display: flex;
  flex-wrap: wrap;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  margin-bottom: 8px; /* 8px 间距节奏（原件 66 行 `.posts-image-card{margin-bottom:8px}`） */
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600!important}` */
}
.theme--dark .evidence-panel__empty,
.theme--dark .evidence-panel__ai-sub {
  color: inherit; /* B08：原件暗色未定义次级灰，继承主题文字色（不新造色值） */
}
.evidence-panel__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.evidence-panel__entry {
  display: flex;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  margin-top: 8px; /* 8px 间距节奏（原件 66 行 `.posts-image-card{margin-bottom:8px}`） */
}
.evidence-panel__type {
  flex: none;
  padding: 0 8px; /* 原件 66 行 `.posts-image-wh{padding:0 8px}` */
  border-radius: 4px; /* 原件 66 行 `.sel_menu_btn{border-radius:4px}` */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input input{background-color:#eaf1fb}` */
}
.theme--dark .evidence-panel__type {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
}
.evidence-panel__detail {
  word-break: break-all;
}
.evidence-panel__link {
  color: #1a73e8; /* 原件 66 行 `.img_detail_btn_color .v-chip:not(.img_detail_tag)…{color:#1a73e8!important}`（原件交互蓝） */
}
/* B06：纠错清单预览块（与 AI 块同构件族：8px 内距、4px 圆角、eaf1fb 底）。 */
.evidence-panel__repair {
  margin-top: 8px;
  padding: 8px;
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}` */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input input{background-color:#eaf1fb}` */
}
.theme--dark .evidence-panel__repair {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
}
.evidence-panel__repair-scope {
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600!important}` */
}
.evidence-panel__repair-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.evidence-panel__repair-row {
  margin-top: 8px;
}
.evidence-panel__repair-path {
  word-break: break-all;
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600!important}` */
}
.evidence-panel__repair-sub {
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}` */
  word-break: break-all;
}
.evidence-panel__repair-risk {
  color: #a54438; /* tokens.json accountButtons.fault.main（M3 既有故障反馈色，G-CAND-183） */
}
.theme--dark .evidence-panel__repair-risk {
  color: #ffaaae; /* 原件 64 行 ydStyle `a.thumb:visited{border-color:#ffaaae}`（同 ReviewItem 错误反馈对） */
}
.evidence-panel__ai {
  margin-top: 8px;
  padding: 8px;
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}` */
  background: #eaf1fb;
}
.theme--dark .evidence-panel__ai {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
}
.evidence-panel__ai-sub {
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（原件次级灰） */
}
.evidence-panel__ai-status {
  margin-top: 8px; /* 8px 间距节奏（原件 66 行 `.posts-image-card{margin-bottom:8px}`） */
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600!important}` */
}
.evidence-panel__ai-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px; /* 8px 间距节奏（原件 66 行 `.posts-image-card{margin-bottom:8px}`） */
}
.evidence-panel__btn {
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}`（按钮构件） */
  font: inherit;
  border: 0;
  border-radius: 10px; /* 原件 66 行 `.theme--light .v-btn{border-radius:10px}` */
  background-color: #c2e7ff; /* 原件 66 行 `.theme--light .v-btn{background-color:#c2e7ff}` */
  color: #001d35; /* 原件 66 行 `.theme--light .v-btn{color:#001d35}` */
  cursor: pointer;
}
.theme--dark .evidence-panel__btn {
  background-color: #ba68c8b3; /* 原件 66 行 `.theme--dark .img_detail_btn_color .v-btn{background-color:#ba68c8b3}` */
  color: inherit;
}
.evidence-panel__ai-feedback {
  margin-top: 8px; /* 8px 间距节奏（原件 66 行 `.posts-image-card{margin-bottom:8px}`） */
}
</style>

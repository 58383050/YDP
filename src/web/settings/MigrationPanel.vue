<template>
  <!-- B07 M3（517/518/519）：图库位置与迁移单页分区。当前目录、目标、核验结果、风险、执行与结果
       同屏呈现，没有分步向导；两套根目录各自勾选、各自目标与方式。 -->
  <section class="dm__section" data-testid="migration-panel" aria-labelledby="migration-title">
    <h3 id="migration-title" class="dm__section-title">图库位置与迁移</h3>

    <div class="dm__row">
      <span>当前图库目录：</span>
      <span class="dm__mono" data-testid="migration-current-gallery">{{ current.gallery }}</span>
      <span v-if="!pathAvailable">（当前不可访问）</span>
    </div>
    <div class="dm__row">
      <span>当前包目录：</span>
      <span class="dm__mono" data-testid="migration-current-package">{{ current.package || '未配置' }}</span>
      <input v-model="packageDraft" class="dm__input dm__input--wide" data-testid="migration-package-input"
        placeholder="包目录绝对路径，留空表示未配置" />
      <button type="button" class="yd-action dm__btn" data-testid="migration-package-save" :disabled="running"
        @click="savePackageRoot">保存包目录</button>
    </div>

    <fieldset v-for="root in roots" :key="root.name" class="dm__section" :data-testid="`migration-root-${root.name}`">
      <legend>
        <label>
          <input v-model="drafts[root.name].selected" type="checkbox" :disabled="running || !current[root.name]"
            :data-testid="`migration-select-${root.name}`" />
          迁移{{ root.label }}
        </label>
      </legend>
      <div class="dm__row">
        <span>目标目录</span>
        <input v-model="drafts[root.name].target" class="dm__input dm__input--wide" :disabled="running"
          :data-testid="`migration-target-${root.name}`" placeholder="目标目录绝对路径" />
      </div>
      <div class="dm__row">
        <label v-for="mode in modes" :key="mode.value">
          <input v-model="drafts[root.name].mode" type="radio" :name="`migration-mode-${root.name}`"
            :value="mode.value" :disabled="running" />
          {{ mode.label }}
        </label>
      </div>
    </fieldset>

    <p class="dm__hint" data-testid="migration-risks">
      原目录及文件始终保留，软件不删除、不覆盖。迁移图库期间暂停正式图片保存，其他任务照常进行。
      跨磁盘复制没有整体原子回滚：未全部通过核验的目录不会切换。
    </p>
    <div class="dm__row">
      <button type="button" class="yd-action dm__btn" data-testid="migration-check" :disabled="!ready" @click="check">预检核验</button>
      <button type="button" class="yd-action dm__btn" data-testid="migration-start" :disabled="!ready" @click="start">开始迁移</button>
    </div>

    <div data-testid="migration-check-result">
      <div v-for="{ report } in validChecks" :key="report.root">
        <strong>{{ rootLabel(report.root) }}：{{ report.ok ? '核验通过' : '核验未通过' }}</strong>
        <div data-testid="migration-report-target">
          核查对象：<span class="dm__mono">{{ report.target }}</span>（{{ modeLabel(report.mode) }}）
        </div>
        <ul>
          <li v-for="line in checkLines(report)" :key="line">{{ line }}</li>
          <li v-for="risk in report.risks" :key="risk.code + risk.detail" role="alert">
            {{ riskLabel(risk.code) }} <span class="dm__mono">{{ risk.detail }}</span>
          </li>
        </ul>
      </div>
      <div v-if="validChecks.length < checks.length" role="alert" data-testid="migration-check-stale">
        当前目录、目标或方式已改动，原核查结果已失效，请重新核查。
      </div>
      <div v-else-if="checks.length === 0" class="dm__empty">尚未核验</div>
    </div>

    <div role="status" data-testid="migration-status">
      <div>{{ stateLabel(status.state) }}</div>
      <div v-for="item in status.roots" :key="item.root">
        {{ rootLabel(item.root) }}：<span class="dm__mono">{{ item.source }} → {{ item.target }}</span>
        {{ progressLabel(item) }}
        <span v-if="item.scan" data-testid="migration-scan-result">
          （图库扫描：新增 {{ item.scan.added }}，移除 {{ item.scan.removed }}）
        </span>
      </div>
      <div v-if="status.error" role="alert">
        {{ riskLabel(status.error.code) }} <span class="dm__mono">{{ status.error.detail }}</span>
      </div>
    </div>
    <div v-if="message" class="dm__message" role="alert" data-testid="migration-message">{{ message }}</div>
  </section>
</template>

<script>
import {
  MODES, ROOTS, checkLines, currentChecks, isRunning, modeLabel, progressLabel, riskLabel, rootLabel,
  selectedRoots, stateLabel,
} from './migration-model.js';

async function readJson(response) {
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(body.error || `HTTP ${response.status}`), { report: body.report });
  return body;
}

const post = (body) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const draft = (selected) => ({ selected, target: '', mode: 'copy' });

export default {
  name: 'MigrationPanel',
  data() {
    return {
      roots: ROOTS,
      modes: MODES,
      current: { gallery: '', package: '' },
      pathAvailable: true,
      packageDraft: '',
      drafts: { gallery: draft(true), package: draft(false) },
      checks: [], // { request, report }
      status: { state: 'idle', roots: [], error: null },
      message: '',
      busy: false,
      timer: null,
    };
  },
  computed: {
    running() {
      return isRunning(this.status.state);
    },
    validChecks() {
      return currentChecks(this.checks, this.drafts, this.current);
    },
    ready() {
      const chosen = selectedRoots(this.drafts);
      return !this.busy && !this.running && chosen.length > 0 && chosen.every((item) => item.target !== '');
    },
  },
  mounted() {
    this.loadCurrent();
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 1000);
  },
  beforeDestroy() {
    clearInterval(this.timer);
  },
  methods: {
    checkLines,
    modeLabel,
    progressLabel,
    riskLabel,
    rootLabel,
    stateLabel,
    async loadCurrent() {
      try {
        const { status } = await readJson(await fetch('/api/library/status'));
        this.current = { gallery: status.root, package: status.packageRoot };
        this.pathAvailable = status.pathAvailable;
        this.packageDraft = status.packageRoot;
      } catch (error) {
        this.message = `读取当前目录失败：${error.message}`;
      }
    },
    async refresh() {
      try {
        const previous = this.status.state;
        this.status = await readJson(await fetch('/api/migration/status'));
        if (isRunning(previous) && !this.running) {
          await this.loadCurrent();
          this.$emit('finished');
        }
      } catch (error) {
        this.message = `读取迁移状态失败：${error.message}`;
      }
    },
    async savePackageRoot() {
      this.message = '';
      try {
        await readJson(await fetch('/api/library/package-root', post({ dir: this.packageDraft })));
        if (this.packageDraft.trim() === '') this.drafts.package.selected = false;
        await this.loadCurrent();
      } catch (error) {
        this.message = `保存包目录失败：${error.message}`;
      }
    },
    async check() {
      this.busy = true;
      this.message = '';
      this.checks = [];
      try {
        for (const request of selectedRoots(this.drafts)) {
          const report = await readJson(await fetch('/api/migration/check', post(request)));
          this.checks.push({ request, report });
        }
      } catch (error) {
        this.message = `核验失败：${riskLabel(error.message)}`;
      } finally {
        this.busy = false;
      }
    },
    async start() {
      this.busy = true;
      this.message = '';
      const roots = selectedRoots(this.drafts);
      try {
        await readJson(await fetch('/api/migration/start', post({ roots })));
        this.checks = [];
        // 小任务可能在下一次轮询前就结束：先记为核验中，轮询读到终态即刷新当前目录。
        this.status = { state: 'verifying', roots: [], error: null };
        await this.refresh();
      } catch (error) {
        const { report } = error;
        if (report) this.checks = [{ request: roots.find((item) => item.root === report.root), report }];
        this.message = `未开始迁移：${riskLabel(error.message)}`;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

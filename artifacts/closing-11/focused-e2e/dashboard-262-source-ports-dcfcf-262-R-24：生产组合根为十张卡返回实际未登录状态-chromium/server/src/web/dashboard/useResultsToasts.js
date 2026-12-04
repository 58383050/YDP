// 385—395/409—412/421—424：成果页新增画师轻提示的状态与动作（B05 存量整改 2-6）。
// 组合方式＝工厂返回静态 mixin（非继承、无构造参数）：提示集合与计时器生命周期随组件实例，
// 模块级不持有可变状态。提提示的判定（后台新增且当前筛选可见）仍由 ResultsPage.syncToasts 调用方传入。
import tokens from '../shell/tokens.json';
import { createToastTimers } from './toast/useToastTimers.js';

export function createResultsToasts() {
  return {
    data() {
      return {
        toasts: [], // 385/387：逐人一条
        knownArtists: new Set(),
        firstLoad: true,
      };
    },
    created() {
      // 393：5 秒从界面首次实际显示起算；409/410：滚动与拖动的暂停判据同在一处。
      this.timers = createToastTimers({
        durationMs: tokens.results.toastDurationMs,
        scrollIdleMs: tokens.results.toastScrollIdleMs,
      });
      // 411：离开成果页立即清除全部已显示未到期提示；返回不恢复不续时。计时器仍由本 mixin
      // 持有（实例级），用 Vue 2 的 hook 事件注册同一生命周期清理，不新增第二个清理点。
      this.$once('hook:beforeDestroy', () => this.clearToasts());
    },
    methods: {
      // 385/392/394/395/411/412：提示只在「后台新增且当前筛选可见」时产生；筛选变化不补发历史。
      syncToasts(data, background) {
        const visible = new Set(data.groups.map((group) => group.artistId));
        if (this.firstLoad || !background) {
          this.knownArtists = visible;
          this.firstLoad = false;
          for (const toast of [...this.toasts]) {
            if (!visible.has(toast.artistId)) this.removeToast(toast.artistId);
          }
          return;
        }
        for (const group of data.groups) {
          if (this.knownArtists.has(group.artistId)) continue;
          this.addToast(group);
        }
        this.knownArtists = visible;
      },
      addToast(group) {
        if (this.toasts.some((toast) => toast.artistId === group.artistId)) return;
        this.toasts.push({ artistId: group.artistId, name: group.name, failed: false });
        // 393：5 秒从界面首次实际显示起算（渲染后再启动计时）。
        this.$nextTick(() => {
          this.timers.add(group.artistId, () => this.removeToast(group.artistId));
        });
      },
      removeToast(artistId) {
        this.timers.remove(artistId);
        const index = this.toasts.findIndex((toast) => toast.artistId === artistId);
        if (index >= 0) this.toasts.splice(index, 1);
      },
      // 411-01/411-02/411-11：视图不可见与离开成果页共用同一清除路径——清空未到期计时与已显示提示；
      // 不动 knownArtists（后台新增仍按既有口径判断，不补发历史）。
      clearToasts() {
        this.timers.clear();
        this.toasts = [];
      },
      onToastHover(artistId, on) {
        if (on) this.timers.pause(artistId, 'hover');
        else this.timers.resume(artistId, 'hover');
      },
      onToastScroll() {
        this.timers.beginScroll();
      },
      // 410：拖动滑块自按下暂停、释放即结束（不附加 300ms 防抖）。
      onToastDragStart() {
        this.timers.beginDrag();
      },
      onToastDragEnd() {
        this.timers.endDrag();
      },
      // 386/391/421/424：点击才定位；成功仅移除该条，失败原位单行替换文案且允许再次点击重试。
      locate(toast) {
        const node = this.$el.querySelector(`.rag__group[data-artist-id="${toast.artistId}"]`);
        if (node == null) {
          const target = this.toasts.find((item) => item.artistId === toast.artistId);
          if (target != null) target.failed = true;
          return;
        }
        node.scrollIntoView({ block: 'start' });
        this.removeToast(toast.artistId);
      },
    },
  };
}

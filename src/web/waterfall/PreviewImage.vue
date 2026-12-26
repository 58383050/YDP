<template>
  <!-- B05 M4 预览图像（方案 §4.1／§5.4）：占位→高清替换、按 mode/zoomed 渲染四档与旋转、
       放大拖动（仅视觉瞬态）、加载/失败/排除三态。**不持缩放态、不写角度**——缩放档位唯一
       持有者＝PreviewDialog，角度唯一持有者＝rotation-model.state.angles（只读 prop）。
       类名逐字沿用冻结原件 L66（.img_detail_loading/.img_scale_scroll/.img_scale_normal/
       .img_detail_scale/.img_detail_sample）。失败原因经 error(reason) 上抛，本组件不产文案。 -->
  <div
    class="img_preview_wrap"
    :class="zoomed ? 'img_scale_scroll' : 'img_scale_normal'"
    data-testid="preview-canvas"
    @click.self="$emit('backdrop')"
  >
    <div v-if="!objectUrl" class="img_detail_loading">
      <img v-if="cover && !failed" :src="cover" class="preview-cover" :style="imageStyle" alt="" data-testid="preview-cover" />
      <div v-else class="img_detail_loading_box" data-testid="preview-placeholder"></div>
    </div>
    <img
      v-if="objectUrl"
      :class="zoomed ? 'img_detail_scale' : 'img_detail_sample'"
      :style="imageStyle"
      :src="objectUrl"
      alt=""
      draggable="false"
      data-testid="preview-image"
      @click.stop="$emit('toggle-toolbar')"
      @mousedown="onMouseDown"
    />
  </div>
</template>

<script>
import { coverUrlOf } from './cover-api.js';
import { hdUrlOf, scaleStyleOf } from './preview-model.js';

export default {
  name: 'PreviewImage',
  props: {
    // 只看卡片身份（workId/pageKey）：高清地址由 hdUrlOf 唯一构造，本组件不拼 URL。
    card: { type: Object, required: true },
    angle: { type: Number, default: 0 },
    mode: { type: String, default: 'Original' },
    zoomed: { type: Boolean, default: false },
  },
  data() {
    return { objectUrl: null, failed: false, offsetX: 0, offsetY: 0, drag: null, reqSeq: 0 };
  },
  computed: {
    cover() {
      return coverUrlOf(this.card);
    },
    imageStyle() {
      return {
        ...scaleStyleOf(this.mode),
        transform: `rotate(${this.angle}deg) translate(${this.offsetX}px, ${this.offsetY}px)`,
        transformOrigin: 'center center',
      };
    },
  },
  watch: {
    card() {
      this.load();
    },
  },
  created() {
    this.load();
  },
  beforeDestroy() {
    this.request?.abort();
    this.reqSeq += 1; // 在途请求自此无提交资格（迟到结果不建 URL、不报错）
    this.release();
    this.endDrag();
  },
  methods: {
    // 请求提交的唯一资格判定（S-01）：每次 load 领取自增序号，只有序号仍是最新、且组件未销毁
    // 的那一代可提交。按「代号」而非「card 身份」——A→B→A 回到同一张卡不算同一代，切离即永久失效；
    // 关闭时同样自增序号使在途提交失效。成功与失败两条路径共用这一处判定。
    isCurrent(token) {
      return token === this.reqSeq;
    },
    // blob URL 回收的唯一实现：已发布的 objectUrl（release）与未发布的临时校验 URL（load）共用。
    revoke(url) {
      if (url) URL.revokeObjectURL(url);
    },
    release() {
      this.revoke(this.objectUrl);
      this.objectUrl = null;
    },
    // 位移归零的唯一写点（方案 §5.4「视觉瞬态」）：退出放大（PreviewDialog 的 zoom-out，与角度
    // 归零同一写点）与切图（原件元素切换即复位）都经此；本组件不另开第二条归零入口。
    resetOffset() {
      this.offsetX = 0;
      this.offsetY = 0;
    },
    // 失败提交的唯一出口（HTTP 非成功／取字节异常／浏览器解码失败）：资格判定只在这里一次；
    // 失败代从未发布 objectUrl，占位保持、不挂破图（S-07）。
    fail(token, reason) {
      if (!this.isCurrent(token)) return;
      this.failed = true;
      this.$emit('error', reason);
    },
    // 浏览器解码判定（S-07）：同一 blob 的临时 URL 先交浏览器解码，失败即抛；
    // 通过后同一 URL 才发布为 objectUrl。不嗅格式、不猜原因——能否解码由浏览器回答。
    async canDecode(url) {
      const probe = new Image();
      probe.src = url;
      await probe.decode();
    },
    // 取字节经 fetch 而非 img.src：415/502 的 JSON 错误体可读，客户端才能给出如实原因
    //（方案观察 O-r2-4：不能只凭破图事件猜原因）。失败时保持占位、不渲染破图；
    // HTTP 200 也不等于可解码，发布前须过浏览器解码判定（S-07）。
    async load() {
      this.release();
      this.failed = false;
      this.resetOffset();
      const card = this.card; // 本次请求所针对的卡（地址构造入参）
      const token = ++this.reqSeq; // 本次请求领取的代号（切卡/关闭即作废）
      this.request?.abort();
      const request = new AbortController();
      this.request = request;
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(30000)]);
      const target = hdUrlOf(card); // 同源 /api/preview/hd/…（唯一地址构造点）
      let probeUrl = null; // 尚未通过解码判定的临时 URL：过期代／解码失败一律回收，不发布
      try {
        const res = await fetch(target, { signal, priority: 'high' });
        if (!this.isCurrent(token)) return; // 已被后发请求取代/销毁：迟到结果不落到当前视图
        if (!res.ok) {
          this.fail(token, res.status === 415 ? 'animatable_excluded' : 'preview_fetch_failed');
          return;
        }
        const blob = await res.blob();
        if (!this.isCurrent(token)) return;
        probeUrl = URL.createObjectURL(blob);
        await this.canDecode(probeUrl); // 解码失败与 res.ok 失败走同一出口
        if (!this.isCurrent(token)) return;
        this.objectUrl = probeUrl;
        probeUrl = null;
      } catch {
        this.fail(token, 'preview_fetch_failed'); // 旧代请求的失败不得污染当前图（S-01）
      } finally {
        if (this.request === request) this.request = null;
        this.revoke(probeUrl); // 只有已发布的 URL 移交 objectUrl，此处只回收未发布 URL
      }
    },
    // 放大态拖动（原件 dragElement 同型：只移动视觉偏移，不改档位/角度）。
    onMouseDown(event) {
      if (!this.zoomed) return;
      this.drag = { x: event.clientX, y: event.clientY, left: this.offsetX, top: this.offsetY };
      window.addEventListener('mousemove', this.onMouseMove);
      window.addEventListener('mouseup', this.endDrag);
    },
    onMouseMove(event) {
      if (!this.drag) return;
      this.offsetX = this.drag.left + (event.clientX - this.drag.x);
      this.offsetY = this.drag.top + (event.clientY - this.drag.y);
    },
    endDrag() {
      this.drag = null;
      window.removeEventListener('mousemove', this.onMouseMove);
      window.removeEventListener('mouseup', this.endDrag);
    },
  },
};
</script>

<style scoped>
.img_preview_wrap {
  position: relative;
  width: 100%;
  height: 100%;
  user-select: none;
}
/* L66 .img_scale_scroll / .img_scale_normal */
.img_scale_scroll {
  display: block;
  width: 100vw;
  height: 100vh;
  overflow: auto;
  user-select: none;
}
.img_scale_normal {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}
.img_detail_sample {
  display: block;
  max-width: 100vw;
  max-height: 100vh;
  margin: 0 auto;
}
.img_detail_scale {
  display: block;
  margin: 0 auto;
  user-select: none;
  transition: 0.2s;
}
/* L66 .img_detail_loading（占位：加载中/失败/排除三种情形同一构件，不渲染伪图） */
.img_detail_loading {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  margin: 0;
}
.preview-cover {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.img_detail_loading:after {
  content: '';
  position: absolute;
  z-index: 1;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  backdrop-filter: blur(2px);
}
.img_detail_loading_box {
  width: 160px;
  height: 160px;
  border-radius: var(--wf-radius);
  background: var(--wf-card-bg);
}
</style>

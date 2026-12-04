// 333/334/336—339：任务面「其他来源」父组与子详情的会话状态。
//
// 父组开合（G353/seq 339）跨真实画师/任务继承。任务切换会重建详情子树（TasksPage 在改选时
//   先置 detail=null，272/278 不显示旧任务数据），组件内 data 必然丢，故父组开合存会话态
//   （store.taskUi.otherOpen，按面各持一份）：已展开仍展开、已收起仍收起。新对象没有真实低频
//   来源时按 G348 整组隐藏，但开合值保留，再次切回有真实低频的对象仍是用户上次设定的状态。
//   ——由 createOtherGroupOpen 唯一提供。
// G352（seq 338）：低频来源子详情不继承——切换时一律收起。
//
// 子详情的展开数量是各面自己的局部规则，本模块不把它做成开关：
//   · 无更具体局部 Locked 的面（最近一轮）→ createOtherSourcesState：父组＋多开子详情（G350/G351）；
//   · 当前任务进度面（G306 单开，局部优先于 G350）→ 只取 createOtherGroupOpen，
//     展开键由 task-state.js 的单值承载（Y/P/D 与低频来源共用同一个键）。
import { getTaskUi, setTaskOtherOpen, setTaskMainSourceOpen } from '../shell/store.js';

export function otherDetailsAfterSwitch(previous) {
  return Array.isArray(previous) ? [] : {};
}

// 父组开合的共享实现：会话态按 surface（'progress' | 'lastRound'）各持一份，
// 避免一个面首次进入就被另一面的展开态带开（347 首次默认收起）。
export function createOtherGroupOpen(surface) {
  return {
    computed: {
      otherOpen: {
        get() {
          return getTaskUi().otherOpen[surface] === true;
        },
        set(value) {
          setTaskOtherOpen(surface, value);
        },
      },
    },
    methods: {
      // 333：父组默认收起，点标题才展开。
      toggleOther() {
        this.otherOpen = !this.otherOpen;
      },
    },
  };
}

// 338/339：当前展开「主来源键」的会话态单一权威（参照 createOtherGroupOpen 与 TaskHistory 消费方式）。
// 切任务会先置 detail=null 销毁来源子组件（TasksPage.selectTask 不改此路径），组件 data 必丢；
// 键存 taskUi.mainSourceOpen（store.js 既有会话态单一权威，按面各持一份）。组件重建后由
// computed getter 直接读到会话初值，再交 task-state.js 的统一判定重算，不另写继承状态机；
// 同构于 createOtherGroupOpen：单一字面量名 expandedKey，只按 surface 分会话槽（键名不参数化）。
export function createMainSourceOpen(surface) {
  return {
    computed: {
      expandedKey: {
        get() {
          return getTaskUi().mainSourceOpen[surface];
        },
        set(key) {
          setTaskMainSourceOpen(surface, key);
        },
      },
    },
  };
}

// 336/337（G350/G351）：无更具体局部 Locked 的「其他来源」父组内，多个低频来源详情可同时展开；
// 再点只收自身，其他保持。
export function createOtherSourcesState(surface) {
  const group = createOtherGroupOpen(surface);
  return {
    data() {
      return { otherExpanded: [] };
    },
    computed: group.computed,
    methods: {
      ...group.methods,
      toggleOtherItem(key) {
        const index = this.otherExpanded.indexOf(key);
        if (index >= 0) this.otherExpanded.splice(index, 1);
        else this.otherExpanded.push(key);
      },
      // 338/339：切换真实画师/任务时的唯一判定——父组按 G353 不改写，子详情按 G352 清空。
      applyOtherSourcesSwitch() {
        this.otherExpanded = otherDetailsAfterSwitch(this.otherExpanded);
      },
    },
  };
}

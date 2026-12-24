// 前向引用登记表。
// v18 单文件中存在"先使用、后定义"的符号（顶层函数/常量，实际调用都发生在初始化之后）。
// 拆成 ESM 模块后，静态 import 会形成反向依赖并把后序模块提前求值，破坏原有的顶层执行顺序，
// 因此这些少量符号改由定义模块在求值末尾登记，使用模块通过 late.* 延迟访问。
export const late = {
  setWalk: null,
  BLD: null,
  pickAt: null,
  updateSettingsUI: null,
  buildV12: null,
  buildV14Density: null,
  QLV: null,
};

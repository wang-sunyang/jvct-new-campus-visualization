// 跨模块共享的可变状态。
// 原 v18 单文件以顶层 let 声明、在多个逻辑层被读写；拆为 ESM 模块后导入绑定只读，
// 因此集中到单一对象，读写统一走属性访问，语义与原实现一致。
export const state = {
  W: window.innerWidth,
  H: window.innerHeight,
  // 原实现：Math.min(devicePixelRatio, SMALL ? 1.7 : 2.0)，其中 SMALL = min(innerWidth, innerHeight) < 560
  DPR: Math.min(window.devicePixelRatio || 1, Math.min(window.innerWidth, window.innerHeight) < 560 ? 1.7 : 2.0),
  // 时间是否跟随系统时钟（时间滑杆一旦拖动即为 false）
  SYS_TIME: true,
};

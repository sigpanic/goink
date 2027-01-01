// 统一动效节奏：新增动画优先复用这里的缓动与时长，不要各自写 cubic-bezier。
// 时长单位是秒，与 motion 的 transition.duration 一致。

export const EASE_OUT: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

export const DURATION = {
  // 微交互：hover 反馈、小元素淡入
  fast: 0.15,
  // 内容入场：卡片、列表项、区块整体出现
  base: 0.3,
  // 大区块或页面级过渡
  slow: 0.45,
} as const;

// motion 基础约定：
// - 入场编排、卸载退出、布局过渡用 motion/react，优先复用本目录的 variants；
// - 光晕、跑马灯、脉冲点等无状态装饰性无限动画继续用 CSS，避免无谓的 React 渲染；
// - 缓动与时长统一从 easings.ts 取，不在此处硬编码。

export * from "./easings";
export * from "./variants";

import type { Variants } from "motion/react";

import { DURATION, EASE_OUT } from "./easings";

// 单个元素入场：淡入 + 轻微上移 + 缩放收敛。
// 嵌套使用时由父级 staggerContainer 控制节奏，自身不要再加 delay。
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: DURATION.base, ease: EASE_OUT },
  },
};

// 列表容器：只负责编排子项入场，不产生自身动画。
// 子项需使用 staggerItem（或自定义带 hidden/show 的 variants）。
export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.045 },
  },
};

// 列表子项入场：位移比 fadeUp 更小，避免密集列表整体晃动。
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE_OUT },
  },
};

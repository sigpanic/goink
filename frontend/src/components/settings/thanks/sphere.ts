// 球面布局与投影的纯函数，不依赖 React/DOM，便于单测。
// 角度单位为弧度，坐标基于单位球。

export interface SpherePoint {
  x: number;
  y: number;
  z: number;
}

export interface SphereProjectionOptions {
  yaw: number;
  pitch: number;
  radius: number;
  spreadX: number;
  fov: number;
}

export interface ProjectedPoint {
  index: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  depth: number;
  zIndex: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// 用 (i + 0.5) 采样，避免任何点正好落在南北极：极点位于绕 Y 轴旋转的轴上，
// 只做水平旋转时永远到不了镜头前，会让个别卡片始终停在背面。
export function buildSpherePoints(
  count: number,
  phaseOffset = 0,
): SpherePoint[] {
  const points: SpherePoint[] = [];
  for (let index = 0; index < count; index += 1) {
    const y = 1 - ((index + 0.5) / count) * 2;
    const ringRadius = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = index * GOLDEN_ANGLE + phaseOffset;
    points.push({
      x: Math.cos(phi) * ringRadius,
      y,
      z: Math.sin(phi) * ringRadius,
    });
  }
  return points;
}

// 先绕 Y 轴（yaw）再绕 X 轴（pitch）旋转，投影到屏幕坐标。
// 深度决定缩放、透明度与层级；卡片本身始终正面朝向相机（billboard），
// 保证名字和日期在任何角度都清晰可读。
export function projectSphere(
  points: SpherePoint[],
  { yaw, pitch, radius, spreadX, fov }: SphereProjectionOptions,
): ProjectedPoint[] {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);

  return points.map((point, index) => {
    const x1 = point.x * cosYaw + point.z * sinYaw;
    const z1 = -point.x * sinYaw + point.z * cosYaw;
    const y2 = point.y * cosPitch - z1 * sinPitch;
    const z2 = point.y * sinPitch + z1 * cosPitch;

    const depth = (z2 + 1) / 2; // 0 背面 → 1 正面
    const perspective = fov / (fov - z2 * 0.6);

    return {
      index,
      x: x1 * radius * perspective * spreadX,
      y: y2 * radius * perspective,
      scale: (0.58 + depth * 0.66) * perspective,
      opacity: 0.22 + depth * 0.78,
      depth,
      zIndex: Math.round(depth * 1000),
    };
  });
}

// 当前离镜头最近的点；空数组返回 -1。
export function nearestIndex(projected: ProjectedPoint[]): number {
  let nearest = -1;
  let maxDepth = -1;
  for (const point of projected) {
    if (point.depth > maxDepth) {
      maxDepth = point.depth;
      nearest = point.index;
    }
  }
  return nearest;
}

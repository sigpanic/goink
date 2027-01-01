import { useEffect, useMemo, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import type { thanks } from "@/lib/wailsjs/go/models";
import SponsorChip from "./SponsorChip";
import { buildSpherePoints, nearestIndex, projectSphere } from "./sphere";

const RADIUS = 205;
const SPREAD_X = 1.14; // 水平方向略微拉宽，填满宽屏舞台
const FOV = 3.4;

const AUTO_YAW_SPEED = 0.0024; // 每帧弧度，约 35s 一圈
const TUMBLE_SPEED = 0.0028; // 俯仰摆动速度，约 37s 一个往返
const TUMBLE_AMPLITUDE = 0.7; // 俯仰摆幅：让高纬度卡片也能转到镜头前
const IDLE_RESUME_MS = 1400;

const SPECK_COUNT = 46;

interface Props {
  sponsors: thanks.Sponsor[];
  newestFresh: boolean;
  onOpen: (sponsor: thanks.Sponsor) => void;
}

// ThanksSphere 用纯 DOM/CSS 实现三维球体：
// - 每帧在 rAF 里计算球面坐标的旋转与投影，直接写样式，不触发 React 重渲染
// - 自动旋转 + 缓慢俯仰摆动；拖拽更新角度，松手后惯性衰减，静置后恢复自动旋转
// - 卡片始终朝向相机（billboard），名字和日期在任何角度都清晰
export default function ThanksSphere({ sponsors, newestFresh, onOpen }: Props) {
  const { t } = useTranslation();
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const speckRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rotationRef = useRef({
    yaw: 0.55,
    pitchBase: -0.12,
    tumble: 0,
    yawVel: 0,
  });
  const pointerRef = useRef({
    dragging: false,
    hovering: false,
    moved: 0,
    lastX: 0,
    lastY: 0,
    lastInteract: 0,
  });

  const chipPoints = useMemo(
    () => buildSpherePoints(sponsors.length),
    [sponsors.length],
  );
  const speckPoints = useMemo(() => buildSpherePoints(SPECK_COUNT, 1.7), []);

  useEffect(() => {
    let frameId = 0;
    let last = performance.now();
    pointerRef.current.lastInteract = last;

    const tick = (now: number) => {
      const dt = Math.min(48, now - last) / 16.67;
      last = now;

      const rotation = rotationRef.current;
      const pointer = pointerRef.current;
      const idle = now - pointer.lastInteract > IDLE_RESUME_MS;
      const autoActive = idle && !pointer.hovering && !pointer.dragging;

      if (!pointer.dragging) {
        rotation.yaw += rotation.yawVel * dt;
        rotation.yawVel *= 0.93;
        if (Math.abs(rotation.yawVel) < 0.00002) rotation.yawVel = 0;
        if (autoActive) rotation.yaw += AUTO_YAW_SPEED * dt;
      }
      if (autoActive) {
        // 只绕 Y 轴转时靠近两极的卡片永远到不了镜头前，叠加俯仰摆动后每张卡都会轮到正面。
        rotation.tumble += TUMBLE_SPEED * dt;
      }

      const pitch =
        rotation.pitchBase + Math.sin(rotation.tumble) * TUMBLE_AMPLITUDE;
      const options = {
        yaw: rotation.yaw,
        pitch,
        radius: RADIUS,
        spreadX: SPREAD_X,
        fov: FOV,
      };

      const projected = projectSphere(chipPoints, options);
      const nearest = nearestIndex(projected);
      for (const point of projected) {
        const element = chipRefs.current[point.index];
        if (!element) continue;
        element.style.transform =
          `translate(-50%, -50%) translate3d(${point.x.toFixed(2)}px, ` +
          `${point.y.toFixed(2)}px, 0) scale(${point.scale.toFixed(3)})`;
        element.style.opacity = point.opacity.toFixed(3);
        element.style.zIndex = String(point.zIndex);
        element.classList.toggle(
          "thanks-chip-front",
          point.index === nearest && point.depth > 0.9,
        );
      }

      const projectedSpecks = projectSphere(speckPoints, options);
      for (const point of projectedSpecks) {
        const element = speckRefs.current[point.index];
        if (!element) continue;
        element.style.transform = `translate3d(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px, 0)`;
        element.style.opacity = (0.1 + point.depth * 0.4).toFixed(3);
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [chipPoints, speckPoints]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    pointer.dragging = true;
    pointer.moved = 0;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    pointer.lastInteract = performance.now();
    rotationRef.current.yawVel = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add("dragging");
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    if (!pointer.dragging) return;
    const dx = event.clientX - pointer.lastX;
    const dy = event.clientY - pointer.lastY;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    pointer.moved += Math.abs(dx) + Math.abs(dy);

    const rotation = rotationRef.current;
    rotation.yaw += dx * 0.0062;
    rotation.pitchBase = Math.max(
      -0.5,
      Math.min(0.5, rotation.pitchBase + dy * 0.004),
    );
    rotation.yawVel = dx * 0.00042;
    pointer.lastInteract = performance.now();
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    if (!pointer.dragging) return;
    pointer.dragging = false;
    pointer.lastInteract = performance.now();
    event.currentTarget.classList.remove("dragging");
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // 指针已被系统释放，忽略。
    }
  };

  // 拖拽超过阈值时不触发点击；处理完立即清零，避免影响键盘触发的 click。
  const handleOpen = (sponsor: thanks.Sponsor) => {
    const moved = pointerRef.current.moved;
    pointerRef.current.moved = 0;
    if (moved > 6) return;
    onOpen(sponsor);
  };

  return (
    <div
      className="thanks-stage"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerEnter={() => {
        pointerRef.current.hovering = true;
      }}
      onPointerLeave={() => {
        pointerRef.current.hovering = false;
      }}
    >
      <span className="thanks-core" aria-hidden="true">
        <Heart className="h-6 w-6" fill="currentColor" />
      </span>
      <div className="thanks-layer">
        {speckPoints.map((_, index) => (
          <span
            key={`speck-${index}`}
            ref={(element) => {
              speckRefs.current[index] = element;
            }}
            className="thanks-speck"
            aria-hidden="true"
          />
        ))}
        {sponsors.map((sponsor, index) => (
          <SponsorChip
            key={`${sponsor.date}-${sponsor.name ?? "anonymous"}-${index}`}
            ref={(element) => {
              chipRefs.current[index] = element;
            }}
            sponsor={sponsor}
            fresh={index === 0 && newestFresh}
            onOpen={() => handleOpen(sponsor)}
          />
        ))}
      </div>
      <div className="thanks-stage-hint">{t("thanks.sphereHint")}</div>
    </div>
  );
}

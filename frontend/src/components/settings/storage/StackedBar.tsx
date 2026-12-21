import type { TooltipProps } from "recharts";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBytes, formatPercent } from "./format";

export interface BarSegment {
  key: string;
  label: string;
  bytes: number;
  color: string;
}

interface StackedBarProps {
  segments: BarSegment[];
  total: number;
  height?: number;
}

interface StorageTooltipProps extends TooltipProps<number, string> {
  segments: BarSegment[];
  total: number;
}

function StorageTooltip({
  active,
  payload,
  segments,
  total,
}: StorageTooltipProps) {
  if (!active || !payload?.length) return null;

  const items = payload
    .map((entry) => {
      const key = String(entry.dataKey ?? "");
      return segments.find((segment) => segment.key === key);
    })
    .filter((segment): segment is BarSegment => Boolean(segment));

  if (items.length === 0) return null;

  return (
    <div className="space-y-0.5 rounded-md border bg-popover px-2.5 py-1.5 text-[11px] text-popover-foreground shadow-md">
      {items.map((segment) => (
        <div key={segment.key} className="flex items-center gap-2">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: segment.color }}
          />
          <span className="font-medium">{segment.label}</span>
          <span className="ml-auto text-muted-foreground">
            {formatBytes(segment.bytes)} · {formatPercent(segment.bytes, total)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function StackedBar({
  segments,
  total,
  height = 20,
}: StackedBarProps) {
  const visible = segments.filter((segment) => segment.bytes > 0);
  if (visible.length === 0 || total <= 0) {
    return (
      <div
        className="w-full rounded-full bg-muted"
        style={{ height }}
        aria-hidden
      />
    );
  }

  const row: Record<string, number | string> = { name: "storage" };
  for (const segment of visible) {
    row[segment.key] = segment.bytes;
  }

  // 圆角画在首尾分段上，而不是靠外层 overflow-hidden 裁切：
  // 外层一旦裁剪，Recharts 的 tooltip 也会被一起裁掉，只剩第一行可见。
  const radius = height / 2;
  const barRadius = (index: number): [number, number, number, number] => {
    if (visible.length === 1) return [radius, radius, radius, radius];
    if (index === 0) return [radius, 0, 0, radius];
    if (index === visible.length - 1) return [0, radius, radius, 0];
    return [0, 0, 0, 0];
  };

  return (
    <div className="w-full rounded-full bg-muted" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[row]}
          layout="vertical"
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          barCategoryGap={0}
        >
          <XAxis type="number" hide domain={[0, Math.max(total, 1)]} />
          <YAxis type="category" dataKey="name" hide />
          <Tooltip
            cursor={false}
            allowEscapeViewBox={{ x: false, y: true }}
            position={{ y: height + 8 }}
            offset={12}
            wrapperStyle={{ zIndex: 50, pointerEvents: "none" }}
            content={<StorageTooltip segments={visible} total={total} />}
          />
          {visible.map((segment, index) => (
            <Bar
              key={segment.key}
              dataKey={segment.key}
              stackId="storage"
              fill={segment.color}
              radius={barRadius(index)}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

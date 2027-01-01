import { describe, expect, it } from "vitest";
import { formatBytes, formatPercent } from "./format";

describe("formatBytes", () => {
  it("formats zero and bytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
  });

  it("formats larger units", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(100 * 1024 * 1024)).toBe("100 MB");
  });
});

describe("formatPercent", () => {
  it("rounds percentages", () => {
    expect(formatPercent(50, 100)).toBe("50%");
    expect(formatPercent(1, 3)).toBe("33%");
  });

  it("returns zero for invalid totals", () => {
    expect(formatPercent(10, 0)).toBe("0%");
  });
});

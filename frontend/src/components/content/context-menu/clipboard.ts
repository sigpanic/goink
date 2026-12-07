import {
  ClipboardGetText,
  ClipboardSetText,
} from "@/lib/wailsjs/runtime/runtime";

// 桌面端优先走 Wails 注入的原生剪贴板，浏览器 dev 环境再退回 Web Clipboard API。
// 编辑器右键菜单的剪切/复制/粘贴不依赖 Monaco 自身的 execCommand 实现，避免
// WebView2/WebKit 在 EditContext 输入路径下不派发 copy/cut 事件时完全失效。

function hasWailsRuntime(): boolean {
  return typeof window !== "undefined" && "runtime" in window;
}

function writeWithExecCommand(text: string): boolean {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

async function writeWithBrowser(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 权限或安全上下文不满足时，继续用 execCommand 兜底。
  }
  return writeWithExecCommand(text);
}

export async function writeClipboardText(text: string): Promise<boolean> {
  if (hasWailsRuntime()) {
    try {
      if (await ClipboardSetText(text)) return true;
    } catch {
      // 原生通道异常时退回浏览器通道。
    }
  }
  return writeWithBrowser(text);
}

export async function readClipboardText(): Promise<string | null> {
  if (hasWailsRuntime()) {
    try {
      return await ClipboardGetText();
    } catch {
      // 原生通道异常时退回浏览器通道。
    }
  }
  try {
    return (await navigator.clipboard?.readText?.()) ?? null;
  } catch {
    // 浏览器 dev 下读取剪贴板可能被拒绝。
    return null;
  }
}

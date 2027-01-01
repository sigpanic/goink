// Monaco 运行时的类型直接取自 monacoRuntime 的导出，
// 保证与 ensureMonaco 实际返回的实例同源（editor.api 与主入口的类型并不等价）。
export type MonacoRuntime = (typeof import("./monacoRuntime"))["monaco"];

let runtimePromise: Promise<MonacoRuntime> | undefined;

export function ensureMonaco(): Promise<MonacoRuntime> {
  runtimePromise ??= import("./monacoRuntime")
    .then((runtime) => runtime.monaco)
    .catch((error: unknown) => {
      runtimePromise = undefined;
      throw error;
    });
  return runtimePromise;
}

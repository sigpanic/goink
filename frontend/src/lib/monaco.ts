// Monaco 运行时的类型直接取自 monacoRuntime 的导出，
// 保证与 ensureMonaco 实际返回的实例同源（editor.api 与主入口的类型并不等价）。
export type MonacoRuntime = (typeof import("./monacoRuntime"))["monaco"];

let runtimePromise: Promise<MonacoRuntime> | undefined;
let loadedRuntime: MonacoRuntime | undefined;

/** 已加载完成的 Monaco 实例；尚未加载时返回 undefined。 */
export function getLoadedMonaco(): MonacoRuntime | undefined {
  return loadedRuntime;
}

export function ensureMonaco(): Promise<MonacoRuntime> {
  runtimePromise ??= import("./monacoRuntime")
    .then((runtime) => {
      loadedRuntime = runtime.monaco;
      return runtime.monaco;
    })
    .catch((error: unknown) => {
      runtimePromise = undefined;
      throw error;
    });
  return runtimePromise;
}

#!/usr/bin/env python3
"""对照 models.dev 审计 Goink 内置模型模板。

用法（在仓库根目录执行）：
    python3 .trae/skills/goink-model-catalog/scripts/audit_models.py

只读：解析 internal/llm/adapter/*/providers.go，拉取 models.dev/api.json，
输出内置模型与 models.dev 官方 provider 分组的差异。不做任何写入。
"""

import json
import re
import sys
import urllib.request
from pathlib import Path

PROVIDER_FILES = {
    "openaichat": "internal/llm/adapter/openaichat/providers.go",
    "openairesponses": "internal/llm/adapter/openairesponses/providers.go",
    "anthropic": "internal/llm/adapter/anthropic/providers.go",
    "gemini": "internal/llm/adapter/gemini/providers.go",
}

# 只映射 models.dev 的官方 provider 分组。OpenCode Zen/Go 不在此列，
# 它们的模型列表应直接抄 https://opencode.ai/zen/v1/models 与 /zen/go/v1/models。
MODELS_DEV = {
    "DeepSeek": "deepseek",
    "Doubao": "volcengine",
    "Qwen": "alibaba-cn",
    "GLM": "zhipuai",
    "MiniMax": "minimax-cn",
    "MiMo": "xiaomi",
    "Kimi": "moonshotai-cn",
    "ChatGPT": "openai",
    "Claude": "anthropic",
    "Gemini": "google",
}


def parse_builtin(repo: Path) -> dict:
    builtin = {}
    for path in PROVIDER_FILES.values():
        src = (repo / path).read_text(encoding="utf-8")
        for m in re.finditer(r'\n\t"([^"]+)": \{\n(.*?)\n\t\},', src, re.S):
            name, body = m.group(1), m.group(2)
            models = []
            for mm in re.finditer(r"\{\n(.*?)\n\t\t\t\},", body, re.S):
                block = mm.group(1)
                mid = re.search(r'ID:\s+"([^"]+)"', block)
                if not mid:
                    continue
                ctx = re.search(r"ContextWindow:\s+([\d_]+)", block)
                out = re.search(r"MaxOutputTokens:\s+([\d_]+)", block)
                vis = re.search(r"SupportsVision:\s+(true|false)", block)
                levels = re.search(r"ReasoningLevels:\s+\[\]string\{([^}]*)\}", block)
                models.append(
                    {
                        "id": mid.group(1),
                        "ctx": int(ctx.group(1).replace("_", "")) if ctx else None,
                        "out": int(out.group(1).replace("_", "")) if out else None,
                        "vision": vis.group(1) == "true" if vis else False,
                        "levels": re.findall(r'"([^"]+)"', levels.group(1)) if levels else [],
                    }
                )
            builtin[name] = models
    return builtin


def fetch_models_dev() -> dict:
    req = urllib.request.Request(
        "https://models.dev/api.json",
        headers={"User-Agent": "goink-model-audit", "Accept": "application/json"},
    )
    return json.loads(urllib.request.urlopen(req, timeout=60).read())


def main() -> int:
    repo = Path.cwd()
    if not (repo / "internal/llm/adapter").is_dir():
        print("请在仓库根目录运行", file=sys.stderr)
        return 1

    builtin = parse_builtin(repo)
    print(f"解析到 {len(builtin)} 个内置 provider")

    try:
        md = fetch_models_dev()
    except Exception as exc:  # 网络失败时仍输出内置清单
        print(f"拉取 models.dev 失败: {exc}", file=sys.stderr)
        md = None

    for name, models in builtin.items():
        if name.startswith("OpenCode"):
            print(f"\n## {name}: {len(models)} 个模型（抄官方 /models，不对比 models.dev）")
            continue
        prov = MODELS_DEV.get(name)
        print(f"\n## {name} -> {prov or '未映射'}: {len(models)} 个模型")
        if md is None or prov is None:
            continue
        upstream = (md.get(prov) or {}).get("models") or {}
        for model in models:
            item = upstream.get(model["id"])
            if not item:
                print(f"  MISSING  {model['id']}（models.dev 无，需回官方页确认是否下架）")
                continue
            limit = item.get("limit") or {}
            ctx, out = limit.get("context"), limit.get("output")
            modalities = (item.get("modalities") or {}).get("input") or []
            vision = "image" in modalities or any(str(x).startswith("image/") for x in modalities)
            flags = []
            if ctx is not None and ctx != model["ctx"]:
                flags.append(f"ctx {model['ctx']} -> {ctx}")
            if out is not None and out != model["out"]:
                flags.append(f"out {model['out']} -> {out}")
            if vision != model["vision"]:
                flags.append(f"vision {model['vision']} -> {vision}")
            if flags:
                print(f"  DIFF     {model['id']}: " + "; ".join(flags))
        known = {m["id"] for m in models}
        extra = [mid for mid in upstream if mid not in known]
        if extra:
            print(f"  UPSTREAM_ONLY ({len(extra)}): " + ", ".join(sorted(extra)))

    print("\n提醒：UPSTREAM_ONLY 只说明 models.dev 有，不代表都应该内置；")
    print("新增前按数据源优先级回官方页核对。OpenCode 请另拉官方 /models。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

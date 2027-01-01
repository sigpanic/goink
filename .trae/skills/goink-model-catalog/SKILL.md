---
name: goink-model-catalog
description: 更新 Goink 内置服务商与模型模板。当用户要求更新内置模型列表、核对模型规格、调整内置 API 域名或来源注释时使用。以 models.dev 官方分组为主数据源，厂商官方文档最终裁决。
---

# Goink 内置模型模板更新

## 适用范围

- 更新 `internal/llm/adapter/*/providers.go` 中的内置 provider 与 `ModelInfo`
- 核对模型 ID、上下文、输出上限、思考档位、视觉能力
- 调整内置 ChatURL / PlatformURL / HelpText
- 清理已下架模型

不适用于：自定义 provider、协议适配器实现、provider hooks。

## 数据源优先级

1. 厂商官方 `/models` 接口，一手且可编程
2. 厂商官方模型文档页，最终裁决
3. models.dev 的官方 provider 分组，巡检主数据源
4. LiteLLM 官方直连前缀，仅做交叉验证

禁止使用的数据：

- models.dev 的 `opencode` / `opencode-go` 分组不能当作 Zen/Go 端点，它们的 `api` 是 `opencode.ai/inference/*`
- 所有中转商分组，例如 openrouter、vercel、302ai
- LiteLLM 的 Azure、Bedrock、Gateway 条目

OpenCode Zen/Go 直接抄官方接口：

```bash
curl -sSL https://opencode.ai/zen/v1/models
curl -sSL https://opencode.ai/zen/go/v1/models
```

models.dev 官方分组白名单：`deepseek`、`volcengine`、`alibaba-cn`、`zhipuai`、`minimax-cn`、`xiaomi`、`moonshotai-cn`、`openai`、`anthropic`、`google`。判断依据是 provider 的 `api`、`doc` 字段指向官方域名，不是 key 名称。

## 字段语义

- `ContextWindow` 是上下文窗口，用于压缩阈值和 usage_ratio
- `MaxOutputTokens` 是请求的 max_tokens 上限，不是上下文
- models.dev 映射：`limit.context → ContextWindow`，`limit.output → MaxOutputTokens`
- 本项目既定口径是输出上限以 models.dev 为准
- models.dev 的 `limit.output` 语义并不统一，Gemini Carbon 用 API 报告的 32768，Kimi/GLM 用最大值；照抄即可，不要自行换算成“更合理”的数

## 获取最新官方信息

WebSearch 和 WebFetch 可能返回旧缓存，曾因此只看到已弃用的 Gemini Argon。优先用 curl 直连并禁用缓存，再自行解析：

```bash
curl -sSL --compressed -H 'Cache-Control: no-cache, no-store' "<url>?cb=$(date +%s)"
```

官方文档站常有 `.md` 纯文本版本，优先抓，例如：

```text
https://platform.qianwenai.com/docs/models/model-list-text-generation.md
https://platform.qianwenai.com/docs/developer-guides/getting-started/regions.md
```

有地区限制的站点，例如 Anthropic，WSL 内直连会被阻断。可以让用户配合，用 Windows 侧已有代理：

```bash
/mnt/c/Windows/System32/curl.exe -sSL --compressed -x http://127.0.0.1:7897 \
  "https://platform.claude.com/docs/en/models/overview" > /tmp/claude.html
```

注意两点：

- Windows curl 不能写 `/mnt/c/...`，会报 curl 23，必须把 stdout 重定向到 Linux 路径
- 如果仍然 307 到 `app-unavailable-in-region`，说明是服务端地区封锁，停止尝试并让用户确认

拿不到官方页时明确标注“未能直连复核”，不要把第三方数据说成官方确认。

## 更新流程

1. 解析当前内置列表：运行 `scripts/audit_models.py`，或在临时目录写一次性 Go/Python 解析
2. 拉取 `https://models.dev/api.json`，按白名单 provider 分组对比
3. 输出三类 diff：内置有上游无、上游有内置无、规格不一致
4. 每条 diff 回官方页核对，官方没有的不要加，官方仍有的不要删
5. 分两批改：
   - 第一批只新增和修正规格，不删旧模型，零破坏
   - 第二批删除下架模型，老用户选择会失效
6. 更新每个 provider 注释里的来源 URL 与核对日期，保留原有注释
7. 验证：`gofmt -l`、`go build ./internal/llm/...`、`go test ./internal/llm/...`
8. 停下等用户 review，不要自动提交

## 删除模型的影响

`session.model_selection` 和默认模型存的是 model ID。删除后前端 `useChatModelSelection` 匹配不到，会显示“请先选择模型”并阻止发送，不会自动兜底到其他模型，这是 e7e1642c 的有意设计。删除前确认模型确实下架，删除后告知用户需要重选。

## 常见坑

- 平台混淆：Goink 的 Qwen 面向千问 AI 平台 `platform.qianwenai.com`，不是阿里云百炼。两平台规格不同，例如 qwen3.7-flash 在千问是 131072，在百炼是 64k
- 域名迁移：Qwen 已从 `dashscope.aliyuncs.com` 迁到 `{region}.maas.qianwenaiapi.com`；MiniMax 官方用 `api.minimax.cn`，不是 `api.minimaxi.com`
- models.dev 也会滞后：它保留已弃用的 Argon；Carbon 的输出与官方页口径不同
- 模型 ID 的大小写与后缀：MiniMax 官方是 `MiniMax-M4`，OpenCode 网关是 `minimax-m4`；火山方舟 ID 带日期后缀
- 跨协议模型不要加进 chat 内置：Zen 的 gpt 走 responses、claude 走 messages、gemini 走 `models/{id}`
- 插入新模型时注意测试对 `Models[0]` 的假设，Anthropic discover 测试断言首项是 opus-5-5；必要时把新旗舰放在第二位
- 已删除模型的测试引用要同步替换，例如 gemini request 测试曾引用 argon

## 验证清单

- [ ] `gofmt -l` 无输出
- [ ] `go test ./internal/llm/...` 全部通过
- [ ] 新增模型的 ID、上下文、输出、视觉、思考档位都有来源
- [ ] 删除模型有依据，上游 `/models` 与官方页均无
- [ ] 来源注释 URL 与核对日期已更新
- [ ] 未提交，等用户 review

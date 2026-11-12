# L01 练习到真实 HTTP 的桥接

本示例运行 Express，实际调用 `learning/starters/L01/exercise.cjs` 的 `execute(input, context)`。原始 TODO 未完成时返回 501；不会换成参考答案。先完成练习并通过 `pnpm learn L01 --check`，再验证业务的 200、400 和 502。`pnpm learn` 是隔离 CLI 检查，不是 HTTP 请求；练习返回的 `{status, body}` 只是对象，路由用 `res.status(result.status).json(result.body)` 将其写成真实 HTTP 状态和 JSON。

`context.model.generate(messages)` 是现有练习约定；桥接也接受 `generate({messages})`。桥接只接受一条 system 加一条 user，并把 user 内容传给现有 `server/services/ai.js` 的 `callLLM(question)`。该服务重新构造自己的 system 和 user 消息，**不会透传练习的 system 内容**，也不支持多轮消息；需要保留自定义 system 时须另设计模型服务。它会读取模型配置并通过 SDK 检查回答。桥接与 `server/app.js`、`server/routes/chat.js` 是两个独立应用，后者是已有参考实现，不会执行学生的 exercise；不要同时占用同一端口。

## 本地运行

两个 PowerShell 终端都进入 `ai-shop`，先安装项目依赖。终端 A：

```powershell
pnpm learn:mock
```

终端 B：

```powershell
$env:DEEPSEEK_API_KEY='LOCAL_DEMO_ONLY'
$env:DEEPSEEK_BASE_URL='http://127.0.0.1:3101'
$env:DEEPSEEK_MODEL='local-fixture-model'
$env:LLM_TIMEOUT_MS='1000'
$env:PORT='3002'
node learning/bridges/L01/app.cjs
```

默认端口为 3002；`PORT` 可覆盖，监听本机地址。上述 key 是本地假值，不调用真实模型，也不修改 `.env`。端口被占用、配置缺失或无效时启动失败：检查端口、依赖与环境变量名称，不要贴出密钥。两个终端分别 Ctrl+C 停止。

## Postman

统一请求 `POST http://127.0.0.1:3002/api/chat`，Header `Content-Type: application/json`，Body 选 raw JSON。

| 场景 | 请求 body | 预期 |
| --- | --- | --- |
| 尚未完成 TODO | `{"question":"什么是HTTP"}` | HTTP 501，`{"code":1,"msg":"L01 练习尚未实现，请先完成 exercise.cjs 的 TODO"}` |
| 完成后正常 | `{"question":"什么是HTTP"}` | HTTP 200、`code:0`、`data.answer` 为本地固定回答 |
| 完成后空白 | `{"question":"  "}` | HTTP 400、`code:1`，不调用模型 |
| 完成后上游失败 | `{"question":"模拟：失败"}` | HTTP 502、`code:1`，不返回上游错误正文 |

后三项依赖学生正确完成练习；仍有 TODO 时应先看到 501，而不是上述结果。可用 `模拟：超时` 或 `模拟：空回答` 检查完成后的 502。HTTP 200 不证明回答事实正确，本地固定回答不证明真实模型已验证。

从 `ai-shop` 运行 `node --test test/l01-bridge.test.cjs`：测试通过注入已实现函数验证 HTTP 适配和本地假上游 → 现有 `callLLM` → 桥接 → JSON；这不代表学生完成练习或真实模型验证。测试以隔离的模块替身验证默认加载路径，并单独验证 TODO 返回 501；不以学生作业的当前实现状态作为测试门禁。

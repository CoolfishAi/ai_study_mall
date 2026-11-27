# ai-shop 工程导航

这里可以运行 L01 单轮聊天接口，也可以编写 L01–L30 的个人练习。第一次来，先发出一条请求，沿源码找到回答是在哪里生成的，再打开同一课的练习文件。[返回课程首页](../README.md)

## 跑通第一条请求

使用 Node.js 24.22.2 和 pnpm 10.33.0。从本目录打开 PowerShell，安装锁文件对应的依赖并启动本地演示。演示使用固定回答，无需模型密钥。

```powershell
pnpm install --frozen-lockfile
pnpm dev:demo
```

等终端打印请求示例后，在第二个 PowerShell 窗口执行下列命令。成功时能看到 `code` 为 `0`，`data.answer` 是一段解释 HTTP 的固定文本。

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3000/api/chat -ContentType 'application/json; charset=utf-8' -Body '{"question":"什么是HTTP"}' | ConvertTo-Json
```

把问题改为两个空格再试一次，应收到 HTTP 400。回到启动窗口按 `Ctrl+C` 停止演示。要更换默认端口，可查[演示参数](learning/DEMO.md)。要换用自己的模型账号，可按[环境配置](learning/ENVIRONMENT.md)准备本地 `.env` 后执行 `pnpm dev`。

## 沿一条请求读源码

| 顺序 | 打开文件 | 跟踪刚才的请求 |
| --- | --- | --- |
| 1 | [应用入口](server/app.js) | 找到 `express.json` 和挂载在 `/api` 的路由。前者把 JSON 请求体读进 `req.body`。 |
| 2 | [聊天路由](server/routes/chat.js) | 找到 `post('/chat')`。空白问题在调用模型前就返回 400。有效问题先去掉首尾空白，再传给 `callLLM`。 |
| 3 | [模型服务](server/services/ai.js) | 看问题如何放入 `user` 消息，与 `system` 消息一起经 SDK 发出，以及服务如何从结果中取出回答。 |
| 4 | [本地模型替身](learning/mock-server.cjs) | 演示时，SDK 的请求到达默认 3101 端口的 `/chat/completions`。沿 `choices[0].message.content` 回到模型服务，再回到路由的 `data.answer`。 |

想追一次失败，可以把问题改成“模拟：空回答”。替身会返回一个内容为空的消息，模型服务校验失败，聊天路由向调用方返回 HTTP 502。在本目录运行 `node --test test/chat.test.js`，可对照[接口回归用例](test/chat.test.js)检查输入校验和上游异常。

## 把同一条请求写进自己的练习

1. 执行 `pnpm learn L01`，打开[用例](learning/starters/L01/cases.json)。先看第 2 个场景“纯空白”，记下预期的 HTTP 状态和模型调用次数。
2. 在[练习文件](learning/starters/L01/exercise.cjs)补上输入校验，执行 `pnpm learn:step L01 2`。将输出与刚才的预测对照。数字 `2` 对应场景序号。
3. 完成其余分支后执行 `pnpm learn L01 --check`。退出码 `2` 表示遇到待填 TODO，`1` 表示失败，`0` 表示核心用例通过。
4. 要用 HTTP 调用自己写的函数，按 [L01 HTTP 桥接](learning/bridges/L01/README.md)启动，默认端口为 3002。上面的 3000 端口演示始终运行 `server/` 的参考实现。

## 找到后续工作的位置

| 你要做什么 | 对应位置与检查方式 |
| --- | --- |
| 选下一节，确认前置与动手步骤 | 从[42 个单元目录](../电商AI工作台学习计划/逐课学习/README-学习顺序.md)进入本节讲义与练习。固定用例在 [starters](learning/starters) 的原课号目录运行；页面、数据库或部署等工程任务按单元说明验证。 |
| 核对固定商品、模型回答与数据库练习 | [fixtures](learning/fixtures) 放课程样本，[context.cjs](learning/context.cjs) 提供每个用例独立的内存服务，[schema](learning/schema) 放 SQLite 脚本。[练习包说明](learning/README.md)列出了每种接口能验证的行为。 |
| 修改代码或练习材料后做回归 | 在本目录运行 `pnpm test` 检查代码行为，运行 `pnpm learn:verify` 核对课程素材。本人练习使用上一节的 `--check` 单独检查。 |
| 修改教材、排查文档检查失败 | [scripts](scripts) 包含演示启动和文档工具。修改逐课正文后执行 `pnpm docs:build` 重新生成总讲义，再执行 `pnpm docs:check` 检查链接、案例和图源。[文档维护说明](../电商AI工作台学习计划/文档维护说明.md) |

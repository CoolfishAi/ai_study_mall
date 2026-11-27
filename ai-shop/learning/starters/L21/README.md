# L21 Vite+Vue3重构前端单页应用 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L21
pnpm learn L21 --check
```

第一个命令展示目标、输入和预期。第二个命令运行本人填写的核心函数，TODO 尚未填写时退出码为 2。核心代码写在本目录的 [exercise.cjs](./exercise.cjs)，工程部分按各单元说明接入自己的应用。

## 分单元实操

<a id="practice-l21-1"></a>
### L21.1 把接口结果映射为页面状态

1. 准备 L02 的等待、成功和失败状态。先读 [cases.json](./cases.json) 的三份输入，遮住预期，分别预测 `phase`、`can_retry` 和是否有回答。
2. 在 [exercise.cjs](./exercise.cjs) 把 `http_status`、`payload.code` 映射到页面状态。运行 `pnpm learn:step L21 3`，优先验证 HTTP 200 但业务码为 1 的输入。
3. 运行 `pnpm learn L21 --check` 对照三项。成功时 `phase=done`、`answer=回答`、`can_retry=false`，两种失败均为 `phase=error`、`can_retry=true`。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L21-Vite+Vue3重构前端单页应用.md#unit-l21-1)

<a id="practice-l21-2"></a>
### L21.2 把聊天页迁入 Vue

1. 先让 L02 的旧聊天页和 L01 对话接口可运行，带上 L21.1 的结果映射。对同一个问题记录旧页面的请求体、等待按钮和最终消息。
2. 在课程约定的 `ai-shop/client/` 中创建或沿用 Vue 工程，迁移聊天页。依赖安装后从客户端目录运行 `pnpm dev`，将开发代理连到本地后端，发送同一条问题。
3. 在浏览器网络面板核对 `POST /api/chat` 和 `question`。打开网络限速观察等待，按[演示说明](../../DEMO.md)模拟一次上游错误，再恢复正常重发。核对失败后可以再次发送、成功后显示回答。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L21-Vite+Vue3重构前端单页应用.md#unit-l21-2)

<a id="practice-l21-3"></a>
### L21.3 迁移商品页并验证路由刷新

1. 准备 L21.2 的客户端与 L14 中已保存的练习商品。记录商品 ID、标题、价格和库存，将列表、编辑视图与 Router 连接到原商品接口。
2. 选择这条练习商品修改标题，保存后按原 ID 查询并刷新页面。核对新标题、原价格和库存；从聊天页点进商品页，再用新标签直接打开同一路径。
3. 运行客户端已配置的构建脚本（标准 Vue 工程在 `ai-shop/client/` 运行 `pnpm build`）。在实际提供构建产物及 API 代理的服务上重做直达和刷新，核对页面和数据均恢复。若当前只有开发服务，记录本地结果，部署后再验生产入口。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L21-Vite+Vue3重构前端单页应用.md#unit-l21-3)

## 本次只练什么

提取迁移后页面需要的请求结果适配逻辑；通过后仍须实际迁移Vue页面。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`无模型服务；输入是HTTP状态与业务响应`。

## 待填写位置

1. 同时检查http_status与payload.code
2. 将结果映射为页面phase、answer或错误
3. 不把HTTP失败映射成成功；保留重试入口

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 成功响应 | `{"http_status":200,"payload":{"code":0,"data":{"answer":"回答"}}}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 上游错误 | `{"http_status":502,"payload":{"code":1,"msg":"服务异常"}}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 200业务失败 | `{"http_status":200,"payload":{"code":1,"msg":"未完成"}}` | HTTP/练习状态 `200`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

Vue对话页继续使用/api/chat，商品页继续使用相同DTO；不创建第二种商品格式。

## 费曼纠错实验

- 错误说法：换成Vue后，原来的接口与错误契约都可以重写。
- 修正方向：迁移首先保持输入输出和状态行为一致，再逐步调整组织方式。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L21-Vite+Vue3重构前端单页应用.md)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

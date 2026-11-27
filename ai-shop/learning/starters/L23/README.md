# L23 云服务器部署上线 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L23
pnpm learn L23 --check
```

第一个命令展示目标、输入和预期。第二个命令检查本地核心作业，遇到尚未填写的 TODO 时返回退出码 2。核心作业只需修改本目录的 `exercise.cjs`。工程段按各单元练习接入相应组件，并记录实测结果。

## 分单元练习

<a id="practice-l23-1"></a>

### L23.1 画出页面与接口的请求路径

1. 从 L21 的前端构建约定、L24 的配置和 L25 的限流约定出发。打开本目录的 `cases.json`，用端口 3000、前缀 `/api` 画两条路径。在图上写出 `client/dist`、代理、`server/app.js` 各自的职责。
2. 在 `exercise.cjs` 完成参数校验。从 `ai-shop/` 运行 `pnpm learn:step L23 2`，检查把端口换为 0 后，函数在构造代理目标前返回 400。保存带两个响应类型的路径图。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L23-云服务器部署上线.md#unit-l23-1)

<a id="practice-l23-2"></a>

### L23.2 在本机验证页面与接口

1. 使用上一节的图，在 `exercise.cjs` 处理场景 1。从 `ai-shop/` 运行 `pnpm learn:step L23 1`，检查 `static_path` 为 `client/dist`、`api_target` 指向本机 3000 端口、`public_ready` 为 `false`。
2. 在 `ai-shop/` 运行 `pnpm dev:demo`，在另一个 PowerShell 窗口执行下面的请求。默认端口下应收到 `code=0` 的固定回答，响应来自后端直连。保持演示运行，继续检查代理路径。

   ```powershell
   Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3000/api/chat -ContentType 'application/json; charset=utf-8' -Body '{"question":"什么是HTTP"}'
   ```

3. 用本地代理提供 L21 的构建产物，把 `/api/` 请求转发到演示后端。在代理入口刷新一个前端深链接。将上例的主机和端口改为代理地址，以相同的 POST 方法和请求体再发一次。记录页面 HTML、接口 JSON 和各自的状态，完成后在演示窗口按 `Ctrl+C`。若缺少构建产物或代理，只记录已验证的直连结果和待补的环节。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L23-云服务器部署上线.md#unit-l23-2)

<a id="practice-l23-3"></a>

### L23.3 核对上线条件与恢复证据

1. 拿上节的本地记录，在本课 `exercise.cjs` 完成公网条件校验。场景 3 请求公网访问，但 HTTPS、访问控制和限流均未就绪。从 `ai-shop/` 执行 `pnpm learn:step L23 3`，预期 422，再运行 `pnpm learn L23 --check` 检查三个场景。
2. 把本地演练和真实部署分别列出。对深链接刷新、API、断开终端后仍能请求、服务重启及版本回滚，各写下预期响应或版本和取证位置。已有获授权测试环境及恢复条件时填入实测证据，缺少的条目写明条件和待验动作。本机计划通过时只记录本机范围。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L23-云服务器部署上线.md#unit-l23-3)

## 本次只练什么

检查静态产物和接口代理的部署计划，不能以此宣称已部署。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`无网络部署；input为待核对的部署条件`。

## 待填写位置

1. 验证端口与/api前缀
2. 构造静态路径与API目标地址，解释SPA刷新兜底
3. 公网请求缺少HTTPS、访问控制或限流条件时拒绝

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 本地演练计划 | `{"port":3000,"api_prefix":"/api","public_requested":false}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 非法端口 | `{"port":0,"api_prefix":"/api"}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 不满足公网条件 | `{"port":3000,"api_prefix":"/api","public_requested":true,"https":false,"access_control":false,"rate_limit":false}` | HTTP/练习状态 `422`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

部署的是同一工作台，不另写示例站；实际服务器进程、代理与恢复需人工实测。

## 费曼纠错实验

- 错误说法：开发时Vite代理能用，生产就自动也能用。
- 修正方向：开发代理和生产代理分别配置，静态构建不会自动启动后端。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L23-云服务器部署上线.md)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

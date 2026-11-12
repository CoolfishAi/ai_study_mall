# L21 Vite+Vue3重构前端单页应用 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L21
pnpm learn L21 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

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

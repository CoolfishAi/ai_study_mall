# L28 异步任务队列处理 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L28
pnpm learn L28 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

实现有上限的重试与同一job_id结果去重；Redis另做工程验收。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`services.work()、services.saveJobResult(id,result)、jobs、calls.work/write`。

## 待填写位置

1. 验证attempts并执行services.work
2. 临时故障最多尝试指定次数，永久失败返回failed状态
3. 相同job_id成功结果只调用saveJobResult一次

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 一次失败后成功 | `{"job_id":"job-1","attempts":3}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 永久失败 | `{"job_id":"job-2","attempts":3}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 重复执行同一任务 | `{"job_id":"job-3","attempts":3,"repeat":2}` | HTTP/练习状态 `200`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

复用L15的商品输入和逐项结果；L30验证重试或恢复不会重复生成商品。

## 费曼纠错实验

- 错误说法：attempts为3表示首次加3次重试。
- 修正方向：它表示总共最多3次尝试；有限重试仍需要幂等与持久化恢复策略。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L28-异步任务队列处理.md)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

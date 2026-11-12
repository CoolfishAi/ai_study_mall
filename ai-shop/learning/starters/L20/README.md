# L20 电商多工具智能Agent · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L20
pnpm learn L20 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

完成真实读取练习store的只读Agent循环，而非返回固定库存。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.complete(messages)、queryStock(id)、store、calls`。

## 待填写位置

1. 调用model.complete；追加assistant工具请求
2. 校验check_stock及product_id，用queryStock执行并用tool_call_id回传
3. 最终返回product_id/stock/source；非法工具422，预算耗尽422

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 数据库库存3 | `{"question":"查询耳机库存","product_id":"demo-headphones-001"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 库存变为7后再问 | `{"question":"查询耳机库存","product_id":"demo-headphones-001"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 未知工具拒绝 | `{"question":"查询","product_id":"demo-headphones-001"}` | HTTP/练习状态 `422`；完整期望见cases.json |
| 连续循环达上限 | `{"question":"查询","product_id":"demo-headphones-001"}` | HTTP/练习状态 `422`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

必做L20整合关口：读取L14同一商品，将库存改成7再问一次；仍答3不算通过。

## 费曼纠错实验

- 错误说法：工具名由模型选中，执行器就应该照做。
- 修正方向：工具须经白名单、参数、权限与预算验证；执行与副作用由代码控制。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L20-电商多工具智能Agent.md)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

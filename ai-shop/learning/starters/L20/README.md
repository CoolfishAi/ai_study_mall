# L20 电商多工具智能Agent · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L20
pnpm learn L20 --check
```

第一个命令展示目标、输入和预期。第二个命令运行本人填写的核心函数，TODO 尚未填写时退出码为 2。核心代码写在本目录的 [exercise.cjs](./exercise.cjs)，工程部分按各单元说明接入自己的应用。

## 分单元实操

<a id="practice-l20-1"></a>
### L20.1 校验模型提出的工具请求

1. 先能读懂 L03 的事实查询和 JSON 参数。运行 `pnpm learn L20`，打开 [cases.json](./cases.json) 对照第 3、4 项的 `options`，写下哪份请求会在工具名检查处结束，哪份会在参数解析时结束。
2. 在 [exercise.cjs](./exercise.cjs) 实现这两条拒绝路径。用 `model.complete(messages)` 取得实际工具请求，校验工具名、参数及 `product_id`，通过后才交给查询函数。
3. 分别运行 `pnpm learn:step L20 3` 和 `pnpm learn:step L20 4`。两项都返回 422、`model=1`、`tool=0`，能说明库存为何一次也没有被读取。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L20-电商多工具智能Agent.md#unit-l20-1)

<a id="practice-l20-2"></a>
### L20.2 读库存并回传工具结果

1. 沿用 L20.1 的工具校验。把“查询耳机库存”和 `demo-headphones-001` 交给核心函数，按场景 1 走完整条链。写下 assistant 工具请求和 tool 回执的编号。
2. 执行只读查询，把库存结果和原 `tool_call_id` 一起送入后续对话，利用第二次模型调用完成回答。改用场景 2 的库存样本，再预测这次的数量与来源。
3. 运行 `pnpm learn:step L20 1` 和 `pnpm learn:step L20 2`。第一份库存为 3，第二份为 7。两次都核对 `source=product-store`、`model=2`、`tool=1`。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L20-电商多工具智能Agent.md#unit-l20-2)

<a id="practice-l20-3"></a>
### L20.3 给工具循环设限并串联商品主线

1. 带上 L20.2 的消息循环。在 [cases.json](./cases.json) 查看 `repeat_tools=true`，先标出允许的最后一轮，再填写预算耗尽的返回路径。
2. 运行 `pnpm learn:step L20 5`，预期为 422、`model=5`、`tool=5`。运行 `pnpm learn:checkpoint L20 --show` 查看前置作业，准备好后运行 `pnpm learn:checkpoint L20`。
3. 按[整合验收](../../../../电商AI工作台学习计划/06-阶段整合验收.md)在自己的应用中，把同一 L14 商品库存从 3 改到 7 并重问。保留两次答复，并检查 L11 实际生成输入里有 L19 返回的段落和来源 ID。

[返回本单元讲义](../../../../电商AI工作台学习计划/逐课学习/L20-电商多工具智能Agent.md#unit-l20-3)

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
| 工具参数不是合法JSON | `{"question":"查询耳机库存","product_id":"demo-headphones-001"}` | 练习状态 `422`，模型调用一次，工具零次。 |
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

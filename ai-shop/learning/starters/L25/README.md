# L25 接口限流与防刷 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L25
pnpm learn L25 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

按固定时间窗口模拟限流，超额请求不调用模型。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.generate(messages)、calls.model`。

## 待填写位置

1. 验证limit和时间戳数组
2. 按window_ms重置计数，超过阈值拒绝
3. 返回allowed/rejected/model_calls，并核对实际调用次数

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 十二次请求 | `{"timestamps_ms":[0,0,0,0,0,0,0,0,0,0,0,0],"limit":10,"window_ms":60000}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 窗口恢复 | `{"timestamps_ms":[0,10,61000],"limit":2,"window_ms":60000}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 非法阈值 | `{"timestamps_ms":[0],"limit":0,"window_ms":60000}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

限流挂在同一个/api入口前；页面按钮节流仅改善交互，不能承担后端保护。

## 费曼纠错实验

- 错误说法：按钮禁用就能阻止别人刷接口。
- 修正方向：脚本能绕过页面；服务端限流、访问控制与费用总额保护分别需要实现。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L25-接口限流与防刷.md#unit-l25)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

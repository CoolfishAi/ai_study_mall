# L01 单文件AI对话接口 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L01
pnpm learn L01 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

实现问题校验、模型调用和统一响应的核心函数。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.generate(messages)、calls、observe(fields)`。

## 待填写位置

1. 读取question并拒绝空白、非字符串和超长输入
2. 调用context.model.generate并检查有效文本
3. 返回200或400/502，不把原始错误泄漏给调用者

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 正常问题 | `{"question":"什么是HTTP"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 纯空白 | `{"question":"  "}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 上游失败 | `{"question":"什么是HTTP"}` | HTTP/练习状态 `502`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

问题里使用演示商品，仍保留system与user两种消息；不要把SDK或模型固定回答误当商品事实。

## 费曼纠错实验

- 错误说法：HTTP 200意味着AI说的事实正确。
- 修正方向：200表示本次接口成功；事实、字段和业务状态需要另外验证。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L01-单文件AI对话接口.md#unit-l01)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

# L15 批量商品图解析生成 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L15
pnpm learn L15 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

实现并发2的任务池，保留逐项成功失败与输入顺序。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`services.processItem(item)、calls.max_active`。

## 待填写位置

1. 校验items数量和limit
2. 用有限工作位调用services.processItem，逐项catch
3. 返回与输入对应的results，失败不阻断后项

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 部分失败仍继续 | `{"items":[{"id":"a"},{"id":"b","fail":true},{"id":"c"}],"limit":2}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 非法并发 | `{"items":[{"id":"a"}],"limit":0}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 超出5项 | `{"items":[{"id":"0"},{"id":"1"},{"id":"2"},{"id":"3"},{"id":"4"},{"id":"5"}],"limit":2}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

将每项改为商品ID；L28继续使用同样的输入与结果结构，不重写业务生成器。

## 费曼纠错实验

- 错误说法：进度100%说明每项都成功。
- 修正方向：全部结束可能包含失败项，必须分别显示并允许补做。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L15-批量商品图解析生成.md#unit-l15)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

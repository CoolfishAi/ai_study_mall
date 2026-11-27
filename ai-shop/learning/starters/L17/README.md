# L17 库存预警与定时提醒 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L17
pnpm learn L17 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

重复扫描同一商品，只在一轮低库存中形成一次预警。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`store.get(id)、store.update(id,patch)`。

## 待填写位置

1. 从store读取库存与alerted，校验阈值
2. 低库存且未预警时记录一次并更新状态
3. 补货时重置；返回本次扫描序列的alerts_added

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 连续低库存扫描 | `{"product_id":"demo-headphones-001","threshold":5,"scans":3}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 库存充足 | `{"product_id":"demo-headphones-001","threshold":5,"scans":2}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 未知商品 | `{"product_id":"missing","threshold":5,"scans":1}` | HTTP/练习状态 `404`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

必须读取L14保存的商品；L17先应用stock迁移，不能使用另一份硬编码库存。

## 费曼纠错实验

- 错误说法：一个alerted布尔值可以保证所有进程恰好通知一次。
- 修正方向：它只演示状态转换；并发、多实例和失败恢复还需约束与协调。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L17-库存预警与定时提醒.md#unit-l17)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

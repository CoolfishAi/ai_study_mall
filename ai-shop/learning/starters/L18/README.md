# L18 电商客服自动回复生成 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L18
pnpm learn L18 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

依据已知商品资料生成客服草稿，缺订单信息时转人工。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`store.get(id)、model.generate(messages)`。

## 待填写位置

1. 按intent选择受支持路径
2. 订单资料缺失时直接请求补充或转人工
3. 商品咨询调用模型并保留product_id，不虚构物流

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 配件咨询 | `{"product_id":"demo-headphones-001","intent":"product","question":"包含什么配件"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 无订单物流 | `{"product_id":"demo-headphones-001","intent":"logistics","question":"到哪了"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 未知意图 | `{"product_id":"demo-headphones-001","intent":"unknown"}` | HTTP/练习状态 `200`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

从同一商品读取配件、瑕疵与状态，客服文本不能来自脱离数据库的另一份样例。

## 费曼纠错实验

- 错误说法：礼貌自然的回复就代表客服答对了。
- 修正方向：回复必须能核对事实；没有订单数据不能承诺已发货或已退款。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L18-电商客服自动回复生成.md#unit-l18)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

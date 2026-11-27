# L03 天气查询AI工具 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L03
pnpm learn L03 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

将天气编排能力迁移为商品事实查询；先查可信数据，再生成表达。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`services.facts(id)、model.generate(messages)`。

## 待填写位置

1. 校验product_id后调用services.facts
2. 不存在商品时返回404且不调用模型
3. 把事实交给模型表达，并保留独立的stock事实字段

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 同一商品事实 | `{"product_id":"demo-headphones-001"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 商品不存在 | `{"product_id":"missing"}` | HTTP/练习状态 `404`；完整期望见cases.json |
| 无商品ID | `{}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

原天气案例继续用于理解；本starter为必做迁移题，查询统一商品而不是复制天气路由。

## 费曼纠错实验

- 错误说法：让AI查一查就等于有了实时事实。
- 修正方向：必须明确事实数据源；模型只组织给定资料，结果还需检查。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L03-天气查询AI工具.md#unit-l03)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

# L14 简易电商商品后台 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L14
pnpm learn L14 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

在统一store契约上实现商品新增、读取与更新的核心逻辑。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`store.save(product)、store.get(id)、store.update(id,patch)`。

## 待填写位置

1. 按action验证商品与price_cents等字段
2. 通过context.store执行保存/读取/更新
3. 使用实际保存后的ID返回product；不存在返回404

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 创建草稿 | `{"action":"create","product":{"schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","tags":["耳机` | HTTP/练习状态 `200`；完整期望见cases.json |
| 更新售价 | `{"action":"update","id":"demo-headphones-001","patch":{"price_cents":13900}}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 记录不存在 | `{"action":"get","id":"missing"}` | HTTP/练习状态 `404`；完整期望见cases.json |
| 错误金额单位 | `{"action":"update","id":"demo-headphones-001","patch":{"price_cents":129.5}}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

必做L14整合关口：接L09、L11、L12、L13，再在实际应用验证刷新和重启后可读。

## 费曼纠错实验

- 错误说法：页面提示保存成功就说明数据库已经写入。
- 修正方向：成功必须来自实际写入结果；还要复查读取、刷新与重启。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L14-简易电商商品后台.md#unit-l14)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

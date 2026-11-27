# L16 智能定价建议系统 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L16
pnpm learn L16 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

校验价格建议区间，未经采纳不得覆盖商品售价。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.generate(messages)、store.get(id)`。

## 待填写位置

1. 要求参考来源和合法参考价格
2. 调用模型并校验low_cents/high_cents均为整数且有序
3. 返回建议，保持store原商品价格不变

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 合法建议 | `{"product":{"id":"demo-headphones-001","schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","t` | HTTP/练习状态 `200`；完整期望见cases.json |
| 没有参考来源 | `{"product":{"id":"demo-headphones-001","schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","t` | HTTP/练习状态 `422`；完整期望见cases.json |
| 倒置区间 | `{"product":{"id":"demo-headphones-001","schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","t` | HTTP/练习状态 `422`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

L14售价仍为12900分；本课建议与售价分开，确认采纳才执行另一个更新动作。

## 费曼纠错实验

- 错误说法：模型给的建议价可以自动覆盖商品价格。
- 修正方向：建议、采纳和持久化是不同动作；需要明确确认及数据校验。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L16-智能定价建议系统.md#unit-l16)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

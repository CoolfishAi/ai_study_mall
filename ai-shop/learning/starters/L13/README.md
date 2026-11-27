# L13 商品长详情文案生成 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L13
pnpm learn L13 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

生成四个详情模块，保留产品ID和缺失售后信息的边界。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.generate(messages)`。

## 待填写位置

1. 确认输入事实
2. 调用model.generate并检查四模块齐全
3. 返回modules，未知售后不编造

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 四模块详情 | `{"product":{"id":"demo-headphones-001","schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","t` | HTTP/练习状态 `200`；完整期望见cases.json |
| 未确认事实 | `{"product":{"id":"demo-headphones-001","schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","t` | HTTP/练习状态 `422`；完整期望见cases.json |
| 缺模块 | `{"product":{"id":"demo-headphones-001","schema_version":2,"title":"演示蓝牙耳机 H1","brand":"演示品牌","model":"H1","condition":"used","flaws":["左侧外壳轻微划痕"],"accessories":["充电盒","充电线"],"description":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","t` | HTTP/练习状态 `422`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

四模块随后组成L14的description，同时保留编辑前的事实。

## 费曼纠错实验

- 错误说法：marked转出的HTML天然安全。
- 修正方向：Markdown转换不等于净化，不可信HTML需安全处理。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L13-商品长详情文案生成.md#unit-l13)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

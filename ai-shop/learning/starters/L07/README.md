# L07 本地JSON笔记存储 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L07
pnpm learn L07 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

保存与商品关联的笔记草稿；本地核心练习使用隔离数组，工程版再接JSON读改写队列。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`notes（隔离练习数组）、now()`。

## 待填写位置

1. 验证content及product_id
2. 把记录加入context.notes并保留关联ID
3. 返回保存结果；空内容不写入

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 商品资料草稿 | `{"product_id":"demo-headphones-001","content":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 另一段资料 | `{"product_id":"demo-headphones-001","content":"用户确认含充电盒"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 空草稿 | `{"product_id":"demo-headphones-001","content":" "}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

原笔记结构新增product_id；商品创建前这是资料草稿，不提前谎称已写入products表。

## 费曼纠错实验

- 错误说法：只把writeFile排队就不会丢记录。
- 修正方向：完整读、改、写都须排队；多进程还需数据库或跨进程协调。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L07-本地JSON笔记存储.md#unit-l07)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

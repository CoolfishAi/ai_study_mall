# L08 智能标签分类系统 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L08
pnpm learn L08 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

清洗标签并筛选与同一商品关联的记录。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`无外部服务；读取input.raw或input.notes`。

## 待填写位置

1. 按action区分parse和filter
2. parse处理中英文逗号、编号、去重与最多3项
3. filter按标签返回ID，未知action返回400

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 清洗标签 | `{"action":"parse","raw":"1. 耳机，蓝牙,耳机,二手,数码"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 标签筛选 | `{"action":"filter","notes":[{"id":"a","tags":["耳机"]},{"id":"b","tags":["书籍"]}],"tag":"耳机"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 错误动作 | `{"action":"other"}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

把草稿笔记标签带入L14的商品tags，不再生成一套互不关联的分类字段。

## 费曼纠错实验

- 错误说法：AI生成的标签字符串可以直接入库。
- 修正方向：先解析并验证数组、数量与内容；迁移还需兼容旧数据。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L08-智能标签分类系统.md#unit-l08)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

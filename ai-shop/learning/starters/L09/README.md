# L09 图片物品识别清单 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L09
pnpm learn L09 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

将固定视觉候选转换成待人工确认的识别结果。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`services.vision(imageId)`。

## 待填写位置

1. 验证image_id
2. 调用services.vision并整理items
3. 要求人工确认，不能从示意图推定品牌型号或全新状态

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 识别候选 | `{"image_id":"headphones-front"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 缺图 | `{}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 识别失败 | `{"image_id":"headphones-front"}` | HTTP/练习状态 `502`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

识别结果与confirmed事实分开；L11只接受用户确认后的商品资料。

## 费曼纠错实验

- 错误说法：预览图成功就代表视觉模型能正确识别。
- 修正方向：预览、解码、模型支持与识别准确率是不同验证。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L09-图片物品识别清单.md#unit-l09)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

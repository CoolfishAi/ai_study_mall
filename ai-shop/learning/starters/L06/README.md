# L06 多语种智能翻译工具 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L06
pnpm learn L06 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

按受支持目标语言与风格选模板，再调用翻译。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.generate(messages)`。

## 待填写位置

1. 验证text、target_lang与style白名单
2. 组织模板并调用model.generate
3. 输出目标语言及译文，未知语言不进入模型

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 商品中译英 | `{"text":"演示蓝牙耳机H1，左侧外壳轻微划痕，含充电盒和充电线。","target_lang":"en","style":"formal"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 未知目标 | `{"text":"说明","target_lang":"unsupported","style":"formal"}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 未知风格 | `{"text":"说明","target_lang":"en","style":"surprise"}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

翻译同一商品的已确认描述；型号、金额与配件不得随风格变化。

## 费曼纠错实验

- 错误说法：中文占比低就一定是英文。
- 修正方向：这是有限启发式；混合语言和其他语言需用户选择或另做识别。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L06-多语种智能翻译工具.md#unit-l06)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

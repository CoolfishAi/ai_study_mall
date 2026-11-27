# L05 语音转文字笔记工具 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L05
pnpm learn L05 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

连接固定转写与文本清洗；真实录音、编码和权限另做工程验收。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`services.transcribe(fileId)、model.generate(messages)`。

## 待填写位置

1. 要求存在file_id
2. 先transcribe再model.generate
3. 分别返回raw与clean，失败返回502

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 耳机口述 | `{"file_id":"demo-transcript"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 没有文件 | `{}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 转写失败 | `{"file_id":"demo-transcript"}` | HTTP/练习状态 `502`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

固定口述是耳机型号、瑕疵、配件和售价；后续把确认后的字段带入商品草稿。

## 费曼纠错实验

- 错误说法：把webm改名为wav就是转码。
- 修正方向：扩展名不改变编码；须检查真实容器与编码并按实际需要转换。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L05-语音转文字笔记工具.md#unit-l05)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

# L02 前端对话页面实现 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L02
pnpm learn L02 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

实现页面发送状态的纯函数；DOM与fetch仍须回接实际页面。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`无外部服务；input为页面状态与事件`。

## 待填写位置

1. 识别loading/success/error事件
2. 从现有消息得出新状态，不改写输入数组
3. 请求中禁发，失败后能重试，成功追加回答

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 请求中 | `{"event":"loading","messages":[]}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 收到回答 | `{"event":"success","messages":[{"role":"user","content":"问题"}],"answer":"回答"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 失败恢复 | `{"event":"error","messages":[],"error":"连接失败"}` | HTTP/练习状态 `200`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

聊天页的问题与消息可以围绕同一件耳机；密钥继续留在后端。

## 费曼纠错实验

- 错误说法：fetch没有抛异常就代表接口成功。
- 修正方向：fetch收到4xx或5xx通常也会正常返回Response，需检查HTTP状态与业务码。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L02-前端对话页面实现.md#unit-l02)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

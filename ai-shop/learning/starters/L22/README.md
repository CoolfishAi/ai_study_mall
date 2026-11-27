# L22 多轮对话会话记忆 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L22
pnpm learn L22 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

维护完整问答配对的最近10轮历史；Cookie与存储隔离另验收。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`model.generate(messages)`。

## 待填写位置

1. 校验question与历史角色配对
2. 把历史与新问题传给模型，成功后追加一对消息
3. 只保留最近20条完整消息，失败不追加假回答

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 一轮追加 | `{"question":"配件呢","history":[{"role":"user","content":"问耳机"},{"role":"assistant","content":"耳机信息"}]}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 超出10轮 | `{"question":"再问","history":[{"role":"user","content":"0"},{"role":"assistant","content":"1"},{"role":"user","content":"2"},{"role":"assistant","content":"3"},{"role":"user","content":"4"},{"role":"assistant","content":"5` | HTTP/练习状态 `200`；完整期望见cases.json |
| 请求失败 | `{"question":"再问","history":[]}` | HTTP/练习状态 `502`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

会话中查询的仍是同一商品；历史不会代替商品状态查询，也不能覆盖真实库存事实。

## 费曼纠错实验

- 错误说法：页面里有历史消息就代表模型已经记住。
- 修正方向：只有真正放入这次模型请求的上下文才参与生成；页面展示与后端历史是两份状态。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L22-多轮对话会话记忆.md#unit-l22)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

# L29 多环境配置管理 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L29
pnpm learn L29 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

完成环境白名单、默认配置与覆盖值校验。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`无真实环境变量；只读取input.env与input.override`。

## 待填写位置

1. 只允许development/test/production
2. 合并默认值与环境值，再验证端口
3. 返回公开配置摘要，不把环境名称等同于资源隔离

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 开发覆盖端口 | `{"env":"development","override":{"port":8080}}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 生产默认值 | `{"env":"production","override":{}}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 未知环境 | `{"env":"prod","override":{}}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 非法覆盖端口 | `{"env":"test","override":{"port":0}}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

测试与真实商品库须实际隔离；用同一个API契约检查各环境，不修改业务字段名。

## 费曼纠错实验

- 错误说法：文件命名test.js就证明测试不会碰真实数据。
- 修正方向：必须检查实际数据库与服务连接目标，名称不能提供隔离保证。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L29-多环境配置管理.md#unit-l29)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

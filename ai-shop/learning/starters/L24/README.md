# L24 配置隔离与密钥安全 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L24
pnpm learn L24 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

集中校验配置，不把凭据写入返回结果或观察记录。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`observe(fields)（仅保留白名单字段）`。

## 待填写位置

1. 检查api_key/base_url/model存在
2. 验证HTTP(S)地址与超时范围
3. 只返回configured，不输出凭据

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 配置齐全 | `{"api_key":"LOCAL_DEMO_ONLY","base_url":"http://127.0.0.1:3101","model":"local-fixture","timeout_ms":1000}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 缺密钥 | `{"base_url":"http://127.0.0.1:3101","model":"local-fixture"}` | HTTP/练习状态 `400`；完整期望见cases.json |
| 错误协议 | `{"api_key":"LOCAL_DEMO_ONLY","base_url":"file:///tmp","model":"local-fixture","timeout_ms":1000}` | HTTP/练习状态 `400`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

所有商品功能共用服务端配置入口；教学中的本地凭据仅用于替身，不可用于真实调用。

## 费曼纠错实验

- 错误说法：前端环境变量只要叫SECRET就不会被别人看见。
- 修正方向：进入浏览器的配置对用户可见，真实凭据必须留在服务端。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L24-配置隔离与密钥安全.md#unit-l24)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

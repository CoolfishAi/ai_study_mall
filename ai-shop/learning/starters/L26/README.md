# L26 图片OSS存储与CDN加速 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L26
pnpm learn L26 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

验证受控上传引用契约；固定SVG只用于本地示意，不代表真实云上传。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`services.upload(assetId)、calls.upload`。

## 待填写位置

1. 验证owner与受控asset_id
2. 拒绝不支持类型或超过体积
3. 调用services.upload并返回图片引用，失败说明错误

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 本地已知示意图 | `{"asset_id":"headphones-front","owner":true,"mime_type":"image/svg+xml","size_bytes":1000}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 没有权限 | `{"asset_id":"headphones-front","owner":false,"mime_type":"image/svg+xml","size_bytes":1000}` | HTTP/练习状态 `403`；完整期望见cases.json |
| 文件超限 | `{"asset_id":"headphones-front","owner":true,"mime_type":"image/svg+xml","size_bytes":11000000}` | HTTP/练习状态 `413`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

图片DTO保持{id,url,mime_type,kind}，切换存储后只替换URL或对象键，不改商品ID。

## 费曼纠错实验

- 错误说法：URL能打开就证明上传、权限和解码都没问题。
- 修正方向：文件保存、访问权限、实际格式和浏览器解码要分别验证。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L26-图片OSS存储与CDN加速.md#unit-l26)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

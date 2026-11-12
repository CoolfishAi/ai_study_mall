# L30 全链路整合与体验优化 · 核心练习起点

从`ai-shop/`执行：

```powershell
pnpm learn L30
pnpm learn L30 --check
```

第一个命令展示目标、输入和预期，不修改文件。第二个命令运行本人填写的函数；当前TODO会明确返回“待实现”，退出码2，不算完成。只修改本目录`exercise.cjs`，一次完成一个TODO。

## 本次只练什么

收集软件验证范围，不能由程序替本人宣布费曼学习通过。

核心函数统一为`execute(input, context)`，返回`{status, body:{code,data或msg}}`。这是隔离练习的结果封装；页面状态练习中的status不是浏览器真实HTTP状态。context仅提供本地固定服务和隔离store，详见[练习包说明](../../README.md)。

可使用：`无外部服务；读取本人的验证范围报告`。

## 待填写位置

1. 校验scope与必要证据字段
2. 本地报告只能标local-demo，真实交付需要实际外部证据
3. 学习状态保持pending-personal-review，交给本人答辩

## 固定输入与预期

| 场景 | 输入摘要 | 预期 |
| :--- | :--- | :--- |
| 如实记录本地范围 | `{"scope":"local","mainline_passed":true,"change_evidence":"个人记录","fault_evidence":"个人记录"}` | HTTP/练习状态 `200`；完整期望见cases.json |
| 缺主线证据 | `{"scope":"local","mainline_passed":false}` | HTTP/练习状态 `422`；完整期望见cases.json |
| 本地冒称公网交付 | `{"scope":"production","mainline_passed":true,"real_services_verified":false}` | HTTP/练习状态 `422`；完整期望见cases.json |

完整预期与调用次数见[cases.json](./cases.json)。检查器会在隔离Worker中运行，超时结束；检查失败时先看具体字段与实际调用次数。

## 迁入同一商品主线

必做L30整合关口：同一商品经过生成、保存、RAG与Agent；现场改动source字段并验证迁移保留旧数据。

## 费曼纠错实验

- 错误说法：自动化全绿就意味着我能独立实现并解释全部课程。
- 修正方向：代码证据与本人能力分别验收；还需独立改动、失败定位和脱稿讲述。
- 先预测cases.json中的失败用例会在哪一步停止，再运行验证，讲清证据如何支持修正。不要只背上面的句子。

## 核心检查通过之后

回到[本课学习单](../../../../电商AI工作台学习计划/逐课学习/L30-全链路整合与体验优化.md)，把核心逻辑接到页面、路由、数据库或实际工程。`--check`不验证DOM、SQLite、Vue、Redis、ASR、视觉准确率、云存储或部署，不代表本人费曼验收通过。

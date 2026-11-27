# 42 个学习单元 · L01–L30 课程目录

从上到下学习，点单元标题看**动手任务**和**完成标准**，点同一行的练习即可开始做。表格最后一列摘出第一项可核对的结果，整节的要求以讲义为准。需要页面、数据库或服务恢复的单元，按实际运行的部分记录进度，缺少的条件留到下次补验。首次学习可以先跟着[仓库首页](../../README.md)启动本地演示。

24 门课各占一节。L19、L20、L21、L23、L28、L30 各占三节，以 L19.1、L19.2、L19.3 这样的编号标出停点。练习目录和命令沿用原课号，例如在 `ai-shop/` 执行 `pnpm learn L19`。检索评测、浏览器操作、服务恢复等工程练习，按所选单元的步骤验证。

[课程总览](../00-总览与学习指南.md) · [分课学习资料](../11-分课学习资料.md) · [练习命令](../../ai-shop/learning/README.md) · [单文件完整讲义](../L01-L30-完整带学讲义.md) · [学习记录模板](../02-费曼复述与结课验收.md#每课学习档案模板)

## 阶段一 从一条请求到保存数据

第 1–10 单元。先追踪一次 HTTP 请求，再观察模型输出怎样经过校验，最后在文件和数据库里读回保存的内容。

| 顺序 | 单元讲义 | 动手入口 | 完成时先核对 |
| --- | --- | --- | --- |
| 1 | [L01 验证一句提问的三个出口](./L01-单文件AI对话接口.md#unit-l01) | [练习](../../ai-shop/learning/starters/L01/README.md) | 正常问题返回 200，空白问题返回 400，上游失败返回 502，模型调用依次为 1、0、1 次 |
| 2 | [L02 让聊天页在失败后恢复发送](./L02-前端对话页面实现.md#unit-l02) | [练习](../../ai-shop/learning/starters/L02/README.md) | 固定场景里等待时禁止发送，成功后列表有两条消息，失败后可再次发送 |
| 3 | [L03 用商品记录回答库存问题](./L03-天气查询AI工具.md#unit-l03) | [练习](../../ai-shop/learning/starters/L03/README.md) | 已知商品读到库存 3，查无记录返回 404 且模型调用为 0 |
| 4 | [L04 让超长摘要有明确的结束条件](./L04-智能文本摘要工具.md#unit-l04) | [练习](../../ai-shop/learning/starters/L04/README.md) | 合格摘要一次返回，连续超长只调用两次模型并返回 422 |
| 5 | [L05 保留耳机口述的原文和整理稿](./L05-语音转文字笔记工具.md#unit-l05) | [练习](../../ai-shop/learning/starters/L05/README.md) | 成功结果能对照看到口述的“一百二十九元”和整理稿的“129元”，转写失败时模型整理调用为 0 |
| 6 | [L06 为商品说明选择语言和风格](./L06-多语种智能翻译工具.md#unit-l06) | [练习](../../ai-shop/learning/starters/L06/README.md) | 英文固定结果保留型号、划痕和配件，两种非法选项都在调用模型前返回 400 |
| 7 | [L07 把两份商品草稿保存后读回来](./L07-本地JSON笔记存储.md#unit-l07) | [练习](../../ai-shop/learning/starters/L07/README.md) | 两个有效用例各向自己的内存数组写入一条，空草稿写入 0 条 |
| 8 | [L08 清洗标签，再用一个标签筛选笔记](./L08-智能标签分类系统.md#unit-l08) | [练习](../../ai-shop/learning/starters/L08/README.md) | 本地清洗结果按序为耳机、蓝牙、二手，筛选结果只有 a |
| 9 | [L09 区分图片识别候选与确认结果](./L09-图片物品识别清单.md#unit-l09) | [练习](../../ai-shop/learning/starters/L09/README.md) | 固定示意图得到耳机、充电盒和 `requires_confirmation: true`，缺图时视觉服务调用为 0 |
| 10 | [L10 校验日期，用整数分写入账目](./L10-SQLite智能记账系统.md#unit-l10) | [练习](../../ai-shop/learning/starters/L10/README.md) | 正常用例写入一笔 2500 分的内存记录，错误日期返回 422 且写入 0 笔 |

## 阶段二 用同一件商品串起业务

第 11–24 单元。用 L14 保存商品时返回的 ID，接着验证文案事实、L19 的检索来源和 L20 的实时库存。[阶段整合验收](../06-阶段整合验收.md)

| 顺序 | 单元讲义 | 动手入口 | 完成时先核对 |
| --- | --- | --- | --- |
| 11 | [L11 用确认过的事实写商品发布文案](./L11-闲鱼商品图自动生成发布文案.md#unit-l11) | [练习](../../ai-shop/learning/starters/L11/README.md) | 固定卖点能追溯到充电盒、充电线和左侧划痕，待确认资料返回 422 且模型调用为 0 |
| 12 | [L12 为同一商品生成两个平台的标题](./L12-多平台标题适配生成.md#unit-l12) | [练习](../../ai-shop/learning/starters/L12/README.md) | 两个支持的平台返回各自的固定标题与同一商品 ID，未知平台返回 400 且模型调用为 0 |
| 13 | [L13 检验商品详情的四个模块](./L13-商品长详情文案生成.md#unit-l13) | [练习](../../ai-shop/learning/starters/L13/README.md) | 正常结果包含四个模块，规格能对上 H1 和配件，缺模块返回 422 |
| 14 | [L14 保存商品草稿，再按 ID 读回](./L14-简易电商商品后台.md#unit-l14) | [练习](../../ai-shop/learning/starters/L14/README.md) | 有效更新得到 13900 分，非法更新的独立用例返回 400 并保留原价 12900 分 |
| 15 | [L15 在两个工作位上处理三件商品](./L15-批量商品图解析生成.md#unit-l15) | [练习](../../ai-shop/learning/starters/L15/README.md) | 本地观察到 `max_active` 为 2，a 和 c 成功、b 失败，列表仍按 a、b、c 排列 |
| 16 | [L16 检查价格建议的依据和区间](./L16-智能定价建议系统.md#unit-l16) | [练习](../../ai-shop/learning/starters/L16/README.md) | 本地建议为 11900 到 13900 分，原售价仍为 12900 分 |
| 17 | [L17 让同一轮低库存只提醒一次](./L17-库存预警与定时提醒.md#unit-l17) | [练习](../../ai-shop/learning/starters/L17/README.md) | 三次低库存扫描合计新增一条提醒，库存未知时返回待确认且提醒数为 0 |
| 18 | [L18 给有依据的客服咨询起草回复](./L18-电商客服自动回复生成.md#unit-l18) | [练习](../../ai-shop/learning/starters/L18/README.md) | 配件草稿包含充电盒和充电线，无订单物流时 `needs_human` 为真且模型调用为 0 |
| 19 | [L19.1 用固定向量检索商品规则](./L19-电商类目知识库RAG.md#unit-l19-1) | [练习](../../ai-shop/learning/starters/L19/README.md#practice-l19-1) | 固定场景分别返回瑕疵来源、空来源和维度错误 400 |
| 20 | [L19.2 从原文建索引并给回答标来源](./L19-电商类目知识库RAG.md#unit-l19-2) | [练习](../../ai-shop/learning/starters/L19/README.md#practice-l19-2) | 划痕回答的引用能定位原文，天气问题返回无依据 |
| 21 | [L19.3 用十道题比较两组切片参数](./L19-电商类目知识库RAG.md#unit-l19-3) | [练习](../../ai-shop/learning/starters/L19/README.md#practice-l19-3) | 两组切片参数各有十条评测记录，列出预期来源、实际命中和引用 |
| 22 | [L20.1 校验模型提出的工具请求](./L20-电商多工具智能Agent.md#unit-l20-1) | [练习](../../ai-shop/learning/starters/L20/README.md#practice-l20-1) | 未知工具和坏 JSON 各返回 422，模型调用一次，库存工具零次 |
| 23 | [L20.2 读库存并回传工具结果](./L20-电商多工具智能Agent.md#unit-l20-2) | [练习](../../ai-shop/learning/starters/L20/README.md#practice-l20-2) | 同一商品在两个固定场景中分别读到 3 件、7 件，各调用模型两次、工具一次 |
| 24 | [L20.3 给工具循环设限并串联商品主线](./L20-电商多工具智能Agent.md#unit-l20-3) | [练习](../../ai-shop/learning/starters/L20/README.md#practice-l20-3) | 模型和工具各调用五次后，循环以 422 结束 |

## 阶段三 把工作台接成可运行的系统

第 25–42 单元。L22 之后先做 L24 配置和 L25 限流，再进入 L23 部署。学到 L30 时，带上前面保存的商品、运行记录和失败样例。

| 顺序 | 单元讲义 | 动手入口 | 完成时先核对 |
| --- | --- | --- | --- |
| 25 | [L21.1 把接口结果映射为页面状态](./L21-Vite+Vue3重构前端单页应用.md#unit-l21-1) | [练习](../../ai-shop/learning/starters/L21/README.md#practice-l21-1) | 成功响应呈现回答，上游 502 和 HTTP 200 业务失败都进入可重试状态 |
| 26 | [L21.2 把聊天页迁入 Vue](./L21-Vite+Vue3重构前端单页应用.md#unit-l21-2) | [练习](../../ai-shop/learning/starters/L21/README.md#practice-l21-2) | 新聊天页的成功请求显示回答，失败后能恢复发送 |
| 27 | [L21.3 迁移商品页并验证路由刷新](./L21-Vite+Vue3重构前端单页应用.md#unit-l21-3) | [练习](../../ai-shop/learning/starters/L21/README.md#practice-l21-3) | 保存后按同一商品 ID 读回新标题，价格和库存与编辑前一致 |
| 28 | [L22 把上一轮问答带进下一轮请求](./L22-多轮对话会话记忆.md#unit-l22) | [练习](../../ai-shop/learning/starters/L22/README.md) | 首个用例完成后历史有四条消息，超过上限时只保留最近十对问答 |
| 29 | [L24 在服务启动前检查模型配置](./L24-配置隔离与密钥安全.md#unit-l24) | [练习](../../ai-shop/learning/starters/L24/README.md) | 合法配置返回 `configured: true`，两种错误配置都返回 400 |
| 30 | [L25 在模型调用前限制重复请求](./L25-接口限流与防刷.md#unit-l25) | [练习](../../ai-shop/learning/starters/L25/README.md) | 首个用例放行十次、拒绝两次、模型调用十次 |
| 31 | [L23.1 画出页面与接口的请求路径](./L23-云服务器部署上线.md#unit-l23-1) | [练习](../../ai-shop/learning/starters/L23/README.md#practice-l23-1) | 端口 0 的场景返回 400，路径图分别标出返回 HTML 和 JSON 的进程 |
| 32 | [L23.2 在本机验证页面与接口](./L23-云服务器部署上线.md#unit-l23-2) | [练习](../../ai-shop/learning/starters/L23/README.md#practice-l23-2) | 在本机同一入口刷新页面深链接能得到 HTML，向 `/api/chat` 发送有效问题能得到 JSON 回答 |
| 33 | [L23.3 核对上线条件与恢复证据](./L23-云服务器部署上线.md#unit-l23-3) | [练习](../../ai-shop/learning/starters/L23/README.md#practice-l23-3) | 请求公网访问且 HTTPS、访问控制、限流均缺失时，场景 3 返回 422 |
| 34 | [L26 让商品保存可读回的图片引用](./L26-图片OSS存储与CDN加速.md#unit-l26) | [练习](../../ai-shop/learning/starters/L26/README.md) | 正常结果包含 `headphones-front`、本地 SVG 路径和 `schematic`，拒绝场景均未调用上传 |
| 35 | [L27 用请求编号串起一条故障记录](./L27-操作日志与埋点系统.md#unit-l27) | [练习](../../ai-shop/learning/starters/L27/README.md) | 每个有效用例只记一条事件，保留请求编号并过滤两个样例里的 `DO_NOT_LOG_ME` |
| 36 | [L28.1 用调用次数验证有限重试](./L28-异步任务队列处理.md#unit-l28-1) | [练习](../../ai-shop/learning/starters/L28/README.md#practice-l28-1) | 一次失败后成功对应 `work=2`、`write=1`，连续失败对应 `work=3`、`write=0` |
| 37 | [L28.2 接入 Bull 与 Redis 观察任务状态](./L28-异步任务队列处理.md#unit-l28-2) | [练习](../../ai-shop/learning/starters/L28/README.md#practice-l28-2) | 同一任务 ID 能查询到等待状态、领取日志和最终状态 |
| 38 | [L28.3 重启消费者并验证结果去重](./L28-异步任务队列处理.md#unit-l28-3) | [练习](../../ai-shop/learning/starters/L28/README.md#practice-l28-3) | 同一任务重复执行后只有一份业务结果 |
| 39 | [L29 让不同环境得到可核对的配置](./L29-多环境配置管理.md#unit-l29) | [练习](../../ai-shop/learning/starters/L29/README.md) | 开发配置得到端口 8080、限额 100，生产配置得到端口 3000、限额 10，错误输入返回 400 |
| 40 | [L30.1 串起同一商品的完整流程](./L30-全链路整合与体验优化.md#unit-l30-1) | [练习](../../ai-shop/learning/starters/L30/README.md#practice-l30-1) | 用创建返回的同一商品 ID 能读回已保存内容，库存从 3 改为 7 后工具返回 7 |
| 41 | [L30.2 增加来源字段并回归旧数据](./L30-全链路整合与体验优化.md#unit-l30-2) | [练习](../../ai-shop/learning/starters/L30/README.md#practice-l30-2) | 迁移后旧商品 ID、价格和库存保留，新商品能读回来源 |
| 42 | [L30.3 定位一次故障并完成演示答辩](./L30-全链路整合与体验优化.md#unit-l30-3) | [练习](../../ai-shop/learning/starters/L30/README.md#practice-l30-3) | 同一输入有故障前后的观察结果，十分钟脱稿演示能指出首个失败环节和修复证据 |

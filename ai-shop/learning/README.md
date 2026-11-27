# 30课本地核心练习包

[42 个学习单元目录](../../电商AI工作台学习计划/逐课学习/README-学习顺序.md)把每一节连到对应的练习。24 节各用一个原课目录，另外 18 节分布在 L19、L20、L21、L23、L28、L30 的练习说明中。以 L19.2 为例，打开[建索引与引用练习](./starters/L19/README.md#practice-l19-2)接着做工程步骤。查看、运行本地固定用例仍使用原课号，如 `pnpm learn L19`。

本目录是本人动手的起点，使用Node内置模块，不新增应用依赖。30个`exercise.cjs`保留TODO，由你填写；环境可以运行不代表练习已经完成。原来的L01应用和测试继续保留。

从`ai-shop/`执行：

```powershell
pnpm learn:verify
pnpm learn L01
pnpm learn:step L01 2
pnpm learn L01 --check
pnpm learn:checkpoint L14 --show
```

- `learn:verify`检查材料、固定数据和文件语法，**不运行本人作业并宣称通过**。
- `learn L01`展示输入、预期和待写文件，退出码0仅表示能正常查看。
- `learn:step L01 2`只观察cases.json的第2个场景（不是TODO-2）；即使执行到TODO，也能看到已发生的调用、事件和记录数量。TODO退出2；错误/不符合预期退出1；该场景通过退出0，不代表整课通过。中间局部变量用安全的数量/布尔临时输出或断点观察，移除调试输出后再做整课检查。
- `learn L01 --check`运行核心函数；未填TODO退出码2，断言失败为1，核心用例全通过为0。
- `learn:checkpoint L14|L20|L30`串联你实际填写的核心函数；没有实现的前置会明确报告待实现。
- 检查在Worker中执行，单个核心场景默认2秒、整合关口10秒；循环错误会被结束，不能无限卡住。这里只处理受信任的个人练习代码，不是运行任意他人脚本的安全沙箱。

## 文件在哪里改

每课目录为`learning/starters/Lxx/`：

| 文件 | 用途 |
| :--- | :--- |
| `README.md` | 三个待填位置、上下文接口、迁移题和纠错实验 |
| `exercise.cjs` | 你填写的`execute(input, context)`函数 |
| `cases.json` | 固定输入、预期字段、上游调用与写入次数 |

统一返回`{status,body:{code,data或msg}}`。核心函数尚未挂到HTTP路由时，status是练习结果封装；页面状态适配练习也使用这个封装，不表示它真的产生了浏览器HTTP响应。

先只改当前课的exercise文件。用例给出预期行为，不给完整实现；失败时先读字段、调用次数或store差异，再到当前学习单取下一层提示。

## context能用什么

| 接口 | 本地行为与边界 |
| :--- | :--- |
| `model.generate(messages)` | 返回fixtures中本课固定响应；options可模拟上游失败。不是SDK也不是真实模型 |
| `model.complete(messages)` | L20固定工具请求／最终响应；要求assistant工具消息与tool_call_id匹配 |
| `services.facts(id)` | 从当前练习store读取商品 |
| `services.transcribe(fileId)` | 返回固定的耳机口述转写，不识别真实音频 |
| `services.vision(imageId)` | 返回物品候选，不验证真实视觉准确率 |
| `store.get/list/save/update/remove` | 异步的隔离内存存储，返回副本；**不证明磁盘持久化或SQLite已接通** |
| `notes`、`records` | 本场景独立数组，用于L07/L10的核心保存练习 |
| `queryStock(id)` | 读取当前store，记录实际工具调用次数 |
| `services.processItem(item)` | 延时10毫秒后返回该项；item.fail为true时抛错，记录实际最大并发 |
| `services.upload(assetId)` | 仅支持已知headphones-front示意图，返回本地引用，不上传云存储 |
| `services.work()`、`saveJobResult(id,result)`、`jobs` | L28重试与结果去重练习；每次work和保存都有独立计数，**不是Bull或Redis** |
| `observe(fields)`、`events` | 白名单记录request_id、lesson_id、event、status、duration_ms、error_type、product_id；其他字段被忽略 |
| `calls` | 上述服务的实际调用计数，检查不能只返回一个漂亮结果而不执行必要操作 |
| `now()` | 固定演示时间字符串；日期、时区与秒／毫秒仍由对应课处理 |
| `todo(message)` | 创建明确的“待实现”错误；不要删除TODO后硬编码全部用例答案 |

这里的model.generate直接返回固定文本或已结构化对象，model.complete直接返回一条assistant消息。真实SDK通常返回完整响应外壳，需要服务层取出choices中的message并解析／校验结构，再交给同一业务逻辑；不要把练习context直接当作真实SDK接口。

## 先用本地模型替身跑现有L01应用

推荐先从`ai-shop/`执行`pnpm dev:demo`，一条命令启动本机模型替身和现有L01参考后端，不需要密钥，也不覆盖`.env`。请求地址为`POST http://127.0.0.1:3000/api/chat`；端口设置和停止方式见[演示说明](./DEMO.md)，版本与文件存放见[环境约定](./ENVIRONMENT.md)。下面保留两个终端的手动方式，方便理解两次网络请求与环境变量的作用。

终端A（从ai-shop目录）：

```powershell
pnpm learn:mock
```

终端B（同样从ai-shop目录）：

```powershell
$env:DEEPSEEK_API_KEY='LOCAL_DEMO_ONLY'
$env:DEEPSEEK_BASE_URL='http://127.0.0.1:3101'
$env:DEEPSEEK_MODEL='local-fixture-model'
$env:LLM_TIMEOUT_MS='1000'
pnpm dev
```

这组变量只在当前终端进程及子进程中使用，不覆盖你的.env；关闭终端后结束这次设置。模型替身只绑定本机地址，不能用它冒充真实模型联调。

在Postman调用`POST http://localhost:3000/api/chat`：普通问题得到固定回答；question分别设为`模拟：失败`、`模拟：超时`、`模拟：空回答`，现有L01应用应返回502。`模拟：坏JSON`是供后续解析练习的上游文本，L01只返回文本，不应假定它替后续业务验证JSON。

`GET http://127.0.0.1:3101/health`显示local-fixture；`/fixtures/product`提供统一商品；`/assets/headphones-front.svg`显示已标记的示意图。跨端口fetch需沿实际同源／代理约定接线，不把这三个地址假定为正式应用已有路由。

## 固定素材与来源

- `fixtures/product.json`：人工构造的同一件耳机，不是任何真实卖家的记录。
- `headphones-front.svg`：课程示意图，仅验证预览、引用和固定视觉契约；不适合声称真实品牌、成色或识别准确率。
- `model-responses.json`：固定回答、商品口述转写、翻译、视觉候选、文案和价格建议；不包含真实音频识别能力。
- `knowledge.json`：三条课程构造规则与十条检索评测，4维向量仅用于数学练习，不是真实语义嵌入服务；这十条固定评测可作初始基线，接真实嵌入服务后再校验和调整，不能据手工向量判断语义服务效果。
- `failures.json`：坏JSON、坏字段、超时与非法工具样例。
- `schema/`：SQLite建表与迁移脚本。执行前备份，先查schema_migrations，002/003仅执行一次；CREATE TABLE IF NOT EXISTS不会自动升级旧表。

真实视觉回归需另用有权使用的照片，真实ASR回归需自行录音并核对格式；参考价、平台规则及翻译均不能从固定素材推断商业可用性。

## 通过核心检查以后

L01可按[真实HTTP桥接说明](./bridges/L01/README.md)运行自己的exercise，默认端口3002。桥接将`{status,body}`变成真正的HTTP响应；未完成TODO返回501。`pnpm dev:demo`运行已有参考后端，不会执行你的exercise，两种入口各自验证不同内容。

仍需回接实际页面、路由和持久化数据库。L21必须真正运行Vue并回归界面，L23必须按实际环境验证部署，L28必须另接Bull/Redis；这些不能用纯函数检查替代。

阶段整合规则、统一DTO与接口见[商品数据与接口约定](../../电商AI工作台学习计划/05-统一商品数据与接口约定.md)和[阶段整合验收](../../电商AI工作台学习计划/06-阶段整合验收.md)。本人画图、变化题、排错和费曼复述仍单独验收。

## 修改文档与运行质量检查

在`ai-shop/`执行`pnpm docs:build`生成总讲义，再用`pnpm docs:check`校验链接、锚点、案例和图源对应；正文只改逐课文件，见[文档维护说明](../../电商AI工作台学习计划/文档维护说明.md)。CI运行`pnpm test`、`pnpm learn:verify`和`pnpm docs:check`，不要求学生练习完成；最新结果见[验收记录](../../电商AI工作台学习计划/04-文档与图解验收记录.md)。

每课的前置、白话解释、三步观察、工程证据与费曼核对/补练按[带学标准](../../电商AI工作台学习计划/08-课程带学提示词与验收标准.md)维护，逐课内容证据见[教学验收表](../../电商AI工作台学习计划/09-L01-L30逐课教学验收.md)。

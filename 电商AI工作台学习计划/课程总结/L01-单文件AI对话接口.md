# L01 · 单文件AI对话接口 — 课后总结

> 初学者先读[本课学习单](../逐课学习/L01-单文件AI对话接口.md)。本文件保留完整参考和原理回顾，建议自己尝试后再查；现有答案不能代替本人改动和讲述。

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L01（第 1 课 / 共 10 课）
> **对应文件**：ai-shop · `server/app.js`、`server/services/ai.js`、`server/routes/chat.js`

> **实践入口**：[运行、示例边界与交付模板](../01-实践与验收约定.md)。本总结为课后目标；未标注“完整模块”的代码为接线片段，需补齐导入、页面元素与模块导出。必做／选做以阶段计划为准。

---

## 一、课程整体说明

### 1.1 学习目标
- 理解大模型 API 调用的基本模型：**请求（messages）→ 响应（choices）**
- 用 Express 暴露第一个 POST 接口，本地跑通「问一句、答一句」

### 1.2 核心概念（大白话版）

| 概念 | 大白话解释 |
| :--- | :--- |
| API | 程序之间约定好的「对话窗口」：你按格式发请求，它按格式回结果 |
| messages | 发给大模型的「聊天记录数组」，每条记录有 role（角色）和 content（内容） |
| system / user / assistant | 三种角色：system 定人设、user 提问、assistant 是 AI 的历史回答 |
| SDK | 官方封装好的代码包，不用自己手拼 HTTP 请求和鉴权 |
| .env | 存密钥的本地小文件，代码用 `process.env.XXX` 读取，绝不写死在代码里 |
| 统一响应格式 | 成功 `{code:0, data:...}`，失败 `{code:1, msg:...}`，前端只认这一套 |

---

## 二、知识要点回顾

1. **三角色是全课程的地基**：system 给 AI 定人设（本课：极简助手），user 是用户输入，assistant 是历史回复。所谓多轮对话，本质就是把这三者按顺序拼成数组发给模型（L22 直接复用）。
2. **Prompt 四要素第一次落地**：角色（你是极简助手）+ 任务（只回答问题核心）+ 约束（不输出多余内容）。
3. **Express 铁律**：`app.use(express.json())` 必须写在路由之前，否则 `req.body` 是 undefined。
4. **错误兜底**：凡是调外部 API 的代码都必须 try/catch，失败时返回统一格式，方便前端统一处理。

---

## 三、流程图

```mermaid
flowchart TD
    A["Postman提交question"] --> B["app.js解析JSON并匹配/api/chat"]
    B --> C{"问题类型、空白与长度合法？"}
    C -->|否| X["返回400，不请求模型"]
    C -->|是| D["ai.js组装messages并通过SDK请求模型"]
    D --> E{"按时收到有效完整回答？"}
    E -->|是| F["chat.js包装answer，返回200 JSON"]
    E -->|否| Y["返回502并恢复操作入口"]
```

---

## 四、架构图

```mermaid
flowchart LR
    P["L01 职责分工"]
    P --- R0["server/app.js<br/>解析请求、挂载/api、处理JSON错误与404"]
    P --- R1["server/routes/chat.js<br/>校验question，调用服务，包装HTTP响应"]
    P --- R2["server/services/ai.js<br/>读配置、组装消息、调用SDK并检查回答"]
```

要点：密钥只被服务层读取；无论成败，响应都沿原路返回客户端。

---

## 五、思维导图

```mermaid
mindmap
  root((L01 单文件AI对话接口))
    环境与依赖
      Node.js 与 pnpm
      Express 框架
      大模型官方SDK
      dotenv 密钥管理
    大模型调用原理
      messages 消息数组
        system 人设
        user 提问
        assistant 回复
      temperature 温度参数
      max_tokens 输出上限
    接口设计
      POST /api/chat
      请求体 question
      响应结构 code 与 data
    错误处理
      try catch 包裹
      统一错误格式
      Key 泄露防护
```

---

## 六、代码骨架

```
ai-shop/
├── server/
│   ├── services/
│   │   └── ai.js          # 封装大模型调用（本课新建）
│   ├── routes/chat.js     # 本课对话路由
│   └── app.js             # 入口：中间件 + 路由挂载
├── .env                   # DEEPSEEK_API_KEY=xxx（永不提交 git）
├── .gitignore             # 里面写上 .env、node_modules
└── package.json           # express / openai / dotenv
```

---

## 七、代码示例及逐行讲解

**与当前练习代码的关系**：本课维持 `callLLM(question)` 接口和 `server/routes/chat.js` 的拆分。下面是完成后的服务目标版本；L03 才新增通用 `chat(messages, options)`，兼容保留 `callLLM()`，不会要求把已有对话路由推倒重写。

当前仓库已完成L01，并在下面的核心示例基础上增加URL／端口校验、`LLM_TIMEOUT_MS`可配置超时、截断回答校验和`createApp()`测试入口。具体实现与自动化／真实服务验收状态见 [L01练习指引](../../ai-shop/L01-练习指引.md)；从`ai-shop/`执行`pnpm test`可运行本地HTTP回归。

**server/services/ai.js（完整模块）**

```js
require('dotenv').config();
const OpenAI = require('openai');
const hasDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);
const apiKey = hasDeepSeek ? process.env.DEEPSEEK_API_KEY : process.env.ZAI_API_KEY;
const baseURL = hasDeepSeek ? process.env.DEEPSEEK_BASE_URL : process.env.ZAI_BASE_URL;
const MODEL = hasDeepSeek ? process.env.DEEPSEEK_MODEL : process.env.ZAI_MODEL;
if (!apiKey || !baseURL || !MODEL) throw new Error('请补齐所选服务商的密钥、地址和模型配置');
const client = new OpenAI({ apiKey, baseURL, timeout: 30000, maxRetries: 0 });
const SYSTEM_PROMPT = '你是极简助手，只回答问题核心，不输出多余内容，不输出客套话。';

async function callLLM(question) {
  const response = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: question },
    ],
  });
  const answer = response.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('模型未返回有效文本');
  return answer;
}
module.exports = { callLLM };
```

1. 沿用 `.env.example` 中的 `DEEPSEEK_*`／`ZAI_*` 配置，不在示例里固定模型名称或假定免费额度。
2. 启动即检查所选服务商配置；超时30秒且关闭 SDK 自动重试，便于观察一次请求的边界。
3. 请求依次放 system 与 user；响应先校验文本，再交给路由。

**server/routes/chat.js（完整模块）**

```js
const express = require('express');
const { callLLM } = require('../services/ai');
const router = express.Router();
router.post('/chat', async (req, res) => {
  const { question } = req.body || {};
  if (typeof question !== 'string' || !question.trim() || question.length > 2000) {
    return res.status(400).json({ code: 1, msg: '请输入不超过2000字的问题' });
  }
  try {
    const answer = await callLLM(question.trim());
    res.json({ code: 0, data: { answer } });
  } catch {
    res.status(502).json({ code: 1, msg: 'AI服务异常，请稍后重试' });
  }
});
module.exports = router;
```

**入口接线**：沿用仓库的 `server/app.js`，在 404 之前用 `app.use('/api', require('./routes/chat'))` 挂载；`express.json({ limit: '1mb' })` 必须在路由之前。不要同时在入口重复声明 `/api/chat`。

**逐段说明**：空值、空白、非字符串及超长问题在调用上游前返回400；正常响应固定为 `{code:0,data:{answer}}`；上游失败返回502，前端同时检查 HTTP 状态与业务码。最后增加统一错误中间件，处理无效 JSON、过大请求体及 `next(err)`：

```js
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status === 400 || err.status === 413 ? err.status : 500;
  const msg = status === 400 ? '请求格式错误' : status === 413 ? '请求内容过大' : '服务异常';
  res.status(status).json({ code: 1, msg });
});
```

该中间件放在路由和404之后、监听端口之前。Express 4 的异步路由仍须 `try/catch` 或 `next(err)`，不能假定抛出的 Promise 会自动交给错误中间件。

---

## 八、常见问题与易错点

| 现象 | 原因 | 解决 |
| :--- | :--- | :--- |
| `req.body` 是 undefined | `express.json()` 写在路由后面了，或根本没写 | 把 `app.use(express.json())` 移到所有路由之前 |
| 401 鉴权失败 | Key 写错 / 硬编码后被换行符污染 | 统一走 .env，检查有没有多余空格 |
| 请求一直挂起没响应 | 忘了写 `res.json(...)`，或 await 漏了 | 每个分支都要有返回；调用 SDK 前加 await |
| 密钥泄露风险 | Key 直接写在代码里并提交了 git | 写进 .env 并确认 .gitignore 里有 `.env` |
| 返回格式五花八门 | 每个分支随手写不同结构 | 从第一天起固定 `{code, data/msg}` 两层结构 |

---

## 九、小结与自测题

**一句话小结**：本课搭起了「客户端 → Express → AI 服务层 → 大模型」的最小闭环，约定了统一响应格式，并把 messages 三角色这个贯穿全课程的概念立起来了。

**自测题**
1. system / user / assistant 三种角色分别起什么作用？
2. 为什么 `express.json()` 必须写在路由之前？
3. 本课约定的成功/失败响应格式分别长什么样？
4. API Key 应该放在哪里？代码里怎么取？
5. `res.choices[0].message.content` 是在取什么？

**参考答案**
1. system 定人设和行为规则；user 是用户输入；assistant 是 AI 的历史回复（多轮对话时用来提供上下文）。
2. 中间件按注册顺序执行，写在后面时请求体还没被解析，`req.body` 就是 undefined。
3. 成功 `{code:0, data:{...}}`；失败 `{code:1, msg:'...'}`。
4. 放项目根目录的 `.env` 文件，代码里用 `process.env.DEEPSEEK_API_KEY` 读取；`.env` 必须加入 .gitignore。
5. 从大模型响应的 choices 数组第 0 项里，取出 AI 回答的文本内容。

## 十、费曼复述与独立验证

1. 为什么/api加/chat后才是客户端调用的地址？
2. callLLM返回字符串，为什么客户端收到的是JSON？
3. await在等谁？等待时为什么不能把未完成的结果当回答？

**独立变化题**：不看源码解释：若把输入校验移到模型调用之后，会多发生什么？举一个具体请求。

合上代码，重画本文的思维导图、流程图和架构图；指出一个输入、一个输出和一个失败分支。按[费曼验收](../02-费曼复述与结课验收.md)记录讲不清的位置，查阅后再讲一次。参考答案仅用于核对，不作为自己的复述稿。

## 十一、练习起点与商品迁移

先做[本课starter](../../ai-shop/learning/starters/L01/README.md)，再查本文答案。迁移任务：问题里使用演示商品，仍保留system与user两种消息；不要把SDK或模型固定回答误当商品事实。

错误说法：HTTP 200意味着AI说的事实正确。 修正方向：200表示本次接口成功；事实、字段和业务状态需要另外验证。 用当前用例留下预测、实际结果与第二次复述，不仅抄正确说法。

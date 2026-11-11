# L01 · 单文件AI对话接口 — 课后总结

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L01（第 1 课 / 共 10 课）
> **对应文件**：ai-shop · `server/app.js`、`server/services/ai.js`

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
    A[客户端 POST /api/chat] --> B{question 是否非空?}
    B -- 为空 --> E1[400 返回 {code:1, msg:'参数缺失'}]
    B -- 非空 --> C[组装 messages 数组<br/>system 人设 + user 提问]
    C --> D[SDK 调用大模型<br/>try/catch 包裹]
    D -- 抛异常 --> E2[返回 {code:1, msg:'AI服务异常'}]
    D -- 成功 --> F[取出 choices 里的回复文本]
    F --> G[返回 {code:0, data:{answer}}]
```

---

## 四、架构图

```mermaid
graph LR
    A[客户端<br/>Postman / 浏览器] -->|POST {question}| B[Express 入口<br/>server/app.js]
    B -->|调用| C[AI 服务层<br/>server/services/ai.js]
    C -->|HTTPS| D[大模型 API<br/>云端]
    E[(.env<br/>OPENAI_API_KEY)] -.->|SDK 自动读取| C
    D -.->|响应沿原路返回| A
```

要点：密钥只被服务层读取；无论成败，响应都沿原路返回客户端。

---

## 五、思维导图

```mermaid
mindmap
  root((L01 单文件AI对话接口))
    环境与依赖
      Node.js 与 npm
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
│   └── app.js             # 入口：中间件 + 路由（本课新建）
├── .env                   # OPENAI_API_KEY=xxx（永不提交 git）
├── .gitignore             # 里面写上 .env、node_modules
└── package.json           # express / openai / dotenv
```

---

## 七、代码示例及逐行讲解

**server/services/ai.js**

```js
require('dotenv').config();                          // 1
const OpenAI = require('openai');                    // 2

const client = new OpenAI({                          // 3
  apiKey: process.env.OPENAI_API_KEY,                // 4
  baseURL: process.env.OPENAI_BASE_URL,              // 5
});

async function chat(messages) {                      // 6
  const res = await client.chat.completions.create({ // 7
    model: 'glm-4-flash',                            // 8
    messages,                                        // 9
  });
  return res.choices[0].message.content;             // 10
}

module.exports = { chat };                           // 11
```

逐行讲解：
1. 加载 .env 文件，把里面的键值放进 `process.env`，必须最先执行。
2. 引入大模型官方 SDK。
3. 创建一个客户端实例，后续所有对话都靠它。
4. 密钥从环境变量读，代码里看不到明文 Key。
5. 如果用的是兼容 OpenAI 协议的第三方服务（如 Z.ai/GLM），在这里换地址。
6. 定义 `chat` 函数：接收 messages 数组，返回 AI 的回答文本。
7. 调用「对话补全」接口，这是所有大模型最核心的接口。
8. 指定模型名（初学者先用免费/便宜的）。
9. 把外面的 messages 原样传进去（简写写法）。
10. 响应结构是 `choices` 数组，取第 0 条里的 `message.content` 就是回答文本。
11. 导出函数，别的文件才能 `require` 它。

**server/app.js**

```js
const express = require('express');                  // 1
const { chat } = require('./services/ai');           // 2
const app = express();                               // 3

app.use(express.json());                             // 4

app.post('/api/chat', async (req, res) => {          // 5
  const { question } = req.body;                     // 6
  if (!question) {                                   // 7
    return res.status(400).json({ code: 1, msg: '参数缺失' });
  }
  try {                                              // 8
    const messages = [                               // 9
      { role: 'system', content: '你是极简助手，只回答问题核心，不输出多余内容' },
      { role: 'user', content: question },
    ];
    const answer = await chat(messages);             // 10
    res.json({ code: 0, data: { answer } });         // 11
  } catch (err) {
    res.status(500).json({ code: 1, msg: 'AI服务异常' }); // 12
  }
});

app.listen(3000, () => console.log('http://localhost:3000')); // 13
```

逐行讲解：
1-3. 引入 Express 和 AI 服务，创建应用实例。
4. **必须在路由前**：让 Express 能解析 JSON 请求体，否则第 6 行拿到 undefined。
5. 定义 POST 路由，`async` 因为里面要 await 网络请求。
6. 从请求体里解构出 question。
7. 参数校验：为空直接 400 返回，不浪费一次 AI 调用（省钱）。
8. try/catch 包住所有 AI 调用——上游挂了不能让程序崩。
9. 组装 messages：先 system 定人设，再 user 放问题，顺序不能乱。
10. await 等待 AI 回答。
11. 成功：统一格式 `{code:0, data:{answer}}`。
12. 失败：统一格式 `{code:1, msg}`，前端拿到 code:1 就知道要显示错误。
13. 监听 3000 端口，一条命令 `npm start` 即可启动。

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
4. 放项目根目录的 `.env` 文件，代码里用 `process.env.OPENAI_API_KEY` 读取；`.env` 必须加入 .gitignore。
5. 从大模型响应的 choices 数组第 0 项里，取出 AI 回答的文本内容。

# L03 · 天气查询AI工具 — 课后总结

> 初学者先读[本课学习单](../逐课学习/L03-天气查询AI工具.md)。本文件保留完整参考和原理回顾，建议自己尝试后再查；现有答案不能代替本人改动和讲述。

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L03（第 3 课 / 共 10 课）
> **对应文件**：ai-shop · `server/services/weather.js`、`server/routes/weather.js`

> **实践入口**：[运行、示例边界与交付模板](../01-实践与验收约定.md)。本总结为课后目标；未标注“完整模块”的代码为接线片段，需补齐导入、页面元素与模块导出。必做／选做以阶段计划为准。

---

## 一、课程整体说明

### 1.1 学习目标
- 学会**「第三方API + AI润色」**的组合模式（后端转发 → 拿数据 → 喂给大模型）
- 掌握接口参数校验与友好报错

### 1.2 核心概念（大白话版）

| 概念 | 大白话解释 |
| :--- | :--- |
| 第三方 API | 别人家提供的数据服务（天气、地图等），注册后拿 Key 调用 |
| 编排 | 按正确顺序组织多次调用：先取数据，再喂给 AI |
| 数据注入 Prompt | 把拿到的真实数据拼进提示词里，让 AI「照着说」 |
| AI 幻觉 | AI 一本正经地编造不存在的信息；解法是约束它「只用给定数据」 |
| 快速失败 | 参数不对就直接返回错误，不往下走（省时间也省钱） |

---

## 二、知识要点回顾

1. **本课最重要的架构思想**：大模型没有实时数据（或幻觉严重），所以**代码负责取真实数据，AI 只负责表达**。这是 AI 应用的通用架构，L20 的 Agent 也是这个思路的延伸。
2. **两次外部调用的编排顺序**：先调天气 API 拿结构化 JSON → 再把 JSON 拼进 Prompt 让 AI 转成一句口语化的话。
3. **数据注入模板**：`以下是{city}的实时天气数据：{json}。请根据数据，用一句话输出城市+温度+天气状况，口语化表达`。
4. **参数校验**：城市名为空直接 400 返回，不要浪费一次 AI 调用。
5. **幻觉防护**：约束里加 `只能使用给定的数据，不得编造`。

---

## 三、流程图

```mermaid
flowchart TD
    A["输入城市名"] --> B["校验城市并调用天气服务"]
    B --> C{"成功拿到可用天气字段？"}
    C -->|是| D["把温度和天气交给AI组织一句话"]
    D -->|成功| E["返回播报及其依据"]
    C -->|否| F["说明城市无效或服务失败"]
    D -->|失败或超时| F
```

---

## 四、架构图

```mermaid
flowchart LR
    P["L03 职责分工"]
    P --- R0["server/routes/weather.js<br/>接收城市并安排两次调用"]
    P --- R1["server/services/weather.js<br/>处理天气地址、鉴权和响应字段"]
    P --- R2["server/services/ai.js<br/>新增chat接口，保留callLLM兼容L01"]
```

要点：一后端连两个外部服务，先后顺序由代码编排；AI 全程不接触网络，只加工已给数据。

---

## 五、思维导图

```mermaid
mindmap
  root((L03 天气查询AI工具))
    第三方API接入
      注册与Key申请
      HTTP请求封装
      响应字段解析
    数据与AI编排
      先取真实数据
      数据注入Prompt
      AI只负责表达
    参数校验
      城市名非空
      400 快速失败
    异常分支
      城市不存在
      天气API故障
      AI调用失败
```

---

## 六、代码骨架

```
ai-shop/server/
├── services/
│   ├── ai.js           # L01 已有: chat()
│   └── weather.js      # 本课新建: 封装天气API查询
└── routes/
    └── weather.js      # 本课新建: GET /api/weather
```

---

## 七、代码示例及逐行讲解

**先升级 server/services/ai.js 的公共接口**

沿用 L01 目标版本中的 `client`、`MODEL` 和 `SYSTEM_PROMPT`，用下面的函数和导出替换原 `callLLM()` 与 `module.exports`。本课新增 `chat()`；同时预留 L04 的 `maxTokens`、L20 的完整响应 `complete()`，后续示例都依赖这一接口。

```js
async function complete(messages, { maxTokens, tools, timeoutMs = 30000 } = {}) {
  const params = { model: MODEL, messages };
  if (maxTokens !== undefined) params.max_tokens = maxTokens;
  if (tools !== undefined) params.tools = tools;
  return client.chat.completions.create(params, { timeout: timeoutMs, maxRetries: 0 });
}
async function chat(messages, options = {}) {
  const response = await complete(messages, options);
  const answer = response.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('模型未返回有效文本');
  return answer;
}
function callLLM(question) {
  return chat([
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: question },
  ]);
}
module.exports = { callLLM, chat, complete };
```

`callLLM()` 保持已有页面可用；`chat()` 返回文本；`complete()` 返回 SDK 完整响应供工具调用读取 `tool_calls`。所选模型是否支持工具调用、视觉、结构化输出须分别核对，兼容文本接口不代表支持所有能力。

**server/services/weather.js（接口适配示意，不能直接请求）**

```js
async function getWeather(city) {                        // 1
  const key = process.env.WEATHER_KEY;                   // 2
  const url = `https://api.example.com/weather?city=${encodeURIComponent(city)}&key=${key}`; // 3
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error('天气服务请求失败');                          // 4
  const data = await res.json();                         // 5
  if (data.code !== 200) throw new Error('城市不存在');   // 6
  return { temp: data.temp, text: data.text };           // 7
}
module.exports = { getWeather };                         // 8
```

逐行讲解：
1. 定义查询函数，接收城市名。
2. 天气服务的 Key 同样放 .env。
3. `api.example.com` 是占位域名；必须根据实际服务商文档替换地址、鉴权和响应字段，不能作为可运行地址。拼 URL；`encodeURIComponent` 处理中文城市名，防止乱码。
4. 本课程统一使用仓库固定的 Node 24；fetch 同时检查 HTTP 状态并设置10秒超时。
5. 响应体解析成 JSON。
6. 业务码不对（查不到城市）就抛错，让路由层的 catch 接住。
7. 只挑需要的字段返回（温度、天气文字），不把整包数据漏给下游。
8. 导出供路由使用。

**server/routes/weather.js**

```js
const express = require('express');                                  // 1
const router = express.Router();                                     // 2
const { getWeather } = require('../services/weather');               // 3
const { chat } = require('../services/ai');                          // 4

router.get('/weather', async (req, res) => {                     // 5
  const { city } = req.query;                                        // 6
  if (!city) return res.status(400).json({ code: 1, msg: '请输入城市' }); // 7
  try {
    const w = await getWeather(city);                                // 8
    const answer = await chat([                                      // 9
      { role: 'system', content: '你是天气播报员，只能使用给定的数据，不得编造' },
      { role: 'user', content: `以下是${city}的实时天气数据：${JSON.stringify(w)}。请用一句话输出城市+温度+天气状况，口语化表达` },
    ]);
    res.json({ code: 0, data: { report: answer } });                 // 10
  } catch (err) {
    res.status(err.message === '城市不存在' ? 404 : 502).json({ code: 1, msg: err.message === '城市不存在' ? err.message : '服务异常，请稍后再试' }); // 11
  }
});
module.exports = router;                                             // 12
```

逐行讲解：
1-4. 引入 express 路由器和两个服务（天气、AI）。
5. GET 接口，参数从 `req.query` 取。
6-7. 快速失败：城市为空直接 400。
8. 第一步编排：先拿真实天气数据。
9. 第二步编排：数据注入 Prompt。system 里写死「不得编造」做幻觉防护；user 里拼数据并明确输出格式。
10. 成功返回 AI 润色后的一句话。
11. 错误分支区分「城市不存在」和其他异常，给用户友好提示而不是 500 裸错误。
12. 导出路由，在 app.js 里 `app.use('/api', require('./routes/weather'))` 挂载。

---

## 八、常见问题与易错点

| 现象 | 原因 | 解决 |
| :--- | :--- | :--- |
| 中文城市名请求失败 | URL 里的中文没编码 | 用 `encodeURIComponent(city)` |
| AI 编造天气数据 | Prompt 没约束 | system 加「只能使用给定的数据，不得编造」 |
| 天气 API 挂了接口返回 500 裸错误 | 没有兜底 catch | try/catch + 友好 msg |
| 先调 AI 后调天气，顺序反了 | 编排思路不清 | 记住口诀：先数据后表达 |
| Key 写死在 URL 里并提交 | 密钥管理不当 | 全部进 .env |

---

## 九、小结与自测题

**一句话小结**：本课学会了 AI 应用最核心的编排模式——「代码取真实数据、AI 只负责表达」，并用三重错误分支（城市不存在 / 天气API挂 / AI挂）保证接口健壮。

**自测题**
1. 为什么不让大模型直接回答天气？
2. 两次外部调用的正确顺序是什么？
3. 如何防止 AI 编造天气数据？
4. 本课接口要兜住哪三种错误分支？

**参考答案**
1. 大模型没有实时数据，直接答要么过时要么幻觉编造。
2. 先调天气 API 拿结构化真实数据，再把数据注入 Prompt 让 AI 润色表达。
3. 在 Prompt（尤其是 system）里加约束「只能使用给定的数据，不得编造」。
4. 城市不存在（参数级）、天气 API 故障（上游级）、AI 调用失败（模型级）。

## 十、费曼复述与独立验证

1. 为什么不能只问模型“北京现在多少度”？
2. 为什么天气服务和AI服务分成两个模块？
3. chat(messages)与原callLLM(question)的输入有什么区别？

**独立变化题**：天气已获取但AI不可用时，设计直接返回结构化天气的降级方案，并说明界面如何标注。

合上代码，重画本文的思维导图、流程图和架构图；指出一个输入、一个输出和一个失败分支。按[费曼验收](../02-费曼复述与结课验收.md)记录讲不清的位置，查阅后再讲一次。参考答案仅用于核对，不作为自己的复述稿。

## 十一、练习起点与商品迁移

先做[本课starter](../../ai-shop/learning/starters/L03/README.md)，再查本文答案。迁移任务：原天气案例继续用于理解；本starter为必做迁移题，查询统一商品而不是复制天气路由。

错误说法：让AI查一查就等于有了实时事实。 修正方向：必须明确事实数据源；模型只组织给定资料，结果还需检查。 用当前用例留下预测、实际结果与第二次复述，不仅抄正确说法。

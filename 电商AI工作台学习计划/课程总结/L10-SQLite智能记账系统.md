# L10 · SQLite智能记账系统 — 课后总结

> 初学者先读[本课学习单](../逐课学习/L10-SQLite智能记账系统.md)。本文件保留完整参考和原理回顾，建议自己尝试后再查；现有答案不能代替本人改动和讲述。

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L10（第 10 课 / 共 10 课，阶段一收官）
> **对应文件**：ai-shop · `server/utils/sqlite.js`、`server/routes/records.js`

> **实践入口**：[运行、示例边界与交付模板](../01-实践与验收约定.md)。本总结为课后目标；未标注“完整模块”的代码为接线片段，需补齐导入、页面元素与模块导出。必做／选做以阶段计划为准。

---

## 一、课程整体说明

### 1.1 学习目标
- 引入 **SQLite** 存储记账，掌握建表、增查、聚合统计；旧笔记迁移另做
- 练习「AI 输出 JSON → 代码解析入库」的完整闭环

### 1.2 核心概念（大白话版）

| 概念 | 大白话解释 |
| :--- | :--- |
| SQLite | 单文件、零配置的嵌入式数据库，个人项目首选 |
| 建表 | 定义一张表有哪些列（字段）和类型 |
| raw_text 留原文 | 永远保存用户原话，方便排查 AI 解析错误 |
| JSON.parse 容错 | AI 爱在 JSON 外加围栏和解释，先移除完整围栏，再解析并校验字段 |
| 注入当前日期 | 把「今天是业务时区的当前日期」写进 Prompt，AI 才能算清「今天/昨天」 |
| GROUP BY | SQL 的分组统计：按类别/按天求和 |

---

## 二、知识要点回顾

1. **SQLite 选型理由**：单文件、零配置、API 简单。`sqlite3` npm 包是回调风格，包一层 Promise 更顺手。
2. **建表设计**：`records(id, amount_cents INTEGER, date TEXT, category TEXT, raw_text TEXT, created_at)`——**永远保留 raw_text 原文**，方便排查 AI 解析错误。
3. **AI JSON 输出容错三板斧**：① Prompt 给 JSON 示例：`输出JSON：{"amount":"25.00","date":"2026-11-10","category":"餐饮"}`；② 完整 JSON／围栏解析后校验金额、日期和类别（AI 爱加 ```json 围栏和多余解释）；③ 解析失败把原文返回用户请求人工确认。
4. **日期解析**：在 Prompt 里注入当前日期——`今天是业务时区的当前日期。从这句话中提取金额、日期、类别...`。这是 Prompt 注入上下文的经典技巧。
5. **聚合统计**：`SELECT category, SUM(amount_cents) ... GROUP BY category`；AI 负责解析，SQL 负责统计——各干各的强项。

---

## 三、流程图

```mermaid
flowchart TD
    A["输入一笔自然语言支出"] --> B["注入上海业务日期并请求JSON"]
    B --> C{"金额日期类别均合法？"}
    C -->|是| D["用参数化SQL保存整数分记录"]
    D -->|成功| E["按日或月查询并返回汇总"]
    C -->|否| F["返回人工确认或数据库服务错误"]
    D -->|失败或超时| F
```

---

## 四、架构图

```mermaid
flowchart LR
    P["L10 职责分工"]
    P --- R0["server/utils/records.js<br/>计算业务日期并校验模型字段"]
    P --- R1["server/utils/sqlite.js<br/>初始化数据库并封装查询"]
    P --- R2["server/routes/records.js<br/>解析请求、保存账目、按日月汇总"]
```

要点：存储层（SQLite）承接解析层（AI JSON 解析）的产出，统计层（SQL 聚合）消费数据；raw_text + 人工兜底是 AI 应用容错的标准范式。

---

## 五、思维导图

```mermaid
mindmap
  root((L10 SQLite记账))
    SQLite基础
      单文件零配置
      sqlite3包
      Promise封装
    建表设计
      records表字段
      raw_text留原文
      created_at时间戳
    AI结构化解析
      JSON示例Prompt
      注入当前日期
      JSON与字段校验
      失败人工兜底
    聚合统计
      GROUP BY分类
      按天汇总
      前端图表
```

---

## 六、代码骨架

```
ai-shop/server/
├── utils/
│   └── sqlite.js       # 本课新建: 建库建表 + Promise 封装
├── routes/
│   └── records.js      # 本课新建: 记账 + 统计
└── data/
    └── records-v2.db      # SQLite 数据库文件（自动生成）
```

---

## 七、代码示例及逐行讲解

以下是目标实现，新建本节三个模块，并按 L03 约定以 `/api` 挂载路由。安装 `pnpm add sqlite3`；先创建独立练习数据库。旧版 `amount REAL` 数据库需另行备份、迁移，`CREATE TABLE IF NOT EXISTS` 不会更新已有表结构。

**server/utils/records.js（完整模块：日期与结构校验）**

```js
const CATEGORIES = ['餐饮', '交通', '购物', '居住', '其他'];
function invalid() {
  const err = new Error('金额、日期或类别不合法，请人工确认');
  err.status = 422;
  return err;
}
function todayInShanghai(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = type => parts.find(p => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
function parseRecord(raw) {
  if (typeof raw !== 'string') throw invalid();
  const cleaned = raw.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1');
  let info;
  try { info = JSON.parse(cleaned); } catch { throw invalid(); }
  if (!info || typeof info !== 'object' || Array.isArray(info) ||
      typeof info.amount !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(info.amount) ||
      !validDate(info.date) || !CATEGORIES.includes(info.category)) throw invalid();
  const [yuan, fraction = ''] = info.amount.split('.');
  const amountCents = Number(yuan) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > 100000000) throw invalid();
  return { amount_cents: amountCents, date: info.date, category: info.category };
}
module.exports = { todayInShanghai, validDate, parseRecord, CATEGORIES };
```

- 业务日期使用 `Asia/Shanghai`；`created_at` 仍用 UTC 时间戳。北京时间 2026-11-12 00:30 必须得到 `2026-11-12`，不能直接用 `toISOString().slice(0, 10)` 取业务日期。
- JSON 可解析只说明语法合法；金额类型、范围、真实日历日期和类别还需校验。只接受完整 JSON 或完整 Markdown 围栏，不用贪婪正则从解释文字里猜对象。
- 金额由十进制字符串转换为整数分，避免用浮点元做累计。本课只记录单笔正数支出；退款、多笔、外币、含糊日期需人工补充，不能默默猜测。

**server/utils/sqlite.js（完整模块）**

```js
const sqlite3 = require('sqlite3');
const fs = require('node:fs');
const path = require('node:path');
const folder = path.join(__dirname, '../data');
fs.mkdirSync(folder, { recursive: true });
let db;
const ready = new Promise((resolve, reject) => {
  db = new sqlite3.Database(path.join(folder, 'records-v2.db'), err => {
    if (err) return reject(err);
    db.run(`CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      raw_text TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`, err => err ? reject(err) : resolve());
  });
});
async function run(sql, params = []) {
  await ready;
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      err ? reject(err) : resolve({ lastID: this.lastID });
    });
  });
}
async function all(sql, params = []) {
  await ready;
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
  });
}
module.exports = { ready, run, all };
```

数据库初始化完成后再监听端口：入口调用 `ready.then(() => app.listen(PORT)).catch(() => { console.error('数据库初始化失败'); process.exitCode = 1; })`，替换原来的 `app.listen`。目录创建和建库错误也应由启动入口捕获，不能带着不可用的数据库继续服务。

**server/routes/records.js（完整模块）**

```js
const express = require('express');
const { chat } = require('../services/ai');
const { run, all } = require('../utils/sqlite');
const { todayInShanghai, validDate, parseRecord, CATEGORIES } = require('../utils/records');
const router = express.Router();

router.post('/records', async (req, res) => {
  const { text } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
    return res.status(400).json({ code: 1, msg: '请输入不超过2000字的记账内容' });
  }
  try {
    const today = todayInShanghai();
    const raw = await chat([
      { role: 'system', content: `今天是${today}，时区Asia/Shanghai。提取一笔人民币支出，` +
        `输出JSON，amount必须为十进制字符串，date为YYYY-MM-DD，category从${CATEGORIES.join('/')}选择。` +
        '无法确定或有多笔时输出null，不猜测。示例：{"amount":"25.00","date":"' + today + '","category":"餐饮"}' },
      { role: 'user', content: text },
    ]);
    const info = parseRecord(raw);
    const result = await run(
      'INSERT INTO records (amount_cents,date,category,raw_text,created_at) VALUES (?,?,?,?,?)',
      [info.amount_cents, info.date, info.category, text, new Date().toISOString()],
    );
    res.status(201).json({ code: 0, data: { id: result.lastID, ...info } });
  } catch (err) {
    if (err.status === 422) {
      return res.status(422).json({ code: 1, msg: err.message, data: { raw_text: text } });
    }
    res.status(500).json({ code: 1, msg: '记账服务异常，请稍后重试' });
  }
});

router.get('/records', async (req, res) => {
  try {
    const records = await all('SELECT * FROM records ORDER BY date DESC, id DESC');
    res.json({ code: 0, data: records });
  } catch {
    res.status(500).json({ code: 1, msg: '记录读取失败' });
  }
});

router.get('/records/stats', async (req, res) => {
  const { range = 'day', date = todayInShanghai() } = req.query;
  const isDay = range === 'day' && validDate(date);
  const isMonth = range === 'month' && typeof date === 'string' &&
    /^\d{4}-\d{2}$/.test(date) && validDate(`${date}-01`);
  if (!isDay && !isMonth) {
    return res.status(400).json({ code: 1, msg: 'day需YYYY-MM-DD，month需YYYY-MM' });
  }
  try {
    const args = [isDay ? 10 : 7, date];
    const categories = await all(
      'SELECT category,SUM(amount_cents) AS total_cents FROM records WHERE substr(date,1,?)=? GROUP BY category', args);
    const daily = await all(
      'SELECT date,SUM(amount_cents) AS total_cents FROM records WHERE substr(date,1,?)=? GROUP BY date ORDER BY date', args);
    res.json({ code: 0, data: { categories, daily } });
  } catch {
    res.status(500).json({ code: 1, msg: '统计读取失败' });
  }
});
module.exports = router;
```

入口新增 `app.use('/api', require('./routes/records'))`。日查询使用 `?range=day&date=2026-11-12`，月查询使用 `?range=month&date=2026-11`；响应金额单位统一为分，前端展示时再格式化为元。

**必做验收**：

- 固定系统时间验证上海凌晨日期；验证闰年 `2028-02-29` 合法、`2026-02-30` 非法。
- 模拟 AI 返回 `null`、数组、缺金额、负数、超大数或非法类别：返回 422 且数据库不新增；AI 抛错和数据库故障均有服务错误响应。
- 插入跨月固定记录：11月12日餐饮100分、11月13日餐饮200分、12月1日购物900分。11月12日日统计为100分，11月月统计为300分，排除12月；空月份返回两个空数组。
- `"0.10"` 与 `"0.20"` 入库合计必须为30分。相同内容重复提交仍会形成两条记录，幂等防重属于后续业务扩展。

---

## 八、常见问题与易错点

| 现象 | 原因 | 解决 |
| :--- | :--- | :--- |
| JSON.parse 直接抛异常 | AI 输出带 ```json 围栏/解释 | 解析完整 JSON／围栏，再做字段与业务校验 |
| 「今天」被解析成错误日期 | Prompt 没注入当前日期 | user 消息开头写明「今天是xxxx-xx-xx」 |
| 数据解析错了没法查 | 只存了解析结果 | 建表保留 raw_text 原文字段 |
| 程序崩在数据库回调里 | 初始化或查询错误没接住 | 等待 ready，所有查询包装 Promise 并捕获 |
| SQL 注入风险 | 拼字符串构造 SQL | 全部用 ? 占位符传参 |

---

## 九、小结与自测题

**一句话小结**：阶段一收官课——从 JSON 文件升级到 SQLite，跑通「自然语言 → AI 输出 JSON → 容错解析 → 入库 → SQL 统计」完整闭环；「raw_text 留原文 + 解析失败人工兜底」是 AI 应用容错的标准范式。

**自测题**
1. 建表时为什么必须保留 raw_text 字段？
2. AI JSON 输出容错的三板斧是什么？
3. 「今天买午饭花了25元」中的「今天」是怎么被正确解析成日期的？
4. GROUP BY 在本课统计里的作用是什么？

**参考答案**
1. AI 解析可能出错，保留用户原话才能回溯排查、也支持人工确认后重新解析。
2. ① Prompt 给 JSON 字段示例；② 解析完整 JSON／围栏并校验字段（不从解释文字中猜对象）；③ 解析失败把原文返回用户人工确认。
3. 按业务时区计算今天并注入 Prompt，AI 提取后再做真实日期校验；含糊表达交由人工确认。
4. 按类别把所有记录分组求和（SUM(amount_cents)），得到「每类花了多少」的统计；按日／月筛选后另返回每日合计。

## 十、费曼复述与独立验证

1. AI提取与SQL统计分别适合做什么？
2. JSON.parse成功为什么仍不能直接入库？
3. 业务日期与UTC创建时间有什么区别？

**独立变化题**：增加“按类别筛选账目”，写出参数校验、SQL条件和一条跨月回归样例。

合上代码，重画本文的思维导图、流程图和架构图；指出一个输入、一个输出和一个失败分支。按[费曼验收](../02-费曼复述与结课验收.md)记录讲不清的位置，查阅后再讲一次。参考答案仅用于核对，不作为自己的复述稿。

## 十一、练习起点与商品迁移

先做[本课starter](../../ai-shop/learning/starters/L10/README.md)，再查本文答案。迁移任务：支出可保留product_id关联采购商品；另做商品价格持久化迁移，不能把记账表当商品表。

错误说法：JSON.parse成功就可以直接入库。 修正方向：语法合法仍需类型、范围、真实日期与业务规则校验。 用当前用例留下预测、实际结果与第二次复述，不仅抄正确说法。

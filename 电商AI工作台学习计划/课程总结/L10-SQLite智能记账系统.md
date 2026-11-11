# L10 · SQLite智能记账系统 — 课后总结

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L10（第 10 课 / 共 10 课，阶段一收官）
> **对应文件**：ai-shop · `server/utils/sqlite.js`、`server/routes/records.js`

---

## 一、课程整体说明

### 1.1 学习目标
- 从 JSON 文件升级到 **SQLite** 数据库，掌握建表、增查、聚合统计
- 练习「AI 输出 JSON → 代码解析入库」的完整闭环

### 1.2 核心概念（大白话版）

| 概念 | 大白话解释 |
| :--- | :--- |
| SQLite | 单文件、零配置的嵌入式数据库，个人项目首选 |
| 建表 | 定义一张表有哪些列（字段）和类型 |
| raw_text 留原文 | 永远保存用户原话，方便排查 AI 解析错误 |
| JSON.parse 容错 | AI 爱在 JSON 外加围栏和解释，先正则抠出 {...} 再解析 |
| 注入当前日期 | 把「今天是2026-11-10」写进 Prompt，AI 才能算清「今天/昨天」 |
| GROUP BY | SQL 的分组统计：按类别/按天求和 |

---

## 二、知识要点回顾

1. **SQLite 选型理由**：单文件、零配置、API 简单。`sqlite3` npm 包是回调风格，包一层 Promise 更顺手。
2. **建表设计**：`records(id, amount REAL, date TEXT, category TEXT, raw_text TEXT, created_at)`——**永远保留 raw_text 原文**，方便排查 AI 解析错误。
3. **AI JSON 输出容错三板斧**：① Prompt 给 JSON 示例：`输出JSON：{"amount":25,"date":"2026-11-10","category":"餐饮"}`；② 正则提取 `{...}` 再 parse（AI 爱加 ```json 围栏和多余解释）；③ 解析失败把原文返回用户请求人工确认。
4. **日期解析**：在 Prompt 里注入当前日期——`今天是2026-11-10。从这句话中提取金额、日期、类别...`。这是 Prompt 注入上下文的经典技巧。
5. **聚合统计**：`SELECT category, SUM(amount) ... GROUP BY category`；AI 负责解析，SQL 负责统计——各干各的强项。

---

## 三、流程图

```mermaid
flowchart TD
    A[POST /api/records<br/>自然语言: 今天买午饭花25元] --> B[Prompt 注入当前日期<br/>+ JSON 示例]
    B --> C[大模型输出 JSON 字符串]
    C --> D{正则抠出 {...} 后 parse 成功?}
    D -- 失败 --> E1[把原文返回 用户人工确认补字段]
    D -- 成功 --> E2[INSERT INTO records<br/>含 raw_text 原文]
    E2 --> F[返回 {code:0}]
    G[GET /api/records/stats] --> H[SQL GROUP BY<br/>按类/按天 SUM]
    H --> I[返回统计数据]
```

---

## 四、架构图

```mermaid
graph LR
    A[前端记账页<br/>输入框+流水+条形图] --> B[Express 路由<br/>/api/records]
    B -->|自然语言| C[AI 服务层<br/>输出JSON+日期注入]
    C -->|JSON 解析容错| D[sqlite.js<br/>Promise 封装]
    D --> E[(records.db<br/>单文件数据库)]
    B -->|统计| F[SQL GROUP BY<br/>聚合查询]
    F --> E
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
      正则提取容错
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
    └── records.db      # SQLite 数据库文件（自动生成）
```

---

## 七、代码示例及逐行讲解

**server/utils/sqlite.js**

```js
const sqlite3 = require('sqlite3');                            // 1
const db = new sqlite3.Database('./server/data/records.db');   // 2

db.run(`CREATE TABLE IF NOT EXISTS records (                   // 3
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL,
  date TEXT,
  category TEXT,
  raw_text TEXT,
  created_at TEXT
)`);

function run(sql, params = []) {                               // 4
  return new Promise((resolve, reject) =>
    db.run(sql, params, function (err) {                       // 5
      err ? reject(err) : resolve({ lastID: this.lastID });    // 6
    }));
}

function all(sql, params = []) {                               // 7
  return new Promise((resolve, reject) =>
    db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows)));
}

module.exports = { run, all };                                 // 8
```

逐行讲解：
1-2. 打开（不存在则自动创建）数据库文件——SQLite 就是一个普通文件。
3. 建表：IF NOT EXISTS 保证重复启动不报错；amount 用 REAL（金额可有小数）；raw_text 存用户原话。
4-6. 把回调风格的 run 包成 Promise：成功时把新插入行的 id 传出去。
7. all 是查询多行，同样包成 Promise。
8. 以后业务代码 `await run(...)` / `await all(...)`，写起来清爽。

**server/routes/records.js（记账核心）**

```js
router.post('/api/records', async (req, res) => {              // 1
  const { text } = req.body;                                   // 2
  if (!text) return res.status(400).json({ code: 1, msg: '缺少内容' });

  const today = new Date().toISOString().slice(0, 10);         // 3
  const raw = await chat([
    { role: 'user', content:
      `今天是${today}。从这句话中提取金额、日期、类别，` +       // 4
      `输出JSON：{"amount":25,"date":"${today}","category":"餐饮"}。只输出JSON：${text}` },
  ]);

  const match = raw.match(/\{[\s\S]*\}/);                      // 5
  if (!match) {                                                // 6
    return res.json({ code: 1, msg: '无法解析，请人工确认', data: { raw_text: text } });
  }
  try {
    const info = JSON.parse(match[0]);                         // 7
    await run(
      'INSERT INTO records (amount, date, category, raw_text, created_at) VALUES (?,?,?,?,?)',
      [info.amount, info.date, info.category, text, new Date().toISOString()], // 8
    );
    res.json({ code: 0, data: info });                         // 9
  } catch (err) {
    res.json({ code: 1, msg: '解析异常，请人工确认', data: { raw_text: text } }); // 10
  }
});

router.get('/api/records/stats', async (req, res) => {         // 11
  const rows = await all(
    'SELECT category, SUM(amount) AS total FROM records GROUP BY category ORDER BY total DESC' // 12
  );
  res.json({ code: 0, data: rows });
});
```

逐行讲解：
1-2. 接收自然语言记账文本。
3. 取今天日期——**这是日期解析的关键输入**。
4. Prompt 注入当前日期 + JSON 字段示例，让 AI 输出规范的 JSON（相对日期「今天/昨天」才有参照物）。
5. **容错第一板斧落地**：不管 AI 在 JSON 外面加了 ```json 围栏还是解释文字，正则把第一个 {...} 抠出来。
6. 抠不出来就别硬猜——把原文返回，让用户人工确认（人工兜底）。
7. parse 抠出来的 JSON。
8. 入库 SQL 用 `?` 占位符防注入；raw_text 原文一并保存，出问题能回溯。
9-10. parse 也可能抛异常，同样走人工兜底分支。
11-12. 统计接口：GROUP BY category 求和、降序——AI 负责解析，SQL 负责统计。

---

## 八、常见问题与易错点

| 现象 | 原因 | 解决 |
| :--- | :--- | :--- |
| JSON.parse 直接抛异常 | AI 输出带 ```json 围栏/解释 | 先正则抠 {...} 再 parse |
| 「今天」被解析成错误日期 | Prompt 没注入当前日期 | user 消息开头写明「今天是xxxx-xx-xx」 |
| 数据解析错了没法查 | 只存了解析结果 | 建表保留 raw_text 原文字段 |
| 程序崩在数据库回调里 | 回调风格错误没接住 | sqlite3 包 Promise + try/catch |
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
2. ① Prompt 给 JSON 字段示例；② 正则抠出 {...} 再 parse（防围栏和解释）；③ 解析失败把原文返回用户人工确认。
3. 在 Prompt 里注入「今天是xxxx-xx-xx」作为参照，AI 据此把相对日期换算成真实日期。
4. 按类别把所有记录分组求和（SUM(amount)），得到「每类花了多少」的统计，降序展示。

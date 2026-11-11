# L07 · 本地JSON笔记存储 — 课后总结

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L07（第 7 课 / 共 10 课）
> **对应文件**：ai-shop · `server/utils/db.js`、`server/routes/notes.js`、`server/data/notes.json`

---

## 一、课程整体说明

### 1.1 学习目标
- 掌握 Node `fs` 模块读写 JSON 文件的封装套路
- 给前 6 课的工具们补上「持久化」能力

### 1.2 核心概念（大白话版）

| 概念 | 大白话解释 |
| :--- | :--- |
| 持久化 | 数据存到硬盘，刷新页面、重启服务都不丢 |
| 全量读改写 | 读整个文件 → 修改 → 整个写回去；数据量小时够用 |
| 并发写坏 | 两个请求同时写一个文件，互相覆盖甚至写坏 JSON |
| Promise 串行队列 | 让写操作排成一队依次执行，最简单的并发保护 |
| RESTful | 接口命名规范：GET 列表、GET :id 单条、POST 新建、DELETE 删除 |
| AI 关键词 | 存笔记前让 AI 提取一个核心词当分类标识 |

---

## 二、知识要点回顾

1. **JSON 存储封装**：`utils/db.js` 提供 `readData()` / `writeData(arr)`；所有写操作用「读全量 → push → 写全量」。数据量小时够用，L10 换 SQLite。
2. **并发写坏文件**：多个请求同时写会互相覆盖甚至写坏 JSON。最简保护：写操作串行化（Promise 队列）。理解这个问题，就理解了为什么要上数据库。
3. **AI 产出结构化字段**：存笔记前先问 AI 提取 1 个核心关键词——`为当前笔记提取1个核心关键词，作为分类标识，只输出关键词本身`。该字段在 L08 升级为标签数组。
4. **RESTful 统一**：`GET /api/notes` 列表（按时间倒序）、`GET /api/notes/:id` 单条、（进阶）`DELETE /api/notes/:id`。

---

## 三、流程图

```mermaid
flowchart TD
    A[POST /api/notes<br/>content 笔记内容] --> B{content 非空?}
    B -- 否 --> E1[400 缺少内容]
    B -- 是 --> C[调 AI 提取核心关键词]
    C --> D[组装笔记对象<br/>id/type/content/keyword/createdAt]
    D --> F[进入写队列 排队等待]
    F --> G[读全量 notes.json]
    G --> H[push 新笔记]
    H --> I[写回全量文件]
    I --> J[返回 {code:0, data:新笔记}]
    K[GET /api/notes] --> L[读全量 按时间倒序返回]
```

---

## 四、架构图

```mermaid
graph LR
    A[前端各工具页<br/>摘要/语音笔记等] -->|保存为笔记| B[Express 路由<br/>/api/notes]
    B -->|先问AI| C[AI 服务层<br/>提取关键词]
    B -->|读写走队列| D[utils/db.js<br/>readData / writeData]
    D --> E[(server/data/<br/>notes.json)]
```

要点：所有工具共用一个存储层；写操作经串行队列落盘，避免并发写坏。

---

## 五、思维导图

```mermaid
mindmap
  root((L07 JSON笔记存储))
    fs文件读写
      readData 封装
      writeData 封装
      全量读改写模式
    数据结构
      笔记对象字段
      id与时间戳
      type 类型标记
    并发安全
      写覆盖问题
      Promise串行队列
      为何需要数据库
    RESTful接口
      列表查询
      单条查询
      删除接口
```

---

## 六、代码骨架

```
ai-shop/server/
├── utils/
│   └── db.js           # 本课新建: readData / writeData + 写队列
├── routes/
│   └── notes.js        # 本课新建: 笔记增查删
└── data/
    └── notes.json      # 数据文件（首次写入自动创建）
```

---

## 七、代码示例及逐行讲解

**server/utils/db.js**

```js
const fs = require('fs');                                   // 1
const path = require('path');                               // 2
const FILE = path.join(__dirname, '../data/notes.json');    // 3

let queue = Promise.resolve();                              // 4

function readData() {                                       // 5
  if (!fs.existsSync(FILE)) return [];                      // 6
  return JSON.parse(fs.readFileSync(FILE, 'utf-8'));        // 7
}

function writeData(arr) {                                   // 8
  queue = queue.then(() =>                                  // 9
    fs.promises.writeFile(FILE, JSON.stringify(arr, null, 2)) // 10
  );
  return queue;                                             // 11
}

module.exports = { readData, writeData };                   // 12
```

逐行讲解：
1-2. fs 负责文件读写，path 拼跨平台安全的路径。
3. 数据文件固定位置：server/data/notes.json。
4. **串行队列核心**：queue 是一条 Promise 链，每个写操作排队挂在链尾。
5-7. 读数据：文件不存在返回空数组（首次运行不报错），否则解析 JSON。
8-11. 写数据：不直接写，而是 `queue.then(...)` 排队——前一个写完才开始下一个，彻底避免并发互相覆盖。
10. `JSON.stringify(arr, null, 2)` 带缩进写入，文件可读性好。
12. 导出两个函数。

**server/routes/notes.js**

```js
router.post('/api/notes', async (req, res) => {             // 1
  const { type = 'text', content } = req.body;              // 2
  if (!content) return res.status(400).json({ code: 1, msg: '缺少内容' }); // 3
  try {
    const keyword = (await chat([                           // 4
      { role: 'user', content: `为当前笔记提取1个核心关键词，作为分类标识，只输出关键词本身：${content}` },
    ])).trim().slice(0, 20);                                // 5

    const note = {                                          // 6
      id: Date.now().toString(),                            // 7
      type, content, keyword,
      createdAt: new Date().toISOString(),                  // 8
    };
    const arr = readData();                                 // 9
    arr.push(note);                                         // 10
    await writeData(arr);                                   // 11
    res.json({ code: 0, data: note });                      // 12
  } catch (err) {
    res.json({ code: 1, msg: '保存失败' });                  // 13
  }
});

router.get('/api/notes', (req, res) => {                    // 14
  const list = readData().sort((a, b) =>                    // 15
    b.createdAt.localeCompare(a.createdAt));
  res.json({ code: 0, data: list });
});

router.get('/api/notes/:id', (req, res) => {                // 16
  const note = readData().find(n => n.id === req.params.id); // 17
  if (!note) return res.json({ code: 1, msg: '笔记不存在' });
  res.json({ code: 0, data: note });
});
```

逐行讲解：
1-3. 新建笔记接口：内容为空直接 400。
4. 存之前先让 AI 提取核心关键词——AI 顺带产出结构化字段。
5. 清洗 AI 输出：去首尾空白、防超长截到 20 字。
6-8. 组装笔记对象：id 用时间戳字符串（简单够用）、createdAt 用标准时间。
9-11. 经典「全量读改写」：读数组 → push → 排队写回。
14-15. 列表接口：按 createdAt 倒序（localeCompare 比较字符串时间），最新的在前。
16-17. 单条接口：按 id 查找，RESTful 风格 `:id` 从路径参数取。

---

## 八、常见问题与易错点

| 现象 | 原因 | 解决 |
| :--- | :--- | :--- |
| 快速连存后 JSON 文件打不开 | 并发写互相覆盖 | 写操作进 Promise 串行队列 |
| 首次运行读文件报错 | notes.json 还不存在 | readData 里判断文件不存在返回 [] |
| 列表顺序乱 | 没排序或字符串比较方式不对 | 按 createdAt 倒序用 localeCompare |
| AI 关键词带引号换行 | AI 输出没清洗 | trim + slice，必要时再过滤标点 |
| 刷新页面数据丢失 | 只存在前端变量里 | 所有工具页接入「保存为笔记」走后端 |

---

## 九、小结与自测题

**一句话小结**：本课用 fs 封装了「全量读改写」的 JSON 持久化，用 Promise 串行队列挡住并发写坏，并首次让 AI 产出结构化字段（关键词）；JSON 方案的极限正是 L10 上 SQLite 的理由。

**自测题**
1. 「全量读改写」是哪三步？适合什么规模的数据？
2. 并发写会出什么问题？最简保护方案是什么？
3. 笔记对象有哪些字段？keyword 字段在下一课会怎么升级？
4. 本课的接口遵循了什么风格？列举三个。

**参考答案**
1. 读全量 → 修改（push）→ 写回全量；适合个人项目的小数据量。
2. 多请求同时写会互相覆盖甚至写坏 JSON；用 Promise 队列把写操作串行化。
3. id、type、content、keyword、createdAt；keyword 在 L08 升级为最多 3 个的标签数组。
4. RESTful：GET /api/notes 列表、GET /api/notes/:id 单条、POST /api/notes 新建（进阶 DELETE 删除）。

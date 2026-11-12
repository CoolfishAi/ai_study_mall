# L07 · 本地JSON笔记存储 — 课后总结

> 初学者先读[本课学习单](../逐课学习/L07-本地JSON笔记存储.md)。本文件保留完整参考和原理回顾，建议自己尝试后再查；现有答案不能代替本人改动和讲述。

> **所属阶段**：阶段一 · 基础AI能力筑基（L01-L10）
> **课程序号**：L07（第 7 课 / 共 10 课）
> **对应文件**：ai-shop · `server/utils/db.js`、`server/routes/notes.js`、`server/data/notes.json`

> **实践入口**：[运行、示例边界与交付模板](../01-实践与验收约定.md)。本总结为课后目标；未标注“完整模块”的代码为接线片段，需补齐导入、页面元素与模块导出。必做／选做以阶段计划为准。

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
| Promise 串行队列 | 让写操作排成一队依次执行，单进程内的并发保护；整个读改写须排队 |
| RESTful | 接口命名规范：GET 列表、GET :id 单条、POST 新建、DELETE 删除 |
| AI 关键词 | 存笔记前让 AI 提取一个核心词当分类标识 |

---

## 二、知识要点回顾

1. **JSON 存储封装**：`utils/db.js` 提供 `readData()` / `updateData(mutator)`；所有写操作用「读全量 → push → 写全量」。数据量小时够用，L10 换 SQLite。
2. **并发写坏文件**：多个请求同时写会互相覆盖甚至写坏 JSON。最简保护：完整读改写串行化（Promise 队列）。理解这个问题，就理解了为什么要上数据库。
3. **AI 产出结构化字段**：存笔记前先问 AI 提取 1 个核心关键词——`为当前笔记提取1个核心关键词，作为分类标识，只输出关键词本身`。该字段在 L08 升级为标签数组。
4. **RESTful 统一**：`GET /api/notes` 列表（按时间倒序）、`GET /api/notes/:id` 单条、（进阶）`DELETE /api/notes/:id`。

---

## 三、流程图

```mermaid
flowchart TD
    A["提交笔记内容"] --> B["校验内容并提取关键词"]
    B --> C{"数据文件可读取且内容合法？"}
    C -->|是| D["把完整读改写放入同一个队列"]
    D -->|成功| E["替换文件并返回已保存笔记"]
    C -->|否| F["保留坏文件并报告保存失败"]
    D -->|失败或超时| F
```

---

## 四、架构图

```mermaid
flowchart LR
    P["L07 职责分工"]
    P --- R0["server/routes/notes.js<br/>处理保存、列表和单条查询"]
    P --- R1["server/utils/db.js<br/>异步读取与单进程读改写队列"]
    P --- R2["server/data/notes.json<br/>保存笔记数组，不保存密钥"]
```

要点：所有工具共用一个存储层；写操作经串行队列落盘，避免并发写坏。

---

## 五、思维导图

```mermaid
mindmap
  root((L07 JSON笔记存储))
    fs文件读写
      readData 封装
      updateData完整读改写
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
│   └── db.js           # 本课新建: readData / updateData + 写队列
├── routes/
│   └── notes.js        # 本课新建: 笔记增查删
└── data/
    └── notes.json      # 数据文件（首次写入自动创建）
```

---

## 七、代码示例及逐行讲解

本节为本课完成后的目标实现；AI 调用沿用 L03 引入的 `chat(messages)`。路由文件内只写资源路径，在入口以 `/api` 挂载。

**server/utils/db.js（完整模块）**

```js
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const FILE = path.join(__dirname, '../data/notes.json');
let queue = Promise.resolve();

async function load() {
  try {
    const data = JSON.parse(await fs.readFile(FILE, 'utf8'));
    if (!Array.isArray(data)) throw new Error('笔记文件必须是数组');
    return data;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err; // 损坏、权限错误不能伪装成空数据
  }
}

function readData() {
  return queue.then(() => load());
}

function updateData(mutator) {
  const operation = queue.then(async () => {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    const data = await load(); // 读、修改、写都在同一个队列任务里
    const result = await mutator(data);
    const temp = `${FILE}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(temp, JSON.stringify(data, null, 2), { flag: 'wx' });
      await fs.rename(temp, FILE); // 完整写入后再替换，避免读到半份 JSON
    } finally {
      await fs.rm(temp, { force: true });
    }
    return result;
  });
  queue = operation.catch(() => {}); // 维持队列可用；调用者仍收到本次失败
  return operation;
}

module.exports = { readData, updateData };
```

- `load()` 只把文件不存在视为首次空数据，解析失败保留原文件并报告错误。
- 仅把 `writeFile` 排队不够：两个请求可能先读到同一旧数组，后写覆盖先写。`updateData()` 把整个读改写操作排队。
- 临时文件与目标文件位于同一目录，写完后替换。这个教学实现适用于单进程，不提供跨进程锁，也不承诺断电后的持久性；多进程部署前迁到数据库。
- AI 请求应在进入队列前完成，避免占用写队列等待上游服务。

**server/routes/notes.js（完整模块）**

```js
const express = require('express');
const { randomUUID } = require('node:crypto');
const { chat } = require('../services/ai');
const { readData, updateData } = require('../utils/db');
const router = express.Router();

router.post('/notes', async (req, res) => {
  const { type = 'text', content } = req.body || {};
  if (typeof content !== 'string' || !content.trim() || content.length > 10000 ||
      !['text', 'summary', 'audio', 'image'].includes(type)) {
    return res.status(400).json({ code: 1, msg: '笔记内容或类型不合法' });
  }
  try {
    const keyword = (await chat([
      { role: 'user', content: `提取1个核心关键词，只输出关键词：${content}` },
    ])).trim().slice(0, 20);
    const note = {
      id: randomUUID(), type, content: content.trim(), keyword,
      createdAt: new Date().toISOString(),
    };
    await updateData(notes => { notes.push(note); });
    res.status(201).json({ code: 0, data: note });
  } catch (err) {
    res.status(500).json({ code: 1, msg: '保存失败，请稍后重试' });
  }
});

router.get('/notes', async (req, res) => {
  try {
    const list = (await readData()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ code: 0, data: list });
  } catch (err) {
    res.status(500).json({ code: 1, msg: '读取失败，请稍后重试' });
  }
});

router.get('/notes/:id', async (req, res) => {
  try {
    const note = (await readData()).find(n => n.id === req.params.id);
    if (!note) return res.status(404).json({ code: 1, msg: '笔记不存在' });
    res.json({ code: 0, data: note });
  } catch (err) {
    res.status(500).json({ code: 1, msg: '读取失败，请稍后重试' });
  }
});

module.exports = router;
```

入口新增 `app.use('/api', require('./routes/notes'))`，放在 404 处理之前。`readData()` 现在是异步接口，后续 L08 的调用也必须 `await`。

**必做验收**：并发保存 10 条，最终恰好新增 10 条且 ID 唯一；让一次修改函数抛错后，下一次保存仍成功；预先写入损坏 JSON，接口报错且不覆盖原文件。只验证“JSON 能打开”不足以证明数据没有丢失。

---

## 八、常见问题与易错点

| 现象 | 原因 | 解决 |
| :--- | :--- | :--- |
| 快速连存后 JSON 文件打不开 | 并发写互相覆盖 | 整个读改写进队列，失败后队列可继续 |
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
2. 多请求同时写会互相覆盖甚至写坏 JSON；用 Promise 队列把完整读改写串行化，限制在单进程使用。
3. id、type、content、keyword、createdAt；keyword 在 L08 升级为最多 3 个的标签数组。
4. RESTful：GET /api/notes 列表、GET /api/notes/:id 单条、POST /api/notes 新建（进阶 DELETE 删除）。

## 十、费曼复述与独立验证

1. 前端数组、服务端变量和磁盘文件的寿命分别是什么？
2. 只把写文件排队为什么还可能丢记录？
3. 单进程队列为什么不能保护两个服务进程同时写？

**独立变化题**：给保存操作增加一个无需AI的source字段，并说明应该由哪层接收、校验和落盘。

合上代码，重画本文的思维导图、流程图和架构图；指出一个输入、一个输出和一个失败分支。按[费曼验收](../02-费曼复述与结课验收.md)记录讲不清的位置，查阅后再讲一次。参考答案仅用于核对，不作为自己的复述稿。

## 十一、练习起点与商品迁移

先做[本课starter](../../ai-shop/learning/starters/L07/README.md)，再查本文答案。迁移任务：原笔记结构新增product_id；商品创建前这是资料草稿，不提前谎称已写入products表。

错误说法：只把writeFile排队就不会丢记录。 修正方向：完整读、改、写都须排队；多进程还需数据库或跨进程协调。 用当前用例留下预测、实际结果与第二次复述，不仅抄正确说法。

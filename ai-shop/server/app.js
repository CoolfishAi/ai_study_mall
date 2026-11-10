// L01 服务入口（已写好，重点看注释理解结构）
require('dotenv').config();
const express = require('express');
const app = express();

// 注意顺序：express.json() 必须在路由之前
// 否则 req.body 永远是 undefined —— 本课第一坑
app.use(express.json());

// 静态目录（L02 的前端页面将放在这里，先占位）
app.use(express.static('public'));

// 挂载对话路由
app.use('/api', require('./routes/chat'));

// 兜底 404
app.use((req, res) => {
  res.status(404).json({ code: 1, msg: '接口不存在' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`L01 对话服务已启动: http://localhost:${PORT}`);
});

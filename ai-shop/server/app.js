// L01 服务入口：创建应用与监听端口分开，便于本地HTTP回归。
require('dotenv').config();
const express = require('express');
const path = require('node:path');

function createApp() {
  const app = express();
  // JSON解析先于路由，过大或损坏的请求交由末尾的错误中间件处理。
  app.use(express.json({ limit: '1mb' }));

  // L02静态页面；绝对路径避免工作目录改变时找不到资源。
  app.use(express.static(path.join(__dirname, '../public')));
  app.use('/api', require('./routes/chat'));

  app.use((req, res) => {
    res.status(404).json({ code: 1, msg: '接口不存在' });
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status === 400 || err.status === 413 ? err.status : 500;
    const msg = status === 400 ? '请求格式错误' : status === 413 ? '请求内容过大' : '服务异常';
    res.status(status).json({ code: 1, msg });
  });
  return app;
}

if (require.main === module) {
  try {
    const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT必须是1到65535的整数');
    }
    createApp().listen(port, () => {
      console.log(`L01 对话服务已启动: http://localhost:${port}`);
    }).on('error', err => {
      console.error('服务监听失败：', err.code || '未知错误');
      process.exitCode = 1;
    });
  } catch (err) {
    console.error('服务启动失败：', err.message);
    process.exitCode = 1;
  }
}

module.exports = { createApp };

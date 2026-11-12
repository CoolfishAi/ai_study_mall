'use strict';

const express = require('express');
const { ExerciseTodo } = require('../../contracts.cjs');

// L01 只有单轮 question；callLLM 自己构造 system 和 user 消息。
function createModel(callLLM) {
  return { async generate(input) {
    const messages = Array.isArray(input) ? input : input && input.messages;
    if (!Array.isArray(messages) || messages.length !== 2 ||
        messages[0]?.role !== 'system' || typeof messages[0].content !== 'string' ||
        messages[1]?.role !== 'user' || typeof messages[1].content !== 'string') {
      throw new Error('L01 需要一条 system 和一条 user 消息');
    }
    return callLLM(messages[1].content);
  } };
}

function createApp({ execute = require('../../starters/L01/exercise.cjs').execute, callLLM } = {}) {
  // 延迟加载：测试可以注入服务；正常运行复用项目既有模型服务。
  const model = createModel(callLLM || require('../../../server/services/ai').callLLM);
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.post('/api/chat', async (req, res) => {
    try {
      const result = await execute(req.body, { model, todo: message => new ExerciseTodo(message) });
      if (!result || !Number.isInteger(result.status) || result.status < 200 || result.status > 599 ||
          !result.body || typeof result.body !== 'object' || Array.isArray(result.body)) throw new Error('invalid result');
      return res.status(result.status).json(result.body);
    } catch (error) {
      if (error && error.code === 'EXERCISE_TODO') {
        return res.status(501).json({ code: 1, msg: 'L01 练习尚未实现，请先完成 exercise.cjs 的 TODO' });
      }
      return res.status(500).json({ code: 1, msg: '练习执行失败，请检查实现' });
    }
  });
  app.use((req, res) => res.status(404).json({ code: 1, msg: '接口不存在' }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status === 400 || err.status === 413 ? err.status : 500;
    res.status(status).json({ code: 1, msg: status === 400 ? '请求格式错误' : status === 413 ? '请求内容过大' : '服务异常' });
  });
  return app;
}

if (require.main === module) {
  try {
    const app = createApp(); // 模型服务加载 dotenv 后再读取端口，与参考应用一致。
    const port = process.env.PORT === undefined ? 3002 : Number(process.env.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT必须是1到65535的整数');
    app.listen(port, '127.0.0.1', () => console.log(`L01 练习桥接：http://127.0.0.1:${port}`))
      .on('error', error => { console.error('监听失败：', error.code || '未知错误'); process.exitCode = 1; });
  } catch {
    console.error('桥接启动失败：请检查模型环境配置、PORT及依赖；不要输出密钥');
    process.exitCode = 1;
  }
}
module.exports = { createApp, createModel };

// L01：先校验输入，再调用模型；上游异常统一返回502。

const express = require('express');
const { callLLM } = require('../services/ai');

const router = express.Router();

// 统一响应格式（L02 前端会直接复用这套约定）
//   成功：{ code: 0, data: { answer } }
//   失败：{ code: 1, msg: '原因' }

router.post('/chat', async (req, res) => {
  const { question } = req.body || {};
  if (typeof question !== 'string' || !question.trim() || question.length > 2000) {
    return res.status(400).json({ code: 1, msg: '请输入不超过2000字的问题' });
  }
  try {
    const answer = await callLLM(question.trim());
    res.json({ code: 0, data: { answer } });

  } catch {
    // 不把上游错误正文、用户问题或凭据写入日志和响应。
    console.error('[chat] AI请求失败');
    res.status(502).json({ code: 1, msg: 'AI服务异常，请稍后重试' });
  }
});

module.exports = router;

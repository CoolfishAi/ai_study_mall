// L01 核心练习文件：对话路由
// 任务：完成 TODO-3 和 TODO-4，让 POST /api/chat 可用且健壮

const express = require('express');
const { callLLM } = require('../services/ai');

const router = express.Router();

// 统一响应格式（L02 前端会直接复用这套约定）
//   成功：{ code: 0, data: { answer } }
//   失败：{ code: 1, msg: '原因' }

router.post('/chat', async (req, res) => {
  // TODO-3：参数校验（先校验再调 AI，不浪费一次计费调用）
  //   1. 从 req.body 取出 question
  //   2. 如果 question 不是非空字符串，返回 400：
  //      res.status(400).json({ code: 1, msg: 'question 不能为空' })
  const { question } = req.body;
  if (!question) {
    res.status(400).json({ code: 1, msg: 'question 不能为空' })
    return;
  }
  try {
    // TODO-4：调用 AI 服务并返回成功响应
    //   1. await callLLM(question)
    //   2. 返回 { code: 0, data: { answer } }
    // res.json({ code: 0, data: { answer: 'TODO' } });
    const answer = await callLLM(question)
    res.json({ code: 0, data: { answer } });

  } catch (err) {
    // 已经写好：上游 AI 异常时的统一兜底（体会「不让 500 裸奔」）
    console.error('[chat] AI调用失败:', err.message);
    res.status(500).json({ code: 1, msg: 'AI服务异常，请稍后重试' });
  }
});

module.exports = router;

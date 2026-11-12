// L01：配置只在服务端读取，callLLM(question) 返回有效的回答文本。
require('dotenv').config();
const OpenAI = require('openai');

// 密钥全部走环境变量（今天的红线：代码里不出现任何明文 Key）
// 优先使用 DeepSeek（配置了 DEEPSEEK_API_KEY 即生效），否则回退 Z.ai
const hasDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
const prefix = hasDeepSeek ? 'DEEPSEEK' : 'ZAI';
const apiKey = process.env[`${prefix}_API_KEY`]?.trim();
const baseURL = process.env[`${prefix}_BASE_URL`]?.trim();
const MODEL = process.env[`${prefix}_MODEL`]?.trim();

if (!apiKey || !baseURL || !MODEL) {
  throw new Error(`请补齐 ${prefix}_API_KEY、${prefix}_BASE_URL 和 ${prefix}_MODEL`);
}

try {
  const url = new URL(baseURL);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
} catch {
  throw new Error(`${prefix}_BASE_URL 必须是有效的 HTTP(S) 地址`);
}

const timeout = process.env.LLM_TIMEOUT_MS === undefined
  ? 30000
  : Number(process.env.LLM_TIMEOUT_MS);
if (!Number.isInteger(timeout) || timeout < 100 || timeout > 120000) {
  throw new Error('LLM_TIMEOUT_MS 必须是100到120000的整数');
}

const client = new OpenAI({
  apiKey,
  baseURL,
  timeout,
  maxRetries: 0, // L01 每次只发一个上游请求，避免重试延长等待或重复计费。
});

// 极简助手的系统人设 —— Prompt 四要素的第一次落地
const SYSTEM_PROMPT =
  '你是极简助手，只回答问题核心，不输出多余内容，不输出客套话。';

/**
 * 调用大模型，返回纯文本回答
 * @param {string} question 用户问题
 * @returns {Promise<string>} AI 回答文本
 */
async function callLLM(question) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: question },
  ];

  const response = await client.chat.completions.create({ model: MODEL, messages });
  const choice = response.choices?.[0];
  const answer = choice?.message?.content;
  if (choice?.finish_reason === 'length') throw new Error('模型回答被截断');
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('模型未返回有效文本');
  return answer.trim();
}

module.exports = { callLLM };

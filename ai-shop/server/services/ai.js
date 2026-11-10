// L01 核心练习文件：AI 调用服务
// 任务：完成 TODO-1 和 TODO-2，让 callLLM(question) 能返回 AI 回答文本

require('dotenv').config();
const OpenAI = require('openai');

// 密钥全部走环境变量（今天的红线：代码里不出现任何明文 Key）
// 优先使用 DeepSeek（配置了 DEEPSEEK_API_KEY 即生效），否则回退 Z.ai
const hasDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);

const client = new OpenAI({
  apiKey: hasDeepSeek ? process.env.DEEPSEEK_API_KEY : process.env.ZAI_API_KEY,
  baseURL: hasDeepSeek ? process.env.DEEPSEEK_BASE_URL : process.env.ZAI_BASE_URL,
});

// DeepSeek 也兼容 OpenAI 协议
const MODEL = hasDeepSeek
  ? process.env.DEEPSEEK_MODEL || 'deepseek-chat'
  : process.env.ZAI_MODEL;

// 极简助手的系统人设 —— Prompt 四要素的第一次落地
const SYSTEM_PROMPT =
  '你是极简助手，只回答问题核心，不输出多余内容，不输出客套话。';

/**
 * 调用大模型，返回纯文本回答
 * @param {string} question 用户问题
 * @returns {Promise<string>} AI 回答文本
 */
async function callLLM(question) {
  // TODO-1：组装 messages 数组（两种角色）
  //   1. system 角色：内容用上面的 SYSTEM_PROMPT
  //   2. user 角色：内容是参数 question
  // 提示：messages 是一个数组，每个元素形如 { role: 'xxx', content: 'xxx' }
  const messages = [
    // 在这里写你的代码
    { role: 'system', content: SYSTEM_PROMPT},
    { role: 'user',   content: question }
  ];

  // TODO-2：发起对话请求并取出回答文本


  //   1. 调用 client.chat.completions.create({ model, messages })
  //      model 用上面的 MODEL（DeepSeek 即 deepseek-chat）
  const response = await client.chat.completions.create({model:MODEL,messages});
  //   2. 从响应中取出回答文本：响应.choices[0].message.content
  //   3. 用 return 把文本返回
  // 提示：注意取值层级是 choices -> [0] -> message -> content
  // const answer = null; // 替换这一行
  const answer = response.choices[0].message.content;

  return answer;
}

module.exports = { callLLM };

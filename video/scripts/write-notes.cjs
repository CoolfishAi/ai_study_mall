'use strict';
// Explicit editorial export; timeline.json remains the timing/text source.
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname,'..');
const timeline = require('../lessons/timeline.json');
const props = { L01:'问题与回答数据卡', L15:'a、b、c三项任务卡', L20:'带call-1编号的工具申请与回执' };
const actions = {
 L01:['问题卡进入，远景中露出客户端、后端与模型位置','question卡沿第1次HTTP到入口','依次高亮app.js和chat.js；空白/类型/长度检查逐项出现','user消息与system规则分列，messages沿第2次HTTP进入模型','回答卡从模型回到ai.js，下方显示取出的answer','回答进入响应JSON，返回卡沿第1次HTTP回到客户端','切到question空格样例，路径在chat.js截止，400落在返回侧','已发生模型调用后，错误沿ai.js回到chat.js，502返回','停留在空白问题，手动暂停提示与回讲义任务出现'],
 L15:['三个任务卡横排，两个工作位进入','a与b进入工作位，c留在等待区','两条进度独立推进，active保持2','b以rejected归位，c进入空出的工作位','a、c陆续归位，保留输入索引位置','结果按a/b/c展示，已结束/成功/失败分开计数','保留两个工作位与预测题，手动暂停后回核心验证'],
 L20:['问题卡对准模型与代码工具之间的路径','模型生成check_stock申请和call-1编号','工具名与JSON参数通过代码校验','queryStock连向商品存储，stock:3返回','tool回执携同一call-1编号回到消息列表','模型第二次基于回执回答，model=2、tool=1','未知工具申请在白名单截止，422和tool=0出现','库存3→7预测题，提示闭卷标注执行者与消息顺序'],
};
for (const [id,lesson] of Object.entries(timeline)) {
 const dir = path.join(base,'lessons',id);
 fs.writeFileSync(path.join(dir,'brief.md'),`# ${id} 教学简报\n\n一句话主张：${lesson.thesis}。\n\n受众：只有少量前端基础的AI初学者。目标：从记工具名变为能追踪数据和指出失败出口。\n\n结构：具体结果→逐步追踪→有因果的失败→手动暂停预测→实际验证。原因：时序与职责是本片要解决的理解卡点。\n\n核心视觉对象：${props[id]}。1920×1080，30fps，${lesson.duration}秒；静音，文字分步解说，教学示意，非运行录像。\n\n观看前后使用相同预测问题；本人学习状态保持待验收。\n`);
 let script=`# ${id} · ${lesson.title} · ${lesson.duration}秒\n\n主张：${lesson.thesis}。\n\n静音教学版。以下文字是画面解说；没有合成配音。中文按语义分段，每个术语随动作解释。\n\n| 时间 | 主画面文字 | 分步解说 | 要保留的因果 |\n| --- | --- | --- | --- |\n`;
 let storyboard=`# ${id} 分镜与时间轴\n\n${lesson.duration}秒，30fps。JSON时间轴为单一来源；下表由当前代码数据导出。形状是教学示意，动画秒数不代表实际耗时。\n\n| 时间 | 画面动作 | 贯穿对象 | 主要文字 | 画面间关系 |\n| --- | --- | --- | --- | --- |\n`;
 lesson.sections.forEach((s,i)=> {
  script+=`| ${s.start}–${s.end}秒 | ${s.title} | ${s.explain} | ${s.insight} |\n`;
  storyboard+=`| ${s.start}–${s.end}秒 | ${actions[id][i]} | ${props[id]} | ${s.title} | ${i===0?'进入本课具体输入':'同一数据对象继续推进；文字与焦点在本幕替换'} |\n`;
 });
 storyboard+='\n## 画面与阅读约束\n\n保持模块位置稳定，箭头与文字标明传递对象。主标题至少52像素，关键数据至少28像素；代码块限定行数，长文本折行。阅读区与数据移动区分开。最后的预测需要观看者手动暂停，没有自动评分。\n\n素材：代码绘制的HTML/SVG、CourseSans本地字体，许可见public/fonts/OFL.txt。静音版所有动作保持无音效，与简报一致。\n';
 fs.writeFileSync(path.join(dir,'script.md'),script);
 fs.writeFileSync(path.join(dir,'storyboard.md'),storyboard);
}
console.log('Exported three briefs, scripts and storyboards from current timeline.');

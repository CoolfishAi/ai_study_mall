# 教学事实与素材来源

各课facts.json由scripts/facts.cjs从当前仓库案例与代码生成，记录内容哈希。没有调用真实模型、用户凭据或学生未完成的exercise。

- L01：learning/starters/L01/cases.json、server/app.js、server/routes/chat.js、server/services/ai.js。正常模型调用1次，空白400且模型0次，上游失败502；客户端→后端、后端→模型两次HTTP。
- L15：learning/starters/L15/cases.json。三项a/b/c，b失败，limit=2，结果按a/b/c返回，实际案例契约item=3、max_active=2。动画调度秒数为示意，不代表服务真实10毫秒延时。
- L20：learning/starters/L20/cases.json与learning/context.cjs。成功model=2/tool=1，stock=3及product-store来源；更新案例stock=7；未知工具422且tool=0。工具申请与回执通过tool_call_id配对。

分辨率、帧率、90/84/96秒为制作规格，不是业务性能数据。动画中“已结束”“成功”“失败”计数是所选案例的确定性时序示例。

图形由HTML/SVG代码绘制；所有示例均标注为教学演示。字体来自Google Fonts的Noto Sans SC，按SIL OFL许可制作子集并随附许可，不使用真实品牌图像或声音。

## 三课易混点与同题复测

| 课程 | 两个易混点 | 观看前与关闭后都回答 |
| --- | --- | --- |
| L01 | 三个文件不等于三次HTTP；模型输出字符串不等于客户端响应JSON | 问题只有空格时，停止文件、状态与模型调用次数分别是什么？ |
| L15 | Promise.all汇总不自动限流；处理结束100%不等于全部成功 | b先失败，c是否要等a？完成顺序改变是否会改变结果数组顺序？ |
| L20 | 模型申请工具不等于已经执行；模型组织语言不等于库存事实来源 | 库存3改7后谁读取？未知工具停在哪里？申请与回执为什么都要有call-1？ |

L20画面中的source来自课程成功结果约定，由后端标注查询来源；queryStock本身读取product_id和stock。工具消息必须JSON序列化，代码负责将本次查询结果与来源传递回模型。

# L01、L15、L20 教学动画

供只有少量前端基础的AI初学者观看的静音流程动画。视频工程独立于ai-shop；学习者直接打开[动画观看目录](../电商AI工作台学习计划/动画/README.md)，不必安装制作依赖。

## 维护者运行

工作目录为仓库的video/。Node 24.22.2、pnpm 10.33.0；Remotion系列包4.0.534、React 19.2.0，精确版本以本包及独立锁文件为准。

```powershell
cd E:\project\ai_project\video
pnpm install --frozen-lockfile
pnpm studio
```

预览入口 http://localhost:3300 ，按终端实际输出确认。3300已避开本仓库3000/3101及本机另一个项目使用的3200。端口冲突时指定可用端口，保留其他项目进程。

Studio的Lessons可选L01、L15、L20；Scenes可单独检查职责图；Posters可导出封面。每片1920×1080、30fps，依次90、84、96秒。静音版用文字分步讲解，适合主动暂停和重画。

```powershell
pnpm check
pnpm render:smoke
pnpm render:review
pnpm render:final
pnpm release
pnpm check:media
```

smoke只输出每课首、中、末三帧。review输出540p审片MP4与关键帧；final输出1080p成片与关键帧。命令末尾可加L01仅处理该课。渲染顺序执行，默认并发截图2，可用REMOTION_CONCURRENCY指定1–8；本轮正式版使用4。out/全部忽略。未指定浏览器时按Remotion默认流程准备，首次需要下载。已有Edge时可在当前PowerShell设置：

```powershell
$env:REMOTION_BROWSER_EXECUTABLE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
```

release需要本机ffmpeg、ffprobe，可用FFMPEG、FFPROBE环境变量指定。三课final视频都完成并通过内容检查与人工审片后才能发布。每次final同时记录当时源版本与输出哈希，release会拒绝源内容或导出文件后来变化的旧记录。命令逐帧解码核对规格，按实际输入色彩范围与矩阵转换为BT.709有限范围yuv420p、faststart MP4，复核交付编码，生成WebP封面，再写入版本索引。JPEG捕获的中间文件可能是yuvj420p，以正式资源的解码结果为准。正式资源位于课程动画assets目录，不依赖out/缓存，没有上传外部服务。

## 修改与检查

- lessons/timeline.json是分步文字与时间轴的来源；修改后运行`pnpm notes`同步简报、脚本、分镜。
- facts.json来自原始案例与参考代码；`pnpm facts:check`发现漂移后先审阅，再用`pnpm facts:write`显式更新。重新算哈希不能替代内容审阅。
- `pnpm check:content`核对事实、连续时间轴、字体覆盖，以及L15每一帧的并发上限和工作位占用。
- lessons/manifest.json绑定源内容、MP4/封面哈希、规格和检查范围。来源变化会拒绝旧ready状态，必须复核再渲染。
- `pnpm check:assets`核对存在性、版本、哈希和faststart；`pnpm check:media`另完整解码核对帧数、时长与编码。这些检查不能替代视觉审片。
- 修改逐课正文后，在ai-shop/运行`pnpm docs:build`和`pnpm docs:check`。保留原三类SVG及学生TODO。

## 直接观看

使用[动画目录](../电商AI工作台学习计划/动画/README.md)中的MP4。需要浏览器播放器时运行`pnpm watch`，打开终端显示的地址。服务器只监听127.0.0.1:3301，直接用浏览器视频控件播放，支持拖动所需Range请求，不依赖Remotion。

## 字体与来源

图形用HTML/SVG绘制，来源见[facts.md](./facts.md)，制作简报见[CREATIVE.md](./CREATIVE.md)。本地CourseSans是Noto Sans SC子集，附[OFL许可](./public/fonts/OFL.txt)，来源与哈希记录在public/fonts/metadata.json。没有远程字体加载。维护者安装Python fonttools、brotli后，用`python scripts/subset-font.py 原字体TTF路径`重新生成，再检查和渲染。观看者无需Python。

动画是教学示意。发布不能证明本人会写、真实模型已接入或后续业务已实现；学习验收仍须亲手练习、独立修改和费曼复述。

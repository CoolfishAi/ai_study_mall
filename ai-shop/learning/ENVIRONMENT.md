# 本地环境与文件约定

## 准备

仓库根目录包含课程教材和 `ai-shop/` 应用；应用的 `package.json`、锁文件和命令在 `ai-shop/`。下面命令从仓库根目录开始，在 PowerShell 中执行：

```powershell
node --version
pnpm --version
cd ai-shop
pnpm install --frozen-lockfile
pnpm learn:verify
```

使用 Node.js **24.22.2** 和 pnpm **10.33.0**。`package.json` 保留 Volta 的 Node 版本配置并声明 pnpm 版本；请先用 Volta 或其他版本管理工具安装相应 Node，再安装或启用对应 pnpm，执行上面的版本命令确认。此次环境实际验证的版本分别为 `v24.22.2` 和 `10.33.0`。锁文件是依赖安装依据，不需因配置本地环境而升级依赖。`learn:verify` 只检查材料，不代表课程练习完成。

## 本地模拟与真实服务

`learning/` 的核心练习使用固定素材和隔离内存，不需要真实模型密钥，也不证明真实模型或数据库已接通。推荐先在`ai-shop/`运行`pnpm dev:demo`，同时启动本机固定响应服务与现有L01参考后端，不覆盖`.env`；详见[一键演示说明](./DEMO.md)。完成个人核心练习后按[HTTP桥接说明](./bridges/L01/README.md)验证自己的exercise。

若要手动观察两个进程的配置，可在 `ai-shop/` 的两个 PowerShell 终端分别执行（先停止一键演示，避免端口冲突）：

```powershell
# 终端 A
pnpm learn:mock
```

```powershell
# 终端 B：仅当前终端及其子进程生效
$env:DEEPSEEK_API_KEY='LOCAL_DEMO_ONLY'
$env:DEEPSEEK_BASE_URL='http://127.0.0.1:3101'
$env:DEEPSEEK_MODEL='local-fixture-model'
$env:LLM_TIMEOUT_MS='1000'
pnpm dev
```

模拟服务默认绑定 `127.0.0.1:3101`，可用 `LEARNING_MOCK_PORT` 修改；修改后应用的模拟地址也要对应调整。模拟响应不是实际模型结果。关闭终端结束本次临时环境变量；若在同一终端切换真实服务，先清除这些变量或打开新终端，避免进程环境覆盖 `.env`。

真实服务配置以 `ai-shop/.env.example` 为字段模板，首次使用时在 `ai-shop/` 创建自己的 `.env`，填入服务商提供的密钥、地址和模型名；已有 `.env` 时保留并自行检查，**不要覆盖**：

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

应用优先使用非空 `DEEPSEEK_API_KEY` 对应的 DeepSeek 配置，否则使用 Z.ai 配置；`PORT` 为应用端口，`LLM_TIMEOUT_MS` 为单次请求超时。真实调用需要有效账号和网络，可能产生费用；是否成功需实际联调确认。`.env.example` 只放占位值；真实密钥只放本地 `.env` 或安全注入进程环境，不提交、截图或粘贴到日志和学习记录中。启动应用时从 `ai-shop/` 运行，确保 dotenv 找到该目录的配置。

## 本地文件放置

- `ai-shop/runtime/` 留给后续实际运行产生的本地 SQLite／数据库文件及其 `-wal`、`-shm`、`-journal` 等伴随文件、临时上传和运行数据；此目录整体被 Git 忽略。课程接入持久化时需明确配置实际路径，并自行处理备份与迁移；目前的练习内存存储不会因此变成持久数据库。
- 仓库根目录 `personal/` 放个人录音、截图和学习记录，整体被 Git 忽略。不要把需要提交的教材或课程样本放在那里。
- `ai-shop/dist/`、`build/`、`coverage/` 是被忽略的构建及测试产物目录。课程 `learning/fixtures/` 中的 SVG、JSON，`learning/schema/` 中的 SQL 及教材仍可正常跟踪。

Git 忽略规则不会自动取消已跟踪文件；提交前仍应检查暂存内容，避免把个人数据或密钥加入版本库。

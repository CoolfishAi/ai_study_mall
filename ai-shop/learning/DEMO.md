# 本地 fixture 演示

在 `ai-shop` 目录运行 `pnpm dev:demo`。启动器运行真实 Express 后端，并将模型请求指向本机固定响应服务；这是模拟演示，不调用真实模型，也不能证明真实模型可用。不会修改个人 `.env`，后端使用本地专用假密钥和独立工作目录。

默认后端地址为 `http://127.0.0.1:3000`，模拟服务地址为 `http://127.0.0.1:3101`。可通过 `DEMO_PORT` 和 `DEMO_MOCK_PORT` 设置不同的 1–65535 端口。启动成功后终端会打印 POST 示例；PowerShell 也可使用：

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3000/api/chat -ContentType 'application/json' -Body '{"question":"hello"}'
```

问题改为 `模拟：失败` 或 `模拟：超时` 可体验接口错误处理。Ctrl+C 停止演示；Windows 强制终止启动器时，后端通过 IPC 断开退出。端口被占用时启动失败，请选择其他端口。

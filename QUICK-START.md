# 快速开始指南

## 5分钟上手

### 1. 环境要求
- Node.js >= 16.0.0
- npm >= 7.0.0

### 2. 安装
```bash
git clone https://github.com/sendwealth/message-hub.git
cd message-hub
npm install
```

### 3. 配置
```bash
cp .env.example .env
```

编辑 `.env`：
```bash
DISCORD_TOKEN=your-discord-bot-token
TELEGRAM_TOKEN=your-telegram-bot-token
```

### 4. 启动
```bash
npm start
```

### 5. 测试
```bash
curl http://localhost:3005/health
```

## 下一步

- [API文档](API-DOCS.md)
- [部署指南](DEPLOYMENT.md)

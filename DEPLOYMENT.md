# 部署指南

## Docker部署

### 1. 配置环境
```bash
cp .env.example .env
# 编辑 .env 文件
```

### 2. 一键部署
```bash
chmod +x deploy.sh
./deploy.sh
```

### 3. 验证
```bash
curl http://localhost:3005/health
```

## PM2部署

```bash
npm install -g pm2
pm2 start src/index.js --name message-hub
pm2 save
```

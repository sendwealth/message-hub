# API文档

## 基础信息

**Base URL**: `http://localhost:3005/api/v1`

## 认证

所有API请求需要JWT认证：
```
Authorization: Bearer <token>
```

## 端点

### 1. 健康检查

**GET** `/health`

**响应**:
```json
{
  "status": "ok",
  "uptime": 3600,
  "timestamp": "2026-03-10T13:00:00.000Z"
}
```

### 2. 同步消息

**POST** `/sync`

**请求**:
```json
{
  "source": {
    "platform": "discord",
    "channelId": "123456"
  },
  "target": {
    "platform": "telegram",
    "channelId": "789012"
  },
  "content": "Hello World"
}
```

**响应**:
```json
{
  "success": true,
  "messageId": "msg_xxx"
}
```

### 3. 获取统计

**GET** `/stats`

**响应**:
```json
{
  "messages": {
    "total": 1000,
    "success": 950,
    "failed": 50
  },
  "platforms": ["discord", "telegram"]
}
```

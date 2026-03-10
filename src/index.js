// Message Hub - 完整版
// 文件: src/index.js

require('dotenv').config();
const express = require('express');
const MessageRouter = require('./core/MessageRouter');
const MessageQueue = require('./core/MessageQueue');
const MessageStore = require('./core/MessageStore');
const DiscordAdapter = require('./adapters/DiscordAdapter');
const TelegramAdapter = require('./adapters/TelegramAdapter');

class MessageHub {
  constructor() {
    this.app = express();
    this.router = new MessageRouter();
    this.queue = new MessageQueue();
    this.store = new MessageStore();
    this.discord = new DiscordAdapter();
    this.telegram = new TelegramAdapter();
    
    this.setupExpress();
  }

  setupExpress() {
    this.app.use(express.json());

    // 根路径
    this.app.get('/', (req, res) => {
      res.json({
        name: 'Message Hub',
        version: '1.0.0',
        description: '跨平台消息同步平台',
        docs: '/api/v1',
        health: '/health'
      });
    });

    // 健康检查
    this.app.get('/health', (req, res) => {
      const stats = this.router.getStats();
      res.json({
        status: 'ok',
        service: 'Message Hub',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        platforms: {
          discord: this.discord.ready ? 'connected' : 'disconnected',
          telegram: this.telegram.ready ? 'connected' : 'disconnected'
        },
        stats: stats
      });
    });

    // API 信息
    this.app.get('/api/v1', (req, res) => {
      res.json({
        name: 'Message Hub API',
        version: '1.0.0',
        description: '跨平台消息同步平台 API',
        endpoints: {
          health: 'GET /health',
          platforms: 'GET /api/v1/platforms',
          routes: 'POST /api/v1/routes',
          send: 'POST /api/v1/send',
          channels: 'GET /api/v1/channels/:platform'
        }
      });
    });

    // 平台列表
    this.app.get('/api/v1/platforms', (req, res) => {
      res.json({
        platforms: [
          {
            id: 'discord',
            name: 'Discord',
            status: this.discord.ready ? 'connected' : 'disconnected',
            features: ['send', 'receive', 'format_convert']
          },
          {
            id: 'telegram',
            name: 'Telegram',
            status: this.telegram.ready ? 'connected' : 'disconnected',
            features: ['send', 'receive', 'format_convert']
          },
          {
            id: 'slack',
            name: 'Slack',
            status: 'coming_soon',
            features: ['send', 'receive']
          }
        ]
      });
    });

    // 创建路由规则
    this.app.post('/api/v1/routes', (req, res) => {
      try {
        const route = req.body;
        const routeId = this.router.addRoute(route);
        
        res.json({
          success: true,
          routeId: routeId,
          message: '路由规则已创建'
        });
      } catch (error) {
        res.status(500).json({
          error: '创建失败',
          message: error.message
        });
      }
    });

    // 获取频道列表
    this.app.get('/api/v1/channels/:platform', async (req, res) => {
      try {
        const { platform } = req.params;
        let channels = [];

        if (platform === 'discord') {
          channels = await this.discord.getChannels();
        } else if (platform === 'telegram') {
          channels = await this.telegram.getChats();
        }

        res.json({
          platform: platform,
          channels: channels
        });
      } catch (error) {
        res.status(500).json({
          error: '获取失败',
          message: error.message
        });
      }
    });

    // 发送消息
    this.app.post('/api/v1/send', async (req, res) => {
      try {
        const { platform, channelId, message } = req.body;

        if (!platform || !channelId || !message) {
          return res.status(400).json({
            error: '参数不完整',
            message: '需要 platform, channelId, message'
          });
        }

        let result;
        if (platform === 'discord') {
          result = await this.discord.sendMessage(channelId, message);
        } else if (platform === 'telegram') {
          result = await this.telegram.sendMessage(channelId, message);
        } else {
          return res.status(400).json({
            error: '不支持的平台',
            message: `平台 ${platform} 尚未支持`
          });
        }

        res.json({
          success: true,
          result: result
        });
      } catch (error) {
        res.status(500).json({
          error: '发送失败',
          message: error.message
        });
      }
    });
  }

  async initializePlatforms() {
    console.log('🔧 初始化平台连接...\n');

    // 初始化 Discord（带超时保护）
    if (process.env.DISCORD_BOT_TOKEN) {
      try {
        const discordInit = this.discord.initialize(process.env.DISCORD_BOT_TOKEN);
        const timeout = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Discord 初始化超时')), 10000)
        );
        
        await Promise.race([discordInit, timeout]);
        this.router.registerAdapter('discord', this.discord);

        // 监听 Discord 消息
        this.discord.onMessage((message) => {
          this.router.processMessage(message);
        });
      } catch (error) {
        console.error('❌ Discord 初始化失败:', error.message);
      }
    } else {
      console.log('⚠️  Discord Bot Token 未配置');
    }

    // 初始化 Telegram
    if (process.env.TELEGRAM_BOT_TOKEN) {
      try {
        await this.telegram.initialize(process.env.TELEGRAM_BOT_TOKEN);
        this.router.registerAdapter('telegram', this.telegram);

        // 监听 Telegram 消息
        this.telegram.onMessage((message) => {
          this.router.processMessage(message);
        });
      } catch (error) {
        console.error('❌ Telegram 初始化失败:', error.message);
      }
    } else {
      console.log('⚠️  Telegram Bot Token 未配置');
    }
  }

  async start() {
    console.log('🚀 Message Hub 正在启动...\n');

    // 初始化平台
    await this.initializePlatforms();

    console.log('');

    // 启动 HTTP 服务器
    const PORT = process.env.PORT || 3001;
    this.app.listen(PORT, () => {
      console.log(`✨ Message Hub 已启动！\n`);
      console.log(`📍 HTTP 服务: http://localhost:${PORT}`);
      console.log(`📊 健康检查: http://localhost:${PORT}/health`);
      console.log(`📖 API 文档: http://localhost:${PORT}/api/v1`);
      console.log(`\n💡 提示: 配置 Bot Token 后即可开始使用`);
    });
  }
}

// 启动
if (require.main === module) {
  // Only start if run directly, not when imported
  const hub = new MessageHub();
  hub.start().catch(console.error);
}

module.exports = MessageHub;

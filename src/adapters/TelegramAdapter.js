// Telegram 适配器
// 文件: src/adapters/TelegramAdapter.js

const { Telegraf } = require('telegraf');

class TelegramAdapter {
  constructor() {
    this.bot = null;
    this.ready = false;
  }

  /**
   * 初始化 Telegram Bot
   */
  async initialize(token) {
    this.bot = new Telegraf(token);

    return new Promise((resolve, reject) => {
      this.bot.launch().then(() => {
        console.log('✅ Telegram Bot 已连接');
        this.ready = true;
        resolve();
      }).catch(error => {
        console.error('❌ Telegram 连接失败:', error);
        reject(error);
      });
    });
  }

  /**
   * 监听消息
   */
  onMessage(callback) {
    this.bot.on('text', (ctx) => {
      const message = ctx.message;
      const chat = ctx.chat;

      // 忽略机器人消息
      if (message.from.is_bot) return;

      const formattedMessage = {
        platform: 'telegram',
        channelId: chat.id.toString(),
        channelName: chat.title || chat.username || 'Private Chat',
        userId: message.from.id.toString(),
        username: message.from.username || message.from.first_name,
        author: message.from.username || message.from.first_name,
        content: message.text,
        timestamp: new Date(message.date * 1000).toISOString(),
        metadata: {
          chatType: chat.type,
          messageId: message.message_id
        }
      };

      callback(formattedMessage);
    });
  }

  /**
   * 发送消息
   */
  async sendMessage(chatId, message) {
    if (!this.ready) {
      throw new Error('Telegram Bot 未就绪');
    }

    try {
      // Telegram 使用 Markdown 格式
      const text = message.content;
      const parseMode = 'Markdown';

      const sent = await this.bot.telegram.sendMessage(chatId, text, { parse_mode: parseMode });

      console.log(`✅ [Telegram] 消息已发送到聊天 ${chatId}`);

      return {
        success: true,
        messageId: sent.message_id,
        chatId: chatId
      };

    } catch (error) {
      console.error('❌ [Telegram] 发送失败:', error.message);
      throw error;
    }
  }

  /**
   * 获取聊天列表
   */
  async getChats() {
    // Telegram Bot API 不支持获取聊天列表
    // 需要用户主动与 Bot 对话或添加到群组
    console.log('ℹ️  Telegram 需要用户主动添加 Bot 到聊天');
    return [];
  }

  /**
   * 断开连接
   */
  async disconnect() {
    if (this.bot) {
      this.bot.stop();
      this.ready = false;
      console.log('🔌 Telegram Bot 已断开');
    }
  }
}

module.exports = TelegramAdapter;

// Discord 适配器
// 文件: src/adapters/DiscordAdapter.js

const { Client, GatewayIntentBits } = require('discord.js');

class DiscordAdapter {
  constructor() {
    this.client = null;
    this.ready = false;
  }

  /**
   * 初始化 Discord Bot
   */
  async initialize(token) {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
      ]
    });

    return new Promise((resolve, reject) => {
      // 添加超时处理
      const timeout = setTimeout(() => {
        reject(new Error('Discord 连接超时 (15s)'));
      }, 15000);

      this.client.on('ready', () => {
        clearTimeout(timeout);
        console.log(`✅ Discord Bot 已连接: ${this.client.user.tag}`);
        this.ready = true;
        resolve();
      });

      this.client.on('error', (error) => {
        clearTimeout(timeout);
        console.error('❌ Discord 错误:', error);
        reject(error);
      });

      this.client.login(token).catch(err => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  /**
   * 监听消息
   */
  onMessage(callback) {
    this.client.on('messageCreate', (message) => {
      // 忽略机器人消息
      if (message.author.bot) return;

      const formattedMessage = {
        platform: 'discord',
        channelId: message.channelId,
        channelName: message.channel.name,
        userId: message.author.id,
        username: message.author.username,
        author: message.author.username,
        content: message.content,
        timestamp: message.createdAt.toISOString(),
        metadata: {
          guildId: message.guildId,
          guildName: message.guild?.name,
          attachments: message.attachments.map(a => a.url)
        }
      };

      callback(formattedMessage);
    });
  }

  /**
   * 发送消息
   */
  async sendMessage(channelId, message) {
    if (!this.ready) {
      throw new Error('Discord Bot 未就绪');
    }

    try {
      const channel = await this.client.channels.fetch(channelId);

      if (!channel) {
        throw new Error(`频道不存在: ${channelId}`);
      }

      // 发送消息
      const sent = await channel.send(message.content);

      console.log(`✅ [Discord] 消息已发送到频道 ${channel.name}`);

      return {
        success: true,
        messageId: sent.id,
        channelId: channelId
      };

    } catch (error) {
      console.error('❌ [Discord] 发送失败:', error.message);
      throw error;
    }
  }

  /**
   * 获取频道列表
   */
  async getChannels() {
    if (!this.ready) {
      return [];
    }

    const channels = [];
    this.client.guilds.cache.forEach(guild => {
      guild.channels.cache.forEach(channel => {
        if (channel.type === 0) { // 文本频道
          channels.push({
            id: channel.id,
            name: channel.name,
            guild: guild.name,
            type: 'text'
          });
        }
      });
    });

    return channels;
  }

  /**
   * 断开连接
   */
  async disconnect() {
    if (this.client) {
      await this.client.destroy();
      this.ready = false;
      console.log('🔌 Discord Bot 已断开');
    }
  }
}

module.exports = DiscordAdapter;

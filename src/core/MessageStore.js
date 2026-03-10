// 消息存储 - 持久化消息记录
// 文件: src/core/MessageStore.js

class MessageStore {
  constructor() {
    this.messages = new Map();
    this.stats = {
      total: 0,
      success: 0,
      failed: 0
    };
  }

  /**
   * 保存消息
   */
  async save(message) {
    const id = message.id || this.generateId();
    const storedMessage = {
      ...message,
      id,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.messages.set(id, storedMessage);
    this.stats.total++;
    this.stats.success++;

    return id;
  }

  /**
   * 获取消息
   */
  async get(id) {
    return this.messages.get(id);
  }

  /**
   * 获取所有消息
   */
  async getAll(limit = 100) {
    const allMessages = Array.from(this.messages.values());
    return allMessages.slice(0, limit);
  }

  /**
   * 更新消息
   */
  async update(id, updates) {
    const message = this.messages.get(id);
    if (!message) {
      return false;
    }

    const updatedMessage = {
      ...message,
      ...updates,
      updatedAt: new Date()
    };

    this.messages.set(id, updatedMessage);
    return true;
  }

  /**
   * 删除消息
   */
  async delete(id) {
    const deleted = this.messages.delete(id);
    if (deleted) {
      this.stats.failed++;
    }
    return deleted;
  }

  /**
   * 按平台查询消息
   */
  async findByPlatform(platform, limit = 100) {
    const allMessages = Array.from(this.messages.values());
    return allMessages
      .filter(msg => msg.platform === platform)
      .slice(0, limit);
  }

  /**
   * 按时间范围查询消息
   */
  async findByTimeRange(startTime, endTime, limit = 100) {
    const allMessages = Array.from(this.messages.values());
    return allMessages
      .filter(msg => {
        const msgTime = new Date(msg.timestamp || msg.createdAt);
        return msgTime >= startTime && msgTime <= endTime;
      })
      .slice(0, limit);
  }

  /**
   * 搜索消息
   */
  async search(query, limit = 100) {
    const allMessages = Array.from(this.messages.values());
    const searchTerm = query.toLowerCase();

    return allMessages
      .filter(msg => {
        const content = (msg.content || '').toLowerCase();
        const author = (msg.author || '').toLowerCase();
        return content.includes(searchTerm) || author.includes(searchTerm);
      })
      .slice(0, limit);
  }

  /**
   * 清空所有消息
   */
  async clear() {
    const count = this.messages.size;
    this.messages.clear();
    return count;
  }

  /**
   * 生成唯一ID
   */
  generateId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 获取统计信息
   */
  getStats() {
    return {
      ...this.stats,
      totalMessages: this.messages.size
    };
  }

  /**
   * 获取存储大小
   */
  size() {
    return this.messages.size;
  }
}

module.exports = MessageStore;

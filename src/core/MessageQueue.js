// 消息队列 - 管理待处理消息
// 文件: src/core/MessageQueue.js

class MessageQueue {
  constructor(maxSize = 1000) {
    this.queue = [];
    this.maxSize = maxSize;
    this.stats = {
      total: 0,
      processed: 0,
      dropped: 0
    };
  }

  /**
   * 添加消息到队列
   */
  enqueue(message) {
    if (this.queue.length >= this.maxSize) {
      this.stats.dropped++;
      throw new Error('Queue is full');
    }

    const queuedMessage = {
      ...message,
      id: this.generateId(),
      timestamp: new Date(),
      retries: 0,
      status: 'pending'
    };

    this.queue.push(queuedMessage);
    this.stats.total++;

    return queuedMessage;
  }

  /**
   * 从队列中取出消息
   */
  dequeue() {
    const message = this.queue.shift();
    if (message) {
      this.stats.processed++;
    }
    return message;
  }

  /**
   * 查看队列头部消息（不移除）
   */
  peek() {
    return this.queue[0];
  }

  /**
   * 获取队列长度
   */
  size() {
    return this.queue.length;
  }

  /**
   * 检查队列是否为空
   */
  isEmpty() {
    return this.queue.length === 0;
  }

  /**
   * 检查队列是否已满
   */
  isFull() {
    return this.queue.length >= this.maxSize;
  }

  /**
   * 清空队列
   */
  clear() {
    const count = this.queue.length;
    this.queue = [];
    return count;
  }

  /**
   * 获取队列中所有消息
   */
  getAll() {
    return [...this.queue];
  }

  /**
   * 重新入队（用于重试）
   */
  requeue(message) {
    if (this.queue.length >= this.maxSize) {
      this.stats.dropped++;
      throw new Error('Queue is full');
    }

    const requeuedMessage = {
      ...message,
      retries: (message.retries || 0) + 1,
      status: 'retrying'
    };

    this.queue.unshift(requeuedMessage);
    return requeuedMessage;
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
      currentSize: this.queue.length,
      maxSize: this.maxSize,
      utilizationPercent: ((this.queue.length / this.maxSize) * 100).toFixed(2)
    };
  }
}

module.exports = MessageQueue;

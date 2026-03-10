// 消息路由器 - 核心同步引擎
// 文件: src/core/MessageRouter.js

class MessageRouter {
  constructor() {
    this.routes = new Map(); // 路由规则
    this.adapters = new Map(); // 平台适配器
    this.messageQueue = []; // 消息队列
  }

  /**
   * 注册平台适配器
   */
  registerAdapter(platform, adapter) {
    this.adapters.set(platform, adapter);
    console.log(`✅ 平台适配器已注册: ${platform}`);
  }

  /**
   * 添加路由规则
   * @param {Object} route - 路由配置
   * @example
   * {
   *   id: 'route-1',
   *   from: { platform: 'discord', channelId: '123' },
   *   to: { platform: 'telegram', channelId: '456' },
   *   filters: ['keyword:urgent', 'user:admin']
   * }
   */
  addRoute(route) {
    const routeId = route.id || `route-${Date.now()}`;
    this.routes.set(routeId, route);
    console.log(`✅ 路由规则已添加: ${routeId}`);
    return routeId;
  }

  /**
   * 处理消息
   */
  async processMessage(message) {
    console.log(`📨 处理消息: [${message.platform}] ${message.content.substring(0, 50)}...`);

    // 1. 查找匹配的路由
    const matchedRoutes = this.findMatchingRoutes(message);

    // 2. 应用过滤规则
    const filteredRoutes = this.applyFilters(message, matchedRoutes);

    // 3. 转发到目标平台
    for (const route of filteredRoutes) {
      await this.forwardMessage(message, route);
    }

    return {
      processed: true,
      routesMatched: matchedRoutes.length,
      routesFiltered: filteredRoutes.length
    };
  }

  /**
   * 查找匹配的路由
   */
  findMatchingRoutes(message) {
    const matched = [];

    for (const [routeId, route] of this.routes) {
      // 检查源平台和频道
      if (route.from.platform === message.platform &&
          route.from.channelId === message.channelId) {
        matched.push(route);
      }
    }

    return matched;
  }

  /**
   * 应用过滤规则
   */
  applyFilters(message, routes) {
    return routes.filter(route => {
      if (!route.filters || route.filters.length === 0) {
        return true; // 没有过滤规则，全部通过
      }

      // 检查每个过滤规则
      for (const filter of route.filters) {
        if (filter.startsWith('keyword:')) {
          const keyword = filter.substring(8);
          if (!message.content.includes(keyword)) {
            return false;
          }
        }

        if (filter.startsWith('user:')) {
          const userId = filter.substring(5);
          if (message.userId !== userId) {
            return false;
          }
        }
      }

      return true;
    });
  }

  /**
   * 转发消息
   */
  async forwardMessage(message, route) {
    try {
      const targetAdapter = this.adapters.get(route.to.platform);

      if (!targetAdapter) {
        console.error(`❌ 未找到平台适配器: ${route.to.platform}`);
        return;
      }

      // 转换消息格式
      const convertedMessage = this.convertMessage(message, route);

      // 发送到目标平台
      await targetAdapter.sendMessage(route.to.channelId, convertedMessage);

      console.log(`✅ 消息已转发: ${route.from.platform} → ${route.to.platform}`);

      // 记录到队列（用于审计）
      this.messageQueue.push({
        timestamp: new Date().toISOString(),
        from: route.from,
        to: route.to,
        message: message
      });

    } catch (error) {
      console.error(`❌ 转发失败:`, error.message);
    }
  }

  /**
   * 转换消息格式
   */
  convertMessage(message, route) {
    // 基础转换
    let converted = {
      content: message.content,
      metadata: {
        originalPlatform: message.platform,
        originalAuthor: message.author,
        timestamp: message.timestamp
      }
    };

    // 平台特定转换
    if (route.to.platform === 'telegram') {
      // Telegram 格式
      converted.content = `💬 **${message.author}** (from ${message.platform})\n\n${message.content}`;
    } else if (route.to.platform === 'discord') {
      // Discord 格式
      converted.content = `**${message.author}** from ${message.platform}: ${message.content}`;
    }

    return converted;
  }

  /**
   * 获取统计信息
   */
  getStats() {
    return {
      totalRoutes: this.routes.size,
      totalAdapters: this.adapters.size,
      queueLength: this.messageQueue.length
    };
  }
}

module.exports = MessageRouter;

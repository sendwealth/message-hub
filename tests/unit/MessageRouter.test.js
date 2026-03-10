const MessageRouter = require('../../src/core/MessageRouter');

describe('MessageRouter', () => {
  let router;

  beforeEach(() => {
    router = new MessageRouter();
  });

  describe('registerAdapter', () => {
    test('should register adapter', () => {
      const mockAdapter = { send: jest.fn() };
      router.registerAdapter('discord', mockAdapter);
      
      expect(router.adapters.has('discord')).toBe(true);
    });

    test('should register multiple adapters', () => {
      const discordAdapter = { send: jest.fn() };
      const telegramAdapter = { send: jest.fn() };
      
      router.registerAdapter('discord', discordAdapter);
      router.registerAdapter('telegram', telegramAdapter);
      
      expect(router.adapters.size).toBe(2);
      expect(router.adapters.has('discord')).toBe(true);
      expect(router.adapters.has('telegram')).toBe(true);
    });
  });

  describe('addRoute', () => {
    test('should add route with custom id', () => {
      const route = {
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      };
      
      const routeId = router.addRoute(route);
      
      expect(routeId).toBe('route-1');
      expect(router.routes.has('route-1')).toBe(true);
    });

    test('should add route with auto-generated id', () => {
      const route = {
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      };
      
      const routeId = router.addRoute(route);
      
      expect(routeId).toBeDefined();
      expect(routeId).toMatch(/^route-/);
      expect(router.routes.has(routeId)).toBe(true);
    });

    test('should add multiple routes', () => {
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      });
      
      router.addRoute({
        id: 'route-2',
        from: { platform: 'telegram', channelId: '456' },
        to: { platform: 'discord', channelId: '123' }
      });
      
      expect(router.routes.size).toBe(2);
    });
  });

  describe('findMatchingRoutes', () => {
    test('should find matching routes', () => {
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      });
      
      const message = {
        platform: 'discord',
        channelId: '123',
        content: 'Hello World'
      };
      
      const matched = router.findMatchingRoutes(message);
      
      expect(matched.length).toBe(1);
      expect(matched[0].id).toBe('route-1');
    });

    test('should not match routes from different platform', () => {
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      });
      
      const message = {
        platform: 'telegram',
        channelId: '123',
        content: 'Hello World'
      };
      
      const matched = router.findMatchingRoutes(message);
      
      expect(matched.length).toBe(0);
    });

    test('should not match routes from different channel', () => {
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      });
      
      const message = {
        platform: 'discord',
        channelId: '999',
        content: 'Hello World'
      };
      
      const matched = router.findMatchingRoutes(message);
      
      expect(matched.length).toBe(0);
    });
  });

  describe('applyFilters', () => {
    test('should pass all routes when no filters', () => {
      const routes = [
        { id: 'route-1', filters: [] },
        { id: 'route-2' }
      ];
      
      const message = { content: 'Test message' };
      
      const filtered = router.applyFilters(message, routes);
      
      expect(filtered.length).toBe(2);
    });

    test('should filter by keyword', () => {
      const routes = [
        {
          id: 'route-1',
          filters: ['keyword:urgent']
        }
      ];
      
      const messageWithKeyword = { content: 'This is urgent!' };
      const messageWithoutKeyword = { content: 'Regular message' };
      
      expect(router.applyFilters(messageWithKeyword, routes).length).toBe(1);
      expect(router.applyFilters(messageWithoutKeyword, routes).length).toBe(0);
    });

    test('should filter by user', () => {
      const routes = [
        {
          id: 'route-1',
          filters: ['user:admin']
        }
      ];
      
      const messageFromAdmin = { content: 'Test', userId: 'admin' };
      const messageFromOther = { content: 'Test', userId: 'guest' };
      
      expect(router.applyFilters(messageFromAdmin, routes).length).toBe(1);
      expect(router.applyFilters(messageFromOther, routes).length).toBe(0);
    });

    test('should apply multiple filters', () => {
      const routes = [
        {
          id: 'route-1',
          filters: ['keyword:urgent', 'user:admin']
        }
      ];
      
      const validMessage = { content: 'urgent task', userId: 'admin' };
      const invalidMessage = { content: 'urgent task', userId: 'guest' };
      
      expect(router.applyFilters(validMessage, routes).length).toBe(1);
      expect(router.applyFilters(invalidMessage, routes).length).toBe(0);
    });
  });

  describe('forwardMessage', () => {
    test('should forward message to target platform', async () => {
      const mockAdapter = {
        sendMessage: jest.fn().mockResolvedValue({ success: true })
      };
      
      router.registerAdapter('telegram', mockAdapter);
      
      const message = {
        platform: 'discord',
        channelId: '123',
        content: 'Hello World',
        author: 'User1',
        timestamp: new Date().toISOString()
      };
      
      const route = {
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      };
      
      await router.forwardMessage(message, route);
      
      expect(mockAdapter.sendMessage).toHaveBeenCalled();
      expect(router.messageQueue.length).toBe(1);
    });

    test('should handle missing adapter gracefully', async () => {
      const message = {
        platform: 'discord',
        channelId: '123',
        content: 'Hello World'
      };
      
      const route = {
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'unknown', channelId: '456' }
      };
      
      // Should not throw error
      await router.forwardMessage(message, route);
      
      expect(router.messageQueue.length).toBe(0);
    });
  });

  describe('convertMessage', () => {
    test('should convert message for Telegram', () => {
      const message = {
        content: 'Hello World',
        author: 'User1',
        platform: 'discord',
        timestamp: new Date().toISOString()
      };
      
      const route = {
        to: { platform: 'telegram' }
      };
      
      const converted = router.convertMessage(message, route);
      
      expect(converted.content).toContain('User1');
      expect(converted.content).toContain('discord');
      expect(converted.metadata.originalPlatform).toBe('discord');
    });

    test('should convert message for Discord', () => {
      const message = {
        content: 'Hello World',
        author: 'User1',
        platform: 'telegram',
        timestamp: new Date().toISOString()
      };
      
      const route = {
        to: { platform: 'discord' }
      };
      
      const converted = router.convertMessage(message, route);
      
      expect(converted.content).toContain('User1');
      expect(converted.content).toContain('telegram');
    });
  });

  describe('getStats', () => {
    test('should return correct stats', () => {
      router.registerAdapter('discord', {});
      router.registerAdapter('telegram', {});
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      });
      
      const stats = router.getStats();
      
      expect(stats.totalAdapters).toBe(2);
      expect(stats.totalRoutes).toBe(1);
      expect(stats.queueLength).toBe(0);
    });
  });

  describe('processMessage', () => {
    test('should process message through pipeline', async () => {
      const mockAdapter = {
        sendMessage: jest.fn().mockResolvedValue({ success: true })
      };
      
      router.registerAdapter('telegram', mockAdapter);
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      });
      
      const message = {
        platform: 'discord',
        channelId: '123',
        content: 'Hello World',
        author: 'User1',
        timestamp: new Date().toISOString()
      };
      
      const result = await router.processMessage(message);
      
      expect(result.processed).toBe(true);
      expect(result.routesMatched).toBe(1);
      expect(result.routesFiltered).toBe(1);
    });

    test('should apply filters during processing', async () => {
      const mockAdapter = {
        sendMessage: jest.fn().mockResolvedValue({ success: true })
      };
      
      router.registerAdapter('telegram', mockAdapter);
      router.addRoute({
        id: 'route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' },
        filters: ['keyword:urgent']
      });
      
      const messageWithKeyword = {
        platform: 'discord',
        channelId: '123',
        content: 'This is urgent!',
        author: 'User1',
        timestamp: new Date().toISOString()
      };
      
      const result = await router.processMessage(messageWithKeyword);
      
      expect(result.routesFiltered).toBe(1);
    });
  });
});

const MessageStore = require('../../src/core/MessageStore');

describe('MessageStore', () => {
  let store;

  beforeEach(() => {
    store = new MessageStore();
  });

  describe('save', () => {
    test('should save message', async () => {
      const message = { content: 'Test' };
      const id = await store.save(message);
      
      expect(id).toBeDefined();
      expect(id).toMatch(/^msg_/);
    });

    test('should use provided id', async () => {
      const message = { id: 'custom-id', content: 'Test' };
      const id = await store.save(message);
      
      expect(id).toBe('custom-id');
    });

    test('should add timestamps', async () => {
      const message = { content: 'Test' };
      const id = await store.save(message);
      const saved = await store.get(id);
      
      expect(saved.createdAt).toBeDefined();
      expect(saved.updatedAt).toBeDefined();
    });

    test('should update stats', async () => {
      await store.save({ content: 'Test1' });
      await store.save({ content: 'Test2' });
      
      const stats = store.getStats();
      expect(stats.total).toBe(2);
      expect(stats.success).toBe(2);
    });
  });

  describe('get', () => {
    test('should get message by id', async () => {
      const message = { content: 'Test' };
      const id = await store.save(message);
      
      const retrieved = await store.get(id);
      
      expect(retrieved.content).toBe('Test');
      expect(retrieved.id).toBe(id);
    });

    test('should return undefined for non-existent id', async () => {
      const retrieved = await store.get('non-existent');
      
      expect(retrieved).toBeUndefined();
    });
  });

  describe('getAll', () => {
    test('should get all messages', async () => {
      await store.save({ content: 'Test1' });
      await store.save({ content: 'Test2' });
      
      const messages = await store.getAll();
      
      expect(messages.length).toBe(2);
    });

    test('should respect limit parameter', async () => {
      for (let i = 0; i < 150; i++) {
        await store.save({ content: `Test ${i}` });
      }
      
      const messages = await store.getAll(50);
      
      expect(messages.length).toBe(50);
    });

    test('should return empty array when no messages', async () => {
      const messages = await store.getAll();
      
      expect(messages).toEqual([]);
    });
  });

  describe('update', () => {
    test('should update message', async () => {
      const id = await store.save({ content: 'Original' });
      
      const updated = await store.update(id, { content: 'Updated' });
      
      expect(updated).toBe(true);
      const message = await store.get(id);
      expect(message.content).toBe('Updated');
    });

    test('should update timestamp on update', async () => {
      const id = await store.save({ content: 'Test' });
      const original = await store.get(id);
      
      await new Promise(resolve => setTimeout(resolve, 10));
      await store.update(id, { content: 'Updated' });
      
      const updated = await store.get(id);
      expect(updated.updatedAt.getTime()).toBeGreaterThan(original.updatedAt.getTime());
    });

    test('should return false for non-existent id', async () => {
      const updated = await store.update('non-existent', { content: 'Test' });
      
      expect(updated).toBe(false);
    });
  });

  describe('delete', () => {
    test('should delete message', async () => {
      const id = await store.save({ content: 'Test' });
      
      const deleted = await store.delete(id);
      
      expect(deleted).toBe(true);
      expect(await store.get(id)).toBeUndefined();
    });

    test('should return false for non-existent id', async () => {
      const deleted = await store.delete('non-existent');
      
      expect(deleted).toBe(false);
    });

    test('should update stats on delete', async () => {
      const id = await store.save({ content: 'Test' });
      await store.delete(id);
      
      const stats = store.getStats();
      expect(stats.failed).toBe(1);
    });
  });

  describe('findByPlatform', () => {
    test('should find messages by platform', async () => {
      await store.save({ platform: 'discord', content: 'Test1' });
      await store.save({ platform: 'telegram', content: 'Test2' });
      await store.save({ platform: 'discord', content: 'Test3' });
      
      const discordMessages = await store.findByPlatform('discord');
      
      expect(discordMessages.length).toBe(2);
      expect(discordMessages.every(msg => msg.platform === 'discord')).toBe(true);
    });

    test('should respect limit parameter', async () => {
      for (let i = 0; i < 150; i++) {
        await store.save({ platform: 'discord', content: `Test ${i}` });
      }
      
      const messages = await store.findByPlatform('discord', 50);
      
      expect(messages.length).toBe(50);
    });

    test('should return empty array when no matches', async () => {
      await store.save({ platform: 'telegram', content: 'Test' });
      
      const discordMessages = await store.findByPlatform('discord');
      
      expect(discordMessages).toEqual([]);
    });
  });

  describe('findByTimeRange', () => {
    test('should find messages in time range', async () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 3600000);
      const twoHoursAgo = new Date(now.getTime() - 7200000);
      
      await store.save({ content: 'Test1', timestamp: twoHoursAgo });
      await store.save({ content: 'Test2', timestamp: oneHourAgo });
      await store.save({ content: 'Test3', timestamp: now });
      
      const messages = await store.findByTimeRange(oneHourAgo, now);
      
      expect(messages.length).toBe(2);
    });

    test('should respect limit parameter', async () => {
      const now = new Date();
      
      for (let i = 0; i < 150; i++) {
        await store.save({ content: `Test ${i}`, timestamp: now });
      }
      
      const messages = await store.findByTimeRange(
        new Date(now.getTime() - 1000),
        new Date(now.getTime() + 1000),
        50
      );
      
      expect(messages.length).toBe(50);
    });
  });

  describe('search', () => {
    test('should search messages by content', async () => {
      await store.save({ content: 'Hello World' });
      await store.save({ content: 'Goodbye World' });
      await store.save({ content: 'Test Message' });
      
      const results = await store.search('World');
      
      expect(results.length).toBe(2);
    });

    test('should search messages by author', async () => {
      await store.save({ content: 'Test', author: 'Alice' });
      await store.save({ content: 'Test', author: 'Bob' });
      await store.save({ content: 'Test', author: 'Alice Smith' });
      
      const results = await store.search('Alice');
      
      expect(results.length).toBe(2);
    });

    test('should be case insensitive', async () => {
      await store.save({ content: 'HELLO WORLD' });
      await store.save({ content: 'hello world' });
      
      const results = await store.search('hello');
      
      expect(results.length).toBe(2);
    });

    test('should respect limit parameter', async () => {
      for (let i = 0; i < 150; i++) {
        await store.save({ content: `Test ${i}` });
      }
      
      const results = await store.search('Test', 50);
      
      expect(results.length).toBe(50);
    });
  });

  describe('clear', () => {
    test('should clear all messages', async () => {
      await store.save({ content: 'Test1' });
      await store.save({ content: 'Test2' });
      
      const count = await store.clear();
      
      expect(count).toBe(2);
      expect(store.size()).toBe(0);
    });
  });

  describe('getStats', () => {
    test('should return comprehensive stats', async () => {
      await store.save({ content: 'Test1' });
      await store.save({ content: 'Test2' });
      const id = await store.save({ content: 'Test3' });
      await store.delete(id);
      
      const stats = store.getStats();
      
      expect(stats.total).toBe(3);
      expect(stats.success).toBe(3);
      expect(stats.failed).toBe(1);
      expect(stats.totalMessages).toBe(2);
    });
  });

  describe('size', () => {
    test('should return message count', async () => {
      expect(store.size()).toBe(0);
      
      await store.save({ content: 'Test1' });
      expect(store.size()).toBe(1);
      
      await store.save({ content: 'Test2' });
      expect(store.size()).toBe(2);
    });
  });

  describe('generateId', () => {
    test('should generate unique IDs', () => {
      const id1 = store.generateId();
      const id2 = store.generateId();
      
      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^msg_/);
    });
  });
});

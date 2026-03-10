const MessageQueue = require('../../src/core/MessageQueue');

describe('MessageQueue', () => {
  let queue;

  beforeEach(() => {
    queue = new MessageQueue(10);
  });

  describe('enqueue', () => {
    test('should enqueue message', () => {
      const message = { content: 'Test' };
      const result = queue.enqueue(message);
      
      expect(result.id).toBeDefined();
      expect(result.timestamp).toBeDefined();
      expect(result.retries).toBe(0);
      expect(result.status).toBe('pending');
      expect(queue.size()).toBe(1);
    });

    test('should generate unique IDs', () => {
      const msg1 = queue.enqueue({ content: 'Test1' });
      const msg2 = queue.enqueue({ content: 'Test2' });
      
      expect(msg1.id).toBeDefined();
      expect(msg2.id).toBeDefined();
      expect(msg1.id).not.toBe(msg2.id);
    });

    test('should throw error when queue is full', () => {
      for (let i = 0; i < 10; i++) {
        queue.enqueue({ content: `Message ${i}` });
      }
      
      expect(() => queue.enqueue({ content: 'Overflow' })).toThrow('Queue is full');
      expect(queue.stats.dropped).toBe(1);
    });

    test('should update stats on enqueue', () => {
      queue.enqueue({ content: 'Test' });
      queue.enqueue({ content: 'Test2' });
      
      expect(queue.stats.total).toBe(2);
    });
  });

  describe('dequeue', () => {
    test('should dequeue message', () => {
      queue.enqueue({ content: 'Test' });
      const dequeued = queue.dequeue();
      
      expect(dequeued.content).toBe('Test');
      expect(queue.size()).toBe(0);
    });

    test('should return undefined when queue is empty', () => {
      const dequeued = queue.dequeue();
      
      expect(dequeued).toBeUndefined();
    });

    test('should update stats on dequeue', () => {
      queue.enqueue({ content: 'Test' });
      queue.dequeue();
      
      expect(queue.stats.processed).toBe(1);
    });

    test('should maintain FIFO order', () => {
      queue.enqueue({ content: 'First' });
      queue.enqueue({ content: 'Second' });
      queue.enqueue({ content: 'Third' });
      
      expect(queue.dequeue().content).toBe('First');
      expect(queue.dequeue().content).toBe('Second');
      expect(queue.dequeue().content).toBe('Third');
    });
  });

  describe('peek', () => {
    test('should return first message without removing', () => {
      queue.enqueue({ content: 'Test' });
      const peeked = queue.peek();
      
      expect(peeked.content).toBe('Test');
      expect(queue.size()).toBe(1);
    });

    test('should return undefined when queue is empty', () => {
      expect(queue.peek()).toBeUndefined();
    });
  });

  describe('size and state checks', () => {
    test('should return correct size', () => {
      expect(queue.size()).toBe(0);
      
      queue.enqueue({ content: 'Test' });
      expect(queue.size()).toBe(1);
      
      queue.enqueue({ content: 'Test2' });
      expect(queue.size()).toBe(2);
    });

    test('should check if queue is empty', () => {
      expect(queue.isEmpty()).toBe(true);
      
      queue.enqueue({ content: 'Test' });
      expect(queue.isEmpty()).toBe(false);
    });

    test('should check if queue is full', () => {
      expect(queue.isFull()).toBe(false);
      
      for (let i = 0; i < 10; i++) {
        queue.enqueue({ content: `Message ${i}` });
      }
      
      expect(queue.isFull()).toBe(true);
    });
  });

  describe('clear', () => {
    test('should clear all messages', () => {
      queue.enqueue({ content: 'Test1' });
      queue.enqueue({ content: 'Test2' });
      
      const count = queue.clear();
      
      expect(count).toBe(2);
      expect(queue.size()).toBe(0);
      expect(queue.isEmpty()).toBe(true);
    });
  });

  describe('getAll', () => {
    test('should return all messages', () => {
      queue.enqueue({ content: 'Test1' });
      queue.enqueue({ content: 'Test2' });
      
      const messages = queue.getAll();
      
      expect(messages.length).toBe(2);
      expect(messages[0].content).toBe('Test1');
      expect(messages[1].content).toBe('Test2');
    });

    test('should return copy of messages', () => {
      queue.enqueue({ content: 'Test' });
      const messages = queue.getAll();
      
      messages.push({ content: 'New' });
      
      expect(queue.size()).toBe(1);
    });
  });

  describe('requeue', () => {
    test('should requeue message to front', () => {
      queue.enqueue({ content: 'First' });
      const second = queue.enqueue({ content: 'Second' });
      
      queue.dequeue();
      queue.requeue(second);
      
      expect(queue.peek().content).toBe('Second');
    });

    test('should increment retry count', () => {
      const msg = queue.enqueue({ content: 'Test' });
      queue.dequeue();
      
      const requeued = queue.requeue(msg);
      
      expect(requeued.retries).toBe(1);
      expect(requeued.status).toBe('retrying');
    });

    test('should throw error when requeue to full queue', () => {
      for (let i = 0; i < 10; i++) {
        queue.enqueue({ content: `Message ${i}` });
      }
      
      const msg = { content: 'Test', retries: 0 };
      
      expect(() => queue.requeue(msg)).toThrow('Queue is full');
      expect(queue.stats.dropped).toBe(1);
    });
  });

  describe('getStats', () => {
    test('should return comprehensive stats', () => {
      queue.enqueue({ content: 'Test1' });
      queue.enqueue({ content: 'Test2' });
      queue.dequeue();
      
      const stats = queue.getStats();
      
      expect(stats.total).toBe(2);
      expect(stats.processed).toBe(1);
      expect(stats.currentSize).toBe(1);
      expect(stats.maxSize).toBe(10);
      expect(stats.utilizationPercent).toBe('10.00');
    });
  });

  describe('generateId', () => {
    test('should generate unique IDs', () => {
      const id1 = queue.generateId();
      const id2 = queue.generateId();
      
      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^msg_/);
    });
  });
});

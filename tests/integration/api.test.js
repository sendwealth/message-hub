const request = require('supertest');
const MessageHub = require('../../src/index');

describe('API Integration Tests', () => {
  let app;

  beforeAll(() => {
    // Create a new MessageHub instance for testing
    const hub = new MessageHub();
    app = hub.app;
  });

  describe('GET /', () => {
    test('should return service info', async () => {
      const res = await request(app).get('/');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Message Hub');
      expect(res.body).toHaveProperty('version', '1.0.0');
      expect(res.body).toHaveProperty('description');
      expect(res.body).toHaveProperty('docs');
      expect(res.body).toHaveProperty('health');
    });
  });

  describe('GET /health', () => {
    test('should return health status', async () => {
      const res = await request(app).get('/health');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'ok');
      expect(res.body).toHaveProperty('service', 'Message Hub');
      expect(res.body).toHaveProperty('version');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('platforms');
      expect(res.body).toHaveProperty('stats');
    });

    test('should include platform status', async () => {
      const res = await request(app).get('/health');
      
      expect(res.body.platforms).toHaveProperty('discord');
      expect(res.body.platforms).toHaveProperty('telegram');
      expect(['connected', 'disconnected']).toContain(res.body.platforms.discord);
      expect(['connected', 'disconnected']).toContain(res.body.platforms.telegram);
    });
  });

  describe('GET /api/v1', () => {
    test('should return API documentation', async () => {
      const res = await request(app).get('/api/v1');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Message Hub API');
      expect(res.body).toHaveProperty('version');
      expect(res.body).toHaveProperty('endpoints');
      expect(res.body.endpoints).toHaveProperty('health');
      expect(res.body.endpoints).toHaveProperty('platforms');
      expect(res.body.endpoints).toHaveProperty('routes');
      expect(res.body.endpoints).toHaveProperty('send');
    });
  });

  describe('GET /api/v1/platforms', () => {
    test('should return platform list', async () => {
      const res = await request(app).get('/api/v1/platforms');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('platforms');
      expect(Array.isArray(res.body.platforms)).toBe(true);
      expect(res.body.platforms.length).toBeGreaterThan(0);
    });

    test('should include Discord platform', async () => {
      const res = await request(app).get('/api/v1/platforms');
      
      const discord = res.body.platforms.find(p => p.id === 'discord');
      expect(discord).toBeDefined();
      expect(discord.name).toBe('Discord');
      expect(discord).toHaveProperty('status');
      expect(discord).toHaveProperty('features');
    });

    test('should include Telegram platform', async () => {
      const res = await request(app).get('/api/v1/platforms');
      
      const telegram = res.body.platforms.find(p => p.id === 'telegram');
      expect(telegram).toBeDefined();
      expect(telegram.name).toBe('Telegram');
      expect(telegram).toHaveProperty('status');
      expect(telegram).toHaveProperty('features');
    });
  });

  describe('POST /api/v1/routes', () => {
    test('should create route successfully', async () => {
      const route = {
        id: 'test-route-1',
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      };
      
      const res = await request(app)
        .post('/api/v1/routes')
        .send(route);
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('routeId');
      expect(res.body).toHaveProperty('message');
    });

    test('should auto-generate route id if not provided', async () => {
      const route = {
        from: { platform: 'discord', channelId: '123' },
        to: { platform: 'telegram', channelId: '456' }
      };
      
      const res = await request(app)
        .post('/api/v1/routes')
        .send(route);
      
      expect(res.status).toBe(200);
      expect(res.body.routeId).toBeDefined();
      expect(res.body.routeId).toMatch(/^route-/);
    });
  });

  describe('GET /api/v1/channels/:platform', () => {
    test('should return Discord channels', async () => {
      const res = await request(app).get('/api/v1/channels/discord');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('platform', 'discord');
      expect(res.body).toHaveProperty('channels');
      expect(Array.isArray(res.body.channels)).toBe(true);
    });

    test('should return Telegram chats', async () => {
      const res = await request(app).get('/api/v1/channels/telegram');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('platform', 'telegram');
      expect(res.body).toHaveProperty('channels');
      expect(Array.isArray(res.body.channels)).toBe(true);
    });
  });

  describe('POST /api/v1/send', () => {
    test('should require all parameters', async () => {
      const res = await request(app)
        .post('/api/v1/send')
        .send({});
      
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
    });

    test('should reject unsupported platform', async () => {
      const res = await request(app)
        .post('/api/v1/send')
        .send({
          platform: 'unsupported',
          channelId: '123',
          message: 'Test'
        });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('不支持的平台');
    });

    test('should validate required fields', async () => {
      const testCases = [
        { platform: 'discord' }, // missing channelId and message
        { channelId: '123' }, // missing platform and message
        { message: 'test' }, // missing platform and channelId
        { platform: 'discord', channelId: '123' }, // missing message
      ];
      
      for (const testCase of testCases) {
        const res = await request(app)
          .post('/api/v1/send')
          .send(testCase);
        
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
      }
    });
  });
});

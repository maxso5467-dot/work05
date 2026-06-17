/**
 * TaskFlow API 自动化测试
 *
 * 覆盖：注册 → 登录 → 任务 CRUD → 统计 → 批量操作 → 修改密码
 * 使用 mongodb-memory-server 在内存中运行，无需外部数据库。
 *
 * 所有成功响应: { code: 0, message, data }
 * 所有失败响应: { code: 1, message, data: null }
 */
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let app;

// ─── 辅助断言 ───────────────────────────────────────────────────────
const expectSuccess = (res, expectedMessage) => {
  expect(res.body).toHaveProperty('code');
  expect(res.body).toHaveProperty('message');
  expect(res.body).toHaveProperty('data');
  expect(res.body.code).toBe(0);
  if (expectedMessage) expect(res.body.message).toBe(expectedMessage);
};

const expectError = (res, status, messagePattern) => {
  expect(res.body).toHaveProperty('code');
  expect(res.body).toHaveProperty('message');
  expect(res.body).toHaveProperty('data');
  expect(res.body.code).toBe(1);
  expect(res.body.data).toBeNull();
  if (messagePattern) expect(res.body.message).toMatch(messagePattern);
};

// ─── beforeAll / afterAll ────────────────────────────────────────────
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = 'test_jwt_secret';
  process.env.JWT_EXPIRES_IN = '7d';
  process.env.PORT = '0';

  await mongoose.connect(uri);
  app = require('../server');
}, 60000);

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (mongoServer) await mongoServer.stop();
}, 30000);

// ─── 用户注册 ─────────────────────────────────────────────────────────
describe('用户模块 /api/users', () => {
  const testUser = {
    username: 'testuser',
    email: 'test@example.com',
    password: '123456',
  };

  describe('POST /api/users/register', () => {
    it('正常注册应返回 201，字段完整', async () => {
      const res = await request(app)
        .post('/api/users/register')
        .send(testUser)
        .expect(201);

      expectSuccess(res, '注册成功');
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.username).toBe(testUser.username);
      expect(res.body.data.user.email).toBe(testUser.email);
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('重复用户名应返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/users/register')
        .send(testUser)
        .expect(400);

      expectError(res, 400, /已被占用/);
    });

    it('缺少必填字段应返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/users/register')
        .send({ username: 'a' })
        .expect(400);

      expectError(res, 400);
    });

    it('密码过短应返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/users/register')
        .send({ username: 'u1', email: 'u1@x.com', password: '12' })
        .expect(400);

      expectError(res, 400);
    });
  });

  describe('POST /api/users/login', () => {
    it('正常登录应返回 token，字段完整', async () => {
      const res = await request(app)
        .post('/api/users/login')
        .send({ username: testUser.username, password: testUser.password })
        .expect(200);

      expectSuccess(res, '登录成功');
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.username).toBe(testUser.username);
    });

    it('密码错误应返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/users/login')
        .send({ username: testUser.username, password: 'wrong' })
        .expect(400);

      expectError(res, 400, /用户名或密码错误/);
    });

    it('用户不存在应返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/users/login')
        .send({ username: 'nobody', password: '123456' })
        .expect(400);

      expectError(res, 400, /用户名或密码错误/);
    });
  });
});

// ─── 任务 CRUD ─────────────────────────────────────────────────────────
describe('任务模块 /api/tasks', () => {
  let token;
  let taskId;

  const testTask = {
    title: '完成课程设计',
    description: 'Node.js 期末项目答辩准备',
    dueDate: '2026-07-01',
    priority: 'high',
  };

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ username: 'testuser', password: '123456' });

    token = res.body.data.token;
  });

  // ── 鉴权 ──────────────────────────────────────────────────────────
  describe('认证拦截', () => {
    it('无 Token 应返回 401 + data:null', async () => {
      const res = await request(app).get('/api/tasks').expect(401);

      expectError(res, 401, /登录/);
    });

    it('无效 Token 应返回 401 + data:null', async () => {
      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);

      expectError(res, 401);
    });
  });

  // ── 创建任务 ──────────────────────────────────────────────────────
  describe('POST /api/tasks', () => {
    it('正常创建应返回 201，字段完整', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send(testTask)
        .expect(201);

      expectSuccess(res, '任务创建成功');
      expect(res.body.data.title).toBe(testTask.title);
      expect(res.body.data.priority).toBe('high');
      expect(res.body.data.status).toBe('pending');
      taskId = res.body.data._id;
    });

    it('缺少标题应返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ priority: 'low' })
        .expect(400);

      expectError(res, 400);
    });

    it('创建第二个任务（含 status=done）', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '购买生活用品', priority: 'low', status: 'done' })
        .expect(201);

      expectSuccess(res);
      expect(res.body.data.status).toBe('done');
    });
  });

  // ── 任务列表 ──────────────────────────────────────────────────────
  describe('GET /api/tasks', () => {
    it('获取全部列表，字段完整', async () => {
      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res, '获取任务列表成功');
      expect(res.body.data.list.length).toBeGreaterThanOrEqual(2);
      expect(res.body.data.total).toBeGreaterThanOrEqual(2);
      expect(res.body.data.page).toBe(1);
      expect(res.body.data.totalPages).toBeDefined();
    });

    it('按状态筛选 pending', async () => {
      const res = await request(app)
        .get('/api/tasks?status=pending')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res);
      res.body.data.list.forEach((t) => {
        expect(t.status).toBe('pending');
      });
    });

    it('按关键词搜索', async () => {
      const res = await request(app)
        .get('/api/tasks?keyword=课程')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res);
      expect(res.body.data.list.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.list[0].title).toMatch(/课程/);
    });

    it('特殊字符应被转义，不报错', async () => {
      const res = await request(app)
        .get('/api/tasks?keyword=.*')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res);
    });

    it('无效排序字段应回退到 createdAt', async () => {
      const res = await request(app)
        .get('/api/tasks?sort=__proto__&order=xxx')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res);
    });
  });

  // ── 任务统计 ──────────────────────────────────────────────────────
  describe('GET /api/tasks/stats', () => {
    it('应返回统计，字段完整', async () => {
      const res = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res, '获取统计成功');
      expect(res.body.data.total).toBeGreaterThanOrEqual(2);
      expect(res.body.data.done).toBeGreaterThanOrEqual(1);
      expect(res.body.data.pending).toBeGreaterThanOrEqual(1);
    });
  });

  // ── 单个任务 ──────────────────────────────────────────────────────
  describe('GET /api/tasks/:id', () => {
    it('获取已存在的任务，字段完整', async () => {
      const res = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res, '获取任务成功');
      expect(res.body.data.title).toBe(testTask.title);
    });

    it('不存在的任务应返回 404 + data:null', async () => {
      const res = await request(app)
        .get('/api/tasks/aaaaaaaaaaaaaaaaaaaaaaaa')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      expectError(res, 404, /任务不存在/);
    });

    it('无效 ID 应返回 400 + data:null', async () => {
      const res = await request(app)
        .get('/api/tasks/invalid-id')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      expectError(res, 400, /无效的任务 ID/);
    });
  });

  // ── 更新任务 ──────────────────────────────────────────────────────
  describe('PUT /api/tasks/:id', () => {
    it('正常更新，字段完整', async () => {
      const res = await request(app)
        .put(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '已完成课程设计', status: 'done' })
        .expect(200);

      expectSuccess(res, '任务更新成功');
      expect(res.body.data.title).toBe('已完成课程设计');
      expect(res.body.data.status).toBe('done');
    });

    it('更新不存在的任务应返回 404 + data:null', async () => {
      const res = await request(app)
        .put('/api/tasks/aaaaaaaaaaaaaaaaaaaaaaaa')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'x' })
        .expect(404);

      expectError(res, 404, /任务不存在/);
    });
  });

  // ── 批量操作 ──────────────────────────────────────────────────────
  describe('PATCH /api/tasks/batch', () => {
    let batchIds = [];

    beforeAll(async () => {
      for (let i = 1; i <= 3; i++) {
        const res = await request(app)
          .post('/api/tasks')
          .set('Authorization', `Bearer ${token}`)
          .send({ title: `批量测试任务 ${i}`, priority: 'medium' });

        if (res.body.data?._id) batchIds.push(res.body.data._id);
      }
    });

    it('批量完成，字段完整', async () => {
      const res = await request(app)
        .patch('/api/tasks/batch')
        .set('Authorization', `Bearer ${token}`)
        .send({ ids: batchIds, action: 'done' })
        .expect(200);

      expectSuccess(res);
      expect(res.body.message).toMatch(/批量完成/);
      expect(res.body.data).toBeNull();
    });

    it('批量删除，字段完整', async () => {
      const res = await request(app)
        .patch('/api/tasks/batch')
        .set('Authorization', `Bearer ${token}`)
        .send({ ids: batchIds, action: 'delete' })
        .expect(200);

      expectSuccess(res);
      expect(res.body.message).toMatch(/批量删除/);
      expect(res.body.data).toBeNull();
    });

    it('空 ids 应返回 400 + data:null', async () => {
      const res = await request(app)
        .patch('/api/tasks/batch')
        .set('Authorization', `Bearer ${token}`)
        .send({ ids: [], action: 'done' })
        .expect(400);

      expectError(res, 400, /请选择至少一个任务/);
    });
  });

  // ── 删除任务 ──────────────────────────────────────────────────────
  describe('DELETE /api/tasks/:id', () => {
    it('删除已存在的任务，字段完整', async () => {
      const res = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res, '任务已删除');
      expect(res.body.data).toBeNull();
    });

    it('再次删除应返回 404 + data:null', async () => {
      const res = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      expectError(res, 404, /任务不存在/);
    });
  });
});

// ─── 用户信息与密码 ────────────────────────────────────────────────────
describe('用户信息与密码', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ username: 'testuser', password: '123456' });

    token = res.body.data.token;
  });

  describe('GET /api/users/profile', () => {
    it('获取用户信息，字段完整', async () => {
      const res = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expectSuccess(res, '获取用户信息成功');
      expect(res.body.data.username).toBe('testuser');
      expect(res.body.data.email).toBe('test@example.com');
      expect(res.body.data.password).toBeUndefined();
    });
  });

  describe('PUT /api/users/password', () => {
    it('修改密码，字段完整', async () => {
      const res = await request(app)
        .put('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({ oldPassword: '123456', newPassword: '654321' })
        .expect(200);

      expectSuccess(res, '密码修改成功');
      expect(res.body.data).toBeNull();
    });

    it('旧密码不能登录，返回 400 + data:null', async () => {
      const res = await request(app)
        .post('/api/users/login')
        .send({ username: 'testuser', password: '123456' })
        .expect(400);

      expectError(res, 400, /用户名或密码错误/);
    });

    it('新密码可以登录，字段完整', async () => {
      const res = await request(app)
        .post('/api/users/login')
        .send({ username: 'testuser', password: '654321' })
        .expect(200);

      expectSuccess(res, '登录成功');
      expect(res.body.data.token).toBeDefined();
    });
  });
});

// ─── 根路由 / 404 ──────────────────────────────────────────────────────
describe('根路由与 404', () => {
  it('GET / 返回版本号，字段完整', async () => {
    const res = await request(app).get('/').expect(200);

    expectSuccess(res, 'TaskFlow API is running');
    expect(res.body.data.version).toBeDefined();
  });

  it('不存在的路由应返回 404 + data:null', async () => {
    const res = await request(app).get('/api/nonexistent').expect(404);

    expectError(res, 404, /接口不存在/);
  });
});

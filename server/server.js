require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');

// 路由
const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');

const app = express();

// 中间件
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// 路由挂载
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);

// 根路由
app.get('/', (req, res) => {
  res.json({ code: 0, message: 'TaskFlow API is running', data: { version: '1.0.0' } });
});

// 404
app.use((req, res) => {
  res.status(404).json({ code: 1, message: '接口不存在', data: null });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err.message);
  res.status(err.status || 500).json({
    code: 1,
    message: err.message || '服务器内部错误',
    data: null,
  });
});

const PORT = process.env.PORT || 3000;

// 导出 app 供测试使用
module.exports = app;

// 仅在直接运行时启动 HTTP 服务
if (require.main === module) {
  (async () => {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 TaskFlow 服务已启动: http://localhost:${PORT}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('  用户接口:');
      console.log(`  POST /api/users/register   注册`);
      console.log(`  POST /api/users/login      登录`);
      console.log(`  GET  /api/users/profile    用户信息`);
      console.log(`  PUT  /api/users/password   修改密码`);
      console.log('  任务接口:');
      console.log(`  POST  /api/tasks           创建任务`);
      console.log(`  GET   /api/tasks           任务列表`);
      console.log(`  GET   /api/tasks/stats     任务统计`);
      console.log(`  GET   /api/tasks/:id       单个任务`);
      console.log(`  PUT   /api/tasks/:id       更新任务`);
      console.log(`  DELETE /api/tasks/:id      删除任务`);
      console.log(`  PATCH /api/tasks/batch     批量操作`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    });
  })();
}

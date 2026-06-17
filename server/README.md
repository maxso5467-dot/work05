# TaskFlow Server

个人任务管理系统后端服务，基于 Node.js + Express + MongoDB + JWT。

## 技术栈

- **运行时**: Node.js ≥ 18
- **框架**: Express 5
- **数据库**: MongoDB Atlas（Mongoose 9 ODM）
- **认证**: JWT (JSON Web Token)
- **校验**: express-validator
- **安全**: helmet + cors
- **日志**: morgan

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
Copy-Item .env.example .env
# 编辑 .env，填入真实的 MONGO_URI 和 JWT_SECRET

# 3. 启动开发服务器
npm run dev
```

## 环境变量

| 变量 | 说明 | 必填 |
|------|------|------|
| `PORT` | 服务端口，默认 3000 | 否 |
| `MONGO_URI` | MongoDB Atlas 连接字符串 | 是 |
| `JWT_SECRET` | JWT 签名密钥 | 是 |
| `JWT_EXPIRES_IN` | Token 有效期，默认 7d | 否 |
| `DNS_SERVERS` | DNS 服务器列表，逗号分隔。默认 `223.5.5.5,1.1.1.1` | 否 |

## API 文档

### 响应格式

**成功**
```json
{ "code": 0, "message": "xxx", "data": { ... } }
```

**失败**
```json
{ "code": 1, "message": "错误描述", "data": null }
```

### 用户接口 `/api/users`

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/register` | 注册 | 否 |
| POST | `/login` | 登录 | 否 |
| GET | `/profile` | 获取用户信息 | 是 |
| PUT | `/password` | 修改密码 | 是 |

### 任务接口 `/api/tasks`

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/` | 创建任务 | 是 |
| GET | `/` | 任务列表（支持筛选/搜索/分页） | 是 |
| GET | `/stats` | 任务统计 | 是 |
| GET | `/:id` | 单个任务 | 是 |
| PUT | `/:id` | 更新任务 | 是 |
| DELETE | `/:id` | 删除任务 | 是 |
| PATCH | `/batch` | 批量操作（完成/删除） | 是 |

### 查询参数（GET /api/tasks）

| 参数 | 类型 | 说明 |
|------|------|------|
| `status` | string | `pending` / `done` |
| `priority` | string | `high` / `medium` / `low` |
| `keyword` | string | 按标题模糊搜索（已转义） |
| `page` | number | 页码，默认 1 |
| `pageSize` | number | 每页条数，默认 20 |
| `sort` | string | 排序字段，默认 `createdAt` |
| `order` | string | `asc` / `desc`，默认 `desc` |

## 项目结构

```
taskflow-server/
├── config/
│   └── db.js                 # MongoDB 连接 + DNS 配置
├── controllers/
│   ├── userController.js     # 用户业务逻辑
│   └── taskController.js     # 任务业务逻辑
├── middleware/
│   └── auth.js               # JWT 认证中间件
├── models/
│   ├── User.js               # 用户模型
│   └── Task.js               # 任务模型
├── routes/
│   ├── users.js              # 用户路由
│   └── tasks.js              # 任务路由
├── tests/
│   └── api.test.js           # 自动化测试
├── server.js                 # 入口文件
├── .env.example              # 环境变量示例
├── package.json
└── README.md
```

## 运行测试

```bash
npm test
```

## 许可证

ISC

# TaskFlow - 全栈任务管理系统

三端全栈任务管理应用：Express 后端 + Vue 3 前端 + 微信小程序。

```
work05/
├── server/          # Express + MongoDB 后端 API
├── web/             # Vue 3 + Vite 前端 SPA
└── miniprogram/     # 原生微信小程序
```

## 技术栈

| 端 | 技术 |
|---|------|
| **后端** | Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs |
| **Web 前端** | Vue 3 (Composition API), Vite 8, Pinia 3, Vue Router 4, Axios |
| **小程序** | 原生微信小程序 JavaScript |

## 快速启动

### 1. 后端 (server)

```bash
cd server
cp .env.example .env    # 编辑 .env 填入你的 MongoDB 连接串
npm install
npm start               # 启动于 http://localhost:3000
```

### 2. Web 前端 (web)

```bash
cd web
npm install
npm run dev             # 启动于 http://localhost:5173
                        # Vite 自动代理 /api → localhost:3000
```

构建生产版本：

```bash
npm run build           # 输出至 dist/
npm run preview         # 预览生产构建
```

运行测试：

```bash
npm test                # 24 个单元测试
```

### 3. 微信小程序 (miniprogram)

1. 打开**微信开发者工具**
2. 导入项目 → 选择 `miniprogram` 文件夹
3. 填写 AppID（可使用测试号）
4. 如需真机调试，修改 `app.js` 中 `apiBase` 为电脑局域网 IP
5. 在「详情 → 本地设置」勾选「不校验合法域名」

## API 接口

### 用户

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | /api/users/register | 注册 | 否 |
| POST | /api/users/login | 登录 | 否 |
| GET | /api/users/profile | 用户信息 | 是 |
| PUT | /api/users/password | 修改密码 | 是 |

### 任务

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | /api/tasks | 创建任务 | 是 |
| GET | /api/tasks | 任务列表 | 是 |
| GET | /api/tasks/stats | 任务统计 | 是 |
| GET | /api/tasks/:id | 单个任务 | 是 |
| PUT | /api/tasks/:id | 更新任务 | 是 |
| DELETE | /api/tasks/:id | 删除任务 | 是 |
| PATCH | /api/tasks/batch | 批量操作 | 是 |

## 功能特性

- JWT Bearer Token 身份认证
- 任务 CRUD、搜索、筛选、分页
- 批量完成 / 删除
- 个人中心统计
- 响应式 Web 布局（桌面 + 移动端）
- 微信小程序原生适配

## 环境要求

- Node.js ≥ 18
- npm ≥ 9
- MongoDB ≥ 6.0
- 微信开发者工具（仅小程序端）

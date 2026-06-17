# TaskFlow Web

TaskFlow 任务管理系统的 Vue 3 前端应用。提供任务创建、编辑、删除、批量操作、搜索筛选、用户认证和个人中心等功能。

## 技术栈

- **Vue 3** — Composition API + `<script setup>`
- **Vite 8** — 开发与构建工具
- **Pinia 3** — 状态管理
- **Vue Router 4** — 路由（Hash 模式）
- **Axios** — HTTP 请求
- **Font Awesome 6** — 图标库（CDN）

## 目录结构

```
src/
├── api/index.js          # Axios 实例与拦截器
├── components/NavBar.vue # 顶部导航栏
├── router/index.js       # 路由配置与守卫
├── stores/
│   ├── auth.js           # 用户认证 Store
│   └── tasks.js          # 任务管理 Store
├── views/
│   ├── LoginView.vue     # 登录页
│   ├── RegisterView.vue  # 注册页
│   ├── TaskListView.vue  # 任务列表（搜索、筛选、批量操作）
│   ├── AddTaskView.vue   # 新建任务
│   ├── EditTaskView.vue  # 编辑任务
│   └── ProfileView.vue   # 个人中心（统计、修改密码、退出）
├── App.vue               # 根组件（全局 Toast）
├── main.js               # 入口
└── style.css             # 全局样式与 CSS 变量
```

## 快速开始

### 环境要求

- Node.js ≥ 18
- npm ≥ 9

### 安装依赖

```bash
cd taskflow-web
npm install
```

### 启动开发服务器

```bash
npm run dev
```

开发服务器运行在 `http://localhost:5173`，API 请求通过 Vite 代理转发至后端。

### 联调后端

1. 确保后端服务已启动（默认 `http://localhost:3000`）
2. 前端开发服务器会自动将 `/api` 请求代理到后端
3. 代理配置位于 `vite.config.js`：

```js
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
  },
},
```

如需修改后端地址，编辑 `vite.config.js` 中 `proxy['/api'].target` 的值。

### 构建生产版本

```bash
npm run build
```

构建产物输出至 `dist/` 目录，可直接部署至任意静态文件服务器。

### 预览生产构建

```bash
npm run preview
```

### 运行测试

```bash
npm test
```

## 路由

| 路径               | 页面       | 认证要求 |
| ------------------ | ---------- | -------- |
| `/login`           | 登录       | 游客     |
| `/register`        | 注册       | 游客     |
| `/tasks`           | 任务列表   | 需登录   |
| `/tasks/new`       | 新建任务   | 需登录   |
| `/tasks/:id/edit`  | 编辑任务   | 需登录   |
| `/profile`         | 个人中心   | 需登录   |

## 后端 API 接口

| 方法   | 路径                 | 说明         | 认证 |
| ------ | -------------------- | ------------ | ---- |
| POST   | `/api/users/register` | 用户注册     | 否   |
| POST   | `/api/users/login`    | 用户登录     | 否   |
| GET    | `/api/users/profile`  | 获取用户信息 | 是   |
| PUT    | `/api/users/password` | 修改密码     | 是   |
| POST   | `/api/tasks`          | 创建任务     | 是   |
| GET    | `/api/tasks`          | 任务列表     | 是   |
| GET    | `/api/tasks/stats`    | 任务统计     | 是   |
| GET    | `/api/tasks/:id`      | 单个任务     | 是   |
| PUT    | `/api/tasks/:id`      | 更新任务     | 是   |
| DELETE | `/api/tasks/:id`      | 删除任务     | 是   |
| PATCH  | `/api/tasks/batch`    | 批量操作     | 是   |

## 环境变量

本项目通过 Vite 代理连接后端，无需额外环境变量。如需修改后端 API 基地址，编辑 `src/api/index.js` 中的 `baseURL`。

# ZQ Platform 前端代码结构文档

> 生成时间: 2026-07-09  
> 目的: 为代码质量审查提供基础参考

## 1. 技术栈概览

| 分类 | 技术选型 | 版本 |
|------|---------|------|
| 框架 | Vue 3 | 3.5.17 |
| UI 组件库 | Element Plus | 2.11.7 |
| 状态管理 | Pinia | 3.0.3 |
| 路由 | Vue Router | 4.5.1 |
| HTTP 客户端 | Axios | 1.10.0 |
| 构建工具 | Vite | 7.1.2 |
| 包管理 | pnpm + Turborepo | 10.14.0 / 2.5.4 |
| 类型检查 | TypeScript | 5.8.3 |
| 代码规范 | ESLint + Prettier + Stylelint | - |
| 国际化 | vue-i18n | 11.1.7 |

## 2. Monorepo 结构

```
web/
├── apps/
│   └── web-ele/              # 主应用 (Element Plus)
├── packages/
│   ├── @core/                # 核心包
│   │   ├── base/            # 基础设施 (design, icons, shared, typings)
│   │   ├── composables/     # 组合式函数
│   │   ├── preferences/     # 偏好设置
│   │   └── ui-kit/          # UI 组件库 (form-ui, layout-ui, menu-ui, popup-ui, shadcn-ui, tabs-ui)
│   ├── effects/             # 功能扩展
│   │   ├── access/         # 权限控制
│   │   ├── common-ui/      # 通用 UI 组件
│   │   ├── hooks/          # 自定义 hooks
│   │   ├── layouts/        # 布局组件
│   │   ├── plugins/        # 插件
│   │   └── request/        # HTTP 请求封装
│   ├── business/           # 业务组件 (可选)
│   ├── constants/          # 常量定义
│   ├── icons/              # 图标
│   ├── locales/            # 国际化
│   ├── preferences/        # 偏好设置
│   ├── stores/             # 全局状态
│   ├── styles/             # 样式
│   ├── types/              # 类型定义
│   └── utils/              # 工具函数
└── internal/               # 内部工具
    ├── lint-configs/       # 代码规范配置
    ├── tailwind-config/    # Tailwind 配置
    ├── tsconfig/           # TypeScript 配置
    └── vite-config/        # Vite 配置
```

## 3. 主应用结构 (apps/web-ele/src)

```
src/
├── api/                    # API 层
│   ├── core/              # 核心业务 API
│   │   ├── websocket.ts
│   │   ├── oauth.ts
│   │   ├── chat.ts
│   │   ├── file.ts
│   │   ├── dept.ts
│   │   ├── dict.ts
│   │   ├── user.ts
│   │   ├── role.ts
│   │   ├── menu.ts
│   │   └── ... (20+ 模块)
│   ├── online-dev/        # 在线开发 API
│   │   ├── form-manager.ts
│   │   ├── form-data-manager.ts
│   │   └── page-manager.ts
│   ├── request.ts         # 请求客户端配置
│   └── stream-request.ts  # SSE 流式请求
├── views/                 # 页面视图
│   ├── _core/            # 核心功能模块 (30+ 页面)
│   │   ├── user/         # 用户管理
│   │   ├── role/         # 角色管理
│   │   ├── dept/         # 部门管理
│   │   ├── menu/         # 菜单管理
│   │   ├── dict/         # 字典管理
│   │   ├── file-manager/ # 文件管理
│   │   ├── chat/         # 聊天
│   │   ├── scheduler/    # 定时任务
│   │   ├── application/  # 应用管理
│   │   ├── data-source/  # 数据源管理
│   │   └── ...
│   ├── dashboard/        # 仪表盘
│   │   ├── workspace/    # 工作台
│   │   └── analytics/    # 分析页
│   └── online-dev/       # 在线开发 (低代码)
│       ├── form-manager/ # 表单管理
│       ├── form-render/  # 表单渲染
│       ├── page-manager/ # 页面管理
│       └── page-render/  # 页面渲染
├── components/           # 公共组件 (20+ 组件)
│   ├── zq-table/        # 表格组件
│   ├── zq-form/         # 表单组件
│   ├── zq-dialog/       # 对话框
│   ├── zq-drawer/       # 抽屉
│   ├── zq-editor/       # 富文本编辑器
│   ├── form-design/     # 表单设计器
│   ├── form-editor/     # 表单编辑器
│   ├── dashboard-design/# 仪表盘设计器
│   ├── multi-data-view/ # 多数据视图
│   ├── image-cropper/   # 图片裁剪
│   └── ...
├── store/               # Pinia 状态管理
│   ├── auth.ts         # 认证状态
│   ├── app-context.ts  # 应用上下文
│   ├── wiki.ts         # Wiki 状态
│   └── workflow-editor.ts # 工作流编辑器
├── router/             # 路由配置
│   ├── routes/         # 路由定义
│   │   ├── modules/    # 路由模块
│   │   └── index.ts
│   ├── guard.ts        # 路由守卫
│   └── access.ts       # 权限路由
├── composables/        # 组合式函数
├── adapter/            # 适配器
│   └── component/     # 组件适配
├── utils/             # 工具函数
├── locales/           # 国际化
├── styles/            # 样式
├── assets/            # 静态资源
├── types/             # 类型定义
├── layouts/           # 布局
├── main.ts            # 入口文件
└── bootstrap.ts       # 启动文件
```

## 4. 核心模块说明

### 4.1 API 层

**请求封装** (`api/request.ts`)
- 基于 `@vben/request` 的 `RequestClient` 封装
- 自动处理 JWT token (请求拦截器)
- 自动刷新 token (响应拦截器)
- 统一错误处理 (401/403/429 等特殊状态码)
- 响应数据格式化: `{ code: 0, message: "success", data: {...} }`

**API 模块划分**
- `core/*`: 核心业务 API (用户、角色、权限、文件等)
- `online-dev/*`: 在线开发 API (表单、页面管理)
- `stream-request.ts`: SSE 流式请求 (用于 AI 聊天等)

### 4.2 视图层

**核心功能模块** (`views/_core/`)
- 用户管理、角色管理、部门管理、菜单管理
- 字典管理、文件管理、定时任务
- 数据源管理、应用管理
- 系统监控 (Redis、数据库、服务器)
- 聊天、消息、公告

**在线开发模块** (`views/online-dev/`)
- **表单管理**: 表单设计、表单渲染、数据管理
- **页面管理**: 页面设计、页面渲染
- 低代码核心功能

**关键文件体积**
- `form-manager/editor/index.vue`: 746 行 ⚠️
- `FormEditorContent.vue`: 806 行 ⚠️
- 这些大文件可能需要拆分

### 4.3 组件层

**公共组件** (`components/`)
- `zq-*`: 封装的 Element Plus 组件 (table, form, dialog, drawer)
- `*-design`: 设计器组件 (form-design, dashboard-design)
- `*-editor`: 编辑器组件 (form-editor, zq-editor)
- 业务组件: user-avatar, role-tag, dept-tag 等

### 4.4 状态管理

**Pinia Stores**
- `auth.ts`: 认证相关 (登录、登出、token)
- `app-context.ts`: 应用上下文
- `wiki.ts`: Wiki 功能状态
- `workflow-editor.ts`: 工作流编辑器状态

**全局 Stores** (`packages/stores/`)
- `modules/access.ts`: 权限状态
- `modules/user.ts`: 用户信息
- 其他基础状态

### 4.5 路由系统

**路由配置**
- 动态路由: 从后端加载菜单生成路由
- 权限控制: `router/access.ts` 处理权限路由
- 路由守卫: `router/guard.ts` 处理认证、权限检查

**路由模块**
- `_core/*`: 核心功能路由
- `online-dev/*`: 在线开发路由
- `dashboard/*`: 仪表盘路由

## 5. 关键设计模式

### 5.1 主应用初始化流程

```
main.ts
  ↓
initApplication()
  ├─ 解析 URL 获取 appCode (主应用/子应用)
  ├─ 获取应用详情 (applicationId)
  ├─ 从后端加载 UI 配置
  ├─ 合并配置 (后端配置优先)
  ├─ 初始化偏好设置
  └─ bootstrap(namespace)
```

### 5.2 Token 刷新机制

```
请求发出
  ↓
401 响应
  ↓
检查是否有并发刷新请求
  ├─ 有: 等待现有刷新完成
  └─ 无: 发起新刷新请求
       ↓
     调用 refreshTokenApi
       ↓
     更新 access token
       ↓
     重试原请求
```

### 5.3 动态路由生成

```
用户登录成功
  ↓
获取用户菜单 (API)
  ↓
菜单转换为路由配置
  ↓
动态添加到 router
  ↓
生成侧边栏菜单
```

## 6. 代码规范

### 6.1 命名规范
- 组件文件: PascalCase 或 kebab-case
- 组合式函数: `use` 前缀 (如 `useAuthStore`)
- API 函数: 动词 + 名词 (如 `getUserList`, `createRole`)
- 常量: UPPER_SNAKE_CASE

### 6.2 代码风格
- ESLint: `@vben/eslint-config`
- Prettier: `@vben/prettier-config`
- Stylelint: `@vben/stylelint-config`
- Commitlint: `@vben/commitlint-config`

### 6.3 Git Hooks
- Lefthook: pre-commit 钩子
- 自动执行: Prettier + ESLint + Stylelint + commitlint

## 7. 潜在问题区域 (初步识别)

### 7.1 大文件 (需要拆分)
- `FormEditorContent.vue`: 806 行
- `form-manager/editor/index.vue`: 746 行
- 其他需要检查的组件

### 7.2 代码复用
- `zq-*` 组件封装程度需要评估
- 设计器组件 (form-design, dashboard-design) 可能有重复逻辑

### 7.3 类型安全
- 需要检查 `any` 类型使用
- API 响应类型定义完整性

### 7.4 性能优化
- 路由懒加载配置
- 组件按需导入
- 大列表渲染优化

### 7.5 错误处理
- API 错误处理统一性
- 组件错误边界

## 8. 审查建议

### 8.1 高优先级
1. **大文件拆分**: 识别并拆分超过 500 行的组件
2. **类型安全**: 检查并完善 TypeScript 类型定义
3. **代码复用**: 评估组件封装合理性,提取公共逻辑

### 8.2 中优先级
4. **性能优化**: 路由懒加载、组件按需导入、虚拟滚动
5. **错误处理**: 统一错误处理机制
6. **代码规范**: 检查命名一致性、注释完整性

### 8.3 低优先级
7. **测试覆盖**: 单元测试、E2E 测试
8. **文档完善**: 组件文档、API 文档
9. **国际化**: 检查 i18n 覆盖度

## 9. 下一步行动

### 9.1 深度分析
- [ ] 统计所有组件行数,识别大文件
- [ ] 分析 `any` 类型使用情况
- [ ] 检查循环依赖
- [ ] 评估包体积

### 9.2 代码审查
- [ ] 逐模块审查 (按优先级)
- [ ] 记录具体问题和建议
- [ ] 生成审查报告

### 9.3 优化实施
- [ ] 制定优化计划
- [ ] 分阶段实施
- [ ] 验证优化效果

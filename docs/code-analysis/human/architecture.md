# ZQ Platform 架构分析

## 1. 概述

ZQ Platform 是一个基于 FastAPI + Vue 3 的全栈企业级低代码/零代码开发平台，采用前后端分离架构。集成了 RBAC 权限管理、组织架构管理、在线表单/页面设计（零代码）、即时通讯、AI 对话、第三方登录与组织同步、系统监控、定时任务、数据源管理、代码生成等企业级功能模块。

**技术栈：**
- **后端：** Python 3.12+ / FastAPI 0.121+ / SQLAlchemy 2.0 async / APScheduler 4.x
- **前端：** Vue 3.5+ / Element Plus / Vben Admin 5.x / Vue Router / Pinia
- **数据库：** PostgreSQL 16+ 或 MySQL 8+
- **缓存：** Redis 7+
- **部署：** Docker Compose (Postgres + Redis + Backend + Nginx)

## 2. 系统架构

```
┌──────────────────────────────────────────────────────────────┐
│  浏览器 (Vue 3 + Element Plus + Vben Admin)                  │
└──────────────────────────┬───────────────────────────────────┘
                           │ HTTP / WebSocket (Nginx 反代)
                           ▼
┌──────────────────────────────────────────────────────────────┐
│  后端 (FastAPI)                                              │
│                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ 中间件层    │  │ 路由层       │  │ 业务逻辑层         │  │
│  │ - Auth      │  │ - /api/core  │  │ - core/           │  │
│  │   Middleware│  │ - /api/online│  │   auth/user/role  │  │
│  │ - WebSocket │  │ - /api/sched │  │   permission/menu │  │
│  └─────────────┘  └──────────────┘  │ - online_dev/     │  │
│                                     │ - scheduler/      │  │
│  ┌─────────────┐  ┌──────────────┐  │ - zq_demo/      │  │
│  │ 基础设施层  │  │ 工具层       │  └───────────────────┘  │
│  │ - database  │  │ - security  │                           │
│  │ - redis     │  │ - context   │                           │
│  │ - config    │  │ - middleware│                           │
│  └─────────────┘  └──────────────┘                           │
└──────────────────────────┬───────────────────────────────────┘
                           │
               ┌───────────┴───────────┐
               ▼                       ▼
         PostgreSQL/MySQL          Redis
```

## 3. 核心流程

### 3.1 认证流程

```
前端                      后端                        数据库           Redis
  │                        │                           │               │
  │  POST /login           │                           │               │
  │  (username/password)   │                           │               │
  ├───────────────────────>│                           │               │
  │                        │  验证用户凭据             │               │
  │                        ├──────────────────────────>│               │
  │                        │  返回用户信息             │               │
  │                        │<──────────────────────────┤               │
  │                        │  生成 JWT (access+refresh)│               │
  │                        │  缓存用户角色到 Redis     │               │
  │                        ├────────────────────────────────────────────>│
  │  { accessToken,         │                           │               │
  │   refreshToken }        │                           │               │
  │<───────────────────────│                           │               │
  │                        │                           │               │
  │  后续请求:                                             │               │
  │  Header: Authorization: Bearer <token>               │               │
  ├───────────────────────>│  中间件验证:                 │               │
  │                        │  1. JWT 签名+过期验证       │               │
  │                        │  2. Redis 白名单检查        │               │
  │                        │  3. 权限检查 (RBAC)         │               │
  │                        │                           │               │
```

**关键设计：**
- Token 中只存储 user_id 和 username，动态信息（角色、权限）缓存到 Redis
- 支持多设备登录（通过 device_id 隔离）
- API Token 前缀 `zqpat_*`，用于外部系统集成

### 3.2 权限检查流程

```
请求到达 → 中间件 AuthPermissionMiddleware
               │
         是否在白名单? (白名单: 登录/文档/健康检查)
               │
         是否在鉴权白名单? (需要认证但不需要权限检查)
               │
         是否超级管理员? (跳过权限检查)
               │
         查询 Permission 表: 路径 + 方法 + 角色
               │
         有权限 → 放行  |  无权限 → 403
```

### 3.3 在线开发（零代码）流程

```
前端表单设计器 (拖拽)        后端                          用户数据库
  │                           │                           │
  │  保存表单配置              │                           │
  │  { form_config,           │                           │
  │    main_table }           │                           │
  ├───────────────────────────>│                           │
  │                           │  存储元数据 (form_meta)   │
  │                           ├──────────────────────────>│
  │  发布表单                  │                           │
  │                           │  注册到资源注册表          │
  │                           │  自动注册 CRUD 接口        │
  │                           │  按 resource_type 生成:   │
  │                           │    GET    /api/online_dev│
  │                           │       /{resource_type}    │
  │                           │    POST/PUT/DELETE 同上   │
  │                           │                           │
  │  后端动态生成:             │                           │
  │  - 列表页: 自动分页查询    │                           │
  │  - 详情页: 关联加载        │                           │
  │  - 增删改: 自动建表/字段   │                           │
  │                           │                           │
```

**核心：BaseService 自动注册机制**
- 子类定义 `model` 属性 → `__init_subclass__` 自动注册资源类型
- 自动生成 `RESOURCE_TYPE` 和 `FIELD_METADATA`
- 前端页面设计器将表单配置 (JSON) 存储为 `form_meta.form_config`

## 4. 模块依赖关系

```
                    ┌───────────────┐
                    │  FastAPI App  │
                    │   (main.py)   │
                    └──────┬────────┘
                           │  include_router
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
  ┌────────────┐   ┌────────────┐   ┌────────────┐
  │  core/     │   │  scheduler/│   │ online_dev/│
  │  (34模块)  │   │  (7文件)   │   │  (3模块)   │
  └─────┬──────┘   └────────────┘   └────────────┘
        │
   ┌────┴────┐
   ▼         ▼
┌────────┐ ┌────────┐
│  app/  │ │ utils/ │
│(infra) │ │(tools) │
└────────┘ └────────┘
```

**核心依赖链：**
- main.py → core/router.py → 各 core 模块 api.py
- 中间件：AuthPermissionMiddleware (utils)
- 数据层：BaseModel → BaseService (app)
- 配置：Settings (app/config.py)

## 5. 前端架构

### 5.1 初始化流程

```
main.ts (入口)
   │
   ├── 解析 URL (app/:code/ 或 app-dev/:code/)
   ├── 获取 applicationId (子应用模式)
   ├── 从后端加载 UI 配置 (ui_config/preferences)
   ├── 合并前后端偏好设置 (优先级: 后端 > 前端)
   │
   ├── bootstrap.ts (应用启动)
   │   ├── 组件适配器 (Element Plus)
   │   ├── 表单组件 (Vben Form)
   │   ├── ZqTable (内置表格组件)
   │   ├── Element Plus + Pinia + i18n
   │   └── 路由初始化
   │
   └── router/index.ts + guard.ts (路由守卫)
       ├── 动态菜单加载 (从后端)
       ├── 权限检查 (基于 RBAC)
       └── 路由注册 (静态 + 动态)
```

### 5.2 前后端 API 对应

| 后端路由前缀 | 前端路径 | 说明 |
|-------------|---------|------|
| `/api/core/*` | `/core/*` | 核心业务模块 |
| `/api/online_dev/*` | `/online-dev/*` | 在线开发 |
| `/api/scheduler/*` | 无直接页面 | 定时任务 |
| `/ws/*` | WebSocket 客户端 | 实时通信 |

## 6. 基础设施概览

### 6.1 数据模型

- **BaseModel**: 所有模型的基类
  - NanoId 作为主键 (21位)
  - 软删除 (`is_deleted`)
  - 审计字段 (创建/修改时间、创建/修改人、部门)
  - 排序字段 (`sort`)

- **BaseService**: 通用服务基类 (泛型 `<T, CreateSchema, UpdateSchema>`)
  - 增删改查 (create/get_list/update/delete/batch_delete)
  - 带数据权限的检查 (update_with_data_scope/delete_with_data_scope)
  - Excel 导入/导出

### 6.2 认证系统

- JWT (HS256) 双 Token (access + refresh)
- Token 存储于 Redis (白名单机制)
- 支持多设备登录 (device_id 隔离)
- 支持 OAuth2 密码流 (Swagger 使用)
- API Token (zqpat_* 前缀) 用于外部集成

### 6.3 请求上下文

- 使用 Python `contextvars` 传递请求生命周期内的用户信息
- 中间件中设置: user_id, role_ids, dept_id, is_superuser
- Service 层通过 `get_current_user_info_from_context()` 获取

### 6.4 数据库连接池

- SQLAlchemy 异步引擎 + async_sessionmaker
- pool_size=5, max_overflow=10
- 连接池监控 (checkout/checkin 事件)
- 支持 PostgreSQL 和 MySQL

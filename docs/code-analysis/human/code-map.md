# 代码地图 — 模块清单

## 后端结构

### 基础设施层 (app/)

| 模块 | 文件 | 说明 |
|------|------|------|
| 数据库 | `app/database.py` | 异步引擎、会话管理、事务上下文、连接池监控 |
| 模型基类 | `app/base_model.py` | NanoId 主键、软删除、审计字段 |
| 服务基类 | `app/base_service.py` | 通用 CRUD (泛型类)、数据权限、Excel 导入导出 |
| Schema 基类 | `app/base_schema.py` | 分页响应 PaginatedResponse、通用响应 ResponseModel |
| 配置 | `app/config.py` | Pydantic Settings (DB、Redis、JWT、OAuth、存储等) |
| 安全工具 | `utils/security.py` | JWT 生成/验证、用户依赖函数 |
| 认证中间件 | `utils/auth_middleware.py` | 全局认证+鉴权中间件 (白名单、RBAC) |
| 上下文 | `utils/context.py` | ContextVar 用户信息传递 |
| Redis 客户端 | `utils/redis.py` | Redis 连接管理 |

### 核心模块 (core/) — 34 个

| 模块 | 说明 | 核心模型 | 接口前缀 |
|------|------|----------|----------|
| **auth** | 用户认证 (登录/刷新/登出/Token) | — (与user关联) | `/api/core/auth/*` |
| **user** | 用户管理 (含OAuth多平台字段) | `core_user` | `/api/core/user/*` |
| **role** | 角色管理 (RBAC核心) | `core_role`, 关联表3个 | `/api/core/role/*` |
| **menu** | 菜单/路由管理 (前后端路由映射) | `core_menu` | `/api/core/menu/*` |
| **permission** | 细粒度权限 (按钮/API) | `core_permission` | `/api/core/permission/*` |
| **dept** | 组织部门管理 (树形) | `core_dept` | `/api/core/dept/*` |
| **post** | 岗位管理 | `core_post` | `/api/core/post/*` |
| **dict** | 字典类型管理 | `core_dict` | `/api/core/dict/*` |
| **dict_item** | 字典数据管理 | `core_dict_item` | `/api/core/dict_item/*` |
| **login_log** | 登录日志 (审计) | `core_login_log` | `/api/core/login_log/*` |
| **file_manager** | 文件管理 (本地/MinIO/OSS/Azure) | `core_file_info` | `/api/core/file_manager/*` |
| **chat** | 即时聊天 (WebSocket) | `core_chat_session`, `core_chat_message` | `/api/core/chat/*` |
| **message** | 消息与公告 | `core_message`, `core_announcement` | `/api/core/message/*` |
| **oauth** | 第三方 OAuth (Gitee/GitHub/QQ/Google/微信/钉钉/飞书等) | — | `/api/core/oauth/*` |
| **data_source** | 数据源管理 (外部数据库) | `core_data_source` | `/api/core/data_source/*` |
| **database_manager** | 数据库管理 (连接管理) | — | `/api/core/database_manager/*` |
| **redis_manager** | Redis 管理 (命令行执行) | — | `/api/core/redis_manager/*` |
| **server_monitor** | 服务器监控 | — | `/api/core/server_monitor/*` |
| **redis_monitor** | Redis 监控 | — | `/api/core/redis_monitor/*` |
| **database_monitor** | 数据库监控 | — | `/api/core/database_monitor/*` |
| **system_config** | 系统配置 | `core_system_config` | `/api/core/system_config/*` |
| **ui_config** | UI 配置 (前后端配置同步) | `core_ui_config` | `/api/core/ui_config/*` |
| **application** | 应用管理 (子应用模式) | `core_application` | `/api/core/application/*` |
| **code_generator** | 代码生成器 (CRUD 代码生成) | `code_generator` | `/api/core/code_generator/*` |
| **api_token** | API Token 管理 (zqpat_*) | `core_api_token` | `/api/core/api_token/*` |
| **device** | 设备管理 (在线状态) | `core_device` | `/api/core/device/*` |
| **region** | 区域管理 (省市区) | `core_region` | `/api/core/region/*` |
| **link_preview** | 链接预览 | `core_link_preview` | `/api/core/link_preview/*` |
| **resource_scope** | 数据范围 (字段权限+数据范围) | 2个模型 | `/api/core/scope/*` |
| **dingtalk_sync** | 钉钉组织同步 (任务 + 回调) | `core_dingtalk_sync` | `/api/core/dingtalk-sync/*` |
| **wecom_sync** | 企业微信组织同步 | `core_wecom_sync` | `/api/core/wecom-sync/*` |
| **feishu_sync** | 飞书组织同步 | `core_feishu_sync` | `/api/core/feishu-sync/*` |
| **websocket** | WebSocket 路由 (聊天/通知/监控) | — | `/ws/*` |
| **database** | 数据库管理器 (核心) | — | `/api/core/database/*` |
| **system_config** | 系统配置 (功能) | — | `/api/core/system_config/*` |

### 在线开发模块 (online_dev/) — 3 个

| 模块 | 说明 | 核心模型 | 接口前缀 |
|------|------|----------|----------|
| **form_manager** | 在线表单设计器 (拖拽+配置) | `form_meta`, `form_sub_table` | `/api/online_dev/form/*` |
| **form_data_manager** | 表单数据管理 (自动 CRUD) | 根据 `form_meta.main_table` 动态 | 同上 |
| **page_manager** | 在线页面设计器 | — (基于 form_meta) | `/api/online_dev/page/*` |

### 定时任务 (scheduler/) — 7 个文件

| 文件 | 说明 |
|------|------|
| `model.py` | 任务模型 |
| `api.py` | 任务管理 API |
| `router.py` | 路由注册 |
| `service.py` | 任务管理服务 |
| `tasks.py` | 预定义任务 |
| `task_log_service.py` | 任务日志 |
| `task_utils.py` | 工具函数 |

## 前端结构 (web/apps/web-ele/src/)

| 目录 | 说明 |
|------|------|
| `api/` | Axios API 客户端 (按模块) |
| `views/` | 页面组件 (core/ + online-dev/) |
| `router/` | 路由定义 (index, guard, 模块路由) |
| `store/` | Pinia 状态管理 |
| `components/` | 通用组件 (含 ZqTable) |
| `layouts/` | 布局组件 |
| `composables/` | 组合式函数 |
| `locales/` | 国际化 (zh-CN/en/zh-TW) |
| `adapter/` | 组件适配器 (Element Plus 适配) |
| `types/` | TypeScript 类型定义 |
| `styles/` | 全局样式 |
| `assets/` | 静态资源 |

## 路由 URL 前缀总览

| 前缀 | 模块 | 认证要求 |
|------|------|---------|
| `/api/core/auth/*` | 认证 | 部分不需要 |
| `/api/core/user/*` | 用户管理 | 需要 |
| `/api/core/role/*` | 角色管理 | 需要 |
| `/api/core/menu/*` | 菜单管理 | 需要 |
| `/api/core/permission/*` | 权限管理 | 需要 |
| `/api/core/dept/*` | 部门管理 | 需要 |
| `/api/core/dict/*` | 字典 | 部分不需要 |
| `/api/core/file_manager/*` | 文件管理 | 部分不需要 |
| `/api/online_dev/*` | 在线开发 | 需要 |
| `/api/scheduler/*` | 定时任务 | 需要 |
| `/ws/*` | WebSocket | 不需要 (内部认证) |

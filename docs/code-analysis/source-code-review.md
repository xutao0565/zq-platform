# 源码阅读计划

## 项目信息
- 项目：zq-platform
- 技术栈：FastAPI + Vue 3 + Vben Admin + PostgreSQL/MySQL
- 开始时间：2026-07-11
- 目标：理解核心业务流程与模块架构

## 阶段进度

### 阶段1：总体（已完成 ✓）
- [x] architecture.md
- [x] code-map.md
- [x] agent/modules.yaml

### 阶段2：基础设施（已完成 ✓）
- [x] 数据库封装 (BaseModel, BaseService, Database)
- [x] 认证系统 (JWT, OAuth2, 中间件, API Token)
- [x] 上下文与缓存 (ContextVars, RedisClient, UserInfoCache)
- [x] 配置系统 (Pydantic Settings)

### 阶段3：功能模块（全部完成 ✓）
- [x] 用户认证 (Auth API: 登录/刷新/登出)
- [x] 权限管理 (RBAC: 用户-角色-权限-数据范围)
- [x] 在线开发 (表单设计器、数据管理、页面设计器)
- [x] 即时通讯与聊天 (WebSocket, 消息, 公告)
- [x] 第三方集成 (OAuth, 钉钉/企微/飞书同步)
- [x] 系统管理 (菜单、字典、组织、监控)
- [x] 其他模块 (代码生成、定时任务、API Token等)

## 当前状态（中断时更新）
（无中断）

## 阶段4：前端全量覆盖

### 前端文件统计
- Vue 组件：339 个
- TypeScript 文件：208 个

### 已读取文件清单

#### 4.1 入口与路由
- `main.ts` — Vue 应用创建、插件注册、路由挂载、i18n 初始化
- `bootstrap.ts` — 异步初始化：偏好配置、全局组件注册
- `router/index.ts` — Vue Router 实例创建、静态/动态路由
- `router/guard.ts` — 导航守卫：认证校验、动态权限菜单、路由拦截
- `router/access.ts` — 访问策略：权限码校验
- `router/routes/index.ts` — 路由配置合并（核心路由 + 在线开发路由 + 演示路由）
- `router/routes/core.ts` — 核心页面路由定义（认证、用户、角色、权限、菜单、部门、字典等）
- `router/routes/modules/demos.ts` — 演示页面路由
- `router/routes/modules/form-layout.ts` — 表单布局路由
- `router/routes/modules/online-dev.ts` — 在线开发模块路由

#### 4.2 状态管理 (Store)
- `store/index.ts` — Pinia 根 store
- `store/app-context.ts` — 应用全局状态（主题、多语言、布局配置）
- `store/auth.ts` — 认证状态管理：登录/登出、Token 存储、用户信息获取、访问码获取
- `store/wiki.ts` — Wiki 空间状态：CRUD 操作、空间列表管理
- `store/workflow-editor.ts` — 工作流编辑器状态：节点/边管理、撤销/重做历史（50 条限制）、防抖保存、自动保存
- `store/zq-smart-table.ts` — 智能表格状态管理

#### 4.3 API 层
- `api/request.ts` — Axios 封装：请求/响应拦截、Token 注入、错误处理、全局加载提示
- `api/stream-request.ts` — SSE 流式响应封装
- `api/core/auth.ts` — 认证 API（登录、刷新、登出、获取用户信息、访问码）
- `api/core/user.ts` — 用户管理 API
- `api/core/permission.ts` — 权限管理 API
- `api/core/role.ts` — 角色管理 API
- `api/core/menu.ts` — 菜单管理 API
- `api/core/dept.ts` — 部门管理 API
- `api/core/dict.ts` — 字典管理 API
- `api/core/post.ts` — 岗位管理 API
- `api/core/chat.ts` — 聊天 API（会话、消息、群管理、在线用户、未读消息）
- `api/core/websocket.ts` — WebSocket 管理器（连接/重连/消息分发）
- `api/core/message.ts` — 消息 API（私信、系统通知、公告）
- `api/core/announcement.ts` — 公告 API
- `api/core/data-source.ts` — 数据源管理 API
- `api/core/database-manager.ts` — 数据库管理 API
- `api/core/database-monitor.ts` — 数据库监控 API
- `api/core/server-monitor.ts` — 服务器监控 API（实时/概览）
- `api/core/scheduler.ts` — 定时任务调度 API
- `api/core/file.ts` — 文件管理 API
- `api/core/oauth.ts` — OAuth 第三方登录 API
- `api/core/ui-config.ts` — 界面配置 API
- `api/core/system-config.ts` — 系统配置 API
- `api/core/dingtalk-sync.ts` — 钉钉同步 API
- `api/core/feishu-sync.ts` — 飞书同步 API
- `api/core/wecom-sync.ts` — 企业微信同步 API
- `api/core/redis-manager.ts` — Redis 管理 API
- `api/core/redis-monitor.ts` — Redis 监控 API
- `api/core/region.ts` — 地区管理 API
- `api/core/field-permission.ts` — 字段权限 API
- `api/core/resource-scope.ts` — 数据范围 API
- `api/core/api-token.ts` — API Token 管理 API
- `api/core/application.ts` — 应用管理 API
- `api/core/device.ts` — 设备管理 API
- `api/core/login-log.ts` — 登录日志 API
- `api/core/org-chart.ts` — 组织架构 API
- `api/core/link-preview.ts` — 链接预览 API
- `api/core/index.ts` — API 导出汇总
- `api/online-dev/form-data-api.ts` — 在线表单数据 API
- `api/online-dev/form-manager.ts` — 表单管理器 API
- `api/online-dev/page-manager.ts` — 页面管理器 API
- `api/smart-table.ts` — 智能表格 API（Wiki、工作流等）
- `api/base-types.ts` — 基础类型定义

#### 4.4 核心组件 (Components)

##### 表单组件族 (`zq-form/`, ~60 个)
- `cron-selector/` — Cron 表达式选择器（分/时/日/月/周/年 Tab）
- `user-selector/` — 用户选择器
- `dept-selector/` — 部门选择器
- `role-selector/` — 角色选择器
- `post-selector/` — 岗位选择器
- `region-selector/` — 地区选择器（省/市/区/街道/村）
- `table-selector/` — 数据表选择器
- `file-selector/` — 文件选择器
- `image-selector/` — 图片选择器
- `signature-pad/` — 电子签名（PC/移动端）
- `rich-text-editor/` — 富文本编辑器
- `notion-editor/` — Notion 风格编辑器
- `zq-editor/` — 编辑器（8 种扩展：附件/代码块/表格/图片/视频/白板/混合列/数学公式/提及/斜杠命令/折叠列表）
- `formula-input/` — 公式输入组件
- `linked-field/` — 联动字段
- `zq-api-selector/` — API 选择器
- `zq-icon-picker/` — 图标选择器
- `zq-menu-selector/` — 菜单选择器
- `qrcode-generator/` — 二维码生成器
- `code-editor/` — 代码编辑器
- `code-generator/` — 代码生成器
- `money-input/` — 金额输入
- `current-datetime/` — 当前日期时间
- `current-user/` — 当前用户
- `ai-image-ocr/` — AI 图片识别

##### 表格与页面组件
- `zq-table/` — 智能表格（初始化、Store、API、CRUD）
- `fu-page/` — 分页组件（左右布局）
- `zq-tabs/` — 标签页组件
- `card-list/` — 卡片列表（搜索、筛选、多选）
- `multi-data-view/` — 多数据视图
- `import-export-manager/` — 导入导出管理器

##### 业务组件
- `user-avatar/` — 用户头像 + 在线状态 + 悬停菜单
- `user-list-panel/` — 用户列表面板
- `dept-tag/` — 部门标签
- `post-tag/` — 岗位标签
- `role-tag/` — 角色标签
- `zq-dialog/` — 对话框组件
- `zq-drawer/` — 抽屉组件
- `notification/` — 通知抽屉 + 弹出窗口
- `image-cropper/` — 图片裁剪器

##### 表单设计器 (`form-design/`)
- `index.vue` — 表单设计器主界面
- `AttributePanel.vue` — 属性面板（字段配置、校验规则）
- `FieldPanel.vue` — 字段面板（组件拖拽）
- `MaterialPanel.vue` — 物料面板
- `DesignCanvas.vue` — 设计画布（拖拽、缩放、对齐辅助线）
- `FormItemWrapper.vue` — 表单项包装器（校验、提示）
- `PreviewModal.vue` — 预览弹窗（PC/Mobile）
- `MobileFormPreview.vue` — 移动端预览
- `CodeModal.vue` — 代码生成弹窗
- `ConditionBuilder.vue` — 条件构建器（显隐规则、联动）
- `OptionsEditor.vue` — 选项编辑器

##### 仪表板设计器 (`dashboard-design/`, ~50 个组件)
- `index.vue` — 仪表板设计器主界面
- `DesignCanvas.vue` — 设计画布
- `AttributePanel.vue` — 属性面板
- `MaterialPanel.vue` — 物料面板
- `PreviewModal.vue` — 预览弹窗
- `WidgetRenderer.vue` — 组件渲染器
- `DashboardRenderer.vue` — 仪表板渲染器
- 图表组件：折线图/柱状图/饼图/雷达图/环形图/漏斗图/仪表盘/仪表盘/热力图/K线图/散点图
- 业务组件：天气、公告、待办、进度卡、统计卡、排行榜、时钟、倒计时、服务器监控、快捷链接、iframe、轮播图、表单渲染

##### 在线开发
- `form-manager/` — 表单管理（编辑器、表单设计、发布、数据预览）
- `form-render/` — 表单渲染（表单布局、数据管理、导入导出）
- `page-manager/` — 页面管理（编辑器、发布、预览）
- `page-render/` — 页面渲染

##### 认证相关视图
- `authentication/login.vue` — 登录页（用户名密码 + 验证码 + 第三方登录）
- `authentication/qrcode-login.vue` — 扫码登录页
- `authentication/code-login.vue` — 手机验证码登录页
- `authentication/forget-password.vue` — 忘记密码页
- `authentication/register.vue` — 注册页
- `authentication/oauth-callback.vue` — OAuth 回调页（支持钉钉/企微/飞书/Gitee/GitHub/Google/Microsoft/QQ/微信）

#### 4.5 核心视图 (Views/_core)
- `chat/index.vue` — 聊天主界面（三栏布局：导航/会话/消息）
- `chat/components/` — 聊天组件（会话列表、联系人列表、消息列表、聊天输入、表情选择、创建群聊、添加成员、会话信息、联系详情、聊天 Toast、浏览器通知、语音录制）
- `chat/composables/` — 聊天 Composables（useChat: 连接/发送/接收/WebSocket 处理/Optimistic 更新; chatStorage: IndexedDB 本地缓存; useChatNotification: 桌面通知; useChatSound: 提示音; useVoiceRecorder: 语音录制）
- `file-manager/index.vue` — 文件管理器（工具栏 + 文件列表 + 文件夹树 + 创建文件夹/重命名弹窗）
- `database-manager/index.vue` — 数据库管理器（左侧树 + 右侧详情面板）
- `database-manager/modules/` — 数据库模块（连接/建表/结构/数据/视图/索引/约束编辑）
- `database-monitor/` — 数据库监控（连接/概览/性能/表信息）
- `server-monitor/` — 服务器监控（CPU/内存/磁盘/网络/进程/概览面板，3 秒轮询）
- `scheduler/index.vue` — 定时任务管理（统计 + 任务列表 + 任务详情 + 任务日志）
- `user/index.vue` — 用户管理
- `dept/index.vue` — 部门管理
- `role/index.vue` — 角色管理
- `permission/index.vue` — 权限管理
- `menu/index.vue` — 菜单管理
- `dict/index.vue` — 字典管理
- `redis-manager/` — Redis 管理（Key 管理）
- `redis-monitor/` — Redis 监控（内存/客户端/慢日志/统计）
- `source-code-review.md` 路径确认：在线

#### 4.6 布局
- `layouts/basic.vue` — 应用主布局（侧边栏 + 顶栏 + 内容区 + 右键菜单 + 全屏/折叠）
- `layouts/auth.vue` — 认证页面布局

#### 4.7 工具与类型
- `preferences.ts` — 全局偏好配置（主题、多语言、布局、国际化）
- `locales/index.ts` — 国际化（zh-CN/zh-TW/en）
- `composables/` — 组合函数（离线缓存、文件 URL、通知）
- `utils/` — 工具函数（时间、头像、数据库树、数据库类型）
- `types/zq-smart-table/` — 智能表格类型定义（字段/表格/空间）
- `assets/file-icons/` — 文件图标映射

### 前端架构总结

**框架**：Vue 3.5+ (Composition API) + TypeScript + Element Plus + Vben Admin 5.x
**构建**：Vite + Turborepo (monorepo)
**状态**：Pinia（auth/wiki/workflow-editor/zq-smart-table 自定义 store）
**路由**：Vue Router 动态路由，基于后端权限码生成菜单和路由
**通信**：
  - HTTP：Axios 封装，Token 注入，错误拦截
  - 实时：WebSocket（聊天消息/在线状态/已读回执）
  - 流式：SSE（SSE 流式响应封装）

**核心模式**：
1. 前端 API 层与后端完全对应（38 个 API 文件）
2. 组件高度模块化，表单组件族 ~60 个，仪表板组件 ~50 个
3. 聊天模块采用 WebSocket + IndexedDB 缓存 + Optimistic 更新
4. 表单/仪表板设计器采用拖拽 + 属性面板 + 预览模式
5. 在线开发模块支持动态表单发布 + 页面发布
6. 所有视图通过后端权限码动态生成路由和菜单

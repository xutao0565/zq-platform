export * from '../online-dev/form-data-api';
export * from '../online-dev/form-manager';
// 注意: login-log / ai-platform 模块未纳入 barrel，请直接从各自文件导入
// import { getLoginLogListApi, ... } from '#/api/core/login-log';
// import { ... } from '#/api/core/ai-platform';
export * from './application';
export * from './auth';
// 通用类型：PaginatedResponse 统一来自 base-types，各业务模块仅 import 不 re-export，
// 避免多个 `export *` 导出同名成员触发 TS2308 冲突。
export type { PaginatedResponse } from './base-types';
// data-source 已不再定义 PaginatedResponse（统一来自 base-types），可安全使用 export *
export * from './data-source';
export * from './database-manager';
export * from './dept';
export * from './dict';
export * from './menu';
export * from './oauth';
export * from './permission';
export * from './post';
export * from './role';
export * from './scheduler';
export * from './server-monitor';
export * from './user';

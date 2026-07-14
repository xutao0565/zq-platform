// API 通用类型定义

/**
 * 分页响应通用类型
 *
 * page / pageSize 设为可选，以兼容不同接口的返回结构
 * （部分接口仅返回 items + total，如 ui-config）
 */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page?: number;
  pageSize?: number;
}

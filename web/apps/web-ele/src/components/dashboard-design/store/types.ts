// 数据源类型
export type DataSourceType = 'api' | 'dataSource' | 'static' | 'upload';

// 字段映射配置
export interface FieldMapping {
  source: string; // API 返回的字段路径，支持 a.b.c 格式
  target: string; // 组件 props 中的字段名
}

// 参数绑定配置
export interface ParamBinding {
  paramName: string; // 数据源参数名（对应 SQL 的 :param 或 API 的 {param}）
  globalKey: string; // 全局参数 key（筛选器的 paramKey）
}

// 数据源配置
export interface DataSourceConfig {
  type: DataSourceType;
  // 通用数据源配置
  dataSourceCode?: string; // 数据源编码
  // API 配置
  apiUrl?: string;
  apiMethod?: 'GET' | 'POST';
  apiHeaders?: Record<string, string>;
  apiParams?: Record<string, any>;
  apiBody?: Record<string, any>;
  // 数据处理
  dataPath?: string; // 响应数据路径，如 data.list
  fieldMappings?: FieldMapping[]; // 字段映射
  paramBindings?: ParamBinding[]; // 参数绑定（全局筛选器 -> 数据源参数）
  // 刷新配置
  refreshInterval?: number; // 刷新间隔（秒），0 表示不刷新
  refreshEnabled?: boolean; // 是否启用自动刷新
}

// Widget 类型
export type WidgetType =
  | 'announcement-list' // 公告列表
  | 'approval-center' // 审批中心
  | 'calendar' // 日历
  | 'chart-area' // 面积图
  | 'chart-bar' // 柱状图
  | 'chart-funnel' // 漏斗图
  | 'chart-gauge' // 仪表盘
  | 'chart-heatmap' // 热力图
  | 'chart-kline' // K线图
  | 'chart-line' // 折线图
  | 'chart-pie' // 饼图
  | 'chart-radar' // 雷达图
  | 'chart-ring' // 环形进度图
  | 'chart-sankey' // 桑基图
  | 'chart-scatter' // 散点图
  | 'clock' // 时钟
  | 'countdown' // 倒计时
  | 'data-table' // 数据表格
  | 'filter-date' // 日期筛选器
  | 'filter-date-range' // 日期范围筛选器
  | 'filter-input' // 输入框筛选器
  | 'filter-select' // 下拉筛选器
  | 'form-render' // 表单渲染
  | 'iframe' // iframe 嵌入
  | 'image' // 图片
  | 'image-carousel' // 图片轮播
  | 'my-apps' // 我的应用
  | 'notice-list' // 通知列表
  | 'progress-card' // 进度卡片
  | 'quick-links' // 快捷入口
  | 'ranking-list' // 排行榜
  | 'server-monitor' // 服务器信息
  | 'stat-card' // 统计卡片
  | 'todo-list' // 待办列表
  | 'video-player' // 视频播放器
  | 'weather' // 天气
  | 'welcome-card'; // 欢迎卡片

// 组件样式配置
export interface WidgetStyle {
  // 背景
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundSize?: 'auto' | 'contain' | 'cover';
  // 边框
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: 'dashed' | 'dotted' | 'none' | 'solid';
  borderRadius?: number;
  // 阴影
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  // 内边距
  padding?: number;
  // 标题样式
  titleShow?: boolean;
  titleFontSize?: number;
  titleColor?: string;
  titleAlign?: 'center' | 'left' | 'right';
  titleFontWeight?: 'bold' | 'normal';
}

// 默认样式
export const defaultWidgetStyle: WidgetStyle = {
  backgroundColor: '',
  borderWidth: 0,
  borderColor: '',
  borderStyle: 'solid',
  borderRadius: 8,
  shadowEnabled: true,
  shadowColor: 'rgba(0, 0, 0, 0.1)',
  shadowBlur: 4,
  shadowOffsetX: 0,
  shadowOffsetY: 1,
  padding: 16,
  titleShow: true,
  titleFontSize: 14,
  titleColor: '',
  titleAlign: 'left',
  titleFontWeight: 'normal',
};

// Widget 配置
export interface DashboardWidget {
  id: string;
  type: WidgetType;
  i: string; // grid-layout 需要的唯一标识
  x: number; // 网格 x 坐标
  y: number; // 网格 y 坐标
  w: number; // 宽度（网格单位）
  h: number; // 高度（网格单位）
  minW?: number; // 最小宽度
  minH?: number; // 最小高度
  maxW?: number; // 最大宽度
  maxH?: number; // 最大高度
  title?: string; // 标题
  props: Record<string, any>; // 组件属性
  style?: WidgetStyle; // 样式配置
  dataSource?: DataSourceConfig;
}

// 仪表盘配置
export interface DashboardConfig {
  id: string;
  name: string;
  columns: number; // 网格列数
  rowHeight: number; // 行高
  margin: [number, number]; // 间距
  backgroundColor?: string; // 背景颜色
  showOuterMargin?: boolean; // 显示四周边距
  widgets: DashboardWidget[];
}

// 组件材料定义
export interface WidgetMaterial {
  type: WidgetType;
  title: string;
  icon: string;
  category: 'chart' | 'filter' | 'list' | 'widget';
  defaultW: number;
  defaultH: number;
  minW?: number;
  minH?: number;
  defaultProps: Record<string, any>;
}

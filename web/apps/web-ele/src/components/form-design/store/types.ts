// 数据来源类型
export type DataSourceType =
  | 'api'
  | 'dataSource'
  | 'dependent'
  | 'dict'
  | 'formData'
  | 'static';

// 表单数据过滤条件
export interface FormDataFilter {
  targetField: string; // 目标表单的过滤字段（如 customer_id）
  sourceField: string; // 当前表单的依赖字段（如 customer）
  filterType:
    | 'eq'
    | 'gt'
    | 'gte'
    | 'in'
    | 'like'
    | 'lt'
    | 'lte'
    | 'ne'
    | 'not_null' // 过滤类型
    | 'null';
}

// 数据源参数配置（用于配置数据源参数的值来源）
export interface DataSourceParamConfig {
  name: string; // 参数名
  label?: string; // 参数显示名
  type?: 'boolean' | 'date' | 'datetime' | 'float' | 'integer' | 'string'; // 参数类型
  required?: boolean; // 是否必填
  default?: any; // 默认值
  // 值来源配置
  valueSource: 'fixed' | 'field' | 'search'; // fixed=固定值, field=表单字段, search=搜索输入
  fixedValue?: any; // 固定值（valueSource=fixed时使用）
  sourceField?: string; // 来源字段名（valueSource=field时使用）
}

// 数据来源配置
export interface DataSourceConfig {
  type: DataSourceType;
  // 字典模式
  dictCode?: string;
  // API模式
  apiUrl?: string;
  apiMethod?: 'GET' | 'POST';
  labelField?: string; // 显示字段映射
  valueField?: string; // 值字段映射
  descField?: string; // 描述字段映射
  childrenField?: string; // 子节点字段映射（级联/树形）
  apiParams?: Record<string, any>; // 额外参数
  // 依赖字段模式
  dependField?: string; // 依赖的字段名
  dependParamName?: string; // 传递给接口的参数名
  // 数据源模式（使用系统配置的数据源）
  dataSourceCode?: string; // 数据源编码
  dataSourceParams?: DataSourceParamConfig[]; // 数据源参数配置
  // 表单数据模式
  formCode?: string; // 表单编码
  formLabelField?: string; // 显示字段
  formValueField?: string; // 值字段
  formDescField?: string; // 描述字段
  formFilters?: FormDataFilter[]; // 过滤条件列表
  formPageSize?: number; // 分页大小（默认100）
  formEnableSearch?: boolean; // 是否启用远程搜索
  formParentField?: string; // 父节点字段（级联组件使用，默认 parent_id）
  formLazyLoad?: boolean; // 是否懒加载（级联组件使用，默认 true）
  // 对象转选项模式（当API返回单个对象时，将对象属性转为选项）
  objectToOptions?: boolean; // 是否启用对象转选项
  objectExcludeFields?: string[]; // 排除的字段列表
  objectLabelMaxLength?: number; // 标签最大长度（超出截断显示）
}

// 表格选择器列配置
export interface TableSelectorColumn {
  field: string;
  label: string;
  width?: number;
}

// 表格选择器配置
export interface TableSelectorConfig {
  dialogTitle?: string; // 弹窗标题
  dialogWidth?: string; // 弹窗宽度
  columns?: TableSelectorColumn[]; // 显示列配置
  searchFields?: string[]; // 搜索字段列表
  collapseTags?: boolean; // 多选时是否折叠标签
}

// AI OCR 字段映射配置
export interface OcrFieldMapping {
  source: string; // Function返回的字段名
  target: string; // 表单字段名
  transform?: string; // 转换规则
}

// AI OCR 结构化输出字段定义（与LLM节点SchemaField一致）
export interface OcrSchemaField {
  name: string;
  type: string;
  description: string;
  required: boolean;
  items?: OcrSchemaField; // array 类型的元素定义
  properties?: OcrSchemaField[]; // object 类型的子属性
  enum?: string[]; // 枚举值（仅 string 类型）
  default?: any; // 默认值
}

// AI 文件识别支持的文件类型
export type AiFileType = 'all' | 'excel' | 'image' | 'pdf' | 'text' | 'word';

// AI OCR 预设模板类型
export type OcrTemplateType =
  | 'business_license'
  | 'contract'
  | 'custom'
  | 'id_card'
  | 'invoice'
  | 'receipt';

// AI OCR 配置
export interface AiOcrConfig {
  enabled: boolean; // 是否启用
  templateType: OcrTemplateType; // 预设模板类型
  acceptFileTypes: AiFileType[]; // 接受的文件类型
  outputSchema: OcrSchemaField[]; // 结构化输出字段定义
  fieldMapping: OcrFieldMapping[]; // 字段映射
  confirmMode: 'auto' | 'manual'; // 填充模式：自动/手动确认
  customPrompt?: string; // 自定义提示词
}

export interface FormItemSchema {
  id: string;
  type: string;
  field: string;
  label: string;
  icon?: string;
  props: Record<string, any>;
  rules?: any[];
  // 新增正则校验列表
  regList?: { message: string; pattern: string }[];
  // 显隐控制表达式，例如: model.field_abc === '1'
  showCondition?: string;
  // 隐藏条件表达式，例如: model.field_abc === '1'
  hideCondition?: string;
  // 是否隐藏（直接隐藏开关）
  isHidden?: boolean;
  // 是否隐藏Label
  hideLabel?: boolean;
  // 单组件 Label 对齐方式（覆盖表单全局设置）
  labelPosition?: '' | 'left' | 'right' | 'top';
  // 默认值
  defaultValue?: any;
  // 静态选项数据
  options?: { children?: any[]; label: string; value: any }[];
  // 数据来源配置
  dataSource?: DataSourceConfig;
  // AI OCR 配置（用于 ai-image-ocr 组件）
  aiOcrConfig?: AiOcrConfig;
  // 表格选择器配置（用于 table-selector 组件）
  tableSelectorConfig?: TableSelectorConfig;
  // 表单选择器配置（用于 form-selector 组件）
  formSelectorConfig?: {
    columns?: any[];
    formCode?: string;
    labelField?: string;
    searchFields?: any[];
    valueField?: string;
  };
  // 直接子项，用于 sub-table 等容器组件
  children?: FormItemSchema[];
  columns?: { children: FormItemSchema[]; span: number }[];
  // 折叠面板/标签页的子项配置
  items?: {
    children?: FormItemSchema[];
    color?: string;
    content?: string;
    description?: string;
    icon?: string;
    label?: string;
    name?: string;
    timestamp?: string;
    title?: string;
    type?: string;
  }[];
}

// 表字段定义
export interface TableField {
  name: string;
  type: string;
  comment: string;
  nullable: boolean;
  isPrimaryKey: boolean;
  maxLength?: number; // 最大长度 (varchar/char)
  precision?: number; // 数值精度
  scale?: number; // 小数位数
}

// 表配置定义
export interface TableConfig {
  id: string;
  type: 'main' | 'sub';
  tableName: string;
  alias: string;
  foreignKey?: string;
  relatedField?: string;
  relationType?: 'one-to-many' | 'one-to-one';
  fields: TableField[];
}

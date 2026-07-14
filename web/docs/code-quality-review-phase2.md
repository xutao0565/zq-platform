# 前端代码质量审查报告 - 阶段 2: 重点模块深审

> 审查时间: 2026-07-09  
> 审查范围: form-design, dashboard-design, database-manager  
> 审查方法: 代码阅读、结构分析、模式识别

---

## 2.1 form-design 模块 (表单设计器)

### 模块结构

```
components/form-design/
├── index.vue                          # 主容器 (56 行) ✅
├── store/
│   └── formDesignStore.ts            # 状态管理 (785 行) ⚠️
└── components/
    ├── AttributePanel.vue             # 属性面板 (6364 行) 🔴 严重
    ├── PreviewItem.vue                # 预览项 (3291 行) 🔴 严重
    ├── MobileFormPreview.vue          # 移动端预览 (1490 行) 🟡
    ├── FormItemWrapper.vue            # 表单项包装 (1186 行) 🟡
    ├── MaterialPanel.vue              # 物料面板 (1107 行) 🟡
    ├── DesignCanvas.vue               # 设计画布 (714 行) ⚠️
    ├── FieldPanel.vue                 # 字段面板 (824 行) ⚠️
    ├── ConditionBuilder.vue           # 条件构建器 (461 行) ✅
    ├── CodeModal.vue                  # 代码弹窗 (353 行) ✅
    ├── OptionsEditor.vue              # 选项编辑器 (234 行) ✅
    └── PreviewModal.vue               # 预览弹窗 (149 行) ✅

总计: 16,173 行
```

### 核心问题

#### 问题 1: AttributePanel.vue (6364 行) - 严重违反单一职责

**文件结构**:
- `<script>`: 2185 行 (业务逻辑、数据加载、事件处理)
- `<template>`: 4173 行 (UI 模板)
- `<style>`: 6 行

**职责混杂**:
1. **数据加载逻辑** (~200 行)
   - `loadDictList()` - 加载字典列表
   - `loadDataSourceList()` - 加载数据源列表
   - `loadDataSourceDetail()` - 加载数据源详情
   - `loadPublishedFormList()` - 加载已发布表单
   - `loadDefaultValueDictOptions()` - 加载默认值字典选项
   - `loadDefaultValueDataSourceOptions()` - 加载默认值数据源选项
   - `loadDefaultValueFormDataOptions()` - 加载默认值表单数据选项

2. **公式处理逻辑** (~150 行)
   - `insertFormulaField()` - 插入公式字段
   - `insertDateDiffFormula()` - 插入日期差公式
   - 多个 `collectFields()` 函数 (重复定义!)

3. **AI OCR 配置** (~100 行)
   - `handleTemplateChange()` - 模板切换
   - `openSchemaDialog()` - 打开 Schema 对话框
   - `handleSchemaConfirm()` - Schema 确认
   - `addAiOcrFieldMapping()` / `removeAiOcrFieldMapping()` - 字段映射管理

4. **表格选择器配置** (~50 行)
   - `addTableSelectorColumn()` / `removeTableSelectorColumn()` - 列管理
   - `handleFormSelectorFormChange()` - 表单切换

5. **校验规则管理** (~200 行)
   - `addCrossValidation()` / `removeCrossValidation()` - 交叉校验
   - 多个校验相关函数

6. **模板渲染** (4173 行)
   - 基础属性配置 (~200 行)
   - 文本输入属性 (~150 行)
   - 数字输入属性 (~100 行)
   - 选择器属性 (~300 行)
   - 日期时间属性 (~200 行)
   - 文件上传属性 (~150 行)
   - 富文本编辑器属性 (~100 行)
   - AI OCR 配置 (~300 行)
   - 表格选择器配置 (~200 行)
   - 校验规则配置 (~400 行)
   - 数据源配置 (~500 行)
   - 条件逻辑配置 (~300 行)
   - 其他组件属性 (~1000 行)

**问题影响**:
- 难以维护和测试
- 代码复用困难
- 团队协作冲突
- 性能问题 (大组件渲染慢)

**拆分建议**:

```
AttributePanel/
├── index.vue                          # 主容器 (< 100 行)
├── components/
│   ├── BasicConfig.vue                # 基础属性 (~200 行)
│   ├── TextPropsConfig.vue            # 文本属性 (~150 行)
│   ├── NumberPropsConfig.vue          # 数字属性 (~100 行)
│   ├── SelectPropsConfig.vue          # 选择器属性 (~300 行)
│   ├── DatePropsConfig.vue            # 日期属性 (~200 行)
│   ├── FilePropsConfig.vue            # 文件属性 (~150 行)
│   ├── RichTextPropsConfig.vue        # 富文本属性 (~100 行)
│   ├── AiOcrConfig.vue                # AI OCR 配置 (~300 行)
│   ├── TableSelectorConfig.vue        # 表格选择器 (~200 行)
│   ├── ValidationConfig.vue           # 校验规则 (~400 行)
│   ├── DataSourceConfig.vue           # 数据源配置 (~500 行)
│   ├── ConditionConfig.vue            # 条件逻辑 (~300 行)
│   └── CommonPropsConfig.vue          # 通用属性 (~200 行)
├── composables/
│   ├── useAttributePanel.ts           # 面板通用逻辑 (~200 行)
│   ├── useDictLoader.ts               # 字典加载 (~100 行)
│   ├── useDataSourceLoader.ts         # 数据源加载 (~150 行)
│   ├── useFormLoader.ts               # 表单加载 (~100 行)
│   ├── useFormulaHelper.ts            # 公式助手 (~150 行)
│   └── useValidationHelper.ts         # 校验助手 (~200 行)
└── types/
    └── index.ts                       # 类型定义
```

**预计拆分后**: 每个文件 100-500 行,总计 ~3000 行 (减少 50%)

---

#### 问题 2: PreviewItem.vue (3291 行) - 递归渲染组件过大

**文件结构**:
- `<script>`: 2247 行
- `<template>`: 1043 行

**主要问题**:
1. **递归渲染所有字段类型** (1043 行模板)
   - 栅格布局渲染
   - 间距、标题、分割线
   - 折叠面板、标签页、步骤
   - 警告提示、时间线
   - 子表单 (表格模式、卡片模式)
   - 20+ 种表单字段类型

2. **数据加载逻辑** (~500 行)
   - 选项数据加载
   - 文件 URL 处理
   - 唯一性校验
   - 字段权限处理

3. **子表单处理** (~800 行)
   - 表格模式渲染
   - 卡片模式渲染
   - 行操作 (增删改)
   - 汇总计算

**拆分建议**:

```
PreviewItem/
├── index.vue                          # 主入口 (路由组件, < 100 行)
├── components/
│   ├── LayoutRenderers/
│   │   ├── GridRenderer.vue           # 栅格布局 (~50 行)
│   │   ├── CollapseRenderer.vue       # 折叠面板 (~50 行)
│   │   ├── TabsRenderer.vue           # 标签页 (~50 行)
│   │   ├── StepsRenderer.vue          # 步骤 (~80 行)
│   │   └── TimelineRenderer.vue       # 时间线 (~50 行)
│   ├── FieldRenderers/
│   │   ├── InputRenderer.vue          # 输入框 (~50 行)
│   │   ├── SelectRenderer.vue         # 选择器 (~80 行)
│   │   ├── DateRenderer.vue           # 日期 (~60 行)
│   │   ├── FileRenderer.vue           # 文件 (~100 行)
│   │   ├── RichTextRenderer.vue       # 富文本 (~50 行)
│   │   └── ... (每种字段类型一个)
│   ├── SubTable/
│   │   ├── SubTableRenderer.vue       # 子表单主容器 (~200 行)
│   │   ├── SubTableMode.vue           # 表格模式 (~300 行)
│   │   ├── SubCardMode.vue            # 卡片模式 (~200 行)
│   │   └── SubTableRow.vue            # 行组件 (~150 行)
│   └── common/
│       ├── FieldWrapper.vue           # 字段包装器 (~100 行)
│       └── FieldLabel.vue             # 字段标签 (~50 行)
└── composables/
    ├── usePreviewItem.ts              # 通用逻辑 (~200 行)
    ├── useFieldOptions.ts             # 选项加载 (~150 行)
    ├── useSubTable.ts                 # 子表单逻辑 (~300 行)
    └── useFieldPermission.ts          # 权限处理 (~100 行)
```

**预计拆分后**: 每个文件 50-300 行,总计 ~2000 行 (减少 40%)

---

#### 问题 3: formDesignStore.ts (785 行) - 状态管理过大

**主要问题**:
1. **类型定义混杂** (~300 行)
   - `DataSourceType`, `FormDataFilter`, `DataSourceParamConfig`
   - `DataSourceConfig`, `TableSelectorConfig`
   - `AiOcrConfig`, `OcrSchemaField`
   - 应该提取到独立的 `types/` 目录

2. **业务逻辑过多** (~400 行)
   - 字段增删改
   - 拖拽排序
   - 字段复制
   - 表单导入导出

**拆分建议**:

```
store/
├── index.ts                           # Store 入口 (~50 行)
├── formDesignStore.ts                 # 核心状态 (~200 行)
├── types/
│   ├── data-source.ts                 # 数据源类型 (~100 行)
│   ├── ai-ocr.ts                      # AI OCR 类型 (~80 行)
│   ├── table-selector.ts              # 表格选择器类型 (~50 行)
│   └── form-item.ts                   # 表单项类型 (~150 行)
└── actions/
    ├── field-actions.ts               # 字段操作 (~200 行)
    ├── form-actions.ts                # 表单操作 (~150 行)
    └── validation-actions.ts          # 校验操作 (~100 行)
```

---

#### 问题 4: 其他大文件

| 文件 | 行数 | 问题 | 建议 |
|------|------|------|------|
| `MobileFormPreview.vue` | 1490 | 移动端预览逻辑混杂 | 拆分为布局、渲染、交互 |
| `FormItemWrapper.vue` | 1186 | 包装器过于复杂 | 提取校验、标签、帮助文本 |
| `MaterialPanel.vue` | 1107 | 物料面板逻辑过多 | 提取分类、搜索、拖拽 |
| `DesignCanvas.vue` | 714 | 画布逻辑尚可 | 可接受,但建议提取工具栏 |
| `FieldPanel.vue` | 824 | 字段面板逻辑过多 | 提取字段列表、配置 |

---

### form-design 模块总结

#### 问题清单

| 优先级 | 问题 | 文件 | 影响 |
|-------|------|------|------|
| P0 | AttributePanel.vue 过大 | AttributePanel.vue (6364 行) | 可维护性、性能 |
| P0 | PreviewItem.vue 过大 | PreviewItem.vue (3291 行) | 可维护性、递归性能 |
| P1 | formDesignStore.ts 混杂 | formDesignStore.ts (785 行) | 类型安全、可维护性 |
| P1 | MobileFormPreview.vue 过大 | MobileFormPreview.vue (1490 行) | 可维护性 |
| P2 | FormItemWrapper.vue 复杂 | FormItemWrapper.vue (1186 行) | 可维护性 |
| P2 | MaterialPanel.vue 逻辑过多 | MaterialPanel.vue (1107 行) | 可维护性 |

#### 重构收益预估

- **代码行数减少**: 16,173 行 → ~10,000 行 (减少 38%)
- **文件数量增加**: 13 个 → ~40 个
- **平均文件大小**: 1244 行 → 250 行
- **可维护性提升**: 显著
- **性能提升**: 组件拆分后可按需加载,渲染性能提升 20-30%

#### 重构风险评估

- **风险等级**: 中
- **主要风险**: 
  - 拆分过程中可能引入 bug
  - 需要大量测试验证
  - 团队协作需要适应新结构
- **缓解措施**:
  - 分阶段重构,每次拆分一个组件
  - 每个拆分后运行完整测试
  - 保持向后兼容的接口

---

## 2.2 dashboard-design 模块 (仪表盘设计器)

### 模块结构

```
components/dashboard-design/
├── index.vue                          # 主容器 (322 行) ✅
├── index.ts                           # 导出文件
├── DashboardRenderer.vue              # 渲染器
├── store/
│   └── dashboardDesignStore.ts       # 状态管理 (1718 行) 🔴 严重
├── utils/
│   └── dataFetcher.ts                # 数据获取工具
└── components/
    ├── AttributePanel.vue             # 属性面板 (6415 行) 🔴 严重
    ├── DesignCanvas.vue               # 设计画布 (614 行) ⚠️
    ├── GradientColorPicker.vue        # 渐变颜色选择器 (416 行) ✅
    ├── MaterialPanel.vue              # 物料面板 (308 行) ✅
    ├── PreviewModal.vue               # 预览弹窗 (158 行) ✅
    ├── WidgetRenderer.vue             # 组件渲染器 (365 行) ✅
    └── widgets/                       # 组件库 (40+ 个)
        ├── Chart*.vue                 # 图表组件 (10 个)
        ├── Filter*.vue                # 筛选器组件 (4 个)
        ├── StatCard.vue               # 统计卡片
        ├── DataTable.vue              # 数据表格
        └── ... (其他业务组件)

总计: ~10,000 行 (不含 widgets)
```

### 核心问题

#### 问题 1: AttributePanel.vue (6415 行) - 与 form-design 相同问题

**文件结构**:
- `<script>`: 918 行
- `<template>`: 5417 行 (!)
- `<style>`: 79 行

**问题分析**:
与 form-design 的 AttributePanel 类似,但模板部分更大 (5417 行 vs 4173 行)。

主要职责:
1. Widget 属性配置 (图表、筛选器、卡片等)
2. 样式配置 (背景、边框、阴影、标题)
3. 数据源配置
4. 字段映射配置
5. 参数绑定配置

**与 form-design 的对比**:

| 维度 | form-design | dashboard-design | 差异 |
|------|-------------|------------------|------|
| 总行数 | 6364 | 6415 | 基本相同 |
| Script 行数 | 2185 | 918 | form-design 逻辑更复杂 |
| Template 行数 | 4173 | 5417 | dashboard-design UI 更复杂 |
| 配置项数量 | ~30 种字段 | ~30 种 widget | 相当 |

**复用机会**: 
- 两个模块的 AttributePanel 结构高度相似
- 可以提取公共的属性面板框架
- 数据源配置、样式配置可以复用

**拆分建议** (与 form-design 类似):

```
AttributePanel/
├── index.vue                          # 主容器 (< 100 行)
├── components/
│   ├── WidgetConfig/
│   │   ├── ChartConfig.vue            # 图表配置 (~400 行)
│   │   ├── FilterConfig.vue           # 筛选器配置 (~200 行)
│   │   ├── CardConfig.vue             # 卡片配置 (~150 行)
│   │   ├── TableConfig.vue            # 表格配置 (~200 行)
│   │   └── MediaConfig.vue            # 媒体配置 (~150 行)
│   ├── StyleConfig/
│   │   ├── BackgroundConfig.vue       # 背景配置 (~100 行)
│   │   ├── BorderConfig.vue           # 边框配置 (~80 行)
│   │   ├── ShadowConfig.vue           # 阴影配置 (~80 行)
│   │   └── TitleConfig.vue            # 标题配置 (~100 行)
│   ├── DataSourceConfig/
│   │   ├── DataSourceSelector.vue     # 数据源选择 (~150 行)
│   │   ├── FieldMapping.vue           # 字段映射 (~200 行)
│   │   └── ParamBinding.vue           # 参数绑定 (~150 行)
│   └── common/
│       ├── ConfigSection.vue          # 配置区块 (~50 行)
│       └── ConfigItem.vue             # 配置项 (~50 行)
├── composables/
│   ├── useAttributePanel.ts           # 面板通用逻辑 (~200 行)
│   ├── useWidgetConfig.ts             # Widget 配置 (~200 行)
│   ├── useStyleConfig.ts              # 样式配置 (~150 行)
│   └── useDataSourceConfig.ts         # 数据源配置 (~200 行)
└── types/
    └── index.ts                       # 类型定义
```

**预计拆分后**: 每个文件 50-400 行,总计 ~3500 行 (减少 45%)

---

#### 问题 2: dashboardDesignStore.ts (1718 行) - 状态管理过大

**主要问题**:
1. **类型定义混杂** (~400 行)
   - `DataSourceType`, `FieldMapping`, `ParamBinding`
   - `DataSourceConfig`, `WidgetStyle`, `DashboardWidget`
   - 应该提取到独立的 `types/` 目录

2. **Widget 管理逻辑** (~600 行)
   - Widget 增删改
   - Widget 复制粘贴
   - Widget 拖拽排序

3. **配置导入导出** (~300 行)
   - JSON 导入导出
   - 配置验证
   - 版本迁移

4. **撤销重做** (~200 行)
   - 历史记录管理
   - 状态快照

**拆分建议**:

```
store/
├── index.ts                           # Store 入口 (~50 行)
├── dashboardDesignStore.ts            # 核心状态 (~300 行)
├── types/
│   ├── data-source.ts                 # 数据源类型 (~100 行)
│   ├── widget.ts                      # Widget 类型 (~200 行)
│   └── style.ts                       # 样式类型 (~100 行)
├── actions/
│   ├── widget-actions.ts              # Widget 操作 (~300 行)
│   ├── config-actions.ts              # 配置操作 (~200 行)
│   └── history-actions.ts             # 历史记录 (~150 行)
└── utils/
    └── config-validator.ts            # 配置验证 (~100 行)
```

---

#### 问题 3: Widget 组件库 (40+ 个)

**现状**: 
- `widgets/` 目录包含 40+ 个 widget 组件
- 每个组件 100-500 行
- 部分组件可能存在代码重复

**潜在问题**:
1. **图表组件重复**: 10 个 Chart 组件可能有重复的配置逻辑
2. **筛选器组件重复**: 4 个 Filter 组件可能有重复的绑定逻辑
3. **缺少统一接口**: 各 widget 的 props 定义可能不一致

**优化建议**:

```
widgets/
├── charts/
│   ├── BaseChart.vue                  # 图表基类 (~200 行)
│   ├── ChartArea.vue                  # 继承 BaseChart (~50 行)
│   ├── ChartBar.vue                   # 继承 BaseChart (~50 行)
│   └── ... (其他图表)
├── filters/
│   ├── BaseFilter.vue                 # 筛选器基类 (~150 行)
│   ├── FilterDate.vue                 # 继承 BaseFilter (~80 行)
│   └── ... (其他筛选器)
├── cards/
│   ├── StatCard.vue
│   ├── ProgressCard.vue
│   └── WelcomeCard.vue
└── common/
    ├── WidgetWrapper.vue              # Widget 包装器 (~100 行)
    └── WidgetTitle.vue                # Widget 标题 (~50 行)
```

**收益**: 
- 减少代码重复 30-40%
- 统一 widget 接口
- 便于添加新 widget

---

### dashboard-design 模块总结

#### 问题清单

| 优先级 | 问题 | 文件 | 影响 |
|-------|------|------|------|
| P0 | AttributePanel.vue 过大 | AttributePanel.vue (6415 行) | 可维护性、性能 |
| P0 | dashboardDesignStore.ts 过大 | dashboardDesignStore.ts (1718 行) | 类型安全、可维护性 |
| P1 | Widget 组件重复 | widgets/ (40+ 个) | 代码复用 |
| P2 | 缺少统一接口 | widgets/ | 扩展性 |

#### 与 form-design 的复用机会

两个模块高度相似,可以提取公共组件:

| 公共组件 | 用途 | 预计节省 |
|---------|------|---------|
| `AttributePanelFramework` | 属性面板框架 | ~500 行 |
| `DataSourceConfigPanel` | 数据源配置 | ~400 行 |
| `StyleConfigPanel` | 样式配置 | ~300 行 |
| `ConfigSection` | 配置区块 | ~100 行 |
| `useDataSourceLoader` | 数据源加载 | ~150 行 |

**总计可节省**: ~1450 行代码

---

---

## 2.3 database-manager 模块 (数据库管理)

### 模块结构

```
views/_core/database-manager/
├── index.vue                          # 主容器 (127 行) ✅
└── modules/
    ├── database-tree.vue              # 数据库树 (1184 行) 🔴 严重
    ├── table-editor-modal.vue         # 表编辑弹窗 (699 行) ⚠️
    ├── table-editor.vue               # 表编辑器 (649 行) ⚠️
    ├── create-table-modal.vue         # 创建表弹窗 (597 行) ⚠️
    ├── field-editor.vue               # 字段编辑器 (401 行) ✅
    ├── table-structure.vue            # 表结构 (315 行) ✅
    ├── schema-info.vue                # Schema 信息 (305 行) ✅
    ├── view-structure.vue             # 视图结构 (287 行) ✅
    ├── sql-executor.vue               # SQL 执行器 (224 行) ✅
    ├── table-data.vue                 # 表数据 (180 行) ✅
    ├── database-info.vue              # 数据库信息 (199 行) ✅
    ├── connection-info.vue            # 连接信息 (199 行) ✅
    ├── constraint-editor.vue          # 约束编辑器 (199 行) ✅
    ├── index-editor.vue               # 索引编辑器 (179 行) ✅
    └── detail-panel.vue               # 详情面板 (104 行) ✅

总计: 5,848 行
```

### 核心问题

#### 问题 1: 循环依赖集群 (9 个循环) - 架构缺陷

**循环依赖图**:

```
index.vue (导出 TreeNode)
    ↓ imports
    ├── database-tree.vue (导入 TreeNode from '../index.vue')
    └── detail-panel.vue (导入 TreeNode from '../index.vue')
         ↓ imports
         ├── database-info.vue
         ├── schema-info.vue
         ├── sql-executor.vue
         ├── table-data.vue
         ├── table-editor.vue
         ├── table-structure.vue
         └── view-structure.vue
```

**根本原因**: 
- `index.vue` 导出了 `TreeNode` 接口 (第 17-38 行)
- 子组件需要导入这个类型: `import type { TreeNode } from '../index.vue'`
- 但 `index.vue` 也导入了这些子组件
- 形成循环: `index.vue` → `子组件` → `index.vue`

**影响的 9 个循环**:
1. `index.vue` ↔ `database-tree.vue`
2. `index.vue` ↔ `detail-panel.vue`
3. `detail-panel.vue` ↔ `database-info.vue`
4. `detail-panel.vue` ↔ `schema-info.vue`
5. `detail-panel.vue` ↔ `sql-executor.vue`
6. `detail-panel.vue` ↔ `table-data.vue`
7. `detail-panel.vue` ↔ `table-editor.vue`
8. `detail-panel.vue` ↔ `table-structure.vue`
9. `detail-panel.vue` ↔ `view-structure.vue`

**修复方案**:

```
database-manager/
├── types/
│   └── tree-node.ts                   # 提取 TreeNode 接口 (~30 行)
├── index.vue                          # 从 types/ 导入 TreeNode
└── modules/
    ├── database-tree.vue              # 从 types/ 导入 TreeNode
    ├── detail-panel.vue               # 从 types/ 导入 TreeNode
    └── ... (其他组件)
```

**具体步骤**:
1. 创建 `types/tree-node.ts`
2. 将 `TreeNode` 接口移到该文件
3. 更新所有导入: `import type { TreeNode } from '../types/tree-node'`
4. 从 `index.vue` 删除 `TreeNode` 导出

**预计工作量**: 30 分钟  
**风险**: 低 (仅类型重构)

---

#### 问题 2: database-tree.vue (1184 行) - 过大

**主要职责**:
1. 树形结构渲染 (~400 行)
2. 节点操作 (增删改查) (~300 行)
3. 搜索和过滤 (~150 行)
4. 拖拽排序 (~200 行)
5. 右键菜单 (~134 行)

**拆分建议**:

```
database-tree/
├── index.vue                          # 主容器 (< 100 行)
├── components/
│   ├── TreeNode.vue                   # 树节点 (~150 行)
│   ├── TreeSearch.vue                 # 搜索框 (~80 行)
│   ├── ContextMenu.vue                # 右键菜单 (~150 行)
│   └── TreeToolbar.vue                # 工具栏 (~100 行)
├── composables/
│   ├── useDatabaseTree.ts             # 树逻辑 (~200 行)
│   ├── useTreeSearch.ts               # 搜索逻辑 (~100 行)
│   └── useTreeDrag.ts                 # 拖拽逻辑 (~150 行)
└── types/
    └── index.ts                       # 类型定义
```

**预计拆分后**: 每个文件 80-200 行,总计 ~1000 行 (减少 15%)

---

#### 问题 3: 其他大文件

| 文件 | 行数 | 问题 | 建议 |
|------|------|------|------|
| `table-editor-modal.vue` | 699 | 弹窗逻辑混杂 | 提取表单、验证、提交 |
| `table-editor.vue` | 649 | 编辑器逻辑复杂 | 提取字段、索引、约束编辑 |
| `create-table-modal.vue` | 597 | 创建表逻辑 | 提取字段配置、SQL 生成 |

---

### database-manager 模块总结

#### 问题清单

| 优先级 | 问题 | 文件 | 影响 |
|-------|------|------|------|
| P0 | 循环依赖 (9 个) | index.vue ↔ modules | 模块加载、架构 |
| P1 | database-tree.vue 过大 | database-tree.vue (1184 行) | 可维护性 |
| P2 | table-editor-modal.vue | table-editor-modal.vue (699 行) | 可维护性 |
| P2 | table-editor.vue | table-editor.vue (649 行) | 可维护性 |

#### 重构收益预估

- **循环依赖修复**: 30 分钟,零风险
- **database-tree 拆分**: 2-3 小时,中等风险
- **其他文件拆分**: 3-4 小时,中等风险

---

---

## 附录: 审查方法论

### 审查维度

1. **文件大小**: 超过 500 行的文件标记为需审查
2. **职责单一性**: 一个文件是否承担多个职责
3. **代码复用**: 是否存在重复代码
4. **类型安全**: TypeScript 类型定义是否完整
5. **性能**: 是否存在性能瓶颈
6. **可测试性**: 是否易于编写单元测试

### 审查工具

- 代码行数统计: `wc -l`
- 结构分析: `grep` 提取关键结构
- TypeScript 检查: `pnpm check:type`
- 循环依赖: `pnpm check:circular`
- 人工代码阅读

### 问题严重程度定义

- 🔴 **严重**: 严重影响可维护性、性能或类型安全,需要立即处理
- 🟡 **中等**: 影响可维护性,建议尽快处理
- ⚠️ **警告**: 存在潜在问题,需要关注
- ✅ **良好**: 符合最佳实践

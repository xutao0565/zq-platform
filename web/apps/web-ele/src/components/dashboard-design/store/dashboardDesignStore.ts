import { computed, nextTick, ref } from 'vue';

import { defineStore } from 'pinia';
import { v4 as uuidv4 } from 'uuid';

import type { DashboardConfig, DashboardWidget, DataSourceConfig, WidgetMaterial, WidgetStyle } from './types';
import { defaultWidgetStyle } from './types';

export type {
  DataSourceConfig,
  DataSourceType,
  DashboardConfig,
  DashboardWidget,
  FieldMapping,
  ParamBinding,
  WidgetMaterial,
  WidgetStyle,
  WidgetType,
} from './types';
export { defaultWidgetStyle } from './types';
export { getWidgetMaterials, widgetMaterials } from './materials';

export const useDashboardDesignStore = defineStore('dashboard-design', () => {
  // 当前选中的 widget
  const activeId = ref<null | string>(null);

  // 仪表盘配置
  const dashboardConfig = ref<DashboardConfig>({
    id: uuidv4(),
    name: '', // 将在实际使用时设置翻译文本
    columns: 12,
    rowHeight: 55,
    margin: [12, 12],
    widgets: [],
  });

  // 历史记录
  const history = ref<string[]>([]);
  const historyIndex = ref(-1);
  const isTimeTravel = ref(false);

  // 剪贴板状态
  const clipboard = ref<DashboardWidget | null>(null);

  // 拖拽状态
  const isDragging = ref(false);

  // 预览模式
  const isPreview = ref(false);

  // 全局筛选参数（运行时状态，不持久化）
  const globalParams = ref<Record<string, any>>({});
  const globalParamsVersion = ref(0);

  const updateGlobalParam = (key: string, value: any) => {
    globalParams.value = { ...globalParams.value, [key]: value };
    globalParamsVersion.value++;
  };

  const removeGlobalParam = (key: string) => {
    const next = { ...globalParams.value };
    delete next[key];
    globalParams.value = next;
    globalParamsVersion.value++;
  };

  const clearGlobalParams = () => {
    globalParams.value = {};
    globalParamsVersion.value++;
  };

  // 收集画布中所有筛选器的 paramKey
  const allFilterParamKeys = computed(() => {
    const keys: string[] = [];
    for (const w of dashboardConfig.value.widgets) {
      if (w.type.startsWith('filter-')) {
        if (w.type === 'filter-date-range') {
          if (w.props.startParamKey) keys.push(w.props.startParamKey);
          if (w.props.endParamKey) keys.push(w.props.endParamKey);
        } else if (w.props.paramKey) {
          keys.push(w.props.paramKey);
        }
      }
    }
    return [...new Set(keys)];
  });

  // 收集画布中所有数据组件的参数绑定中引用的 globalKey
  const allBoundGlobalKeys = computed(() => {
    const keys: string[] = [];
    for (const w of dashboardConfig.value.widgets) {
      if (w.dataSource?.paramBindings) {
        for (const b of w.dataSource.paramBindings) {
          if (b.globalKey) keys.push(b.globalKey);
        }
      }
    }
    return [...new Set(keys)];
  });

  // 记录快照
  const recordSnapshot = () => {
    if (isTimeTravel.value) return;

    if (historyIndex.value < history.value.length - 1) {
      history.value.splice(historyIndex.value + 1);
    }

    history.value.push(JSON.stringify(dashboardConfig.value));
    historyIndex.value = history.value.length - 1;

    if (history.value.length > 30) {
      history.value.shift();
      historyIndex.value--;
    }
  };

  // 不自动监听，改为手动记录快照，避免无限循环

  const canUndo = computed(() => historyIndex.value > 0);
  const canRedo = computed(() => historyIndex.value < history.value.length - 1);

  const undo = () => {
    if (!canUndo.value) return;

    isTimeTravel.value = true;
    historyIndex.value--;
    const snapshot = history.value[historyIndex.value];
    if (snapshot) {
      dashboardConfig.value = JSON.parse(snapshot);
    }

    nextTick(() => {
      isTimeTravel.value = false;
    });
  };

  const redo = () => {
    if (!canRedo.value) return;

    isTimeTravel.value = true;
    historyIndex.value++;
    const snapshot = history.value[historyIndex.value];
    if (snapshot) {
      dashboardConfig.value = JSON.parse(snapshot);
    }

    nextTick(() => {
      isTimeTravel.value = false;
    });
  };

  // 设置当前选中
  const setActive = (id: null | string) => {
    activeId.value = id;
  };

  // 获取当前选中的 widget
  const activeWidget = computed(() => {
    if (!activeId.value) return null;
    return (
      dashboardConfig.value.widgets.find((w) => w.id === activeId.value) || null
    );
  });

  // 计算下一个 widget 的 y 位置
  const getNextY = () => {
    if (dashboardConfig.value.widgets.length === 0) return 0;
    let maxY = 0;
    for (const w of dashboardConfig.value.widgets) {
      const bottom = w.y + w.h;
      if (bottom > maxY) maxY = bottom;
    }
    return maxY;
  };

  // 添加 widget
  const addWidget = (
    material: WidgetMaterial,
    position?: { x: number; y: number },
  ) => {
    const id = uuidv4();
    const widget: DashboardWidget = {
      id,
      i: id,
      type: material.type,
      x: position?.x ?? 0,
      y: position?.y ?? getNextY(),
      w: material.defaultW,
      h: material.defaultH,
      minW: material.minW,
      minH: material.minH,
      title: material.title,
      props: JSON.parse(JSON.stringify(material.defaultProps)),
    };

    dashboardConfig.value.widgets.push(widget);
    activeId.value = id;
    recordSnapshot();
  };

  // 删除 widget
  const deleteWidget = (id: string) => {
    const index = dashboardConfig.value.widgets.findIndex((w) => w.id === id);
    if (index !== -1) {
      dashboardConfig.value.widgets.splice(index, 1);
      if (activeId.value === id) {
        activeId.value = null;
      }
      recordSnapshot();
    }
  };

  // 复制 widget（直接复制并粘贴）
  const copyWidget = (id: string) => {
    const widget = dashboardConfig.value.widgets.find((w) => w.id === id);
    if (!widget) return;

    const newId = uuidv4();
    const newWidget: DashboardWidget = {
      ...JSON.parse(JSON.stringify(widget)),
      id: newId,
      i: newId,
      y: widget.y + widget.h,
    };

    dashboardConfig.value.widgets.push(newWidget);
    activeId.value = newId;
    recordSnapshot();
  };

  // 复制到剪贴板
  const copyToClipboard = (id: string) => {
    const widget = dashboardConfig.value.widgets.find((w) => w.id === id);
    if (widget) {
      clipboard.value = JSON.parse(JSON.stringify(widget));
    }
  };

  // 从剪贴板粘贴
  const pasteFromClipboard = () => {
    if (!clipboard.value) return false;

    const newId = uuidv4();
    const newWidget: DashboardWidget = {
      ...JSON.parse(JSON.stringify(clipboard.value)),
      id: newId,
      i: newId,
      y: getNextY(),
    };

    dashboardConfig.value.widgets.push(newWidget);
    activeId.value = newId;
    recordSnapshot();
    return true;
  };

  // 检查剪贴板是否有内容
  const hasClipboard = computed(() => clipboard.value !== null);

  // 更新 widget 属性
  const updateWidgetProps = (id: string, props: Record<string, any>) => {
    const widget = dashboardConfig.value.widgets.find((w) => w.id === id);
    if (widget) {
      widget.props = { ...widget.props, ...props };
    }
  };

  // 更新 widget 标题
  const updateWidgetTitle = (id: string, title: string) => {
    const widget = dashboardConfig.value.widgets.find((w) => w.id === id);
    if (widget) {
      widget.title = title;
    }
  };

  // 更新 widget 数据源配置
  const updateWidgetDataSource = (id: string, dataSource: DataSourceConfig) => {
    const widget = dashboardConfig.value.widgets.find((w) => w.id === id);
    if (widget) {
      widget.dataSource = { ...dataSource };
      recordSnapshot();
    }
  };

  // 更新 widget 样式配置
  const updateWidgetStyle = (id: string, style: Partial<WidgetStyle>) => {
    const widget = dashboardConfig.value.widgets.find((w) => w.id === id);
    if (widget) {
      widget.style = { ...defaultWidgetStyle, ...widget.style, ...style };
      recordSnapshot();
    }
  };

  // 更新布局
  const updateLayout = (
    layout: { h: number; i: string; w: number; x: number; y: number }[],
  ) => {
    for (const item of layout) {
      const widget = dashboardConfig.value.widgets.find((w) => w.i === item.i);
      if (widget) {
        widget.x = item.x;
        widget.y = item.y;
        widget.w = item.w;
        widget.h = item.h;
      }
    }
  };

  // 设置拖拽状态
  const setDragging = (val: boolean) => {
    isDragging.value = val;
  };

  // 设置预览模式
  const setPreview = (val: boolean) => {
    isPreview.value = val;
  };

  // 清空画布
  const clearCanvas = () => {
    dashboardConfig.value.widgets = [];
    activeId.value = null;
    recordSnapshot();
  };

  // 移动 widget 层级 - 上移一层
  const moveWidgetUp = (id: string) => {
    const widgets = dashboardConfig.value.widgets;
    const index = widgets.findIndex((w) => w.id === id);
    if (index > 0) {
      [widgets[index - 1], widgets[index]] = [
        widgets[index]!,
        widgets[index - 1]!,
      ];
      recordSnapshot();
    }
  };

  // 移动 widget 层级 - 下移一层
  const moveWidgetDown = (id: string) => {
    const widgets = dashboardConfig.value.widgets;
    const index = widgets.findIndex((w) => w.id === id);
    if (index < widgets.length - 1) {
      [widgets[index], widgets[index + 1]] = [
        widgets[index + 1]!,
        widgets[index]!,
      ];
      recordSnapshot();
    }
  };

  // 移动 widget 层级 - 置顶
  const moveWidgetToTop = (id: string) => {
    const widgets = dashboardConfig.value.widgets;
    const index = widgets.findIndex((w) => w.id === id);
    if (index > 0) {
      const [widget] = widgets.splice(index, 1);
      widgets.unshift(widget!);
      recordSnapshot();
    }
  };

  // 移动 widget 层级 - 置底
  const moveWidgetToBottom = (id: string) => {
    const widgets = dashboardConfig.value.widgets;
    const index = widgets.findIndex((w) => w.id === id);
    if (index < widgets.length - 1) {
      const [widget] = widgets.splice(index, 1);
      widgets.push(widget!);
      recordSnapshot();
    }
  };

  // 导出配置
  const exportConfig = () => {
    return JSON.stringify(dashboardConfig.value, null, 2);
  };

  // 导入配置
  const importConfig = (json: string) => {
    try {
      const config = JSON.parse(json);
      dashboardConfig.value = config;
      activeId.value = null;
      return true;
    } catch {
      return false;
    }
  };

  // 更新仪表盘基础配置
  const updateDashboardConfig = (config: Partial<DashboardConfig>) => {
    Object.assign(dashboardConfig.value, config);
  };

  return {
    activeId,
    activeWidget,
    dashboardConfig,
    isDragging,
    isPreview,
    canUndo,
    canRedo,
    hasClipboard,
    globalParams,
    globalParamsVersion,
    allFilterParamKeys,
    allBoundGlobalKeys,
    setActive,
    addWidget,
    deleteWidget,
    copyWidget,
    copyToClipboard,
    pasteFromClipboard,
    updateWidgetProps,
    updateWidgetTitle,
    updateWidgetDataSource,
    updateWidgetStyle,
    updateLayout,
    setDragging,
    setPreview,
    clearCanvas,
    exportConfig,
    importConfig,
    updateDashboardConfig,
    moveWidgetUp,
    moveWidgetDown,
    moveWidgetToTop,
    moveWidgetToBottom,
    updateGlobalParam,
    removeGlobalParam,
    clearGlobalParams,
    undo,
    redo,
  };
});

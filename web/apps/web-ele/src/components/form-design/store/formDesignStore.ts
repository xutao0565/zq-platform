import { computed, nextTick, ref, watch } from 'vue';

import { $t } from '@vben/locales';

import { defineStore } from 'pinia';
import { v4 as uuidv4 } from 'uuid';

import type { FormItemSchema, TableConfig } from './types';

export type {
  AiFileType,
  AiOcrConfig,
  DataSourceConfig,
  DataSourceParamConfig,
  DataSourceType,
  FormDataFilter,
  FormItemSchema,
  OcrFieldMapping,
  OcrSchemaField,
  OcrTemplateType,
  TableConfig,
  TableField,
  TableSelectorColumn,
  TableSelectorConfig,
} from './types';

export const useFormDesignStore = defineStore('form-design', () => {
  const activeId = ref<null | string>(null);
  // 多选支持
  const selectedIds = ref<Set<string>>(new Set());
  // 剪贴板
  const clipboard = ref<FormItemSchema[]>([]);
  // 预览模式：pc | mobile
  const previewMode = ref<'mobile' | 'pc'>('pc');
  const togglePreviewMode = () => {
    previewMode.value = previewMode.value === 'pc' ? 'mobile' : 'pc';
  };

  // 数据源配置（从第一步传入）
  const dataSource = ref<{
    mainTable: null | TableConfig;
    subTables: TableConfig[];
  }>({
    mainTable: null,
    subTables: [],
  });

  const formConf = ref({
    labelWidth: 100,
    labelPosition: 'top' as 'left' | 'right' | 'top',
    size: 'default' as 'default' | 'large' | 'small',
    // 表单容器样式
    formPadding: 20, // 表单内边距（兼容旧数据）
    formPaddingTop: 20,
    formPaddingRight: 20,
    formPaddingBottom: 20,
    formPaddingLeft: 20,
    formPaddingLinked: true, // 上下联动、左右联动
    formMargin: 0, // 表单外边距（兼容旧数据）
    formMarginTop: 0,
    formMarginRight: 0,
    formMarginBottom: 0,
    formMarginLeft: 0,
    formMarginLinked: true, // 上下联动、左右联动
    formWidth: '100%', // 表单宽度
    formMaxWidth: '', // 表单最大宽度
    // 表单项间距
    itemSpacing: 18, // 表单项之间的间距
    // 表单背景
    formBackground: '', // 表单背景色
    formBorder: false, // 是否显示边框
    formBorderRadius: 4, // 边框圆角
    formShadow: false, // 是否显示阴影
    // 禁用状态
    disabled: false, // 全局禁用
    items: [] as FormItemSchema[],
  });

  // 历史记录相关
  const history = ref<string[]>([]);
  const historyIndex = ref(-1);
  const isTimeTravel = ref(false); // 防止 undo/redo 触发 watcher

  // 拖拽状态
  const isDragging = ref(false);
  const setDragging = (val: boolean) => {
    isDragging.value = val;
  };

  // 记录快照
  const recordSnapshot = () => {
    if (isTimeTravel.value) return;

    // 如果当前不在历史记录末尾，先删除后面的记录
    if (historyIndex.value < history.value.length - 1) {
      history.value.splice(historyIndex.value + 1);
    }

    history.value.push(JSON.stringify(formConf.value));
    historyIndex.value = history.value.length - 1;

    // 限制历史记录长度，例如最多 20 步
    if (history.value.length > 20) {
      history.value.shift();
      historyIndex.value--;
    }
  };

  // 初始化记录
  // recordSnapshot(); // 不要在定义时立即调用，因为 formConf 还是初始值，可以在 mounted 或首次变化时触发

  // 监听 formConf 变化
  watch(
    formConf,
    () => {
      recordSnapshot();
    },
    { deep: true },
  );

  const canUndo = computed(() => historyIndex.value > 0);
  const canRedo = computed(() => historyIndex.value < history.value.length - 1);

  const undo = () => {
    if (!canUndo.value) return;

    isTimeTravel.value = true;
    historyIndex.value--;
    const snapshot = history.value[historyIndex.value];
    if (snapshot) {
      formConf.value = JSON.parse(snapshot);
    }

    // 恢复选中状态 (简单处理：如果当前选中的组件在 undo 后不存在了，则取消选中)
    if (activeId.value) {
      // TODO: 检查 activeId 是否存在于新的 formConf 中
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
      formConf.value = JSON.parse(snapshot);
    }

    nextTick(() => {
      isTimeTravel.value = false;
    });
  };

  function setActive(
    id: null | string,
    multiSelect = false,
    rangeSelect = false,
  ) {
    if (!id) {
      activeId.value = null;
      selectedIds.value.clear();
      return;
    }

    if (multiSelect) {
      // Ctrl+点击：切换选中状态
      if (selectedIds.value.has(id)) {
        selectedIds.value.delete(id);
        if (activeId.value === id) {
          activeId.value =
            selectedIds.value.size > 0
              ? ([...selectedIds.value][0] ?? null)
              : null;
        }
      } else {
        selectedIds.value.add(id);
        activeId.value = id;
      }
    } else if (rangeSelect) {
      // Shift+点击：范围选择（仅支持顶层 items）
      if (activeId.value) {
        const ids = formConf.value.items.map((item) => item.id);
        const startIdx = ids.indexOf(activeId.value);
        const endIdx = ids.indexOf(id);
        if (startIdx !== -1 && endIdx !== -1) {
          const [from, to] =
            startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
          for (let i = from; i <= to; i++) {
            selectedIds.value.add(ids[i]!);
          }
        }
      }
      activeId.value = id;
    } else {
      // 普通点击：单选
      activeId.value = id;
      selectedIds.value.clear();
      selectedIds.value.add(id);
    }
  }

  function clearSelection() {
    selectedIds.value.clear();
    activeId.value = null;
  }

  function isSelected(id: string) {
    return selectedIds.value.has(id);
  }

  // 递归查找组件及其所在列表
  function findItemAndList(
    id: string,
    items: FormItemSchema[] = formConf.value.items,
  ): null | { index: number; item: FormItemSchema; list: FormItemSchema[] } {
    const index = items.findIndex((item) => item.id === id);
    if (index !== -1) {
      return { item: items[index]!, list: items, index };
    }

    for (const item of items) {
      if (item.columns) {
        for (const col of item.columns) {
          const found = findItemAndList(id, col.children);
          if (found) return found;
        }
      }
      if (item.items) {
        for (const subItem of item.items) {
          if (subItem.children) {
            const found = findItemAndList(id, subItem.children);
            if (found) return found;
          }
        }
      }
      if (item.children) {
        const found = findItemAndList(id, item.children);
        if (found) return found;
      }
    }
    return null;
  }

  // 移动组件（上移/下移）
  function moveItem(id: string, direction: 'down' | 'up') {
    const found = findItemAndList(id);
    if (!found) return;

    const { list, index } = found;
    const newIndex = direction === 'up' ? index - 1 : index + 1;

    if (newIndex < 0 || newIndex >= list.length) return;

    // 交换位置
    const temp = list[index]!;
    list[index] = list[newIndex]!;
    list[newIndex] = temp;
  }

  // 复制到剪贴板
  function copyToClipboard(ids?: string[]) {
    const targetIds = ids || [...selectedIds.value];
    if (targetIds.length === 0 && activeId.value) {
      targetIds.push(activeId.value);
    }

    clipboard.value = targetIds
      .map((id) => findItemAndList(id)?.item)
      .filter((item): item is FormItemSchema => !!item)
      .map((item) => cloneComponent(item));
  }

  // 从剪贴板粘贴
  function pasteFromClipboard() {
    if (clipboard.value.length === 0) return;

    // 粘贴到当前选中组件之后，或者画布末尾
    const newItems = clipboard.value.map((item) => cloneComponent(item));

    if (activeId.value) {
      const found = findItemAndList(activeId.value);
      if (found) {
        found.list.splice(found.index + 1, 0, ...newItems);
        activeId.value = newItems[0]?.id ?? null;
        return;
      }
    }

    // 默认添加到画布末尾
    formConf.value.items.push(...newItems);
    if (newItems.length > 0) {
      activeId.value = newItems[0]?.id ?? null;
    }
  }

  // 批量删除
  function deleteSelected() {
    const idsToDelete = [...selectedIds.value];
    if (idsToDelete.length === 0 && activeId.value) {
      idsToDelete.push(activeId.value);
    }

    for (const id of idsToDelete) {
      deleteItemFromList(formConf.value.items, id);
    }

    selectedIds.value.clear();
    activeId.value = null;
  }

  // 更新组件标签
  function updateItemLabel(id: string, label: string) {
    const found = findItemAndList(id);
    if (found) {
      found.item.label = label;
    }
  }

  // 递归查找并删除
  function deleteItemFromList(items: FormItemSchema[], id: string): boolean {
    const index = items.findIndex((item) => item.id === id);
    if (index !== -1) {
      items.splice(index, 1);
      return true;
    }

    for (const item of items) {
      if (item.columns) {
        for (const col of item.columns) {
          if (deleteItemFromList(col.children, id)) {
            return true;
          }
        }
      }
      if (item.items) {
        for (const subItem of item.items) {
          if (subItem.children && deleteItemFromList(subItem.children, id)) {
            return true;
          }
        }
      }
      if (item.children && deleteItemFromList(item.children, id)) {
        return true;
      }
    }
    return false;
  }

  function deleteItem(id: string) {
    if (deleteItemFromList(formConf.value.items, id) && activeId.value === id) {
      activeId.value = null;
    }
  }

  function cloneComponent(origin: any) {
    const clone = JSON.parse(JSON.stringify(origin));

    function generateIds(item: any) {
      const id = uuidv4().replaceAll('-', '');
      item.id = id;
      // 只有当 field 不存在或为空时才生成默认值，保留已设置的字段名
      if (!item.field) {
        item.field = `field_${id.slice(0, 8)}`;
      }

      if (item.columns) {
        item.columns.forEach((col: any) => {
          col.children = col.children.map((child: any) => generateIds(child));
        });
      }
      if (item.items) {
        item.items.forEach((subItem: any) => {
          if (subItem.children) {
            subItem.children = subItem.children.map((child: any) =>
              generateIds(child),
            );
          }
        });
      }
      if (item.children) {
        item.children = item.children.map((child: any) => generateIds(child));
      }
      return item;
    }

    return generateIds(clone);
  }

  // 添加组件到画布末尾
  function addComponent(component: any) {
    const newItem = cloneComponent(component);
    formConf.value.items.push(newItem);
    activeId.value = newItem.id;
  }

  function copyItem(id: string) {
    function findAndCopy(items: FormItemSchema[]): boolean {
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) {
        const original = items[index];
        const clone = cloneComponent(original);
        items.splice(index + 1, 0, clone);
        activeId.value = clone.id;
        return true;
      }

      for (const item of items) {
        if (item.columns) {
          for (const col of item.columns) {
            if (findAndCopy(col.children)) return true;
          }
        }
        if (item.items) {
          for (const subItem of item.items) {
            if (subItem.children && findAndCopy(subItem.children)) return true;
          }
        }
        if (item.children && findAndCopy(item.children)) return true;
      }
      return false;
    }

    findAndCopy(formConf.value.items);
  }

  const defaultTemplates = [
    {
      title: $t('form-design.template.login'),
      icon: 'User',
      items: [
        {
          type: 'input',
          label: $t('form-design.material.components.input'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            width: '100%',
          },
          field: 'username',
          id: 'tpl_login_1',
        },
        {
          type: 'input',
          label: $t('form-design.attribute.password'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            type: 'password',
            showPassword: true,
            width: '100%',
          },
          field: 'password',
          id: 'tpl_login_2',
        },
      ],
    },
    {
      title: $t('form-design.template.register'),
      icon: 'Edit',
      items: [
        {
          type: 'input',
          label: $t('form-design.material.components.input'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            width: '100%',
          },
          field: 'username',
          id: 'tpl_reg_1',
        },
        {
          type: 'input',
          label: $t('form-design.attribute.password'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            type: 'password',
            showPassword: true,
            width: '100%',
          },
          field: 'password',
          id: 'tpl_reg_2',
        },
        {
          type: 'input',
          label: $t('form-design.attribute.password'), // Should probably be confirm password but using existing keys for now
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            type: 'password',
            showPassword: true,
            width: '100%',
          },
          field: 'confirm_password',
          id: 'tpl_reg_3',
        },
        {
          type: 'input',
          label: $t('form-design.attribute.mobile'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            width: '100%',
          },
          field: 'mobile',
          id: 'tpl_reg_4',
        },
      ],
    },
    {
      title: $t('form-design.template.userInfo'),
      icon: 'Document',
      items: [
        {
          type: 'input',
          label: $t('form-design.attribute.nodeLabel'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            width: '100%',
          },
          field: 'name',
          id: 'tpl_user_1',
        },
        {
          type: 'radio',
          label: $t('form-design.material.components.radio'),
          props: { border: true },
          options: [
            { label: $t('common.male'), value: 1 },
            { label: $t('common.female'), value: 2 },
          ],
          field: 'gender',
          id: 'tpl_user_2',
        },
        {
          type: 'textarea',
          label: $t('form-design.material.components.textarea'),
          props: {
            placeholder: $t('form-design.attribute.placeholder'),
            rows: 3,
            width: '100%',
          },
          field: 'bio',
          id: 'tpl_user_3',
        },
      ],
    },
  ];

  const templates = ref(defaultTemplates);

  const addTemplate = (template: any) => {
    templates.value.push(template);
  };

  const setDataSource = (configs: TableConfig[]) => {
    dataSource.value = {
      mainTable: configs.find((t) => t.type === 'main') || null,
      subTables: configs.filter((t) => t.type === 'sub'),
    };
  };

  return {
    activeId,
    selectedIds,
    formConf,
    dataSource,
    setDataSource,
    setActive,
    clearSelection,
    isSelected,
    deleteItem,
    deleteSelected,
    cloneComponent,
    addComponent,
    copyItem,
    moveItem,
    copyToClipboard,
    pasteFromClipboard,
    updateItemLabel,
    undo,
    redo,
    canUndo,
    canRedo,
    isDragging,
    setDragging,
    templates,
    addTemplate,
    previewMode,
    togglePreviewMode,
  };
});

import type { FormItemSchema } from './types';

import { v4 as uuidv4 } from 'uuid';

// 递归查找组件及其所在列表
export function findItemAndList(
  id: string,
  items: FormItemSchema[],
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

// 递归查找并删除
export function deleteItemFromList(
  items: FormItemSchema[],
  id: string,
): boolean {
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

// 复制组件（深拷贝并重新生成 id/field）
export function cloneComponent(origin: any) {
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

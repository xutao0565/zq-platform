/**
 * 公式计算器
 *
 * 支持三种表达式：
 * 1. 普通字段引用：{field}
 * 2. 子表单聚合：SUM{subTable.field} / AVG / MAX / MIN / COUNT
 * 3. 日期差：DATEDIFF{endField, startField, unit}（unit: days/hours/minutes）
 *
 * 示例：
 * - "{price} * {quantity}" -> 简单计算
 * - "SUM{items.amount}" -> 子表单求和
 * - "DATEDIFF{end_date, start_date, days}" -> 日期差
 */

const AGGREGATE_REGEX = /(?:(SUM|AVG|MAX|MIN|COUNT)\{([^}]+)\})/g;
const DATEDIFF_REGEX =
  /DATEDIFF\{\s*([^,}]+)\s*,\s*([^,}]+)\s*(?:,\s*(days|hours|minutes)\s*)?\}/g;
const SIMPLE_FIELD_REGEX = /\B\{([^}]+)\}/g;

// 计算子表单聚合值
export const computeAggregate = (
  fn: string,
  subTableField: string,
  childField: string,
  data: Record<string, any>,
): null | number => {
  const rows = data[subTableField];
  if (!Array.isArray(rows) || rows.length === 0) {
    return fn === 'COUNT' ? 0 : null;
  }
  const values: number[] = [];
  for (const row of rows) {
    const v = row[childField];
    const num = typeof v === 'number' ? v : Number.parseFloat(v);
    if (!Number.isNaN(num)) {
      values.push(num);
    }
  }
  if (fn === 'COUNT') return values.length;
  if (values.length === 0) return null;
  switch (fn) {
    case 'AVG': {
      return values.reduce((a, b) => a + b, 0) / values.length;
    }
    case 'MAX': {
      return Math.max(...values);
    }
    case 'MIN': {
      return Math.min(...values);
    }
    case 'SUM': {
      return values.reduce((a, b) => a + b, 0);
    }
    default: {
      return null;
    }
  }
};

// 解析日期值为 Date 对象
export const parseDateValue = (value: any): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
};

// 计算两个日期的差值
export const computeDateDiff = (
  endField: string,
  startField: string,
  unit: string,
  data: Record<string, any>,
): null | number => {
  const endVal = parseDateValue(data[endField.trim()]);
  const startVal = parseDateValue(data[startField.trim()]);
  if (!endVal || !startVal) return null;
  const diffMs = endVal.getTime() - startVal.getTime();
  switch (unit) {
    case 'hours': {
      return diffMs / (1000 * 60 * 60);
    }
    case 'minutes': {
      return diffMs / (1000 * 60);
    }
    case 'days':
    default: {
      return diffMs / (1000 * 60 * 60 * 24);
    }
  }
};

// 计算公式表达式
export const evaluateFormulaExpr = (
  formula: string,
  data: Record<string, any>,
): null | number => {
  if (!formula || !data) return null;
  try {
    let expression = formula;
    // 先替换 DATEDIFF{end, start, unit} -> 数值
    expression = expression.replaceAll(
      new RegExp(DATEDIFF_REGEX.source, 'g'),
      (_match, endField, startField, unit) => {
        const result = computeDateDiff(
          endField,
          startField,
          unit || 'days',
          data,
        );
        return result === null ? 'NaN' : result.toString();
      },
    );
    // 替换聚合函数 SUM{subTable.field} -> 数值
    expression = expression.replaceAll(
      new RegExp(AGGREGATE_REGEX.source, 'g'),
      (_match, fn, path) => {
        const dotIdx = path.indexOf('.');
        if (dotIdx === -1) return 'NaN';
        const subTableField = path.slice(0, dotIdx);
        const childField = path.slice(dotIdx + 1);
        const result = computeAggregate(fn, subTableField, childField, data);
        return result === null ? 'NaN' : result.toString();
      },
    );
    // 再替换普通字段 {field} -> 数值
    expression = expression.replaceAll(
      new RegExp(SIMPLE_FIELD_REGEX.source, 'g'),
      (_match, field) => {
        const value = data[field];
        const numValue =
          typeof value === 'number' ? value : Number.parseFloat(value);
        return Number.isNaN(numValue) ? 'NaN' : numValue.toString();
      },
    );
    // 如果包含 NaN，说明有字段值缺失
    if (expression.includes('NaN')) return null;
    // 清理非法字符，只保留数字和运算符
    expression = expression.replaceAll(/[^0-9+\-*/().]/g, '');
    if (!expression) return null;
    const result = new Function(`return ${expression}`)();
    if (
      typeof result === 'number' &&
      !Number.isNaN(result) &&
      Number.isFinite(result)
    ) {
      return result;
    }
    return null;
  } catch {
    return null;
  }
};

// 收集公式中引用的所有依赖（用于 watch）
export const collectFormulaDeps = (
  formula: string,
  data: Record<string, any>,
): any[] => {
  const deps: any[] = [];
  // DATEDIFF 引用：监听日期字段
  let match;
  const dateDiffRe = new RegExp(DATEDIFF_REGEX.source, 'g');
  while ((match = dateDiffRe.exec(formula)) !== null) {
    const endField = (match[1] || '').trim();
    const startField = (match[2] || '').trim();
    deps.push(data[endField], data[startField]);
  }
  // 聚合引用：深度监听子表单数组
  const aggRe = new RegExp(AGGREGATE_REGEX.source, 'g');
  while ((match = aggRe.exec(formula)) !== null) {
    const path = match[2] || '';
    const dotIdx = path.indexOf('.');
    if (dotIdx !== -1) {
      const subTableField = path.slice(0, dotIdx);
      deps.push(JSON.stringify(data[subTableField]));
    }
  }
  // 普通字段引用
  const simpleRe = new RegExp(SIMPLE_FIELD_REGEX.source, 'g');
  while ((match = simpleRe.exec(formula)) !== null) {
    const fieldName = match[1] || '';
    deps.push(data[fieldName]);
  }
  return deps;
};

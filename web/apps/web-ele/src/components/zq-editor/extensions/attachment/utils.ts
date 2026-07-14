// 附件相关工具函数
// 从 index.ts 提取，以打破 index.ts ↔ AttachmentComponent.vue 的循环依赖
// （index.ts 导入 AttachmentComponent 组件，组件原从 index.ts 导入此函数）
export function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    sizes.length - 1,
  );
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

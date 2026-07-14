<script setup lang="ts">
/**
 * DrawBlock NodeView 占位组件
 *
 * 原本依赖 `#/components/zq-draw`（ZqDraw 编辑器 / DrawPreview 预览 / DrawData 类型），
 * 但该组件包未实现，插入绘图块即崩溃。按"方向 A"先以占位 + 友好提示收尾，
 * 保留 DrawBlock 扩展注册与 slash 命令入口，功能恢复作为独立任务。
 *
 * 恢复步骤：
 * 1. 实现 `#/components/zq-draw`（ZqDraw 编辑器 + DrawPreview 预览 + DrawData 类型）
 * 2. 恢复本组件的编辑器弹窗 / 缩放 / 自动保存逻辑（见 git 历史）
 * 3. 移除下方的占位与 ElMessage 提示
 */
import { $t } from '@vben/locales';

import { NodeViewWrapper } from '@tiptap/vue-3';
import { ElButton, ElMessage } from 'element-plus';

defineProps<{
  deleteNode: () => void;
  editor: any;
  selected: boolean;
}>();

function handleOpen() {
  ElMessage.info($t('zq-editor.draw.developing'));
}
</script>

<template>
  <NodeViewWrapper
    class="draw-block"
    :class="{ 'draw-block--selected': selected }"
    data-type="draw"
  >
    <div class="draw-block__placeholder" @click="handleOpen">
      <div class="draw-block__icon">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 19l7-7 3 3-7 7-3-3z" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          <path d="M2 2l7.586 7.586" />
          <circle cx="11" cy="11" r="2" />
        </svg>
      </div>
      <span class="draw-block__text">
        {{ $t('zq-editor.draw.developing') }}
      </span>
      <ElButton
        v-if="editor.isEditable"
        size="small"
        type="danger"
        @click.stop="deleteNode"
      >
        {{ $t('zq-editor.draw.delete') }}
      </ElButton>
    </div>
  </NodeViewWrapper>
</template>

<style scoped>
.draw-block {
  margin: 12px 0;
}

.draw-block--selected .draw-block__placeholder {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}

.draw-block__placeholder {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  padding: 32px;
  cursor: pointer;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  transition: background 0.15s;
}

.draw-block__placeholder:hover {
  background: var(--el-fill-color-light);
}

.draw-block__icon {
  color: var(--el-text-color-placeholder);
}

.draw-block__text {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>

<script setup lang="ts">
/**
 * WhiteboardBlock NodeView 占位组件
 *
 * 原本依赖 `#/components/zq-whiteboard`（ZqWhiteboard 编辑器 / WhiteboardData 类型），
 * 但该组件包未实现，插入画板块即崩溃。按"方向 A"先以占位 + 友好提示收尾，
 * 保留 WhiteboardBlock 扩展注册与 slash 命令入口，功能恢复作为独立任务。
 *
 * 恢复步骤：
 * 1. 实现 `#/components/zq-whiteboard`（ZqWhiteboard 编辑器 + WhiteboardData 类型）
 * 2. 恢复本组件的编辑器弹窗 / 缩略图逻辑（见 git 历史）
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
  ElMessage.info($t('zq-editor.whiteboard.developing'));
}
</script>

<template>
  <NodeViewWrapper
    class="wb-block"
    :class="{ 'wb-block--selected': selected }"
    data-type="whiteboard"
  >
    <div class="wb-block__placeholder" @click="handleOpen">
      <div class="wb-block__icon">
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
          <rect x="2" y="2" width="20" height="20" rx="2" />
          <path
            d="M7 7h.01M7 12h.01M12 7h.01M17 7h.01M12 12h.01M7 17h.01M12 17h.01M17 12h.01M17 17h.01"
          />
        </svg>
      </div>
      <span class="wb-block__text">
        {{ $t('zq-editor.whiteboard.developing') }}
      </span>
      <ElButton
        v-if="editor.isEditable"
        size="small"
        type="danger"
        @click.stop="deleteNode"
      >
        {{ $t('zq-editor.whiteboard.delete') }}
      </ElButton>
    </div>
  </NodeViewWrapper>
</template>

<style scoped>
.wb-block {
  margin: 12px 0;
}

.wb-block--selected .wb-block__placeholder {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}

.wb-block__placeholder {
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

.wb-block__placeholder:hover {
  background: var(--el-fill-color-light);
}

.wb-block__icon {
  color: var(--el-text-color-placeholder);
}

.wb-block__text {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>

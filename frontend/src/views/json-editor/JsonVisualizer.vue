<template>
  <div class="json-visualizer-container">
    <div class="visualizer-header">
      <h3>{{ $t('JSON可视化编辑器') }}</h3>
      <div class="visualizer-toolbar">
        <el-button
          @click="exportJson"
          :icon="Download"
          :size="componentSize"
          type="primary"
        >
          <span v-if="!isMobile">{{ $t('导出JSON') }}</span>
        </el-button>
        <el-button
          @click="copyJson"
          :icon="CopyDocument"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('复制') }}</span>
        </el-button>
        <el-button
          @click="toggleSettings"
          :icon="Setting"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('设置') }}</span>
        </el-button>
      </div>
    </div>

    <!-- 设置面板 -->
    <el-collapse-transition>
      <div v-show="showSettings" class="settings-panel">
        <el-form :model="settings" label-width="120px" size="small">
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item :label="$t('组件尺寸')">
                <el-select v-model="settings.size" style="width: 100%">
                  <el-option label="小" value="small" />
                  <el-option label="中" value="medium" />
                  <el-option label="大" value="large" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item :label="$t('显示根节点')">
                <el-switch v-model="settings.rootFlag" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item :label="$t('默认展开')">
                <el-switch v-model="settings.openFlag" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item :label="$t('显示边框')">
                <el-switch v-model="settings.borderFlag" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item :label="$t('显示阴影')">
                <el-switch v-model="settings.shadowFlag" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item :label="$t('返回顶部')">
                <el-switch v-model="settings.backTopFlag" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </div>
    </el-collapse-transition>

    <!-- JSON可视化编辑器 -->
    <div class="visualizer-content">
      <Helper
        :size="settings.size"
        :names="fieldNames"
        :json-str="currentJsonStr"
        :root-flag="settings.rootFlag"
        :open-flag="settings.openFlag"
        :border-flag="settings.borderFlag"
        :shadow-flag="settings.shadowFlag"
        :back-top-flag="settings.backTopFlag"
        @jsonListener="handleJsonChange"
      />
    </div>

    <!-- 字段名称映射编辑器 -->
    <el-dialog
      v-model="fieldNamesDialogVisible"
      :title="$t('字段名称映射')"
      :width="isMobile ? '90%' : '600px'"
    >
      <div class="field-names-editor">
        <div class="field-names-header">
          <el-button @click="addFieldName" type="primary" size="small">
            <el-icon><Plus /></el-icon>
            {{ $t('添加映射') }}
          </el-button>
        </div>
        <div class="field-names-list">
          <div
            v-for="(field, index) in fieldNames"
            :key="index"
            class="field-name-item"
          >
            <el-input
              v-model="field.key"
              :placeholder="$t('字段名')"
              style="width: 200px"
            />
            <el-input
              v-model="field.name"
              :placeholder="$t('显示名称')"
              style="width: 200px"
            />
            <el-button
              @click="removeFieldName(index)"
              type="danger"
              size="small"
              :icon="Delete"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="fieldNamesDialogVisible = false">
            {{ $t('取消') }}
          </el-button>
          <el-button type="primary" @click="saveFieldNames">
            {{ $t('保存') }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { sdk } from '@elasticview/plugin-sdk'
import {
  Download,
  CopyDocument,
  Setting,
  Checked,
  Plus,
  Delete
} from '@element-plus/icons-vue'
import Helper from '@/components/Helper.vue'

const { t } = useI18n()

// 定义 props 和 emits
interface Props {
  initialJson?: string
}

interface Emits {
  (e: 'valueChange', value: string): void
}

const props = withDefaults(defineProps<Props>(), {
  initialJson: '{}'
})


// ElasticView SDK 适配
const isDark = computed(() => sdk.isDarkTheme())
const isMobile = computed(() => sdk.IsMobile())
const layoutSize = computed(() => sdk.getLayoutSize())
const SizeEnum = sdk.getSizeEnum()

// 组件尺寸适配
const componentSize = computed(() => {
  switch(layoutSize.value) {
    case SizeEnum.LARGE:
      return 'large'
    case SizeEnum.SMALL:
      return 'small'
    default:
      return 'default'
  }
})

// 响应式数据
const currentJsonStr = ref(props.initialJson)
const showSettings = ref(false)
const fieldNamesDialogVisible = ref(false)

// 监听 initialJson 变化
watch(() => props.initialJson, (newValue) => {
  if (newValue !== currentJsonStr.value) {
    currentJsonStr.value = newValue
  }
}, { immediate: true })

// 设置
const settings = ref({
  size: 'medium',
  rootFlag: true,
  openFlag: true,
  borderFlag: true,
  shadowFlag: false,
  backTopFlag: false
})

// 字段名称映射
const fieldNames = ref([
  { key: 'Root', name: '根节点' },
])

// 方法
const toggleSettings = () => {
  showSettings.value = !showSettings.value
}

const handleJsonChange = (json: any) => {
  console.log('=== JsonVisualizer接收到JSON变化 ===')
  console.log('接收到的JSON:', json)
  
  const newJsonStr = JSON.stringify(json, null, 2)
  console.log('转换后的JSON字符串:', newJsonStr.substring(0, 100) + '...')
  console.log('当前currentJsonStr:', currentJsonStr.value.substring(0, 100) + '...')
  console.log('字符串是否相同:', currentJsonStr.value === newJsonStr)

  // 强制更新数据，即使字符串相同也更新
  console.log('强制更新currentJsonStr')
  currentJsonStr.value = newJsonStr
  emit('valueChange', newJsonStr)
  
  // 注释掉原来的逻辑，强制更新
  // if (currentJsonStr.value !== newJsonStr) {
  //   console.log('数据发生变化，更新currentJsonStr')
  //   currentJsonStr.value = newJsonStr
  //   emit('valueChange', newJsonStr)
  // } else {
  //   console.log('数据没有变化，跳过更新')
  //   console.log('这可能意味着修改的数据没有影响JSON结构')
  // }
}

const emit = defineEmits(['syncJson', 'valueChange'])


const syncJson = ()=>{

  emit("syncJson",currentJsonStr.value)
}

const exportJson = () => {
  try {
    const jsonData = JSON.parse(currentJsonStr.value)
    const blob = new Blob([JSON.stringify(jsonData, null, 2)], {
      type: 'application/json'
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'visualized-json.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ElMessage.success(t('JSON导出成功'))
  } catch (error) {
    ElMessage.error(t('JSON格式错误，无法导出'))
  }
}

const copyJson = () => {
  try {
    navigator.clipboard.writeText(currentJsonStr.value).then(() => {
      ElMessage.success(t('已复制到剪贴板'))
    }).catch(() => {
      ElMessage.error(t('复制失败'))
    })
  } catch (error) {
    ElMessage.error(t('复制失败'))
  }
}

const addFieldName = () => {
  fieldNames.value.push({ key: '', name: '' })
}

const removeFieldName = (index: number) => {
  fieldNames.value.splice(index, 1)
}

const saveFieldNames = () => {
  // 过滤掉空的映射
  fieldNames.value = fieldNames.value.filter(field => field.key && field.name)
  fieldNamesDialogVisible.value = false
  ElMessage.success(t('字段映射保存成功'))
}

// 暴露方法给父组件（保持向后兼容）
const setJsonData = (jsonStr: string) => {
  try {
    // 如果输入为空，使用默认的空对象
    if (!jsonStr || jsonStr.trim() === '') {
      currentJsonStr.value = '{}'
      return
    }

    // 验证JSON格式
    JSON.parse(jsonStr)
    currentJsonStr.value = jsonStr
  } catch (error) {
    console.warn('无效的JSON格式，使用默认空对象:', error)
    currentJsonStr.value = '{}'
  }
}

const getJsonData = () => {
  return currentJsonStr.value
}

// 暴露给父组件
defineExpose({
  setJsonData,
  getJsonData
})
</script>

<style scoped>
.json-visualizer-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
  border-radius: 8px;
  overflow: hidden;
}

.visualizer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color-page);
}

.visualizer-header h3 {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 18px;
  font-weight: 600;
}

.visualizer-toolbar {
  display: flex;
  gap: 8px;
}

.settings-panel {
  padding: 16px 20px;
  border-bottom: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color-page);
}

.visualizer-content {
  flex: 1;
  overflow: auto;
  padding: 20px;
}

.field-names-editor {
  max-height: 400px;
  overflow-y: auto;
}

.field-names-header {
  margin-bottom: 16px;
}

.field-names-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field-name-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  background: var(--el-bg-color-page);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .visualizer-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .visualizer-toolbar {
    justify-content: center;
  }

  .field-name-item {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .field-name-item .el-input {
    width: 100% !important;
  }
}
</style>

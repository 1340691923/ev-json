<template>
  <div class="json-editor-container" :class="containerClass">
    <!-- 标题和工具栏 -->
    <div class="header">
      <h2>{{ $t('JSON编辑器') }}</h2>
      <div class="toolbar">
        <el-button
          type="primary"
          @click="formatJson"
          :icon="Refresh"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('美化') }}</span>
        </el-button>
        <el-button
          @click="compressJson"
          :icon="Remove"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('压缩') }}</span>
        </el-button>
        <el-button
          @click="copyJson"
          :icon="CopyDocument"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('复制') }}</span>
          <span v-if="!isMobile"> (Ctrl+Shift+C)</span>
        </el-button>
        <el-button
          @click="clearEditor"
          :icon="Delete"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('清空') }}</span>
        </el-button>
        <el-button
          @click="collapseAll"
          :icon="Fold"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('全部折叠') }}</span>
        </el-button>
        <el-button
          @click="expandAll"
          :icon="Expand"
          :size="componentSize"
        >
          <span v-if="!isMobile">{{ $t('全部展开') }}</span>
        </el-button>
        <el-dropdown @command="handleImportCommand" trigger="click">
          <el-button
            :size="componentSize"
            type="success"
          >
            <el-icon><Upload /></el-icon>
            <span v-if="!isMobile">{{ $t('导入') }}</span>
            <el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="file">
                <el-icon><Document /></el-icon>
                {{ $t('导入文件') }}
              </el-dropdown-item>
              <el-dropdown-item command="url">
                <el-icon><Link /></el-icon>
                {{ $t('URL参数转JSON') }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button
          @click="loadDemo"
          :icon="Star"
          :size="componentSize"
          type="info"
        >
          <span v-if="!isMobile">{{ $t('Demo') }}</span>
        </el-button>
        <el-button
          @click="toggleVisualizer"
          :icon="View"
          :size="componentSize"
          type="warning"
        >
          <span v-if="!isMobile">{{ $t('可视化') }}</span>
        </el-button>
      </div>
    </div>

    <!-- 隐藏的文件上传输入框 -->
    <input
      ref="fileInput"
      type="file"
      accept=".json,.txt"
      @change="handleFileUpload"
      style="display: none"
    />

    <!-- URL参数转JSON对话框 -->
    <el-dialog
      v-model="urlParamsDialogVisible"
      :title="$t('URL参数转JSON')"
      :width="isMobile ? '90%' : '600px'"
      :close-on-click-modal="false"
    >
      <div class="url-params-dialog">
        <el-form label-width="80px">
          <el-form-item :label="$t('输入URL')">
            <el-input
              v-model="urlInput"
              type="textarea"
              :rows="3"
              :placeholder="$t('请输入完整的URL或仅查询参数部分')"
              @input="parseUrlParams"
            />
          </el-form-item>
          <el-form-item :label="$t('示例')">
            <div class="example-text">
              <p>{{ $t('完整URL') }}: https://api.example.com/search?name=张三&age=25&tags=tag1,tag2</p>
              <p>{{ $t('仅参数') }}: name=张三&age=25&tags=tag1,tag2</p>
            </div>
          </el-form-item>
          <el-form-item :label="$t('解析结果')">
            <el-input
              v-model="parsedJsonPreview"
              type="textarea"
              :rows="8"
              readonly
              :placeholder="$t('解析后的JSON将显示在这里')"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="urlParamsDialogVisible = false">{{ $t('取消') }}</el-button>
          <el-button @click="clearUrlInput">{{ $t('清空') }}</el-button>
          <el-button type="primary" @click="applyUrlParams" :disabled="!parsedJsonPreview">
            {{ $t('应用到编辑器') }}
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 主内容区域 -->
    <div class="content">
      <!-- 左侧编辑器 -->
      <div class="editor-panel">
        <div class="panel-header">
          <span>{{ $t('JSON输入') }}</span>
          <el-switch
            v-model="autoFormat"
            :active-text="isMobile ? '' : $t('自动格式化')"
            :size="componentSize === 'large' ? 'default' : 'small'"
          />
        </div>
        <div class="editor-wrapper" ref="editorContainer">
          <div
            id="json-editor"
            ref="editor"
            @dragover.prevent="handleDragOver"
            @dragleave.prevent="handleDragLeave"
            @drop.prevent="handleFileDrop"
            :class="{ 'drag-over': isDragOver }"
          ></div>
          <div v-if="isDragOver" class="drag-overlay">
            <div class="drag-message">
              <el-icon size="48"><Upload /></el-icon>
              <p>{{ $t('拖拽JSON文件到此处') }}</p>
            </div>
          </div>
        </div>
        <div class="status-bar">
          <span>{{ $t('行数') }}: {{ lineCount }}</span>
          <span>{{ $t('字符数') }}: {{ charCount }}</span>
          <span :class="{ error: !isValidJson }">
            {{ isValidJson ? $t('JSON有效') : $t('JSON无效') }}
          </span>
        </div>
      </div>

      <!-- 右侧转换结果 -->
      <div class="convert-panel">
        <div class="panel-header">
          <span>{{ $t('转换结果') }}</span>
          <el-select
            v-model="convertType"
            @change="handleConvert"
            :style="{ width: isMobile ? '140px' : '180px' }"
            :size="componentSize"
            filterable
          >
            <el-option-group label="编程语言">
              <el-option label="C++" value="cpp" />
              <el-option label="C#" value="csharp" />
              <el-option label="Java" value="java" />
              <el-option label="Golang" value="golang" />
              <el-option label="TypeScript" value="typescript" />
              <el-option label="JavaScript" value="javascript" />
              <el-option label="Python" value="python" />
              <el-option label="PHP" value="php" />
              <el-option label="Rust" value="rust" />
              <el-option label="Swift" value="swift" />
              <el-option label="Kotlin" value="kotlin" />
              <el-option label="Flutter/Dart" value="flutter" />
            </el-option-group>
            <el-option-group label="配置格式">
              <el-option label="YAML" value="yaml" />
              <el-option label="XML" value="xml" />
              <el-option label="TOML" value="toml" />
              <el-option label="INI" value="ini" />
              <el-option label="Properties" value="properties" />
              <el-option label="CSV" value="csv" />
            </el-option-group>
            <el-option-group label="其他格式">
              <el-option label="SQL" value="sql" />
              <el-option label="HTML Table" value="html" />
              <el-option label="Markdown Table" value="markdown" />
              <el-option label="URL参数" value="urlparams" />
            </el-option-group>
          </el-select>
        </div>
        <div class="convert-result" ref="resultContainer">
          <div id="result-editor" ref="resultEditor"></div>
        </div>
        <div class="convert-actions">
          <el-button
            @click="copyResult"
            :icon="CopyDocument"
            :size="componentSize === 'large' ? 'default' : 'small'"
          >
            <span v-if="!isMobile">{{ $t('复制结果') }}</span>
            <span v-if="isMobile" class="mobile-icon-text">{{ $t('复制') }}</span>
          </el-button>
          <el-button
            @click="downloadResult"
            :icon="Download"
            :size="componentSize === 'large' ? 'default' : 'small'"
            type="primary"
          >
            <span v-if="!isMobile">{{ $t('下载文件') }}</span>
            <span v-if="isMobile" class="mobile-icon-text">{{ $t('下载') }}</span>
          </el-button>
        </div>
      </div>
    </div>

    <!-- JSON可视化抽屉 -->
    <el-drawer
      v-model="showVisualizer"
      :title="$t('JSON可视化编辑器')"
      :size="isMobile ? '100%' : '80%'"
      :direction="isMobile ? 'ttb' : 'rtl'"
      :with-header="true"
      :before-close="handleDrawerClose"
    >

      <JsonVisualizer
          @sync-json="syncJson"
        v-if="showVisualizer"
        ref="jsonVisualizer"
        :initial-json="visualizerJsonData"
        @value-change="handleVisualizerValueChange"
      />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import * as monaco from 'monaco-editor'
import { ElMessage } from 'element-plus'
import { sdk } from '@elasticview/plugin-sdk'
import JsonVisualizer from './JsonVisualizer.vue'
import {
  Refresh,
  Delete,
  CopyDocument,
  Fold,
  Expand,
  Remove,
  Download,
  Upload,
  Link,
  ArrowDown,
  Document,
  Star,
  View
} from '@element-plus/icons-vue'

const { t } = useI18n()

// ElasticView SDK 适配
const isDark = computed(() => sdk.isDarkTheme())
const isMobile = computed(() => sdk.IsMobile())
const layoutSize = computed(() => sdk.getLayoutSize())
const SizeEnum = sdk.getSizeEnum()

// 主题相关的计算属性
const editorTheme = computed(() => isDark.value ? 'vs-dark' : 'vs')
const containerClass = computed(() => ({
  'dark-theme': isDark.value,
  'light-theme': !isDark.value,
  'mobile-layout': isMobile.value
}))

const syncJson = (js)=>{

  try {
    // 设置到编辑器
    monacoEditor.setValue(js)

    ElMessage.success(t('已应用到编辑器'))

  } catch (error) {
    ElMessage.error(t('JSON格式错误，无法应用'))
  }
}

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

// 编辑器实例
const editor = ref<HTMLElement>()
const resultEditor = ref<HTMLElement>()
const editorContainer = ref<HTMLElement>()
const resultContainer = ref<HTMLElement>()
const fileInput = ref<HTMLInputElement>()

let monacoEditor: monaco.editor.IStandaloneCodeEditor | null = null
let resultMonacoEditor: monaco.editor.IStandaloneCodeEditor | null = null

// 响应式数据
const jsonContent = ref('')
const convertType = ref('yaml')
const autoFormat = ref(true)
const lineCount = ref(0)
const charCount = ref(0)
const isValidJson = ref(true)
const isDragOver = ref(false)
const compressedJsonHintShown = ref(false)
const showVisualizer = ref(false)
const visualizerJsonData = ref('{}')

// 可视化组件引用
const jsonVisualizer = ref<InstanceType<typeof JsonVisualizer>>()

// URL参数转JSON相关
const urlParamsDialogVisible = ref(false)
const urlInput = ref('')
const parsedJsonPreview = ref('')

// 去除注释的实现
const stripJsonComments = (str: string): string => {

  return str
}

// 初始化编辑器
const initEditor = () => {
  if (!editor.value) return

  // 配置JSON语言的折叠规则
  monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
    validate: true,
    allowComments: true,
    schemas: []
  })

  // JSON 编辑器配置
  monacoEditor = monaco.editor.create(editor.value, {
    value: '',
    language: 'json',
    theme: editorTheme.value,
    automaticLayout: true,
    minimap: { enabled: !isMobile.value },
    fontSize: isMobile.value ? 12 : 14,
    lineNumbers: 'on',
    roundedSelection: false,
    scrollBeyondLastLine: false,
    formatOnPaste: true,
    formatOnType: true,
    folding: true,
    foldingStrategy: 'auto',
    showFoldingControls: 'always',
    foldingHighlight: true,
    foldingImportsByDefault: false,
    unfoldOnClickAfterEndOfLine: true,
    glyphMargin: true,
    wordWrap: 'on',
    wrappingIndent: 'indent',
    scrollbar: {
      vertical: 'auto',
      horizontal: 'auto',
      verticalScrollbarSize: 10,
      horizontalScrollbarSize: 10
    }
  })

  // 结果展示编辑器配置
  if (resultEditor.value) {
    resultMonacoEditor = monaco.editor.create(resultEditor.value, {
      value: '',
      language: 'yaml',
      theme: editorTheme.value,
      automaticLayout: true,
      readOnly: true,
      minimap: { enabled: false },
      fontSize: isMobile.value ? 12 : 14,
      lineNumbers: 'on',
      folding: true,
      foldingStrategy: 'auto',
      showFoldingControls: 'always',
      foldingHighlight: true,
      glyphMargin: true,
      wordWrap: 'on',
      scrollbar: {
        vertical: 'auto',
        horizontal: 'auto',
        verticalScrollbarSize: 10,
        horizontalScrollbarSize: 10
      }
    })
  }

  // 监听内容变化
  monacoEditor.onDidChangeModelContent(() => {
    if (monacoEditor) {
      jsonContent.value = monacoEditor.getValue()
      updateStats()
      validateJson()

      // 如果可视化抽屉打开，同步数据到可视化组件
      if (showVisualizer.value) {
        visualizerJsonData.value = monacoEditor.getValue()
      }

      // 检测是否为压缩格式的JSON，如果是则提示用户
      try {
        const content = monacoEditor.getValue().trim()
        if (content && isValidJson.value) {
          const cleanContent = stripJsonComments(content)
          const parsed = JSON.parse(cleanContent)
          const formattedValue = JSON.stringify(parsed, null, 2)

          // 如果当前内容不是格式化的且没有换行和缩进，提示用户
          if (content !== formattedValue && !content.includes('\n  ') && content.includes('{')) {
            // 使用防抖避免频繁提示
            if (!compressedJsonHintShown.value) {
              compressedJsonHintShown.value = true
              setTimeout(() => {
                compressedJsonHintShown.value = false
              }, 1000)
            }
          }
        }
      } catch (error) {
        // 忽略解析错误
      }

      if (autoFormat.value) {
        debounceConvert()
      }
    }
  })

  // 添加快捷键 Ctrl/Cmd + Shift + C 用于复制JSON
  monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyC, () => {
    copyJson()
  })

  // 初始化统计信息
  updateStats()
  validateJson()

  // 确保编辑器正确渲染后显示折叠图标
  setTimeout(() => {
    if (monacoEditor) {
      monacoEditor.layout()
      // 触发一次重新渲染以确保折叠图标显示
      monacoEditor.trigger('source', 'editor.foldAll', {})
      monacoEditor.trigger('source', 'editor.unfoldAll', {})
    }
    if (resultMonacoEditor) {
      resultMonacoEditor.layout()
    }
  }, 100)

  // 移动端额外的布局调整
  if (isMobile.value) {
    setTimeout(() => {
      if (monacoEditor) {
        monacoEditor.layout()
      }
      if (resultMonacoEditor) {
        resultMonacoEditor.layout()
      }
    }, 300)
  }
}

// 更新统计信息
const updateStats = () => {
  if (!monacoEditor) return

  const model = monacoEditor.getModel()
  if (model) {
    lineCount.value = model.getLineCount()
    charCount.value = model.getValueLength()
  }
}

// 验证 JSON
const validateJson = () => {
  try {
    if (jsonContent.value.trim()) {
      JSON.parse(stripJsonComments(jsonContent.value))
      isValidJson.value = true
    } else {
      isValidJson.value = true
    }
  } catch (error) {
    isValidJson.value = false
  }
}

// 防抖转换
let convertTimer: NodeJS.Timeout | null = null
const debounceConvert = () => {
  if (convertTimer) {
    clearTimeout(convertTimer)
  }
  convertTimer = setTimeout(() => {
    handleConvert()
  }, 500)
}

// 格式化 JSON
const formatJson = () => {
  if (!monacoEditor) return

  try {
    const content = monacoEditor.getValue()
    const cleanContent = stripJsonComments(content)
    const parsed = JSON.parse(cleanContent)
    const formatted = JSON.stringify(parsed, null, 2)

    monacoEditor.setValue(formatted)
    ElMessage.success(t('格式化成功'))
  } catch (error) {
    ElMessage.error(t('JSON格式错误，无法格式化'))
  }
}

// 压缩 JSON
const compressJson = () => {
  if (!monacoEditor) return

  try {
    const content = monacoEditor.getValue()
    const cleanContent = stripJsonComments(content)
    const parsed = JSON.parse(cleanContent)
    const compressed = JSON.stringify(parsed)

    monacoEditor.setValue(compressed)
    ElMessage.success(t('压缩成功'))
  } catch (error) {
    ElMessage.error(t('JSON格式错误，无法压缩'))
  }
}



// 复制 JSON
const copyJson = () => {
  if (!monacoEditor) return

  const content = monacoEditor.getValue()
  navigator.clipboard.writeText(content).then(() => {
    ElMessage.success(t('已复制到剪贴板'))
  }).catch(() => {
    ElMessage.error(t('复制失败'))
  })
}

// 清空编辑器
const clearEditor = () => {
  if (!monacoEditor) return

  monacoEditor.setValue('')
  ElMessage.success(t('已清空'))
}

// 加载Demo数据
const loadDemo = () => {
  if (!monacoEditor) return

  const demoJson = {
    "name": "JSON编辑器",
    "version": "1.0.0",
    "description": "一个功能强大的JSON编辑和转换工具",
    "features": [
      "JSON格式化和压缩",
      "多种编程语言代码生成",
      "配置文件格式转换",
      "文件导入导出",
      "URL参数解析"
    ],
    "author": "ElasticView Plugin",
    "settings": {
      "autoFormat": true,
      "theme": "auto",
      "fontSize": 14
    },
    "supportedFormats": {
      "programming": ["C++", "C#", "Java", "Go", "TypeScript", "JavaScript", "Python", "PHP", "Rust", "Swift", "Kotlin", "Flutter"],
      "config": ["YAML", "XML", "TOML", "INI", "Properties", "CSV"],
      "other": ["SQL", "HTML", "Markdown"]
    },
    "statistics": {
      "totalFormats": 20,
      "lastUpdated": "2024-01-15",
      "isActive": true
    }
  }

  const formattedJson = JSON.stringify(demoJson, null, 2)
  monacoEditor.setValue(formattedJson)

  ElMessage.success(t('Demo数据已加载'))
}

// 切换可视化模式
const toggleVisualizer = () => {
  showVisualizer.value = !showVisualizer.value

  if (showVisualizer.value) {
    // 打开可视化抽屉时，将当前JSON数据传递给可视化组件
    const currentJson = monacoEditor?.getValue() || '{}'
    visualizerJsonData.value = currentJson
    ElMessage.success(t('已打开可视化编辑器'))
  }
}

// 折叠所有
const collapseAll = () => {
  console.log('=== 开始折叠操作 ===')
  console.log('monacoEditor存在:', !!monacoEditor)

  if (!monacoEditor) {
    console.error('Monaco编辑器未初始化')
    return
  }

  // 检查编辑器状态
  console.log('编辑器值:', monacoEditor.getValue())
  console.log('编辑器模型:', monacoEditor.getModel())
  console.log('编辑器语言:', monacoEditor.getModel()?.getLanguageId())

  // 检查可用的操作
  const foldAction = monacoEditor.getAction('editor.foldAll')
  console.log('找到foldAll操作:', !!foldAction)
  console.log('foldAll操作详情:', foldAction)

  // 先检查当前内容是否为有效的JSON，如果是压缩格式则先格式化
  try {
    const content = monacoEditor.getValue().trim()
    console.log('当前内容长度:', content.length)
    console.log('当前内容前50字符:', content.substring(0, 50))

    if (content) {
      const cleanContent = stripJsonComments(content)
      const parsed = JSON.parse(cleanContent)

      // 检查是否需要格式化（如果内容没有适当的缩进）
      const currentValue = monacoEditor.getValue()
      const formattedValue = JSON.stringify(parsed, null, 2)

      const needsFormatting = currentValue !== formattedValue && !currentValue.includes('\n  ')
      console.log('是否需要格式化:', needsFormatting)
      console.log('当前值包含换行和缩进:', currentValue.includes('\n  '))

      // 如果当前内容不是格式化的，先格式化
      if (needsFormatting) {
        console.log('正在格式化JSON...')
        monacoEditor.setValue(formattedValue)
        // 等待格式化完成后再折叠
        setTimeout(() => {
          console.log('格式化完成，开始折叠...')
          const action = monacoEditor?.getAction('editor.foldAll')
          console.log('获取到的折叠操作:', action)
          if (action) {
            action.run()
            console.log('折叠操作已执行')
          } else {
            console.error('无法获取折叠操作')
          }
        }, 200)
        return
      }
    }
  } catch (error) {
    // 如果不是有效JSON，直接尝试折叠
    console.warn('JSON格式错误，直接尝试折叠:', error)
  }

  // 直接折叠
  console.log('直接执行折叠操作...')
  const action = monacoEditor.getAction('editor.foldAll')
  console.log('获取到的折叠操作:', action)
  if (action) {
    action.run()
    console.log('折叠操作已执行')
  } else {
    console.error('无法获取折叠操作')
    // 尝试其他方法
    console.log('尝试使用trigger方法...')
    monacoEditor.trigger('source', 'editor.foldAll', {})
  }

  console.log('=== 折叠操作结束 ===')
}

// 展开所有
const expandAll = () => {
  console.log('=== 开始展开操作 ===')
  console.log('monacoEditor存在:', !!monacoEditor)

  if (!monacoEditor) {
    console.error('Monaco编辑器未初始化')
    return
  }

  // 检查编辑器状态
  console.log('编辑器值:', monacoEditor.getValue())
  console.log('编辑器模型:', monacoEditor.getModel())
  console.log('编辑器语言:', monacoEditor.getModel()?.getLanguageId())

  // 检查可用的操作
  const unfoldAction = monacoEditor.getAction('editor.unfoldAll')
  console.log('找到unfoldAll操作:', !!unfoldAction)
  console.log('unfoldAll操作详情:', unfoldAction)

  // 先检查当前内容是否为有效的JSON，如果是压缩格式则先格式化
  try {
    const content = monacoEditor.getValue().trim()
    console.log('当前内容长度:', content.length)
    console.log('当前内容前50字符:', content.substring(0, 50))

    if (content) {
      const cleanContent = stripJsonComments(content)
      const parsed = JSON.parse(cleanContent)

      // 检查是否需要格式化（如果内容没有适当的缩进）
      const currentValue = monacoEditor.getValue()
      const formattedValue = JSON.stringify(parsed, null, 2)

      const needsFormatting = currentValue !== formattedValue && !currentValue.includes('\n  ')
      console.log('是否需要格式化:', needsFormatting)
      console.log('当前值包含换行和缩进:', currentValue.includes('\n  '))

      // 如果当前内容不是格式化的，先格式化
      if (needsFormatting) {
        console.log('正在格式化JSON...')
        monacoEditor.setValue(formattedValue)
        // 等待格式化完成后再展开
        setTimeout(() => {
          console.log('格式化完成，开始展开...')
          const action = monacoEditor?.getAction('editor.unfoldAll')
          console.log('获取到的展开操作:', action)
          if (action) {
            action.run()
            console.log('展开操作已执行')
          } else {
            console.error('无法获取展开操作')
          }
        }, 200)
        return
      }
    }
  } catch (error) {
    // 如果不是有效JSON，直接尝试展开
    console.warn('JSON格式错误，直接尝试展开:', error)
  }

  // 直接展开
  console.log('直接执行展开操作...')
  const action = monacoEditor.getAction('editor.unfoldAll')
  console.log('获取到的展开操作:', action)
  if (action) {
    action.run()
    console.log('展开操作已执行')
  } else {
    console.error('无法获取展开操作')
    // 尝试其他方法
    console.log('尝试使用trigger方法...')
    monacoEditor.trigger('source', 'editor.unfoldAll', {})
  }
}

// 触发文件上传
const triggerFileUpload = () => {
  if (fileInput.value) {
    fileInput.value.click()
  }
}

// 处理文件上传
const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (!file) return

  // 使用公共处理逻辑
  processUploadedFile(file)

  // 清空输入框，允许重复上传同一文件
  target.value = ''
}

// 处理拖拽悬停
const handleDragOver = (event: DragEvent) => {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
  isDragOver.value = true
}

// 处理拖拽离开
const handleDragLeave = (event: DragEvent) => {
  event.preventDefault()
  // 检查是否真的离开了编辑器区域
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = event.clientX
  const y = event.clientY

  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
    isDragOver.value = false
  }
}

// 处理文件拖拽放置
const handleFileDrop = (event: DragEvent) => {
  event.preventDefault()
  isDragOver.value = false

  const files = event.dataTransfer?.files
  if (!files || files.length === 0) return

  const file = files[0]

  // 复用文件上传的处理逻辑
  processUploadedFile(file)
}

// 处理上传的文件（提取公共逻辑）
const processUploadedFile = (file: File) => {
  // 检查文件类型
  const validTypes = ['application/json', 'text/plain', 'text/json']
  const validExtensions = ['.json', '.txt']
  const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))

  if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
    ElMessage.error(t('请选择JSON或TXT文件'))
    return
  }

  // 检查文件大小 (限制为5MB)
  const maxSize = 5 * 1024 * 1024 // 5MB
  if (file.size > maxSize) {
    ElMessage.error(t('文件大小不能超过5MB'))
    return
  }

  // 读取文件内容
  const reader = new FileReader()

  reader.onload = (e) => {
    try {
      const content = e.target?.result as string

      if (!content) {
        ElMessage.error(t('文件内容为空'))
        return
      }

      // 验证JSON格式
      try {
        JSON.parse(stripJsonComments(content))
      } catch (parseError) {
        // 如果不是有效的JSON，询问用户是否仍要导入
        ElMessage.warning(t('文件内容不是有效的JSON格式，但已导入到编辑器'))
      }

      // 将内容设置到编辑器
      if (monacoEditor) {
        monacoEditor.setValue(content)
        ElMessage.success(t('文件导入成功') + `: ${file.name}`)

        // 自动格式化（如果是有效JSON）
        setTimeout(() => {
          if (isValidJson.value && autoFormat.value) {
            formatJson()
          }
        }, 100)
      }

    } catch (error) {
      ElMessage.error(t('文件读取失败') + ': ' + (error as Error).message)
    }
  }

  reader.onerror = () => {
    ElMessage.error(t('文件读取失败'))
  }

  // 开始读取文件
  reader.readAsText(file, 'UTF-8')
}

// 处理导入命令
const handleImportCommand = (command: string) => {
  switch (command) {
    case 'file':
      triggerFileUpload()
      break
    case 'url':
      showUrlParamsDialog()
      break
  }
}

// 显示URL参数对话框
const showUrlParamsDialog = () => {
  urlParamsDialogVisible.value = true
  urlInput.value = ''
  parsedJsonPreview.value = ''
}

// 解析URL参数
const parseUrlParams = () => {
  const input = urlInput.value.trim()
  if (!input) {
    parsedJsonPreview.value = ''
    return
  }

  try {
    let queryString = ''

    // 检查是否是完整的URL
    if (input.includes('://')) {
      try {
        const url = new URL(input)
        queryString = url.search.substring(1) // 移除开头的 '?'
      } catch (urlError) {
        ElMessage.error(t('URL格式错误'))
        parsedJsonPreview.value = ''
        return
      }
    } else {
      // 直接作为查询字符串处理
      queryString = input.startsWith('?') ? input.substring(1) : input
    }

    if (!queryString) {
      parsedJsonPreview.value = ''
      return
    }

    // 解析查询参数
    const params: Record<string, any> = {}
    const pairs = queryString.split('&')

    for (const pair of pairs) {
      if (!pair) continue

      const [key, value = ''] = pair.split('=').map(decodeURIComponent)

      if (!key) continue

      // 处理数组参数（如 tags=tag1,tag2 或 tags[]=tag1&tags[]=tag2）
      if (key.endsWith('[]')) {
        const arrayKey = key.slice(0, -2)
        if (!params[arrayKey]) {
          params[arrayKey] = []
        }
        params[arrayKey].push(convertValue(value))
      } else if (params[key] !== undefined) {
        // 如果键已存在，转换为数组
        if (!Array.isArray(params[key])) {
          params[key] = [params[key]]
        }
        params[key].push(convertValue(value))
      } else {
        params[key] = convertValue(value)
      }
    }

    // 格式化JSON
    parsedJsonPreview.value = JSON.stringify(params, null, 2)

  } catch (error) {
    ElMessage.error(t('参数解析失败') + ': ' + (error as Error).message)
    parsedJsonPreview.value = ''
  }
}

// 转换值类型
const convertValue = (value: string): any => {
  // 空值处理
  if (value === '') return ''

  // 布尔值
  if (value.toLowerCase() === 'true') return true
  if (value.toLowerCase() === 'false') return false

  // 数字
  if (/^\d+$/.test(value)) {
    const num = parseInt(value, 10)
    return num
  }

  if (/^\d*\.\d+$/.test(value)) {
    const num = parseFloat(value)
    return num
  }

  // 逗号分隔的数组
  if (value.includes(',')) {
    return value.split(',').map(item => convertValue(item.trim()))
  }

  // 默认返回字符串
  return value
}

// 清空URL输入
const clearUrlInput = () => {
  urlInput.value = ''
  parsedJsonPreview.value = ''
}

// 应用URL参数到编辑器
const applyUrlParams = () => {
  if (!parsedJsonPreview.value || !monacoEditor) {
    ElMessage.warning(t('没有可应用的内容'))
    return
  }

  try {
    // 验证JSON格式
    JSON.parse(parsedJsonPreview.value)

    // 设置到编辑器
    monacoEditor.setValue(parsedJsonPreview.value)

    // 关闭对话框
    urlParamsDialogVisible.value = false

    ElMessage.success(t('URL参数已转换并应用到编辑器'))

  } catch (error) {
    ElMessage.error(t('JSON格式错误，无法应用'))
  }
}

// 转换处理
const handleConvert = async () => {
  if (!monacoEditor || !resultMonacoEditor) return

  try {
    const content = monacoEditor.getValue()
    if (!content.trim()) {
      resultMonacoEditor.setValue('')
      return
    }

    const cleanContent = stripJsonComments(content)
    const parsed = JSON.parse(content)

    let result = ''
    let language = 'text'

    switch (convertType.value) {
      // 编程语言
      case 'cpp':
        result = jsonToCpp(parsed)
        language = 'cpp'
        break
      case 'csharp':
        result = jsonToCSharp(parsed)
        language = 'csharp'
        break
      case 'java':
        result = jsonToJava(parsed)
        language = 'java'
        break
      case 'golang':
        result = jsonToGolang(parsed)
        language = 'go'
        break
      case 'typescript':
        result = jsonToTypeScript(parsed)
        language = 'typescript'
        break
      case 'javascript':
        result = jsonToJavaScript(parsed)
        language = 'javascript'
        break
      case 'python':
        result = jsonToPython(parsed)
        language = 'python'
        break
      case 'php':
        result = jsonToPhp(parsed)
        language = 'php'
        break
      case 'rust':
        result = jsonToRust(parsed)
        language = 'rust'
        break
      case 'swift':
        result = jsonToSwift(parsed)
        language = 'swift'
        break
      case 'kotlin':
        result = jsonToKotlin(parsed)
        language = 'kotlin'
        break
      case 'flutter':
        result = jsonToFlutter(parsed)
        language = 'dart'
        break
      // 配置格式
      case 'yaml':
        result = jsonToYaml(parsed)
        language = 'yaml'
        break
      case 'xml':
        result = jsonToXml(parsed)
        language = 'xml'
        break
      case 'toml':
        result = jsonToToml(parsed)
        language = 'toml'
        break
      case 'ini':
        result = jsonToIni(parsed)
        language = 'ini'
        break
      case 'properties':
        result = jsonToProperties(parsed)
        language = 'properties'
        break
      case 'csv':
        result = jsonToCsv(parsed)
        language = 'csv'
        break
      // 其他格式
      case 'sql':
        result = jsonToSql(parsed)
        language = 'sql'
        break
      case 'html':
        result = jsonToHtml(parsed)
        language = 'html'
        break
      case 'markdown':
        result = jsonToMarkdown(parsed)
        language = 'markdown'
        break
      case 'urlparams':
        result = jsonToUrlParams(parsed)
        language = 'text'
        break
    }

    // 更新结果编辑器语言和内容
    monaco.editor.setModelLanguage(resultMonacoEditor.getModel()!, language)
    resultMonacoEditor.setValue(result)

  } catch (error) {
    ElMessage.error(t('转换失败') + ': ' + (error as Error).message)
  }
}

// JSON 转 XML
const jsonToXml = (obj: any, rootName = 'root'): string => {
  const convert = (obj: any, name: string): string => {
    if (obj === null) return `<${name} />`
    if (typeof obj === 'object') {
      if (Array.isArray(obj)) {
        return obj.map(item => convert(item, name)).join('')
      } else {
        const entries = Object.entries(obj)
        if (entries.length === 0) return `<${name} />`
        const content = entries.map(([key, value]) => convert(value, key)).join('')
        return `<${name}>${content}</${name}>`
      }
    } else {
      return `<${name}>${String(obj)}</${name}>`
    }
  }

  const xml = convert(obj, rootName)
  return formatXml(xml)
}

// 格式化 XML
const formatXml = (xml: string): string => {
  const PADDING = '  '
  const reg = /(>)(<)(\/*)/g
  let pad = 0

  xml = xml.replace(reg, '$1\r\n$2$3')

  return xml.split('\r\n').map((node) => {
    let indent = 0
    if (node.match(/.+<\/\w[^>]*>$/)) {
      indent = 0
    } else if (node.match(/^<\/\w/) && pad > 0) {
      pad -= 1
    } else if (node.match(/^<\w[^>]*[^\/]>.*$/)) {
      indent = 1
    } else {
      indent = 0
    }

    pad += indent

    return PADDING.repeat(pad - indent) + node
  }).join('\r\n')
}

// JSON 转 Golang
const jsonToGolang = (obj: any): string => {
  const structs: string[] = []
  const usedNames = new Set<string>()

  // 生成唯一的结构体名称
  const generateUniqueName = (baseName: string): string => {
    let name = baseName.charAt(0).toUpperCase() + baseName.slice(1)
    // 移除非字母数字字符，但保留下划线
    name = name.replace(/[^a-zA-Z0-9_]/g, '')
    // 处理下划线命名转换为驼峰命名
    name = name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())

    if (!name || /^[0-9]/.test(name)) {
      name = 'Struct' + name
    }

    let uniqueName = name
    let counter = 1
    while (usedNames.has(uniqueName)) {
      uniqueName = `${name}${counter}`
      counter++
    }
    usedNames.add(uniqueName)
    return uniqueName
  }

  // 规范化字段名
  const normalizeFieldName = (key: string): string => {
    let fieldName = key.charAt(0).toUpperCase() + key.slice(1)
    // 转换下划线命名为驼峰命名
    fieldName = fieldName.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    // 移除非字母数字字符
    fieldName = fieldName.replace(/[^a-zA-Z0-9]/g, '')

    if (!fieldName || /^[0-9]/.test(fieldName)) {
      fieldName = 'Field' + fieldName
    }

    return fieldName
  }

  // 递归生成结构体
  const generateStruct = (data: any, name: string): string => {
    if (typeof data !== 'object' || data === null) {
      return getGoType(data)
    }

    if (Array.isArray(data)) {
      if (data.length === 0) return '[]interface{}'
      const itemType = generateStruct(data[0], name + 'Item')
      return `[]${itemType}`
    }

    const structName = generateUniqueName(name)
    const fields: string[] = []

    Object.entries(data).forEach(([key, value]) => {
      const fieldName = normalizeFieldName(key)
      let fieldType: string

      if (typeof value === 'object' && value !== null) {
        if (Array.isArray(value)) {
          if (value.length === 0) {
            fieldType = '[]interface{}'
          } else {
            const itemType = generateStruct(value[0], key + 'Item')
            fieldType = `[]${itemType}`
          }
        } else {
          // 嵌套对象，递归生成结构体
          fieldType = generateStruct(value, key)
        }
      } else {
        fieldType = getGoType(value)
      }

      fields.push(`    ${fieldName} ${fieldType} \`json:"${key}"\``)
    })

    const structDef = `type ${structName} struct {\n${fields.join('\n')}\n}`
    structs.push(structDef)

    return structName
  }

  const getGoType = (value: any): string => {
    if (value === null) return 'interface{}'
    if (typeof value === 'string') return 'string'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'int' : 'float64'
    }
    if (typeof value === 'boolean') return 'bool'
    if (Array.isArray(value)) {
      if (value.length === 0) return '[]interface{}'
      const itemType = generateStruct(value[0], 'Item')
      return `[]${itemType}`
    }
    if (typeof value === 'object') {
      return generateStruct(value, 'Nested')
    }
    return 'interface{}'
  }

  // 开始生成结构体
  generateStruct(obj, 'Root')

  // 反转数组，让依赖的结构体在前面，主结构体在最后
  structs.reverse()

  return structs.join('\n\n')
}

// JSON 转 TypeScript
const jsonToTypeScript = (obj: any): string => {
  const generateInterface = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `type ${name} = ${getTsType(obj)};`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `type ${name} = any[];`
      return `type ${name} = ${getTsType(obj[0])}[];`
    }

    const fields = Object.entries(obj).map(([key, value]) => {
      const fieldType = getTsType(value)
      return `  ${key}: ${fieldType};`
    }).join('\n')

    return `interface ${name} {\n${fields}\n}`
  }

  const getTsType = (value: any): string => {
    if (value === null) return 'null'
    if (typeof value === 'string') return 'string'
    if (typeof value === 'number') return 'number'
    if (typeof value === 'boolean') return 'boolean'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'any[]'
      return `${getTsType(value[0])}[]`
    }
    if (typeof value === 'object') return 'object'
    return 'any'
  }

  return generateInterface(obj)
}

// JSON 转 C++
const jsonToCpp = (obj: any): string => {
  const generateStruct = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getCppType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: std::vector<std::any>`
      return `// Array type: std::vector<${getCppType(obj[0])}>`
    }

    const fields = Object.entries(obj).map(([key, value]) => {
      const fieldType = getCppType(value)
      return `    ${fieldType} ${key};`
    }).join('\n')

    return `#include <string>
#include <vector>
#include <any>

struct ${name} {
${fields}
};`
  }

  const getCppType = (value: any): string => {
    if (value === null) return 'std::any'
    if (typeof value === 'string') return 'std::string'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'int' : 'double'
    }
    if (typeof value === 'boolean') return 'bool'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'std::vector<std::any>'
      return `std::vector<${getCppType(value[0])}>`
    }
    if (typeof value === 'object') return 'std::any'
    return 'std::any'
  }

  return generateStruct(obj)
}

// JSON 转 C#
const jsonToCSharp = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getCSharpType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: List<object>`
      return `// Array type: List<${getCSharpType(obj[0])}>`
    }

    const properties = Object.entries(obj).map(([key, value]) => {
      const propType = getCSharpType(value)
      const propName = key.charAt(0).toUpperCase() + key.slice(1)
      return `    public ${propType} ${propName} { get; set; }`
    }).join('\n')

    return `using System;
using System.Collections.Generic;
using Newtonsoft.Json;

public class ${name}
{
${properties}
}`
  }

  const getCSharpType = (value: any): string => {
    if (value === null) return 'object'
    if (typeof value === 'string') return 'string'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'int' : 'double'
    }
    if (typeof value === 'boolean') return 'bool'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'List<object>'
      return `List<${getCSharpType(value[0])}>`
    }
    if (typeof value === 'object') return 'object'
    return 'object'
  }

  return generateClass(obj)
}

// JSON 转 JavaScript
const jsonToJavaScript = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${typeof obj}`
    }

    if (Array.isArray(obj)) {
      return `// Array type: ${obj.length > 0 ? typeof obj[0] : 'any'}[]`
    }

    const properties = Object.entries(obj).map(([key, value]) => {
      return `    this.${key} = ${JSON.stringify(value)};`
    }).join('\n')

    const methods = Object.entries(obj).map(([key, value]) => {
      const methodName = key.charAt(0).toUpperCase() + key.slice(1)
      return `  get${methodName}() {
    return this.${key};
  }

  set${methodName}(value) {
    this.${key} = value;
  }`
    }).join('\n\n')

    return `class ${name} {
  constructor() {
${properties}
  }

${methods}
}`
  }

  return generateClass(obj)
}

// JSON 转 Python
const jsonToPython = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `# Simple type: ${typeof obj}`
    }

    if (Array.isArray(obj)) {
      return `# Array type: List[${obj.length > 0 ? getPythonType(obj[0]) : 'Any'}]`
    }

    const fields = Object.entries(obj).map(([key, value]) => {
      return `        self.${key} = ${JSON.stringify(value)}`
    }).join('\n')

    const properties = Object.entries(obj).map(([key, value]) => {
      return `    @property
    def ${key}(self):
        return self._${key}

    @${key}.setter
    def ${key}(self, value):
        self._${key} = value`
    }).join('\n\n')

    return `from typing import Any, List, Dict
from dataclasses import dataclass

@dataclass
class ${name}:
    def __init__(self):
${fields}
`
  }

  const getPythonType = (value: any): string => {
    if (value === null) return 'None'
    if (typeof value === 'string') return 'str'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'int' : 'float'
    }
    if (typeof value === 'boolean') return 'bool'
    if (Array.isArray(value)) return 'List'
    if (typeof value === 'object') return 'Dict'
    return 'Any'
  }

  return generateClass(obj)
}

// JSON 转 PHP
const jsonToPhp = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `<?php
// Simple type: ${typeof obj}`
    }

    if (Array.isArray(obj)) {
      return `<?php
// Array type`
    }

    const properties = Object.entries(obj).map(([key, value]) => {
      return `    private $${key};`
    }).join('\n')

    const getters = Object.entries(obj).map(([key, value]) => {
      const methodName = key.charAt(0).toUpperCase() + key.slice(1)
      return `    public function get${methodName}() {
        return $this->${key};
    }`
    }).join('\n\n')

    const setters = Object.entries(obj).map(([key, value]) => {
      const methodName = key.charAt(0).toUpperCase() + key.slice(1)
      return `    public function set${methodName}($${key}) {
        $this->${key} = $${key};
    }`
    }).join('\n\n')

    return `<?php

class ${name} {
${properties}

    public function __construct() {
${Object.entries(obj).map(([key, value]) => `        $this->${key} = ${JSON.stringify(value)};`).join('\n')}
    }

${getters}

${setters}
}
?>`
  }

  return generateClass(obj)
}

// JSON 转 Rust
const jsonToRust = (obj: any): string => {
  const generateStruct = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getRustType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: Vec<serde_json::Value>`
      return `// Array type: Vec<${getRustType(obj[0])}>`
    }

    const fields = Object.entries(obj).map(([key, value]) => {
      const fieldType = getRustType(value)
      return `    pub ${key}: ${fieldType},`
    }).join('\n')

    return `use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct ${name} {
${fields}
}`
  }

  const getRustType = (value: any): string => {
    if (value === null) return 'Option<serde_json::Value>'
    if (typeof value === 'string') return 'String'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'i32' : 'f64'
    }
    if (typeof value === 'boolean') return 'bool'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'Vec<serde_json::Value>'
      return `Vec<${getRustType(value[0])}>`
    }
    if (typeof value === 'object') return 'serde_json::Value'
    return 'serde_json::Value'
  }

  return generateStruct(obj)
}

// JSON 转 Swift
const jsonToSwift = (obj: any): string => {
  const generateStruct = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getSwiftType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: [Any]`
      return `// Array type: [${getSwiftType(obj[0])}]`
    }

    const properties = Object.entries(obj).map(([key, value]) => {
      const propType = getSwiftType(value)
      return `    let ${key}: ${propType}`
    }).join('\n')

    return `import Foundation

struct ${name}: Codable {
${properties}
}`
  }

  const getSwiftType = (value: any): string => {
    if (value === null) return 'Any?'
    if (typeof value === 'string') return 'String'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'Int' : 'Double'
    }
    if (typeof value === 'boolean') return 'Bool'
    if (Array.isArray(value)) {
      if (value.length === 0) return '[Any]'
      return `[${getSwiftType(value[0])}]`
    }
    if (typeof value === 'object') return '[String: Any]'
    return 'Any'
  }

  return generateStruct(obj)
}

// JSON 转 Kotlin
const jsonToKotlin = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getKotlinType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: List<Any>`
      return `// Array type: List<${getKotlinType(obj[0])}>`
    }

    const properties = Object.entries(obj).map(([key, value]) => {
      const propType = getKotlinType(value)
      return `    val ${key}: ${propType}`
    }).join(',\n')

    return `import kotlinx.serialization.Serializable

@Serializable
data class ${name}(
${properties}
)`
  }

  const getKotlinType = (value: any): string => {
    if (value === null) return 'Any?'
    if (typeof value === 'string') return 'String'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'Int' : 'Double'
    }
    if (typeof value === 'boolean') return 'Boolean'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'List<Any>'
      return `List<${getKotlinType(value[0])}>`
    }
    if (typeof value === 'object') return 'Map<String, Any>'
    return 'Any'
  }

  return generateClass(obj)
}

// JSON 转 Java
const jsonToJava = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getJavaType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: List<Object>`
      return `// Array type: List<${getJavaType(obj[0])}>`
    }

    const fields = Object.entries(obj).map(([key, value]) => {
      const fieldType = getJavaType(value)
      return `    private ${fieldType} ${key};`
    }).join('\n')

    const getters = Object.entries(obj).map(([key, value]) => {
      const fieldType = getJavaType(value)
      const methodName = key.charAt(0).toUpperCase() + key.slice(1)
      return `    public ${fieldType} get${methodName}() {\n        return ${key};\n    }`
    }).join('\n\n')

    const setters = Object.entries(obj).map(([key, value]) => {
      const fieldType = getJavaType(value)
      const methodName = key.charAt(0).toUpperCase() + key.slice(1)
      return `    public void set${methodName}(${fieldType} ${key}) {\n        this.${key} = ${key};\n    }`
    }).join('\n\n')

    return `import java.util.*;
import com.fasterxml.jackson.annotation.*;

public class ${name} {
${fields}

${getters}

${setters}
}`
  }

  const getJavaType = (value: any): string => {
    if (value === null) return 'Object'
    if (typeof value === 'string') return 'String'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'Integer' : 'Double'
    }
    if (typeof value === 'boolean') return 'Boolean'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'List<Object>'
      return `List<${getJavaType(value[0])}>`
    }
    if (typeof value === 'object') return 'Object'
    return 'Object'
  }

  return generateClass(obj)
}

// JSON 转 Flutter/Dart
const jsonToFlutter = (obj: any): string => {
  const generateClass = (obj: any, name = 'Root'): string => {
    if (typeof obj !== 'object' || obj === null) {
      return `// Simple type: ${getFlutterType(obj)}`
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) return `// Array type: List<dynamic>`
      return `// Array type: List<${getFlutterType(obj[0])}>`
    }

    const fields = Object.entries(obj).map(([key, value]) => {
      const fieldType = getFlutterType(value)
      return `  final ${fieldType} ${key};`
    }).join('\n')

    const constructor = Object.entries(obj).map(([key, value]) => {
      return `    required this.${key},`
    }).join('\n')

    const fromJson = Object.entries(obj).map(([key, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        return `      ${key}: ${getFlutterType(value)}.fromJson(json['${key}']),`
      } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object') {
        const itemType = getFlutterType(value[0])
        return `      ${key}: (json['${key}'] as List).map((item) => ${itemType}.fromJson(item)).toList(),`
      } else {
        return `      ${key}: json['${key}'],`
      }
    }).join('\n')

    const toJson = Object.entries(obj).map(([key, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        return `      '${key}': ${key}.toJson(),`
      } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object') {
        return `      '${key}': ${key}.map((item) => item.toJson()).toList(),`
      } else {
        return `      '${key}': ${key},`
      }
    }).join('\n')

    return `import 'dart:convert';

class ${name} {
${fields}

  ${name}({
${constructor}
  });

  factory ${name}.fromJson(Map<String, dynamic> json) {
    return ${name}(
${fromJson}
    );
  }

  Map<String, dynamic> toJson() {
    return {
${toJson}
    };
  }

  factory ${name}.fromRawJson(String str) => ${name}.fromJson(json.decode(str));

  String toRawJson() => json.encode(toJson());
}`
  }

  const getFlutterType = (value: any): string => {
    if (value === null) return 'dynamic'
    if (typeof value === 'string') return 'String'
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'int' : 'double'
    }
    if (typeof value === 'boolean') return 'bool'
    if (Array.isArray(value)) {
      if (value.length === 0) return 'List<dynamic>'
      return `List<${getFlutterType(value[0])}>`
    }
    if (typeof value === 'object') return 'Map<String, dynamic>'
    return 'dynamic'
  }

  return generateClass(obj)
}

// JSON 转 YAML
const jsonToYaml = (obj: any, indent = 0): string => {
  const spaces = '  '.repeat(indent)

  if (obj === null) return 'null'
  if (typeof obj === 'string') return `"${obj}"`
  if (typeof obj === 'number' || typeof obj === 'boolean') return obj.toString()

  if (Array.isArray(obj)) {
    if (obj.length === 0) return '[]'
    return obj.map(item => `${spaces}- ${jsonToYaml(item, indent + 1).replace(/^\s+/, '')}`).join('\n')
  }

  if (typeof obj === 'object') {
    const entries = Object.entries(obj)
    if (entries.length === 0) return '{}'

    return entries.map(([key, value]) => {
      const yamlValue = jsonToYaml(value, indent + 1)
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        return `${spaces}${key}:\n${yamlValue}`
      } else if (Array.isArray(value) && value.length > 0) {
        return `${spaces}${key}:\n${yamlValue}`
      } else {
        return `${spaces}${key}: ${yamlValue.replace(/^\s+/, '')}`
      }
    }).join('\n')
  }

  return obj.toString()
}

// JSON 转 TOML
const jsonToToml = (obj: any): string => {
  const convertValue = (value: any): string => {
    if (value === null) return '""'
    if (typeof value === 'string') return `"${value}"`
    if (typeof value === 'number' || typeof value === 'boolean') return value.toString()
    if (Array.isArray(value)) {
      return `[${value.map(convertValue).join(', ')}]`
    }
    return `"${JSON.stringify(value)}"`
  }

  const convertObject = (obj: any, prefix = ''): string => {
    const lines: string[] = []

    // 简单键值对
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        lines.push(`${key} = ${convertValue(value)}`)
      }
    })

    // 嵌套对象作为表
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const section = prefix ? `${prefix}.${key}` : key
        lines.push(`\n[${section}]`)
        lines.push(convertObject(value, section))
      }
    })

    return lines.join('\n')
  }

  return convertObject(obj)
}

// JSON 转 INI
const jsonToIni = (obj: any): string => {
  const lines: string[] = []

  const convertSection = (obj: any, sectionName = '') => {
    if (sectionName) {
      lines.push(`[${sectionName}]`)
    }

    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        convertSection(value, key)
      } else {
        const iniValue = Array.isArray(value) ? value.join(',') : value
        lines.push(`${key}=${iniValue}`)
      }
    })

    if (sectionName) {
      lines.push('')
    }
  }

  convertSection(obj)
  return lines.join('\n')
}

// JSON 转 Properties
const jsonToProperties = (obj: any, prefix = ''): string => {
  const lines: string[] = []

  const flatten = (obj: any, currentPrefix: string) => {
    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = currentPrefix ? `${currentPrefix}.${key}` : key

      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        flatten(value, fullKey)
      } else {
        const propValue = Array.isArray(value) ? value.join(',') : value
        lines.push(`${fullKey}=${propValue}`)
      }
    })
  }

  flatten(obj, prefix)
  return lines.join('\n')
}

// JSON 转 CSV
const jsonToCsv = (obj: any): string => {
  if (!Array.isArray(obj)) {
    // 如果不是数组，转换为单行
    const headers = Object.keys(obj)
    const values = Object.values(obj).map(v =>
      typeof v === 'object' ? JSON.stringify(v) : v
    )
    return headers.join(',') + '\n' + values.join(',')
  }

  if (obj.length === 0) return ''

  // 获取所有可能的键
  const allKeys = new Set<string>()
  obj.forEach(item => {
    if (typeof item === 'object' && item !== null) {
      Object.keys(item).forEach(key => allKeys.add(key))
    }
  })

  const headers = Array.from(allKeys)
  const csvLines = [headers.join(',')]

  obj.forEach(item => {
    const row = headers.map(header => {
      const value = item[header]
      if (value === undefined || value === null) return ''
      if (typeof value === 'object') return `"${JSON.stringify(value)}"`
      if (typeof value === 'string' && value.includes(',')) return `"${value}"`
      return value
    })
    csvLines.push(row.join(','))
  })

  return csvLines.join('\n')
}

// JSON 转 SQL
const jsonToSql = (obj: any): string => {
  if (!Array.isArray(obj)) {
    // 单个对象转为INSERT语句
    const keys = Object.keys(obj)
    const values = Object.values(obj).map(v =>
      typeof v === 'string' ? `'${v}'` :
      typeof v === 'object' ? `'${JSON.stringify(v)}'` : v
    )

    return `-- Create Table
CREATE TABLE data (
${keys.map(key => `    ${key} VARCHAR(255)`).join(',\n')}
);

-- Insert Data
INSERT INTO data (${keys.join(', ')}) VALUES (${values.join(', ')});`
  }

  if (obj.length === 0) return '-- Empty array'

  // 数组转为批量INSERT
  const allKeys = new Set<string>()
  obj.forEach(item => {
    if (typeof item === 'object' && item !== null) {
      Object.keys(item).forEach(key => allKeys.add(key))
    }
  })

  const keys = Array.from(allKeys)
  const createTable = `-- Create Table
CREATE TABLE data (
${keys.map(key => `    ${key} VARCHAR(255)`).join(',\n')}
);`

  const insertStatements = obj.map(item => {
    const values = keys.map(key => {
      const value = item[key]
      if (value === undefined || value === null) return 'NULL'
      if (typeof value === 'string') return `'${value}'`
      if (typeof value === 'object') return `'${JSON.stringify(value)}'`
      return value
    })
    return `INSERT INTO data (${keys.join(', ')}) VALUES (${values.join(', ')});`
  })

  return createTable + '\n\n-- Insert Data\n' + insertStatements.join('\n')
}

// JSON 转 HTML Table
const jsonToHtml = (obj: any): string => {
  if (!Array.isArray(obj)) {
    // 单个对象转为简单表格
    const rows = Object.entries(obj).map(([key, value]) => {
      const displayValue = typeof value === 'object' ? JSON.stringify(value, null, 2) : value
      return `    <tr>
        <td><strong>${key}</strong></td>
        <td>${displayValue}</td>
    </tr>`
    }).join('\n')

    return `<!DOCTYPE html>
<html>
<head>
    <title>JSON Data</title>
    <style>
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
    </style>
</head>
<body>
    <table>
        <thead>
            <tr>
                <th>Key</th>
                <th>Value</th>
            </tr>
        </thead>
        <tbody>
${rows}
        </tbody>
    </table>
</body>
</html>`
  }

  if (obj.length === 0) return '<p>Empty array</p>'

  // 数组转为表格
  const allKeys = new Set<string>()
  obj.forEach(item => {
    if (typeof item === 'object' && item !== null) {
      Object.keys(item).forEach(key => allKeys.add(key))
    }
  })

  const keys = Array.from(allKeys)
  const headerRow = `        <tr>
${keys.map(key => `            <th>${key}</th>`).join('\n')}
        </tr>`

  const dataRows = obj.map(item => {
    const cells = keys.map(key => {
      const value = item[key]
      const displayValue = value === undefined || value === null ? '' :
                          typeof value === 'object' ? JSON.stringify(value) : value
      return `            <td>${displayValue}</td>`
    }).join('\n')
    return `        <tr>
${cells}
        </tr>`
  }).join('\n')

  return `<!DOCTYPE html>
<html>
<head>
    <title>JSON Data</title>
    <style>
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
    </style>
</head>
<body>
    <table>
        <thead>
${headerRow}
        </thead>
        <tbody>
${dataRows}
        </tbody>
    </table>
</body>
</html>`
}

// JSON 转 Markdown Table
const jsonToMarkdown = (obj: any): string => {
  if (!Array.isArray(obj)) {
    // 单个对象转为简单表格
    const rows = Object.entries(obj).map(([key, value]) => {
      const displayValue = typeof value === 'object' ? `\`${JSON.stringify(value)}\`` : value
      return `| **${key}** | ${displayValue} |`
    }).join('\n')

    return `# JSON Data

| Key | Value |
|-----|-------|
${rows}`
  }

  if (obj.length === 0) return '# Empty Array\n\nNo data to display.'

  // 数组转为表格
  const allKeys = new Set<string>()
  obj.forEach(item => {
    if (typeof item === 'object' && item !== null) {
      Object.keys(item).forEach(key => allKeys.add(key))
    }
  })

  const keys = Array.from(allKeys)
  const headerRow = `| ${keys.join(' | ')} |`
  const separatorRow = `| ${keys.map(() => '---').join(' | ')} |`

  const dataRows = obj.map(item => {
    const cells = keys.map(key => {
      const value = item[key]
      if (value === undefined || value === null) return ''
      if (typeof value === 'object') return `\`${JSON.stringify(value)}\``
      return value.toString().replace(/\|/g, '\\|') // 转义管道符
    })
    return `| ${cells.join(' | ')} |`
  }).join('\n')

  return `# JSON Data Table

${headerRow}
${separatorRow}
${dataRows}`
}

// JSON 转 URL 参数
const jsonToUrlParams = (obj: any): string => {
  const params: string[] = []

  const flatten = (data: any, prefix = ''): void => {
    if (data === null || data === undefined) {
      if (prefix) params.push(`${prefix}=`)
      return
    }

    if (typeof data === 'object') {
      if (Array.isArray(data)) {
        // 处理数组：支持两种格式
        // 格式1: key[]=value1&key[]=value2
        // 格式2: key=value1,value2
        if (data.length === 0) {
          if (prefix) params.push(`${prefix}=`)
        } else {
          // 使用格式1（更标准）
          data.forEach(item => {
            const arrayKey = prefix ? `${prefix}[]` : '[]'
            if (typeof item === 'object' && item !== null) {
              flatten(item, arrayKey)
            } else {
              params.push(`${arrayKey}=${encodeURIComponent(String(item))}`)
            }
          })
        }
      } else {
        // 处理对象
        const entries = Object.entries(data)
        if (entries.length === 0) {
          if (prefix) params.push(`${prefix}=`)
        } else {
          entries.forEach(([key, value]) => {
            const newKey = prefix ? `${prefix}[${key}]` : key
            flatten(value, newKey)
          })
        }
      }
    } else {
      // 处理基本类型
      const value = String(data)
      if (prefix) {
        params.push(`${prefix}=${encodeURIComponent(value)}`)
      } else {
        params.push(`value=${encodeURIComponent(value)}`)
      }
    }
  }

  flatten(obj)

  if (params.length === 0) {
    return ''
  }

  return params.join('&')
}

// 下载文件功能
const downloadResult = () => {
  if (!resultMonacoEditor) return

  const content = resultMonacoEditor.getValue()
  if (!content.trim()) {
    ElMessage.warning(t('没有可下载的内容'))
    return
  }

  const fileExtensions: Record<string, string> = {
    cpp: 'cpp',
    csharp: 'cs',
    java: 'java',
    golang: 'go',
    typescript: 'ts',
    javascript: 'js',
    python: 'py',
    php: 'php',
    rust: 'rs',
    swift: 'swift',
    kotlin: 'kt',
    flutter: 'dart',
    yaml: 'yml',
    xml: 'xml',
    toml: 'toml',
    ini: 'ini',
    properties: 'properties',
    csv: 'csv',
    sql: 'sql',
    html: 'html',
    markdown: 'md',
    urlparams: 'txt'
  }

  const extension = fileExtensions[convertType.value] || 'txt'
  const filename = `converted_data.${extension}`

  // 创建下载链接
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // 清理URL对象
  URL.revokeObjectURL(url)

  ElMessage.success(t('文件下载成功') + `: ${filename}`)
}

// 复制结果
const copyResult = () => {
  if (!resultMonacoEditor) return

  const content = resultMonacoEditor.getValue()
  navigator.clipboard.writeText(content).then(() => {
    ElMessage.success(t('转换结果已复制'))
  }).catch(() => {
    ElMessage.error(t('复制失败'))
  })
}

// 组件挂载
onMounted(() => {
  initEditor()

  // 监听 ElasticView 系统设置变更
  const eventBus = sdk.getEventBus()
  const BusEnum = sdk.getBusEnum()

  eventBus.on(BusEnum.changeEvSettings, (newSettings: any) => {
    // 当系统设置变更时，重新获取主题状态
    setTimeout(() => {
      const theme = isDark.value ? 'vs-dark' : 'vs'
      if (monacoEditor) {
        monaco.editor.setTheme(theme)
      }
      if (resultMonacoEditor) {
        monaco.editor.setTheme(theme)
      }
    }, 100)
  })

  // 监听窗口大小变化（特别是移动端旋转）
  const handleResize = () => {
    setTimeout(() => {
      if (monacoEditor) {
        monacoEditor.layout()
      }
      if (resultMonacoEditor) {
        resultMonacoEditor.layout()
      }
    }, 100)
  }

  window.addEventListener('resize', handleResize)
  window.addEventListener('orientationchange', handleResize)

  // 清理事件监听器
  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('orientationchange', handleResize)
  })
})

// 组件卸载前清理
onBeforeUnmount(() => {
  if (monacoEditor) {
    monacoEditor.dispose()
  }
  if (resultMonacoEditor) {
    resultMonacoEditor.dispose()
  }
  if (convertTimer) {
    clearTimeout(convertTimer)
  }
})

// 监听转换类型变化
watch(convertType, () => {
  handleConvert()
})

// 监听主题变化
watch(isDark, (newTheme) => {
  const theme = newTheme ? 'vs-dark' : 'vs'
  if (monacoEditor) {
    monaco.editor.setTheme(theme)
  }
  if (resultMonacoEditor) {
    monaco.editor.setTheme(theme)
  }
})

// 处理抽屉关闭
const handleDrawerClose = (done: () => void) => {
  // 关闭抽屉时，将可视化组件的数据同步回编辑器
  if (visualizerJsonData.value && monacoEditor) {
    monacoEditor.setValue(visualizerJsonData.value)
  }
  ElMessage.success(t('已同步可视化数据到编辑器'))
  done()
}

// 监听可视化数据变化，同步回编辑器
watch(visualizerJsonData, (newValue, oldValue) => {
  console.log('主编辑器检测到可视化数据变化:', {
    newValue: newValue.substring(0, 100) + '...',
    oldValue: oldValue.substring(0, 100) + '...',
    showVisualizer: showVisualizer.value,
    hasMonacoEditor: !!monacoEditor
  })

  // 检查所有必要条件
  if (!showVisualizer.value || !monacoEditor || newValue === oldValue) {
    console.log('跳过同步:', {
      showVisualizer: showVisualizer.value,
      hasMonacoEditor: !!monacoEditor,
      dataChanged: newValue !== oldValue
    })
    return
  }

  // 只有当可视化抽屉打开且数据真正发生变化时才同步
  const currentEditorValue = monacoEditor.getValue()
  console.log('编辑器当前值:', currentEditorValue.substring(0, 100) + '...')

  if (newValue !== currentEditorValue) {
    console.log('开始同步可视化数据到编辑器')
    monacoEditor.setValue(newValue)
    // 更新统计信息
    updateStats()
    validateJson()
    console.log('可视化数据同步完成')
  } else {
    console.log('数据相同，跳过同步')
  }
}, { deep: true })

// 监听可视化抽屉状态
watch(showVisualizer, (isOpen) => {
  if (isOpen && monacoEditor) {
    // 打开抽屉时，同步编辑器数据到可视化组件
    const currentJson = monacoEditor.getValue() || '{}'
    visualizerJsonData.value = currentJson
    console.log('打开可视化抽屉，同步编辑器数据:', currentJson.substring(0, 100) + '...')
  }
})

// 处理可视化组件数据变化
const handleVisualizerValueChange = (newValue: string) => {
  console.log('=== 主编辑器接收到可视化数据变化 ===')
  console.log('接收到的数据:', newValue.substring(0, 100) + '...')
  console.log('Monaco编辑器存在:', !!monacoEditor)
  console.log('可视化抽屉状态:', showVisualizer.value)

  if (monacoEditor) {
    const currentEditorValue = monacoEditor.getValue()
    console.log('编辑器当前值:', currentEditorValue.substring(0, 100) + '...')
    console.log('数据是否不同:', newValue !== currentEditorValue)

    // 将可视化组件的数据同步回编辑器
    monacoEditor.setValue(newValue)
    // 更新统计信息
    updateStats()
    validateJson()
    console.log('可视化数据已同步到编辑器')
  } else {
    console.error('Monaco编辑器未初始化，无法同步数据')
  }
  console.log('=== 处理完成 ===')
}
</script>

<style scoped lang="scss">
.json-editor-container {
  height: 80vh; // 从100vh改为80vh，减少整体高度
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;
  overflow: hidden; // 防止外部滚动条

  // 深色主题
  &.dark-theme {
    background: #1e1e1e;
    color: #fff;

    .header {
      background: #1e1e1e;
      border-bottom: 1px solid #333;

      h2 {
        color: #fff;
      }
    }

    .panel-header {
      background: #2d2d30;
      border-bottom: 1px solid #333;
      color: #fff;
    }

    .status-bar {
      background: #007acc;
      color: #fff;
    }

    .convert-actions {
      background: #2d2d30;
      border-top: 1px solid #333;
    }

    .drag-overlay {
      background: rgba(0, 122, 204, 0.15) !important;
      border-color: #007acc !important;

      .drag-message {
        color: #007acc !important;
      }
    }
  }

  // 浅色主题
  &.light-theme {
    background: #ffffff;
    color: #333;

    .header {
      background: #ffffff;
      border-bottom: 1px solid #e6e6e6;

      h2 {
        color: #333;
      }
    }

    .panel-header {
      background: #f5f5f5;
      border-bottom: 1px solid #e6e6e6;
      color: #333;
    }

    .status-bar {
      background: #409eff;
      color: #fff;
    }

    .convert-actions {
      background: #f5f5f5;
      border-top: 1px solid #e6e6e6;
    }
  }

  // 移动端适配
  &.mobile-layout {
    .header {
      padding: 12px;
      flex-direction: column;
      gap: 12px;

      h2 {
        font-size: 18px;
        text-align: center;
      }

      .toolbar {
        justify-content: center;
        gap: 4px;
      }
    }

    .content {
      flex-direction: column;
      height: calc(80vh - 120px); // 相应调整移动端高度
      max-height: calc(80vh - 120px);
      overflow: hidden; // 防止移动端内容区域滚动条
    }

    .editor-panel {
      border-right: none;
      height: 55%; // 从60%减少到55%
      min-height: 0; // 移除固定最小高度
      max-height: 55%; // 从60%减少到55%
      overflow: hidden; // 防止编辑器面板滚动条
    }

    .convert-panel {
      width: 100% !important;
      height: 45%; // 从40%增加到45%
      min-height: 0; // 移除固定最小高度
      max-height: 45%; // 从40%增加到45%
      border-right: none !important;
      border-top: 1px solid;
      display: flex;
      flex-direction: column;
      overflow: hidden; // 防止转换面板滚动条

      .convert-result {
        flex: 1;
        min-height: 0; // 移除固定最小高度
        overflow: hidden; // 防止结果区域滚动条
      }
    }

    .panel-header {
      padding: 8px 12px;
      font-size: 14px;
      flex-shrink: 0;
      height: 50px; // 移动端固定头部高度
    }

    .status-bar {
      padding: 6px 12px;
      font-size: 11px;
      gap: 10px;
      flex-shrink: 0;
      height: 35px; // 移动端固定状态栏高度
    }

    .convert-actions {
      padding: 8px 12px;
      flex-shrink: 0;
      height: 50px; // 移动端固定操作区域高度
    }

    .editor-wrapper {
      flex: 1;
      min-height: 0; // 移除固定最小高度
      overflow: hidden; // 防止编辑器包装器滚动条
    }
  }
}

.header {
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    margin: 0;
    font-size: 20px;
  }

  .toolbar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
}

.content {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden; // 防止内容区域滚动条
}

.editor-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0; // 确保子元素可以正确收缩
  overflow: hidden; // 防止面板滚动条
}

.dark-theme .editor-panel {
  border-right: 1px solid #333;
}

.light-theme .editor-panel {
  border-right: 1px solid #e6e6e6;
}

.convert-panel {
  width: 45%;
  display: flex;
  flex-direction: column;
  min-height: 0; // 确保子元素可以正确收缩
  overflow: hidden; // 防止面板滚动条
}

.panel-header {
  padding: 8px 16px; // 减少内边距
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0; // 防止头部被压缩
  height: 50px; // 从60px减少到50px
  box-sizing: border-box;

  span {
    font-weight: 500;
  }
}

.editor-wrapper {
  flex: 1;
  position: relative;
  min-height: 0; // 确保编辑器可以正确收缩
  overflow: hidden; // 防止包装器滚动条

  .drag-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(64, 158, 255, 0.1);
    border: 2px dashed #409eff;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    pointer-events: none;

    .drag-message {
      text-align: center;
      color: #409eff;
      font-size: 16px;

      p {
        margin: 10px 0 0 0;
        font-weight: 500;
      }
    }
  }

  #json-editor.drag-over {
    opacity: 0.7;
  }
}

#json-editor, #result-editor {
  height: 100%;
  width: 100%;
  overflow: hidden; // 确保编辑器本身不会产生额外滚动条
}

// 确保Monaco编辑器容器正确处理溢出
.monaco-editor {
  overflow: hidden !important;
}

.monaco-editor .overflow-guard {
  overflow: hidden !important;
}

// Monaco Editor 折叠图标样式修复
:deep(.monaco-editor) {
  .margin {
    background-color: transparent !important;
  }

  .margin-view-overlays {
    .codicon {
      color: #cccccc !important;
      font-size: 16px !important;
    }
  }

  .folding-decoration {
    cursor: pointer !important;
    opacity: 1 !important;
    visibility: visible !important;
  }

  .cldr {
    background: transparent !important;
  }

  .cldr:before {
    content: "▼" !important;
    color: #cccccc !important;
    font-size: 12px !important;
  }

  .cldr.collapsed:before {
    content: "▶" !important;
  }

  .folding-decoration:hover {
    background-color: rgba(255, 255, 255, 0.1) !important;
  }
}

.convert-result {
  flex: 1;
  position: relative;
  min-height: 0; // 移除固定最小高度，让其自适应
  overflow: hidden; // 防止结果区域滚动条
}

.status-bar {
  padding: 6px 16px; // 减少内边距
  display: flex;
  gap: 20px;
  font-size: 12px;
  flex-shrink: 0; // 防止状态栏被压缩
  height: 35px; // 从40px减少到35px
  box-sizing: border-box;
  align-items: center;

  .error {
    color: #f48771;
    font-weight: 500;
  }
}

.convert-actions {
  padding: 8px 16px; // 减少内边距
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0; // 防止操作区域被压缩
  height: 50px; // 从60px减少到50px
  box-sizing: border-box;
  align-items: center;

  .mobile-icon-text {
    font-size: 12px;
    margin-left: 4px;
  }
}

// 平板和小屏幕适配
@media (max-width: 1024px) and (min-width: 769px) {
  .json-editor-container:not(.mobile-layout) {
    .content {
      flex-direction: column;
      overflow: hidden; // 防止平板内容区域滚动条
    }

    .convert-panel {
      width: 100% !important;
      height: 35%; // 从40%减少到35%
      max-height: 35%; // 从40%减少到35%
      border-right: none !important;
      overflow: hidden; // 防止平板转换面板滚动条
    }

    .dark-theme .convert-panel {
      border-top: 1px solid #333;
    }

    .light-theme .convert-panel {
      border-top: 1px solid #e6e6e6;
    }

    .editor-panel {
      border-right: none !important;
    }
  }
}

// URL参数对话框样式
.url-params-dialog {
  .example-text {
    font-size: 12px;
    color: #666;
    line-height: 1.4;

    p {
      margin: 4px 0;
      word-break: break-all;
    }
  }

  .el-textarea {
    .el-textarea__inner {
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 13px;
    }
  }
}

.dark-theme .url-params-dialog {
  .example-text {
    color: #ccc;
  }
}

// 下拉菜单样式
.el-dropdown-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;

  .el-icon {
    font-size: 16px;
  }
}

// 可视化面板样式
.visualizer-panel {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>

<template>
  <div>
    <el-row :style="itemStyle">
      <template v-if="rootFlag">
        <div  class="item" :class="itemDisplayClass">
          <div
              :class="sizeClass"
              @click="toggleHidden"
          >
            <template  v-if="item.childs != null">
              <el-link :underline="false">
                <el-icon v-if="hidden"><ArrowRight></ArrowRight></el-icon>
                <el-icon v-else><ArrowDown></ArrowDown></el-icon>
              </el-link>
            </template>
            <template v-else>
              <i  style="margin-left: 14px" />
            </template>

          </div>
          <div class="item-cell" @click="toggleHidden">
            <el-link :underline="false">
              <el-tag :effect="'plain'" :class="tagClass">
                <span v-html="highlightedKey"></span>
              </el-tag>
              <!-- 匹配类型标签 -->
              <el-tag 
                v-if="matchTypeLabel" 
                :type="props.item.matchType === 'key' ? 'primary' : 'success'"
                size="small"
                style="margin-left: 5px;"
              >
                {{ matchTypeLabel }}
              </el-tag>
            </el-link>
          </div>
          <div class="item-key item-cell" :style="'width: ' + keyWidth + 'px'">
            <el-input
                v-model="item.key"
                clearable
                :placeholder="parent.type == 'Array' ? '' : '请输入键'"
                :size="size"
                :disabled="item.isRoot || parent.type == 'Array'"
                :style="'width: ' + inputWidth + 'px'"
                @input="updateKey"
            />
          </div>
          <div class="item-type item-cell">
            <el-select
                v-model="item.type"
                :size="size"
                :placeholder="'请选择'"
                class="select-body"
                @change="updateType"
            >
              <el-option
                  v-for="type in item.isRoot ? rootOptions : options"
                  :key="type.value"
                  :label="type.label"
                  :value="type.value"
              />
            </el-select>
          </div>
          <div class="item-value item-cell">
            <el-input
                v-if="item.type != 'Number' && item.type != 'Boolean'"
                v-model="item.value"
                clearable
                :size="size"
                :placeholder="item.type == 'Array' || item.type == 'Object' ? '' : '请输入值'"
                :disabled="item.type == 'Array' || item.type == 'Object'"
                :class="widthClass"
                @input="updateValue"
            />
            <el-input-number
                v-else-if="item.type == 'Number'"
                v-model="item.value"
                :size="size"
                :class="widthClass"
                @change="updateValue"
            />
            <el-radio-group
                v-else
                v-model="item.value"
                :class="widthClass"
                @change="updateValue"
            >
              <el-radio class="el-radio" :label="true">是</el-radio>
              <el-radio class="el-radio" :label="false">否</el-radio>
            </el-radio-group>
          </div>
          <div :class="sizeClass">
            <el-tooltip
                v-if="item.type == 'Array' || item.type == 'Object'"
                class="item-control-cell"
                content="添加子元素"
                placement="top"
            >
              <el-link :underline="false" @click="addItem">
                <el-icon><Plus /></el-icon>
              </el-link>
            </el-tooltip>

            <el-popconfirm v-if="!item.isRoot" :title="'确定删除当前节点吗？'" @confirm="delItem">
              <template #reference>
                <el-link :underline="false" class="item-control-cell" type="danger">
                  <el-icon><Delete /></el-icon>
                  <span v-if="showText">删除</span>
                </el-link>
              </template>
            </el-popconfirm>
          </div>
        </div>
      </template>

    </el-row>
    <div :style="hidden ? 'display: none' : 'display: block'">
      <template v-if="shouldRenderChildren && item.childs && item.type == 'Object'">
        <span v-for="(child, index) in item.childs" :key="index">
          <VueJsonItem
              :size="size"
              :item="child"
              :parent="item"
              :names="names"
              :deep="newdeep"
              :open-flag="openFlag"
              @update="handleChildUpdate"
          />
        </span>
      </template>
      <template v-if="shouldRenderChildren && item.childs && item.type == 'Array'">
        <span v-for="(child, index) in item.childs" :key="index">
          <VueJsonItem
              :size="size"
              :item="child"
              :parent="item"
              :index="index"
              :names="names"
              :deep="newdeep"
              :open-flag="openFlag"
              @update="handleChildUpdate"
          />
        </span>
      </template>
      <!-- 懒加载提示 -->
      <div v-if="!hidden && !shouldRenderChildren" class="lazy-loading">
        <el-button size="small" @click="lazyLoaded = true">
          点击加载子项 ({{ item.childs.length }}个)
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue';
import { Plus, Delete, ArrowRight, ArrowDown } from '@element-plus/icons-vue'
import VueJsonItem from './Item.vue'

const props = defineProps({
  item: {
    type: Object,
    required: true,
    default: () => ({
      key: '',
      value: '',
      type: ''
    })
  },
  names: {
    type: Array
  },
  parent: {
    type: Object
  },
  index: {
    type: Number,
    default: 0
  },
  deep: {
    type: Number,
    default: 0
  },
  size: {
    type: String,
    default: 'small'
  },
  rootFlag: {
    type: Boolean,
    default: true
  },
  openFlag: {
    type: Boolean,
    default: true
  },
  searchKeyword: {
    type: String,
    default: ''
  },
  searchResults: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['update'])

// 使用普通变量而不是响应式数据
const hidden = ref(!props.openFlag);
const newdeep = computed(() => props.deep + 1);
const max = 8;

// 静态配置，不需要响应式
const options = [
  { value: 'String', label: 'String' },
  { value: 'Object', label: 'Object' },
  { value: 'Array', label: 'Array' },
  { value: 'Number', label: 'Number' },
  { value: 'Boolean', label: 'Boolean' }
]

const rootOptions = [
  { value: 'Object', label: 'Object' },
  { value: 'Array', label: 'Array' }
];

// 静态样式类，避免重复计算
const iconClass = ['el-icon-arrow-right', 'el-icon-arrow-down'];
const tagClass = ['el-tag-blue', 'el-tag-orange'];
const sizeClass = ['item-cell item-control-cell', 'item-cell'];
const widthClass = ['el-input el-input--small'];

// 计算属性，避免重复计算
const showText = computed(() => props.size !== 'small')

// 预计算样式，避免模板中的重复计算
const itemStyle = computed(() => `padding-left: ${(newdeep.value - 1) * 15}px; margin-top: 5px`)
const keyWidth = computed(() => 300 - (newdeep.value - 1) * 15)
const inputWidth = computed(() => 290 - (newdeep.value - 1) * 15)

// 更新函数 - 使用手动更新而不是双向绑定，添加防抖
let updateTimer = null
const debounceUpdate = (fn, delay = 100) => {
  if (updateTimer) clearTimeout(updateTimer)
  updateTimer = setTimeout(fn, delay)
}

const updateKey = (value) => {
  console.log('=== 更新键名事件触发 ===')
  console.log('输入的值:', value)
  console.log('当前item:', props.item)
  console.log('更新键名:', props.item.key, '->', value)
  // 直接修改props.item的属性
  props.item.key = value
  console.log('修改后的item:', props.item)
  // 强制触发响应式更新
  nextTick(() => {
    debounceUpdate(triggerUpdate)
  })
}

const updateType = (value) => {
  console.log('=== 更新类型事件触发 ===')
  console.log('输入的值:', value)
  console.log('更新类型:', props.item.type, '->', value)
  // 直接修改props.item的属性
  props.item.type = value
  if (['Object', 'Array'].includes(value)) {
    hidden.value = false;
  }
  // 强制触发响应式更新
  nextTick(() => {
    debounceUpdate(triggerUpdate)
  })
}

const updateValue = (value) => {
  console.log('=== 更新值事件触发 ===')
  console.log('输入的值:', value)
  console.log('更新值:', props.item.value, '->', value)
  // 直接修改props.item的属性
  props.item.value = value
  // 强制触发响应式更新
  nextTick(() => {
    debounceUpdate(triggerUpdate)
  })
}

// 懒加载状态
const lazyLoaded = ref(false)

// 切换隐藏状态时触发懒加载
const toggleHidden = () => {
  hidden.value = !hidden.value
  if (!hidden.value && !lazyLoaded.value) {
    // 展开时延迟加载子项
    nextTick(() => {
      lazyLoaded.value = true
    })
  }
}

// 计算是否应该渲染子项
const shouldRenderChildren = computed(() => {
  return !hidden.value && (lazyLoaded.value || !props.item.childs || props.item.childs.length < 10)
})

// 搜索高亮相关
const isHighlighted = computed(() => {
  if (!props.searchKeyword || !props.searchResults.length) return false
  
  const currentPath = getCurrentPath()
  return props.searchResults.some(result => result.path === currentPath)
})

const isSearchResult = computed(() => {
  return props.item.isSearchResult === true
})

const getCurrentPath = () => {
  let path = props.item.key
  let parent = props.parent
  
  // 构建完整路径
  while (parent && parent.key !== 'Root' && parent.key !== '搜索结果') {
    path = `${parent.key}.${path}`
    parent = parent.parent || {}
  }
  
  return path
}

// 高亮文本函数
const highlightText = (text, keyword) => {
  if (!keyword || !text) return text
  
  const regex = new RegExp(`(${keyword})`, 'gi')
  return text.replace(regex, '<mark class="search-highlight">$1</mark>')
}

// 计算高亮后的键名和值
const highlightedKey = computed(() => {
  if (!props.searchKeyword || !props.item.key) return props.item.key
  return highlightText(props.item.key, props.searchKeyword)
})

const highlightedValue = computed(() => {
  if (!props.searchKeyword || props.item.value === null || props.item.value === undefined) {
    return props.item.value
  }
  return highlightText(String(props.item.value), props.searchKeyword)
})

// 计算显示样式
const itemDisplayClass = computed(() => {
  const classes = []
  if (isHighlighted.value) {
    classes.push('search-highlighted')
  }
  if (isSearchResult.value) {
    classes.push('search-result-item')
  }
  if (props.item.isMatch) {
    classes.push('direct-match')
  }
  return classes.join(' ')
})

// 计算匹配类型标签
const matchTypeLabel = computed(() => {
  if (!props.item.isMatch) return null
  return props.item.matchType === 'key' ? '键名匹配' : '值匹配'
})

const addItem = () => {
  if (!props.item.childs) {
    props.item.childs = [];
  }
  props.item.childs.push({ key: '', value: '', type: '' });
  triggerUpdate()
}

const delItem = () => {
  const index = props.parent.childs.indexOf(props.item);
  if (index > -1) {
    props.parent.childs.splice(index, 1);
    triggerUpdate()
  }
}

const handleChildUpdate = () => {
  triggerUpdate()
}

// 触发更新事件
const triggerUpdate = () => {
  console.log('触发更新事件')
  nextTick(() => {
    console.log('发送update事件')
    emit('update')
  })
}
</script>

<style scoped>
.item {
  display: flex;
  align-items: center;
}

.item-cell {
  padding: 0 5px;
}

.item-key {
  width: 290px;
}

.item-type {
  width: 120px;
}

.item-value {
  width: 250px;
}

.select-body {
  width: 100%;
}

.el-icon-blue {
  color: #409eff;
}

.el-icon-dim {
  color: #c0c4cc;
}

.el-tag-blue {
  background-color: #409eff;
}

.el-tag-orange {
  background-color: cornsilk;
}

.lazy-loading {
  padding: 10px;
  text-align: center;
  color: #909399;
  font-size: 12px;
}

.search-highlighted {
  background-color: #fff3cd !important;
  border: 1px solid #ffeaa7 !important;
  border-radius: 4px;
}

.search-highlight {
  background-color: #ffeb3b;
  color: #000;
  padding: 1px 2px;
  border-radius: 2px;
  font-weight: bold;
}

.search-result-item {
  background-color: #e8f5e8 !important;
  border: 1px solid #67c23a !important;
  border-radius: 4px;
  position: relative;
}

.search-result-item::before {
  content: "🔍";
  position: absolute;
  left: -20px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
}

.search-result-item .el-tag {
  background-color: #67c23a !important;
  color: white !important;
}

.direct-match {
  background-color: #fdf6ec !important;
  border: 2px solid #e6a23c !important;
  border-radius: 4px;
  position: relative;
}

.direct-match::after {
  content: "⭐";
  position: absolute;
  right: -25px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
}
</style>

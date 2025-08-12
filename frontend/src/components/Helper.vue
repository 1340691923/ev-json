<template>
  <el-row :class="borderFlag ? 'el-row-border' : ''" >
    <!-- 搜索功能 -->
    <div class="search-container">
      <div class="search-header">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索键或值..."
          clearable
          :prefix-icon="Search"
          @input="handleSearch"
          style="width: 300px; margin-bottom: 10px;"
        >
          <template #append>
            <el-button @click="clearSearch" :icon="Close" />
          </template>
        </el-input>
        
        <!-- 搜索状态指示器 -->
        <div v-if="searchKeyword" class="search-status">
          <el-tag 
            :type="searchResults.length > 0 ? 'success' : 'warning'"
            size="small"
          >
            {{ searchResults.length > 0 ? `找到 ${searchResults.length} 个结果` : '未找到匹配项' }}
          </el-tag>
          <el-button 
            size="small" 
            @click="clearSearch"
            style="margin-left: 10px;"
          >
            返回完整视图
          </el-button>
        </div>
      </div>
      
      <div v-if="searchResults.length > 0" class="search-results">
        <el-button 
          size="small" 
          @click="showSearchDetails = !showSearchDetails"
          style="margin-left: 10px;"
        >
          {{ showSearchDetails ? '隐藏' : '显示' }}详情
        </el-button>
      </div>

      <!-- 搜索结果详情 -->
      <div v-if="showSearchDetails && searchResults.length > 0" class="search-details">
        <el-card size="small" style="margin-top: 10px;">
          <template #header>
            <span>搜索结果详情</span>
          </template>
          
          <!-- 统计信息 -->
          <div class="search-stats" style="margin-bottom: 10px;">
            <el-row :gutter="10">
              <el-col :span="8">
                <el-statistic title="总匹配数" :value="searchResults.length" />
              </el-col>
              <el-col :span="8">
                <el-statistic 
                  title="键名匹配" 
                  :value="searchResults.filter(r => r.matchType === 'key').length" 
                />
              </el-col>
              <el-col :span="8">
                <el-statistic 
                  title="值匹配" 
                  :value="searchResults.filter(r => r.matchType === 'value').length" 
                />
              </el-col>
            </el-row>
          </div>
          
          <div class="search-details-list">
            <div 
              v-for="(result, index) in searchResults" 
              :key="index"
              class="search-detail-item"
              @click="scrollToItem(result.path)"
            >
              <el-tag 
                :type="result.matchType === 'key' ? 'primary' : 'success'" 
                size="small"
                style="margin-right: 8px;"
              >
                {{ result.matchType === 'key' ? '键名' : '值' }}
              </el-tag>
              <span class="search-path">{{ result.path }}</span>
              <span class="search-value">: {{ result.value }}</span>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 性能警告 -->
    <el-alert
      v-if="performanceWarning"
      title="性能提示"
      type="warning"
      :closable="false"
      show-icon
    >
      <template #default>
        JSON结构过于复杂，已自动限制显示项目数量以提升性能。建议简化JSON结构或使用其他工具处理大型数据。
      </template>
    </el-alert>

    <template v-if="isJson">
      <el-col class="item-body">
        <!-- 使用虚拟滚动优化大量数据的渲染 -->
        <div v-if="item.childs && item.childs.length > 100" class="virtual-container">
          <el-scrollbar height="600px">
            <div
              v-for="(child, index) in visibleItems"
              :key="`${child.key}-${index}`"
              class="virtual-item"
            >
              <Item
                :item="child"
                :deep="deep"
                :parent="item"
                :names="names"
                :size="size"
                :index="index"
                :root-flag="rootFlag"
                :open-flag="openFlag"
                :search-keyword="searchKeyword"
                :search-results="searchResults"
                @update="handleItemUpdate"
              />
            </div>
          </el-scrollbar>
        </div>
        <!-- 小数据量时使用普通渲染 -->
        <div v-else>
        <Item
            :item="item"
            :deep="deep"
            :parent="item"
            :names="names"
            :size="size"
            :index="0"
            :root-flag="rootFlag"
            :open-flag="openFlag"
            :search-keyword="searchKeyword"
            :search-results="searchResults"
            @update="handleItemUpdate"
        />
        </div>
      </el-col>
    </template>

    <el-col v-else>
      <i>{{ errorResult }}</i>
    </el-col>
    <template v-if="backTopFlag">
      <el-backtop  />
    </template>
  </el-row>
</template>

<script setup>
import { ref, shallowRef, watch, onMounted, computed, nextTick } from 'vue'
import { Search, Close } from '@element-plus/icons-vue'
import Item from './Item.vue'
import { ElMessage } from 'element-plus'

// Props定义
const props = defineProps({
    names: {
      type: Array
    },
    size: {
      type: String,
      default: 'small'
    },
    jsonStr: {
      type: String
    },
    rootFlag: {
      type: Boolean,
      default: true
    },
    openFlag: {
      type: Boolean,
      default: true
    },
    borderFlag: {
      type: Boolean,
      default: true
    },
    shadowFlag: {
      type: Boolean,
      default: false
    },
    backTopFlag: {
      type: Boolean,
      default: false
    }
})

// Emits定义
const emit = defineEmits(['jsonListener'])

// 响应式数据 - 使用ref确保响应式更新正常工作
const deep = ref(0)
const isJson = ref(false)
const jsonData = ref(undefined)
const errorResult = ref(undefined)

// 搜索相关数据
const searchKeyword = ref('')
const searchResults = ref([])
const showSearchDetails = ref(false)

// 使用ref确保响应式更新正常工作
const item = ref({
        key: 'Root',
        value: null,
        type: null,
        isRoot: true,
        childs: []
})

// 防抖机制
let updateTimer = null
const debounceUpdate = (fn, delay = 300) => {
  if (updateTimer) clearTimeout(updateTimer)
  updateTimer = setTimeout(fn, delay)
}

// 搜索防抖
let searchTimer = null
const debounceSearch = (fn, delay = 200) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(fn, delay)
}

// 虚拟滚动相关
const visibleItems = computed(() => {
  if (!item.value.childs || item.value.childs.length <= 100) {
    return item.value.childs || []
  }
  // 只显示前100个项目，避免DOM过多
  return item.value.childs.slice(0, 100)
})

// 搜索处理函数
const handleSearch = () => {
  debounceSearch(() => {
    if (!searchKeyword.value.trim()) {
      searchResults.value = []
      // 恢复显示完整的JSON结构
      restoreOriginalStructure()
      return
    }
    
    const results = []
    const keyword = searchKeyword.value.toLowerCase()
    
    // 递归搜索JSON数据并构建搜索结果树
    const searchInItem = (item, path = '') => {
      const currentPath = path ? `${path}.${item.key}` : item.key
      let hasMatch = false
      
      // 搜索键名
      if (item.key && item.key.toLowerCase().includes(keyword)) {
        results.push({
          path: currentPath,
          key: item.key,
          value: item.value,
          type: item.type,
          matchType: 'key'
        })
        hasMatch = true
      }
      
      // 搜索值
      if (item.value !== null && item.value !== undefined) {
        const valueStr = String(item.value).toLowerCase()
        if (valueStr.includes(keyword)) {
          results.push({
            path: currentPath,
            key: item.key,
            value: item.value,
            type: item.type,
            matchType: 'value'
          })
          hasMatch = true
        }
      }
      
      // 递归搜索子项
      if (item.childs && item.childs.length > 0) {
        item.childs.forEach(child => {
          const childHasMatch = searchInItem(child, currentPath)
          if (childHasMatch) {
            hasMatch = true
          }
        })
      }
      
      return hasMatch
    }
    
    // 从根节点开始搜索
    searchInItem(item.value)
    searchResults.value = results
    
    // 根据搜索结果构建可视化结构
    if (results.length > 0) {
      buildSearchResults(results)
    }
  })
}

// 构建搜索结果结构
const buildSearchResults = (results) => {
  console.log('构建搜索结果结构，结果数量:', results.length)
  
  const searchRoot = {
    key: '搜索结果',
    value: null,
    type: 'Object',
    isRoot: true,
    isSearchResult: true,
    childs: []
  }
  
  // 按路径分组结果，保持层级结构
  const pathGroups = new Map()
  const originalData = new Map() // 保存原始数据引用
  
  // 首先保存原始数据的引用 - 使用真正的原始数据结构
  const saveOriginalData = (item, path = '') => {
    const currentPath = path ? `${path}.${item.key}` : item.key
    originalData.set(currentPath, item)
    
    if (item.childs && item.childs.length > 0) {
      item.childs.forEach(child => {
        saveOriginalData(child, currentPath)
      })
    }
  }
  
  // 保存原始数据 - 从jsonData重新构建原始数据结构，确保这是真正的原始数据
  const originalRoot = {
    key: 'Root',
    value: null,
    type: handleType(),
    isRoot: true,
    childs: handleJson(jsonData.value)
  }
  saveOriginalData(originalRoot)
  console.log('保存的原始数据路径数量:', originalData.size)
  console.log('原始数据路径:', Array.from(originalData.keys()))
  
  results.forEach(result => {
    const pathParts = result.path.split('.')
    let currentPath = ''
    
    // 为每个路径层级创建节点，保持完整的层级结构
    for (let i = 0; i < pathParts.length; i++) {
      const part = pathParts[i]
      const parentPath = currentPath
      currentPath = currentPath ? `${currentPath}.${part}` : part
      
      if (!pathGroups.has(currentPath)) {
        const originalItem = originalData.get(currentPath)
        console.log('创建节点:', currentPath, '原始数据存在:', !!originalItem)
        if (originalItem) {
          console.log('原始数据详情:', originalItem.key, originalItem.value, originalItem.type)
        }
        
        pathGroups.set(currentPath, {
          key: part,
          value: i === pathParts.length - 1 ? result.value : (originalItem ? originalItem.value : null),
          type: i === pathParts.length - 1 ? result.type : (originalItem ? originalItem.type : 'Object'),
          childs: [],
          isSearchResult: true,
          originalPath: currentPath,
          matchType: i === pathParts.length - 1 ? result.matchType : null,
          isMatch: i === pathParts.length - 1, // 标记是否为直接匹配项
          originalItem: originalItem // 保存原始数据引用
        })
      } else {
        // 如果节点已存在，更新匹配信息
        const existingNode = pathGroups.get(currentPath)
        if (i === pathParts.length - 1) {
          existingNode.isMatch = true
          existingNode.matchType = result.matchType
        }
      }
      
      // 建立父子关系
      if (parentPath && pathGroups.has(parentPath)) {
        const parent = pathGroups.get(parentPath)
        const child = pathGroups.get(currentPath)
        if (!parent.childs.find(c => c.key === child.key)) {
          parent.childs.push(child)
        }
      }
    }
  })
  
  // 将顶级节点添加到搜索结果根节点
  const topLevelPaths = new Set()
  results.forEach(result => {
    const firstPart = result.path.split('.')[0]
    topLevelPaths.add(firstPart)
  })
  
  topLevelPaths.forEach(path => {
    if (pathGroups.has(path)) {
      searchRoot.childs.push(pathGroups.get(path))
    }
  })
  
  // 更新可视化结构
  item.value = searchRoot
  console.log('搜索结果结构构建完成，子项数量:', searchRoot.childs.length)
  
  // 验证原始数据引用
  const validateOriginalRefs = (node) => {
    if (node.originalItem) {
      console.log('节点有原始数据引用:', node.key, '->', node.originalItem.key)
    } else {
      console.log('节点没有原始数据引用:', node.key)
    }
    if (node.childs) {
      node.childs.forEach(validateOriginalRefs)
    }
  }
  validateOriginalRefs(searchRoot)
}

// 恢复原始JSON结构
const restoreOriginalStructure = () => {
  console.log('恢复原始JSON结构')
  console.log('当前jsonData:', jsonData.value)
  
  if (isJson.value && jsonData.value) {
    // 从最新的jsonData构建结构
    item.value = {
      key: 'Root',
      value: null,
      type: handleType(),
      isRoot: true,
      childs: handleJson(jsonData.value)
    }
    console.log('恢复后的item:', item.value)
  }
}

// 清除搜索
const clearSearch = () => {
  console.log('清除搜索')
  searchKeyword.value = ''
  searchResults.value = []
  showSearchDetails.value = false
  // 恢复原始结构
  restoreOriginalStructure()
  
  // 触发数据更新，确保编辑器能看到最新的数据
  const json = handleJsonData(item.value)
  if (json !== undefined) {
    console.log('清除搜索后触发jsonListener事件')
    emit('jsonListener', json)
  }
}

// 手动更新触发函数 - 添加防抖
const handleItemUpdate = () => {
  console.log('=== Helper组件接收到更新事件 ===')
  console.log('搜索模式:', searchKeyword.value.trim() && item.value.key === '搜索结果')
  console.log('当前item:', item.value)
  
  debounceUpdate(() => {
    // 如果在搜索模式下，需要同步回原始数据
    if (searchKeyword.value.trim() && item.value.key === '搜索结果') {
      console.log('搜索模式下，直接修改jsonData')
      
      // 直接修改jsonData，然后重新生成完整JSON
      const updateJsonDataFromSearch = () => {
        console.log('开始从搜索结果更新jsonData')
        console.log('当前jsonData:', JSON.stringify(jsonData.value, null, 2).substring(0, 200) + '...')
        
        // 递归更新jsonData
        const updateData = (searchItem, targetData) => {
          if (!searchItem.originalPath) {
            console.log('没有原始路径，跳过:', searchItem.key)
            return
          }
          
          console.log('更新数据项:', searchItem.key, '路径:', searchItem.originalPath, '值:', searchItem.value)
          
          // 根据路径定位到具体的数据位置
          const pathParts = searchItem.originalPath.split('.')
          let currentData = jsonData.value
          
          // 遍历路径，找到目标数据
          for (let i = 0; i < pathParts.length - 1; i++) {
            const part = pathParts[i]
            if (Array.isArray(currentData)) {
              const index = parseInt(part)
              if (!isNaN(index) && currentData[index] !== undefined) {
                currentData = currentData[index]
              } else {
                console.log('数组索引无效:', part)
                return
              }
            } else if (typeof currentData === 'object' && currentData !== null) {
              if (currentData[part] !== undefined) {
                currentData = currentData[part]
              } else {
                console.log('对象属性不存在:', part)
                return
              }
            } else {
              console.log('数据类型不支持:', typeof currentData)
              return
            }
          }
          
          // 修改最终的数据
          const finalPart = pathParts[pathParts.length - 1]
          if (Array.isArray(currentData)) {
            const index = parseInt(finalPart)
            if (!isNaN(index) && currentData[index] !== undefined) {
              console.log('更新数组项:', index, '值:', searchItem.value)
              currentData[index] = searchItem.value
            }
          } else if (typeof currentData === 'object' && currentData !== null) {
            console.log('更新对象属性:', finalPart, '值:', searchItem.value)
            currentData[finalPart] = searchItem.value
          }
        }
        
        // 递归处理所有搜索结果
        const processSearchItem = (searchItem) => {
          // 如果是直接匹配项，更新数据
          if (searchItem.isMatch) {
            updateData(searchItem, jsonData.value)
          }
          
          // 递归处理子项
          if (searchItem.childs && searchItem.childs.length > 0) {
            searchItem.childs.forEach(child => {
              processSearchItem(child)
            })
          }
        }
        
        // 处理所有搜索结果
        item.value.childs.forEach(searchChild => {
          processSearchItem(searchChild)
        })
        
        console.log('更新后的jsonData:', JSON.stringify(jsonData.value, null, 2).substring(0, 200) + '...')
      }
      
      updateJsonDataFromSearch()
      
      // 从更新后的jsonData生成完整JSON
      const json = JSON.stringify(jsonData.value, null, 2)
      console.log('从jsonData生成的完整JSON:', json.substring(0, 200) + '...')
      console.log('触发jsonListener事件 - 搜索模式')
      emit('jsonListener', jsonData.value)
    } else {
      // 非搜索模式下，直接从当前item生成JSON
      const json = handleJsonData(item.value)
      console.log('生成的JSON:', json)
      if (json !== undefined) {
        console.log('触发jsonListener事件 - 正常模式')
        emit('jsonListener', json)
      }
    }
  })
}

// 判断是否为json
const judgeJson = () => {
  let flag = false
  try {
    jsonData.value = JSON.parse(props.jsonStr)
        flag = true
      } catch (e) {
    errorResult.value = e
        flag = false
      }
      return flag
}

// 处理JSONData数据 - 优化为纯函数，添加缓存
const jsonCache = new Map()
const handleJsonData = (jsonData) => {
  if (!jsonData || !jsonData.childs) return undefined

  // 简单的缓存机制
  const cacheKey = JSON.stringify(jsonData)
  if (jsonCache.has(cacheKey)) {
    return jsonCache.get(cacheKey)
  }

  const objs = {}
  const arr = []
  const type = jsonData.type
  const childs = jsonData.childs

  for (let i = 0; i < childs.length; i++) {
    const child = childs[i]
    if (child.type !== 'Object' && child.type !== 'Array') {
      if (type === 'Object') {
        objs[child.key] = child.value
      } else if (type === 'Array') {
        arr.push(child.value)
          }
        } else {
      if (type === 'Object') {
        objs[child.key] = handleJsonData(child)
      } else if (type === 'Array') {
        arr.push(handleJsonData(child))
      }
    }
  }

  const result = type === 'Object' ? objs : arr
  jsonCache.set(cacheKey, result)
  return result
}

// 性能监控
const performanceWarning = computed(() => {
  if (!item.value.childs) return false
  const totalItems = countTotalItems(item.value.childs)
  return totalItems > 500 // 超过500个项目时显示警告
})

// 计算总项目数
const countTotalItems = (childs, depth = 0) => {
  if (!childs || depth > 5) return 0 // 限制递归深度
  let count = childs.length
  for (const child of childs) {
    if (child.childs) {
      count += countTotalItems(child.childs, depth + 1)
    }
  }
  return count
}

// 处理JSON数据 - 优化为纯函数，限制深度和数量
const handleJson = (json, depth = 0) => {
  if (!json || typeof json !== 'object' || depth > 8) return [] // 减少递归深度

  const jsonData = []
  const keys = Object.keys(json)

  // 进一步限制处理的项目数量
  const maxItems = depth === 0 ? 500 : 100 // 根级别限制500个，子级别限制100个
  const limitedKeys = keys.slice(0, maxItems)

  for (let i = 0; i < limitedKeys.length; i++) {
    const key = limitedKeys[i]
    const value = json[key]
    const type = judgeType(value)

    if (type === 'Object' || type === 'Array') {
      const item = {
        key: key,
            value: null,
            type: type,
        childs: handleJson(value, depth + 1)
          }
          jsonData.push(item)
        } else {
      const item = {
        key: key,
        value: value,
            type: type
          }
          jsonData.push(item)
        }
      }
      return jsonData
}

// 判断数据类型 - 优化为纯函数
const judgeType = (data) => {
  const type = Object.prototype.toString.call(data)
      if (type === '[object String]') {
    return 'String'
      } else if (type === '[object Number]') {
    return 'Number'
      } else if (type === '[object Boolean]') {
    return 'Boolean'
      } else if (type === '[object Array]') {
    return 'Array'
      } else if (type === '[object Object]') {
    return 'Object'
      } else {
    return null
  }
}

// 处理根节点数据类型
const handleType = () => {
  return judgeType(jsonData.value)
}

// 初始化
onMounted(() => {
  isJson.value = judgeJson()
  if (isJson.value) {
    item.value.childs = handleJson(jsonData.value)
    item.value.type = handleType()
  }
})

// 监听JSON字符串变化 - 添加防抖
watch(() => props.jsonStr, () => {
  debounceUpdate(() => {
    isJson.value = judgeJson()
    if (isJson.value) {
      item.value.childs = handleJson(jsonData.value)
      item.value.type = handleType()
    }
  })
}, { immediate: true })

// 清理缓存
const clearCache = () => {
  jsonCache.clear()
}

// 组件卸载时清理
onMounted(() => {
  clearCache()
})

// 新增方法
const scrollToItem = (path) => {
  // 这里可以实现滚动到指定位置的逻辑
  // 由于组件结构复杂，这里先记录日志
  console.log('Scrolling to:', path)

  // 可以添加一个简单的提示
  ElMessage.info(`定位到: ${path}`)
}
</script>

<style scoped>
@media screen and (max-width: 700px) {
  .item-body {
    white-space: nowrap;
    overflow-x: scroll;
    overflow-y: hidden;
  }
}

.content {
  color: #888;
}

.el-row-border {
  padding: 10px;
  border: 1px solid #DCDFE6;
  border-radius: 10px;
}

.virtual-container {
  height: 600px;
  overflow: hidden;
}

.virtual-item {
  margin-bottom: 5px;
}

.search-container {
  margin-bottom: 15px;
}

.search-header {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.search-status {
  display: flex;
  align-items: center;
}

.search-results {
  margin-top: 5px;
  display: flex;
  align-items: center;
}

.search-details {
  margin-top: 10px;
}

.search-details-list {
  max-height: 200px;
  overflow-y: auto;
}

.search-detail-item {
  cursor: pointer;
  padding: 8px;
  border-bottom: 1px solid #DCDFE6;
  transition: background-color 0.2s;
}

.search-detail-item:hover {
  background-color: #f5f7fa;
}

.search-detail-item:last-child {
  border-bottom: none;
}

.search-path {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
  color: #606266;
  margin-left: 8px;
}

.search-value {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
  word-break: break-all;
}
</style>

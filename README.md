# JSON Editor - ElasticView插件

## 📖 项目简介

JSON Editor 是一个基于 ElasticView 平台的 JSON 数据编辑和可视化插件，为开发者提供直观、高效的 JSON 数据管理工具。支持 JSON 编辑、可视化展示、搜索过滤、性能优化等功能。

## ✨ 主要功能

### 🔍 JSON 编辑器
- **Monaco Editor 集成**：基于 VS Code 的代码编辑器，支持语法高亮和智能提示
- **实时语法检查**：自动检测 JSON 格式错误，提供错误提示
- **格式化功能**：一键格式化 JSON 数据，提高可读性
- **撤销重做**：支持编辑操作的撤销和重做

### 🎯 JSON 可视化编辑器
- **树形结构展示**：直观展示 JSON 数据的层级结构
- **实时编辑**：直接在可视化界面中编辑 JSON 数据
- **类型识别**：自动识别并显示数据类型（字符串、数字、布尔值、对象、数组）
- **性能优化**：针对复杂 JSON 结构进行性能优化，支持虚拟滚动和懒加载

### 🔍 智能搜索功能
- **关键词搜索**：支持按键名和值进行搜索
- **智能过滤**：搜索结果以可视化形式展示，保持 JSON 结构
- **高亮显示**：搜索结果在界面中高亮显示
- **实时同步**：搜索视图的修改实时同步到原始数据

### 📊 数据管理
- **数据同步**：编辑器与可视化界面双向数据同步
- **复制功能**：一键复制 JSON 数据
- **导入导出**：支持 JSON 数据的导入和导出
- **错误处理**：完善的错误提示和处理机制

## 🛠️ 技术栈

### 后端
- **Go 1.20+**：高性能后端服务
- **Gin**：轻量级 Web 框架
- **Eve Plugin SDK**：ElasticView 插件开发SDK

### 前端
- **Vue 3**：渐进式 JavaScript 框架
- **Element Plus**：Vue 3 组件库
- **Monaco Editor**：代码编辑器
- **TypeScript**：类型安全的 JavaScript

## 📦 安装要求

### 环境要求
- **Go 版本**：>= 1.20
- **Node 版本**：>= 20.14.0
- **ElasticView**：已启动基座程序

### 开发工具安装
```bash
# 安装 ElasticView 插件开发工具
go install github.com/1340691923/eve-plugin-sdk-go/cmd/ev_plugin_cli@v0.0.20

# 安装 pnpm
npm install -g pnpm
```

## 🚀 快速开始

### 1. 下载依赖

```bash
# 检查项目依赖和环境（项目根目录运行）
ev_plugin_cli doctor 

# 使用 ev_plugin_cli 下载项目依赖
ev_plugin_cli install

# 或者手动安装依赖
# 后端：go mod tidy
# 前端：cd frontend && pnpm install
```

### 2. 开发模式运行

```bash
ev_plugin_cli dev
```

### 3. 构建插件
```bash
# 使用 ev_plugin_cli 构建插件包（自动构建前端和后端）
ev_plugin_cli build
```

## 📁 项目结构

```
ev-json/
├── backend/                 # 后端项目目录
│   ├── api/                # 控制器层
│   ├── dto/                # 数据传输对象
│   ├── migrate/            # 数据库迁移
│   ├── model/              # 数据模型
│   ├── my_error/           # 自定义异常处理
│   ├── response/           # 响应处理
│   ├── router/             # 路由定义
│   └── vo/                 # 视图对象
├── frontend/               # 前端项目目录
│   ├── src/
│   │   ├── api/            # API 接口
│   │   ├── components/     # Vue 组件
│   │   │   ├── Helper.vue  # JSON 可视化核心组件
│   │   │   └── Item.vue    # JSON 项渲染组件
│   │   ├── views/          # 页面视图
│   │   │   └── json-editor/
│   │   │       ├── JsonEditor.vue      # 主编辑器组件
│   │   │       └── JsonVisualizer.vue  # 可视化组件
│   │   ├── lang/           # 国际化文件
│   │   └── router/         # 路由配置
│   └── package.json
├── main.go                 # 主程序入口
├── plugin.json             # 插件配置
└── README.md
```

## ⚙️ 配置说明

### plugin.json 配置
```json
{
  "developer": "肖大侠",
  "version": "0.0.2",
  "plugin_name": "json小助手",
  "plugin_alias": "ev-json",
  "frontend_debug": false,
  "frontend_dev_port": 7001,
  "frontend_routes": [
    {
      "path": "json-editor",
      "name": "json-editor",
      "meta": {
        "title": "JSON编辑器",
        "icon": "el-icon-document"
      }
    }
  ]
}
```

## 📝 使用说明

### JSON 编辑器使用
1. **编辑 JSON**：在 Monaco 编辑器中编写或粘贴 JSON 数据
2. **语法检查**：编辑器会自动检查 JSON 格式，错误会以红色波浪线显示
3. **格式化**：点击格式化按钮，自动整理 JSON 结构
4. **可视化编辑**：点击"可视化"按钮，切换到可视化编辑模式

### 可视化编辑器使用
1. **树形浏览**：在左侧树形结构中浏览 JSON 数据
2. **实时编辑**：
   - 点击值可以直接编辑
   - 支持字符串、数字、布尔值、对象、数组等类型
   - 修改后自动同步到编辑器
3. **搜索功能**：
   - 在搜索框中输入关键词
   - 支持按键名和值搜索
   - 搜索结果以高亮形式显示
   - 可以只显示搜索结果的可视化视图

### 性能优化特性
- **虚拟滚动**：大量数据时只渲染可见部分
- **懒加载**：子项只在展开时渲染
- **防抖处理**：频繁操作时减少不必要的更新
- **深度限制**：限制递归深度，避免性能问题
- **缓存机制**：缓存处理过的 JSON 数据

## 🔍 功能特性详解

### 编辑器功能
- **语法高亮**：JSON 语法彩色显示
- **错误提示**：实时显示语法错误
- **自动补全**：智能代码补全
- **撤销重做**：支持编辑历史

### 可视化功能
- **类型识别**：自动识别数据类型并显示相应图标
- **层级展示**：清晰的父子关系展示
- **实时同步**：与编辑器数据实时同步
- **搜索高亮**：搜索结果在界面中高亮显示

### 搜索功能
- **智能搜索**：支持键名和值的模糊搜索
- **结果过滤**：只显示匹配的节点及其父节点
- **结构保持**：搜索结果保持原始 JSON 结构
- **实时更新**：搜索结果的修改实时同步到原始数据

### 性能优化
- **虚拟滚动**：处理大量数据时保持流畅
- **懒加载**：子项按需渲染
- **防抖处理**：减少不必要的更新操作
- **深度限制**：防止过深递归导致的性能问题

## 📄 许可证

本项目采用 MIT 许可证

## 🙏 致谢

- [ElasticView](https://github.com/1340691923/ElasticView) - 提供优秀的插件开发平台
- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Element Plus](https://element-plus.org/) - Vue 3 组件库
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) - 强大的代码编辑器

## 📞 联系方式

如有问题或建议，请通过以下方式联系：

- 微信：qq1340691923

---

⭐ 如果这个项目对您有帮助，请给我们一个Star！

// ElasticView插件英文语言包 - 提供插件界面的英文文本资源
// 根据ElasticView插件开发规范，支持国际化多语言切换

/**
 * 英文语言包配置对象
 * 
 * 使用方式：
 * - 在Vue模板中：{{ $t('click me') }}
 * - 在JavaScript中：import { useI18n } from 'vue-i18n'; const { t } = useI18n(); t('click me')
 * 
 * 注意事项：
 * - 键名应与中文语言包保持一致
 * - 建议使用嵌套对象组织复杂的文本结构
 * - 支持参数化文本，如：'Hello {name}'
 */
export default {
    // 通用操作文本
    'click me': 'click me',        // 点击按钮文本
    '刷新': 'Refresh',             // 刷新操作
    '清空': 'Clear',               // 清空操作
    '新增': 'Add',                 // 新增操作
    '保存': 'Save',                // 保存操作
    '操作': 'Actions',             // 操作列标题
    
    // 页面标题和描述
    'HelloWorld': 'HelloWorld',    // HelloWorld页面标题
    'Database Test': 'Database Test', // 数据库测试页面标题
    'ES Connection Test': 'ElasticSearch Connection Test', // ES连接测试
    
    // 表单和数据
    '键': 'Key',                   // 数据键字段
    '值': 'Value',                 // 数据值字段
    '数据库操作 demo': 'Database Operations Demo', // 数据库操作演示
    
    // 消息提示
    '操作成功': 'Operation Successful',    // 成功提示
    '操作失败': 'Operation Failed',        // 失败提示
    '请求错误': 'Request Error',           // 请求错误提示
    
    // JSON编辑器相关
    'JSON编辑器': 'JSON Editor',
    '美化': 'Format',
    '压缩': 'Compress',
    '复制': 'Copy',
    '全部折叠': 'Collapse All',
    '全部展开': 'Expand All',
    'JSON输入': 'JSON Input',
    '自动格式化': 'Auto Format',
    '转换结果': 'Convert Result',
    '复制结果': 'Copy Result',
    '下载文件': 'Download File',
    '下载': 'Download',
    '没有可下载的内容': 'No content to download',
    '文件下载成功': 'File downloaded successfully',
    '导入': 'Import',
    '导入文件': 'Import File',
    '拖拽JSON文件到此处': 'Drag JSON file here',
    '请选择JSON或TXT文件': 'Please select JSON or TXT file',
    '文件大小不能超过5MB': 'File size cannot exceed 5MB',
    '文件内容为空': 'File content is empty',
    '文件内容不是有效的JSON格式，但已导入到编辑器': 'File content is not valid JSON format, but imported to editor',
    '文件导入成功': 'File imported successfully',
    '文件读取失败': 'File reading failed',
    'URL参数转JSON': 'URL Params to JSON',
    '输入URL': 'Input URL',
    '请输入完整的URL或仅查询参数部分': 'Please enter complete URL or query parameters only',
    '示例': 'Examples',
    '完整URL': 'Complete URL',
    '仅参数': 'Parameters Only',
    '解析结果': 'Parse Result',
    '解析后的JSON将显示在这里': 'Parsed JSON will be displayed here',
    '取消': 'Cancel',
    '应用到编辑器': 'Apply to Editor',
    'URL格式错误': 'URL format error',
    '参数解析失败': 'Parameter parsing failed',
    '没有可应用的内容': 'No content to apply',
    'URL参数已转换并应用到编辑器': 'URL parameters converted and applied to editor',
    'JSON格式错误，无法应用': 'JSON format error, cannot apply',
    'Demo': 'Demo',
    'Demo数据已加载': 'Demo data loaded',
    '行数': 'Lines',
    '字符数': 'Characters',
    'JSON有效': 'JSON Valid',
    'JSON无效': 'JSON Invalid',
    '格式化成功': 'Format Success',
    'JSON格式错误，无法格式化': 'JSON format error, unable to format',
    '压缩成功': 'Compress Success',
    'JSON格式错误，无法压缩': 'JSON format error, unable to compress',
    '已复制到剪贴板': 'Copied to clipboard',
    '复制失败': 'Copy failed',
    '已清空': 'Cleared',
    '转换失败': 'Convert failed',
    '转换结果已复制': 'Convert result copied',
    'URL参数': 'URL Parameters',
    
    // JSON可视化相关
    '可视化': 'Visualize',
    'JSON可视化编辑器': 'JSON Visual Editor',
    '导出JSON': 'Export JSON',
    '设置': 'Settings',
    '组件尺寸': 'Component Size',
    '显示根节点': 'Show Root Node',
    '默认展开': 'Default Expand',
    '显示边框': 'Show Border',
    '显示阴影': 'Show Shadow',
    '返回顶部': 'Back to Top',
    '字段名称映射': 'Field Name Mapping',
    '添加映射': 'Add Mapping',
    '字段名': 'Field Name',
    '显示名称': 'Display Name',
    '字段映射保存成功': 'Field mapping saved successfully',
    '已切换到可视化模式': 'Switched to visualization mode',
    '已切换回编辑器模式': 'Switched back to editor mode',
    'JSON导出成功': 'JSON exported successfully',
    '已打开可视化编辑器': 'Visual editor opened',
    '已同步可视化数据到编辑器': 'Visualization data synchronized to editor',
    '打开可视化编辑器失败': 'Failed to open visual editor'
};

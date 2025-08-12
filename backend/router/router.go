// ElasticView插件路由配置包 - 负责注册插件的HTTP接口路由
package router

import (
	"github.com/1340691923/eve-plugin-sdk-go/backend/web_engine" // 导入ElasticView插件SDK的Web引擎
)

// WebServer 结构体 - 插件Web服务器的核心结构
// 包含Web引擎和各种控制器的实例
type WebServer struct {
	engine *web_engine.WebEngine // ElasticView插件SDK提供的Web引擎实例
}

// NewWebServer 构造函数 - 使用依赖注入模式创建WebServer实例
// 参数 app: ElasticView插件SDK提供的Web引擎实例
// 返回值: 初始化完成的WebServer实例
func NewWebServer(app *web_engine.WebEngine) *WebServer {

	return &WebServer{
		engine: app, // 注入Web引擎
	}
}

// NewRouter 函数 - ElasticView插件路由注册的入口函数
// 这个函数会被主程序调用，用于注册插件的所有HTTP接口路由
// 参数 engine: ElasticView插件SDK提供的Web引擎实例
func NewRouter(engine *web_engine.WebEngine) {

}

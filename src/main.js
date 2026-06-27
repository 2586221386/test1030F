import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'

// 创建应用实例
const app = createApp(App)

// 将store添加到全局属性
app.config.globalProperties.$store = store

// 使用路由
app.use(router)

// 挂载应用
app.mount('#app')

// 导出应用实例以供其他地方使用
export default app
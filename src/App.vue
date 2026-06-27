<template>
  <div id="app">
    <nav class="navbar">
      <div class="nav-container">
        <router-link to="/" class="nav-logo">MelodySphere</router-link>
        <ul class="nav-menu">
          <li class="nav-item">
            <router-link to="/" class="nav-link">首页</router-link>
          </li>
          <li class="nav-item">
            <router-link to="/songs" class="nav-link">歌曲</router-link>
          </li>
          <li class="nav-item">
            <router-link to="/artists" class="nav-link">艺术家</router-link>
          </li>
          <li class="nav-item">
            <router-link to="/albums" class="nav-link">专辑</router-link>
          </li>
          <li class="nav-item">
            <router-link to="/playlists" class="nav-link">歌单</router-link>
          </li>
          <li class="nav-item">
            <router-link to="/chat" class="nav-link">消息</router-link>
          </li>
          <li class="nav-item">
            <router-link to="/search" class="nav-link">搜索</router-link>
          </li>
          <li class="nav-item" v-if="isAdmin">
            <router-link to="/admin" class="nav-link">管理员</router-link>
          </li>
        </ul>
        <div class="nav-auth">
          <template v-if="!isLoggedIn">
            <router-link to="/login" class="nav-link">登录</router-link>
            <router-link to="/register" class="nav-link">注册</router-link>
          </template>
          <div class="user-menu" v-else>
            <router-link to="/upload" class="nav-link" v-if="userId">上传</router-link>
            <router-link :to="'/profile/' + userId" class="nav-link">个人资料</router-link>
            <button @click="logout" class="logout-button">退出</button>
          </div>
        </div>
      </div>
    </nav>
    <AudioVisualizer />
    <main class="main-content">
      <router-view/>
    </main>
    <Player />
    <footer class="footer">
      <div class="footer-content">
        <p>&copy; 2025 MelodySphere. All rights reserved.</p>
      </div>
    </footer>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import Player from './components/Player.vue'
import AudioVisualizer from './components/AudioVisualizer.vue'
import store from './store'
import { userAPI } from './services/api'

export default {
  name: 'App',
  components: {
    Player,
    AudioVisualizer
  },
  setup() {
    const isLoggedIn = ref(false)
    const isAdmin = ref(false)
    const router = useRouter()
    const userId = computed(() => store.getState().user.data?.id)
    
    // 检查用户是否已登录
    const checkLoginStatus = async () => {
      const token = localStorage.getItem('token')
      isLoggedIn.value = !!token
      
      // 如果有token但store中没有用户数据，则尝试从服务器获取用户信息
      if (token && !store.getState().user.data?.id) {
        try {
          // 解析JWT token获取用户ID（简化处理）
          const payload = JSON.parse(atob(token.split('.')[1]))
          const userId = payload.userId
          
          // 获取用户详细信息
          const userResponse = await userAPI.getUserById(userId)
          
          // 更新全局状态
          store.setUser({
            id: userId,
            username: userResponse.data.username,
            email: userResponse.data.email,
            status: userResponse.data.status,
            ...userResponse.data
          })
          
          // 检查是否为管理员（status为0表示管理员）
          isAdmin.value = userResponse.data.status === 0
        } catch (error) {
          console.error('获取用户信息失败:', error)
          // 如果获取失败，清除无效的token
          localStorage.removeItem('token')
          isLoggedIn.value = false
          isAdmin.value = false
        }
      } else if (token && store.getState().user.data?.id) {
        // 如果已经有用户数据，直接检查是否为管理员
        isAdmin.value = store.getState().user.data?.status === 0
      }
    }
    
    const logout = () => {
      // 清除token
      localStorage.removeItem('token')
      // 清除用户状态
      store.clearUser()
      // 更新登录状态
      isLoggedIn.value = false
      isAdmin.value = false
      // 跳转到首页
      router.push({ name: 'home' })
    }
    
    // 组件挂载时检查登录状态
    onMounted(() => {
      checkLoginStatus()
    })
    
    // 监听路由变化时也检查登录状态
    router.afterEach(() => {
      checkLoginStatus()
    })
    
    return {
      isLoggedIn,
      logout,
      userId,
      store,
      isAdmin
    }
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#app {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
}

.navbar {
  background-color: #191414;
  color: white;
  padding: 0;
  position: sticky;
  top: 0;
  z-index: 1000;
}

.nav-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 30px;
  max-width: 1200px;
  margin: 0 auto;
}

.nav-logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #1db954;
  text-decoration: none;
}

.nav-menu {
  display: flex;
  list-style: none;
  gap: 20px;
}

.nav-item .nav-link {
  color: white;
  text-decoration: none;
  font-size: 1rem;
  transition: color 0.3s;
}

.nav-item .nav-link:hover {
  color: #1db954;
}

.nav-auth {
  display: flex;
  align-items: center;
  gap: 15px;
}

.nav-auth .nav-link {
  color: white;
  text-decoration: none;
  font-size: 1rem;
  transition: color 0.3s;
}

.nav-auth .nav-link:hover {
  color: #1db954;
}

.user-menu {
  display: flex;
  align-items: center;
  gap: 15px;
}

.logout-button {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-size: 1rem;
  transition: color 0.3s;
}

.logout-button:hover {
  color: #1db954;
}

.main-content {
  min-height: calc(100vh - 140px);
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
  padding-bottom: 80px; /* 为播放器留出空间 */
}

.footer {
  background-color: #f5f5f5;
  padding: 20px 0;
  text-align: center;
  margin-top: auto;
}

.footer-content p {
  color: #666;
  margin: 0;
}

@media (max-width: 768px) {
  .nav-container {
    flex-direction: column;
    gap: 15px;
  }
  
  .nav-menu {
    gap: 10px;
  }
  
  .nav-auth {
    gap: 10px;
  }
  
  .main-content {
    padding: 10px;
    padding-bottom: 80px;
  }
}
</style>

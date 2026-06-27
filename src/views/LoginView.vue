<template>
  <div class="login-container">
    <div class="login-form">
      <h2>登录</h2>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username" 
            v-model="loginForm.username" 
            required
          />
        </div>
        
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="loginForm.password" 
            required
          />
        </div>
        
        <button type="submit" class="login-button">登录</button>
      </form>
      
      <div class="register-link">
        <p>还没有账号？<router-link to="/register">立即注册</router-link></p>
      </div>
    </div>
  </div>
</template>

<script>
import { authAPI } from '@/services/api'
import store from '@/store'
import { userAPI } from '@/services/api'

export default {
  name: 'LoginView',
  data() {
    return {
      loginForm: {
        username: '',
        password: ''
      }
    }
  },
  methods: {
    async handleLogin() {
      try {
        const response = await authAPI.login(this.loginForm)
        // 保存token到localStorage
        localStorage.setItem('token', response.data.token)
        
        // 获取用户详细信息
        const userResponse = await userAPI.getUserById(response.data.id)
        
        console.log('登录响应:', response);
        console.log('用户详细信息:', userResponse);
        
        // 检查用户状态，如果用户被封禁则提示错误
        if (userResponse.data.status === 2) {
          // 清除已保存的token和用户信息
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          alert('封禁用户，不可登录，请联系管理员解封！')
          return
        }
        
        // 更新全局状态
        store.setUser({
          id: response.data.id,
          username: response.data.username,
          email: response.data.email,
          ...userResponse.data
        })
        
        // 同时保存用户信息到localStorage
        const userData = {
          id: response.data.id,
          username: response.data.username,
          email: response.data.email,
          ...userResponse.data
        };
        localStorage.setItem('user', JSON.stringify(userData));
        
        // 跳转到首页
        this.$router.push({ name: 'home' })
      } catch (error) {
        console.error('登录失败:', error)
        alert('登录失败，请检查用户名和密码')
      }
    }
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 100px);
  padding: 20px;
}

.login-form {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.login-form h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #555;
}

.form-group input {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 1rem;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #1db954;
}

.login-button {
  width: 100%;
  padding: 12px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 5px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
}

.login-button:hover {
  background-color: #1ed760;
}

.register-link {
  text-align: center;
  margin-top: 20px;
}

.register-link a {
  color: #1db954;
  text-decoration: none;
}

.register-link a:hover {
  text-decoration: underline;
}
</style>
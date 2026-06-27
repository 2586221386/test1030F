<template>
  <div class="register-container">
    <div class="register-form">
      <h2>注册</h2>
      <form @submit.prevent="handleRegister">
        <div class="form-group">
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username" 
            v-model="registerForm.username" 
            required
          />
        </div>
        
        <div class="form-group">
          <label for="email">邮箱</label>
          <div class="input-group">
            <input 
              type="email" 
              id="email" 
              v-model="registerForm.email" 
              required
              :disabled="isSendingCode || isCountingDown"
            />
            <button 
              type="button" 
              class="send-code-btn"
              :disabled="isSendingCode || isCountingDown || !isValidEmail"
              @click="sendVerificationCode"
            >
              {{ isCountingDown ? `${countDown}秒后重发` : (isSendingCode ? '发送中...' : '发送验证码') }}
            </button>
          </div>
        </div>
        
        <div class="form-group">
          <label for="verificationCode">验证码</label>
          <input 
            type="text" 
            id="verificationCode" 
            v-model="registerForm.verificationCode" 
            required
            maxlength="6"
          />
        </div>
        
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="registerForm.password" 
            required
          />
        </div>
        
        <div class="form-group">
          <label for="confirmPassword">确认密码</label>
          <input 
            type="password" 
            id="confirmPassword" 
            v-model="registerForm.confirmPassword" 
            required
          />
        </div>
        
        <button type="submit" class="register-button">注册</button>
      </form>
      
      <div class="login-link">
        <p>已有账号？<router-link to="/login">立即登录</router-link></p>
      </div>
    </div>
  </div>
</template>

<script>
import { authAPI } from '@/services/api'

export default {
  name: 'RegisterView',
  data() {
    return {
      registerForm: {
        username: '',
        email: '',
        verificationCode: '',
        password: '',
        confirmPassword: ''
      },
      isSendingCode: false,
      isCountingDown: false,
      countDown: 60,
      timer: null
    }
  },
  computed: {
    isValidEmail() {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(this.registerForm.email);
    }
  },
  methods: {
    async sendVerificationCode() {
      if (!this.registerForm.email) {
        alert('请输入邮箱地址');
        return;
      }
      
      if (!this.isValidEmail) {
        alert('请输入有效的邮箱地址');
        return;
      }
      
      this.isSendingCode = true;
      try {
        // 调用API发送验证码
        const response = await authAPI.sendVerificationCode(this.registerForm.email);
        console.log('验证码发送响应:', response);
        alert('验证码已发送，请查看邮箱');
        
        // 开始倒计时
        this.startCountDown();
      } catch (error) {
        console.error('发送验证码失败:', error);
        // 优化提示信息
        if (error.response?.status === 400 && error.response?.data === '验证码已发送，请查看邮箱') {
          alert('验证码已发送，请查看邮箱（如未收到请检查垃圾箱或等待5分钟后重试）');
          // 即使提示已发送，也启动倒计时防止频繁点击
          this.startCountDown();
        } else {
          alert('发送验证码失败: ' + (error.response?.data || '未知错误'));
        }
      } finally {
        this.isSendingCode = false;
      }
    },
    
    startCountDown() {
      this.isCountingDown = true;
      this.countDown = 60;
      
      this.timer = setInterval(() => {
        this.countDown--;
        if (this.countDown <= 0) {
          this.stopCountDown();
        }
      }, 1000);
    },
    
    stopCountDown() {
      this.isCountingDown = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    },
    
    async handleRegister() {
      // 检查密码是否匹配
      if (this.registerForm.password !== this.registerForm.confirmPassword) {
        alert('密码不匹配');
        return;
      }
      
      // 检查验证码是否已输入
      if (!this.registerForm.verificationCode) {
        alert('请输入验证码');
        return;
      }
      
      try {
        // 准备注册数据
        const registerData = {
          username: this.registerForm.username,
          email: this.registerForm.email,
          verificationCode: this.registerForm.verificationCode,
          password: this.registerForm.password
        };
        
        // 调用API进行注册
        await authAPI.register(registerData);
        alert('注册成功');
        // 跳转到登录页面
        this.$router.push({ name: 'login' });
      } catch (error) {
        console.error('注册失败:', error);
        alert('注册失败: ' + (error.response?.data || '未知错误'));
      }
    }
  },
  
  beforeUnmount() {
    // 组件销毁前清除定时器
    if (this.timer) {
      clearInterval(this.timer);
    }
  }
}
</script>

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 100px);
  padding: 20px;
}

.register-form {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.register-form h2 {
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

.input-group {
  display: flex;
  gap: 10px;
}

.input-group input {
  flex: 1;
}

.send-code-btn {
  padding: 12px 15px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 5px;
  font-size: 0.9rem;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.3s;
}

.send-code-btn:hover:not(:disabled) {
  background-color: #1ed760;
}

.send-code-btn:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.register-button {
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

.register-button:hover {
  background-color: #1ed760;
}

.login-link {
  text-align: center;
  margin-top: 20px;
}

.login-link a {
  color: #1db954;
  text-decoration: none;
}

.login-link a:hover {
  text-decoration: underline;
}
</style>
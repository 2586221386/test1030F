<template>
  <div class="admin-section">
    <h2>用户管理</h2>
    
    <!-- 搜索和筛选区域 -->
    <div class="search-filter-section">
      <div class="search-box">
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索用户名/邮箱/手机号" 
          @keyup.enter="searchUsers"
        />
        <button @click="searchUsers">搜索</button>
      </div>
      
      <div class="filter-section">
        <label>状态筛选:</label>
        <select v-model="statusFilter" @change="filterUsers">
          <option value="">全部</option>
          <option value="0">管理员</option>
          <option value="1">正常用户</option>
          <option value="2">已封禁</option>
        </select>
        
        <label>注册时间:</label>
        <select v-model="timeFilter" @change="filterUsers">
          <option value="">全部时间</option>
          <option value="week">最近一周</option>
          <option value="month">最近一个月</option>
          <option value="threeMonths">最近三个月</option>
        </select>
      </div>
      
      <!-- 批量操作按钮 -->
      <div class="bulk-actions" v-if="selectedUsers.length > 0">
        <span>已选择 {{ selectedUsers.length }} 个用户</span>
        <button @click="bulkEnable" class="bulk-enable-btn">批量启用</button>
        <button @click="bulkDisable" class="bulk-disable-btn">批量禁用</button>
        <button @click="clearSelection" class="clear-selection-btn">取消选择</button>
      </div>
    </div>
    
    <!-- 添加用户按钮 -->
    <div class="add-user-section">
      <button @click="showAddUserModal" class="add-user-btn">添加用户</button>
    </div>
    
    <div v-if="users.length === 0" class="no-data">
      暂无用户数据
    </div>
    <div v-else>
      <div 
        v-for="user in users" 
        :key="user.id" 
        class="user-item"
        :class="{ selected: selectedUsers.includes(user.id) }"
      >
        <!-- 用户选择复选框 -->
        <div class="user-selection">
          <input 
            type="checkbox" 
            :value="user.id" 
            v-model="selectedUsers"
          />
        </div>
        
        <div class="user-info">
          <h3>{{ user.username }}</h3>
          <p>ID: {{ user.id }}</p>
          <p>邮箱: {{ user.email || '未提供' }}</p>
          <p>手机号: {{ user.phone || '未提供' }}</p>
          <p>注册时间: {{ formatDate(user.createTime) }}</p>
          <p>最后登录: {{ user.lastLogin ? formatDate(user.lastLogin) : '从未登录' }}</p>
          <p>状态: 
            <span v-if="user.status === 0" class="status-admin">管理员</span>
            <span v-else-if="user.status === 1" class="status-active">正常</span>
            <span v-else-if="user.status === 2" class="status-banned">已封禁</span>
            <span v-else>未知</span>
          </p>
        </div>
        <div class="user-actions">
          <button @click="viewUserDetails(user.id)" class="view-details-btn">
            查看详情
          </button>
          <button @click="editUser(user)" class="edit-btn">
            编辑
          </button>
          <button 
            v-if="user.status !== 0" 
            @click="resetPassword(user.id)" 
            class="reset-password-btn"
          >
            重置密码
          </button>
          <button 
            v-if="user.status !== 0" 
            @click="deleteUser(user.id)" 
            class="delete-btn"
          >
            删除
          </button>
          <button 
            v-if="user.status === 1" 
            @click="banUser(user.id)" 
            class="ban-btn"
          >
            禁用用户
          </button>
          <button 
            v-else-if="user.status === 2" 
            @click="unbanUser(user.id)" 
            class="unban-btn"
          >
            启用用户
          </button>
        </div>
      </div>
      <div class="pagination">
        <button 
          @click="fetchUsers(currentUsersPage - 1)" 
          :disabled="currentUsersPage <= 0"
        >
          上一页
        </button>
        <span>第 {{ currentUsersPage + 1 }} 页，共 {{ totalPages }} 页</span>
        <button 
          @click="fetchUsers(currentUsersPage + 1)" 
          :disabled="currentUsersPage >= totalPages - 1"
        >
          下一页
        </button>
      </div>
    </div>
    
    <!-- 添加/编辑用户模态框 -->
    <div v-if="showUserModal" class="modal-overlay" @click="closeUserModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>{{ editingUser ? '编辑用户' : '添加用户' }}</h2>
          <button class="close-button" @click="closeUserModal">×</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="saveUser">
            <div class="form-group">
              <label for="username">用户名</label>
              <input 
                type="text" 
                id="username" 
                v-model="currentUser.username" 
                required
              />
            </div>
            
            <div class="form-group">
              <label for="email">邮箱</label>
              <input 
                type="email" 
                id="email" 
                v-model="currentUser.email"
              />
            </div>
            
            <div v-if="!editingUser" class="form-group">
              <label for="password">密码</label>
              <input 
                type="password" 
                id="password" 
                v-model="currentUser.password" 
                required
              />
            </div>
            
            <div class="form-group">
              <label for="phone">手机号</label>
              <input 
                type="tel" 
                id="phone" 
                v-model="currentUser.phone"
              />
            </div>
            
            <div class="form-group">
              <label for="avatar">头像上传</label>
              <input 
                type="file" 
                id="avatar" 
                @change="handleAvatarUpload"
                accept="image/*"
              />
              <div v-if="currentUser.avatar" class="current-avatar">
                <img 
                  :src="getAvatarUrl(currentUser.avatar)" 
                  alt="当前头像" 
                  @error="handleImageError"
                />
                <p>当前头像</p>
              </div>
            </div>
            
            <div class="form-group">
              <label for="bio">个人介绍</label>
              <textarea 
                id="bio" 
                v-model="currentUser.bio"
                rows="6"
                placeholder="请输入个人介绍"
              ></textarea>
            </div>
            
            <div class="form-group">
              <label for="status">用户状态</label>
              <select id="status" v-model="currentUser.status">
                <option value="1">正常用户</option>
                <option value="2">封禁用户</option>
                <option value="0">管理员</option>
              </select>
            </div>
            
            <div class="form-actions">
              <button type="button" @click="closeUserModal" class="cancel-btn">
                取消
              </button>
              <button type="submit" class="save-btn">
                保存
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    
    <!-- 用户详情模态框 -->
    <UserDetailsModal 
      :user-id="detailUserId" 
      :visible="showUserDetailsModal"
      @close="closeUserDetailsModal"
    />
  </div>
</template>

<script>
import { adminAPI, userAPI } from '@/services/api';
import UserDetailsModal from '@/components/admin/UserDetailsModal.vue';

export default {
  name: 'UserManagement',
  components: {
    UserDetailsModal
  },
  data() {
    return {
      users: [],
      currentUsersPage: 0,
      pageSize: 10,
      totalPages: 0, // 总页数
      totalElements: 0, // 总元素数
      
      // 搜索和筛选相关
      searchKeyword: '',
      statusFilter: '',
      timeFilter: '',
      
      // 批量操作相关
      selectedUsers: [],
      
      // 用户详情相关
      showUserDetailsModal: false,
      detailUserId: null,
      
      // 用户管理相关数据
      showUserModal: false,
      editingUser: null,
      currentUser: {
        username: '',
        email: '',
        password: '', // 添加密码字段
        phone: '',
        status: 1,
        avatar: '',
        bio: ''
      },
      avatarFile: null
    };
  },
  methods: {
    async fetchUsers(page = 0) {
      try {
        const params = {
          page,
          size: this.pageSize,
          keyword: this.searchKeyword || undefined,
          status: this.statusFilter || undefined,
          timeFilter: this.timeFilter || undefined
        };
        
        const response = await adminAPI.getAllUsers(params);
        this.users = response.data.content;
        this.currentUsersPage = page;
        this.totalPages = response.data.totalPages;
        this.totalElements = response.data.totalElements;
        
        // 通知父组件更新用户数据
        this.$emit('update-users', this.users);
      } catch (error) {
        console.error('获取用户列表失败:', error);
      }
    },
    
    async searchUsers() {
      this.currentUsersPage = 0;
      await this.fetchUsers(0);
    },
    
    filterUsers() {
      this.currentUsersPage = 0;
      this.fetchUsers(0);
    },
    
    async banUser(userId) {
      if (!confirm('确定要禁用该用户吗？')) return;
      
      try {
        await adminAPI.banUser(userId);
        alert('用户已禁用');
        // 重新加载用户列表
        await this.fetchUsers(this.currentUsersPage);
      } catch (error) {
        console.error('禁用用户失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async unbanUser(userId) {
      if (!confirm('确定要启用该用户吗？')) return;
      
      try {
        await adminAPI.unbanUser(userId);
        alert('用户已启用');
        // 重新加载用户列表
        await this.fetchUsers(this.currentUsersPage);
      } catch (error) {
        console.error('启用用户失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async resetPassword(userId) {
      const newPassword = prompt('请输入新密码：');
      if (!newPassword) return;
      
      try {
        await adminAPI.resetUserPassword(userId, newPassword);
        alert('密码已重置');
      } catch (error) {
        console.error('重置密码失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async deleteUser(userId) {
      if (!confirm('确定要删除该用户吗？此操作不可恢复！')) return;
      
      try {
        await adminAPI.deleteUser(userId);
        alert('用户已删除');
        // 重新加载用户列表
        await this.fetchUsers(this.currentUsersPage);
      } catch (error) {
        console.error('删除用户失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    showAddUserModal() {
      this.editingUser = null;
      this.currentUser = {
        username: '',
        email: '',
        password: '', // 初始化密码字段
        phone: '',
        status: 1,
        avatar: '',
        bio: ''
      };
      this.avatarFile = null;
      this.showUserModal = true;
    },
    
    editUser(user) {
      this.editingUser = user;
      this.currentUser = { ...user };
      // 编辑时不需要密码字段
      delete this.currentUser.password;
      this.avatarFile = null;
      this.showUserModal = true;
    },
    
    closeUserModal() {
      this.showUserModal = false;
      this.editingUser = null;
      this.avatarFile = null;
    },
    
    handleAvatarUpload(event) {
      const file = event.target.files[0];
      if (file) {
        this.avatarFile = file;
      }
    },
    
    getAvatarUrl(avatarPath) {
      if (!avatarPath) return '/avatars/test.jpg';
      // 如果是相对路径，添加基础URL
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${avatarPath}`;
      }
      return avatarPath;
    },
    
    handleImageError(event) {
      // 当图片加载失败时，使用默认图片
      const target = event.target;
      if (target.src.endsWith('/avatars/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return;
      }
      target.src = '/avatars/test.jpg';
    },
    
    async saveUser() {
      try {
        // 添加用户时检查密码
        if (!this.editingUser && (!this.currentUser.password || this.currentUser.password.length === 0)) {
          alert('请输入密码');
          return;
        }
        
        if (this.editingUser) {
          // 更新用户信息
          await userAPI.updateUser(this.editingUser.id, this.currentUser);
          alert('用户信息已更新');
        } else {
          // 创建新用户
          await userAPI.createUser(this.currentUser);
          alert('用户已创建');
        }
        
        // 如果选择了新的头像文件，则上传头像
        if (this.avatarFile && this.editingUser) {
          const formData = new FormData();
          formData.append('avatar', this.avatarFile);
          
          try {
            await adminAPI.updateUserAvatar(this.editingUser.id, formData);
            alert('头像已更新');
          } catch (avatarError) {
            console.error('上传头像失败:', avatarError);
            alert('头像上传失败，请稍后重试');
          }
        } else if (this.avatarFile && !this.editingUser) {
          alert('用户创建成功，但头像需要在创建后单独上传');
        }
        
        // 关闭模态框
        this.closeUserModal();
        
        // 重新加载用户列表
        await this.fetchUsers(this.currentUsersPage);
      } catch (error) {
        console.error('保存用户失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    viewUserDetails(userId) {
      this.detailUserId = userId;
      this.showUserDetailsModal = true;
    },
    
    closeUserDetailsModal() {
      this.showUserDetailsModal = false;
      this.detailUserId = null;
    },
    
    async bulkEnable() {
      if (!confirm(`确定要启用选中的 ${this.selectedUsers.length} 个用户吗？`)) return;
      
      try {
        await adminAPI.bulkEnableUsers(this.selectedUsers);
        alert('用户已批量启用');
        this.clearSelection();
        // 重新加载用户列表
        await this.fetchUsers(this.currentUsersPage);
      } catch (error) {
        console.error('批量启用用户失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async bulkDisable() {
      if (!confirm(`确定要禁用选中的 ${this.selectedUsers.length} 个用户吗？`)) return;
      
      try {
        await adminAPI.bulkDisableUsers(this.selectedUsers);
        alert('用户已批量禁用');
        this.clearSelection();
        // 重新加载用户列表
        await this.fetchUsers(this.currentUsersPage);
      } catch (error) {
        console.error('批量禁用用户失败:', error);
        alert('操作失败，请重试');
      }
    },

    clearSelection() {
      this.selectedUsers = [];
    },
    
    formatDate(dateString) {
      if (!dateString) return '未知';
      const date = new Date(dateString);
      return date.toLocaleString('zh-CN');
    }
  },
  mounted() {
    this.fetchUsers();
  }
};
</script>

<style scoped>
.admin-section {
  padding: 20px 0;
}

.search-filter-section {
  margin-bottom: 20px;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 5px;
  background-color: #f9f9f9;
}

.search-box {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.search-box input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 3px;
}

.search-box button {
  padding: 8px 15px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.filter-section {
  display: flex;
  gap: 15px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 15px;
}

.filter-section label {
  font-weight: bold;
  color: #333;
}

.filter-section select {
  padding: 6px 10px;
  border: 1px solid #ddd;
  border-radius: 3px;
}

.bulk-actions {
  padding: 10px;
  background-color: #e9ecef;
  border-radius: 3px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.bulk-enable-btn {
  background-color: #28a745;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
}

.bulk-disable-btn {
  background-color: #dc3545;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
}

.clear-selection-btn {
  background-color: #6c757d;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
}

.user-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 5px;
  margin-bottom: 10px;
}

.user-item.selected {
  background-color: #e6f7ff;
  border-color: #1890ff;
}

.user-selection {
  margin-right: 15px;
}

.user-info {
  flex: 1;
}

.user-info h3 {
  margin: 0 0 5px 0;
}

.user-info p {
  margin: 2px 0;
  color: #666;
}

.user-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.user-actions button {
  padding: 6px 10px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 13px;
}

.view-details-btn {
  background-color: #17a2b8;
  color: white;
}

.edit-btn {
  background-color: #007bff;
  color: white;
}

.reset-password-btn {
  background-color: #ffc107;
  color: #212529;
}

.delete-btn {
  background-color: #dc3545;
  color: white;
}

.ban-btn {
  background-color: #fd7e14;
  color: white;
}

.unban-btn {
  background-color: #28a745;
  color: white;
}

.add-user-btn {
  background-color: #28a745;
  color: white;
  margin-bottom: 20px;
  padding: 8px 15px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 14px;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  margin-top: 20px;
}

.pagination button {
  padding: 5px 10px;
}

.no-data {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.status-admin {
  color: #007bff;
  font-weight: bold;
}

.status-active {
  color: #28a745;
  font-weight: bold;
}

.status-banned {
  color: #dc3545;
  font-weight: bold;
}

/* 模态框样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h2 {
  margin: 0;
  color: #333;
}

.close-button {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #999;
}

.modal-body {
  padding: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
  color: #333;
}

.form-group input, .form-group select, .form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  box-sizing: border-box;
}

.current-avatar {
  margin-top: 10px;
  text-align: center;
}

.current-avatar img {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid #ddd;
}

.current-avatar p {
  margin: 5px 0 0 0;
  font-size: 12px;
  color: #666;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.cancel-btn {
  background-color: #6c757d;
  color: white;
  padding: 8px 15px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 14px;
}

.save-btn {
  background-color: #007bff;
  color: white;
  padding: 8px 15px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 14px;
}

.add-user-section {
  margin-bottom: 20px;
}
</style>
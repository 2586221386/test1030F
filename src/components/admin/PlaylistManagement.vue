<template>
  <div class="admin-section">
    <h2>歌单管理</h2>
    
    <!-- 搜索和筛选区域 -->
    <div class="search-filter-section">
      <div class="search-box">
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索歌单名" 
          @keyup.enter="searchPlaylists"
        />
        <button @click="searchPlaylists">搜索</button>
      </div>
      
      <div class="filter-section">
        <label>公开状态:</label>
        <select v-model="publicFilter" @change="filterPlaylists">
          <option value="">全部</option>
          <option value="true">公开</option>
          <option value="false">私密</option>
        </select>
      </div>
    </div>
    
    <!-- 歌单列表 -->
    <div v-if="playlists.length === 0" class="no-data">
      暂无歌单数据
    </div>
    <div v-else>
      <div class="table-container">
        <table class="playlists-table">
          <thead>
            <tr>
              <th>歌单名</th>
              <th>创建者</th>
              <th>包含歌曲数</th>
              <th>创建时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="playlist in playlists" :key="playlist.id">
              <td>{{ playlist.name }}</td>
              <td>{{ getCreatorName(playlist.creatorId) }}</td>
              <td>{{ playlist.songCount || 0 }}</td>
              <td>{{ formatDate(playlist.createTime) }}</td>
              <td>
                <span v-if="getIsPublic(playlist) === true" class="status-public">公开</span>
                <span v-else-if="getIsPublic(playlist) === false" class="status-private">私密</span>
                <span v-else>未知</span>
              </td>
              <td class="actions">
                <button @click="editPlaylist(playlist)" class="edit-btn">
                  编辑
                </button>
                <button @click="deletePlaylist(playlist)" class="delete-btn">
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <div class="pagination">
        <button 
          @click="fetchPlaylists(currentPage - 1)" 
          :disabled="currentPage <= 0"
        >
          上一页
        </button>
        <span>第 {{ currentPage + 1 }} 页</span>
        <button 
          @click="fetchPlaylists(currentPage + 1)" 
          :disabled="playlists.length < pageSize"
        >
          下一页
        </button>
      </div>
    </div>
    
    <!-- 编辑歌单模态框 -->
    <div v-if="showEditModal" class="modal-overlay" @click="closeEditModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>编辑歌单信息</h2>
          <button class="close-button" @click="closeEditModal">×</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="savePlaylist">
            <div class="form-group">
              <label for="name">歌单名</label>
              <input 
                type="text" 
                id="name" 
                v-model="currentPlaylist.name" 
                required
              />
            </div>
            
            <div class="form-group">
              <label for="description">描述</label>
              <textarea 
                id="description" 
                v-model="currentPlaylist.description"
                rows="3"
              ></textarea>
            </div>
            
            <div class="form-group">
              <label for="isPublic">公开状态</label>
              <select id="isPublic" v-model="currentPlaylist.isPublic">
                <option :value="true">公开</option>
                <option :value="false">私密</option>
              </select>
            </div>
            
            <div class="form-group">
              <label for="cover">封面上传</label>
              <input 
                type="file" 
                id="cover" 
                @change="handleCoverChange"
                accept="image/*"
              />
              <div v-if="currentPlaylist.cover" class="current-cover">
                <img 
                  :src="getFullCoverUrl(currentPlaylist.cover)" 
                  alt="当前封面" 
                  @error="handleImageError"
                />
                <p>当前封面</p>
              </div>
            </div>
            
            <div class="form-actions">
              <button type="button" @click="closeEditModal" class="cancel-btn">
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
  </div>
</template>

<script>
import { adminAPI, userAPI } from '@/services/api';

export default {
  name: 'PlaylistManagement',
  data() {
    return {
      playlists: [],
      users: new Map(), // 缓存用户信息
      currentPage: 0,
      pageSize: 10,
      
      // 搜索和筛选相关
      searchKeyword: '',
      publicFilter: '',
      
      // 编辑相关
      showEditModal: false,
      editingPlaylist: null,
      currentPlaylist: {
        name: '',
        description: '',
        isPublic: true
      },
      coverFile: null
    };
  },
  methods: {
    async fetchPlaylists(page = 0) {
      try {
        const params = {
          page,
          size: this.pageSize,
          keyword: this.searchKeyword || undefined,
          isPublic: this.publicFilter !== '' ? this.publicFilter === 'true' : undefined
        };
        
        const response = await adminAPI.getAllPlaylists(params);
        this.playlists = response.data.content;
        this.currentPage = page;
        
        // 获取创建者信息
        for (const playlist of this.playlists) {
          if (!this.users.has(playlist.creatorId)) {
            try {
              const userResponse = await userAPI.getUserById(playlist.creatorId);
              this.users.set(playlist.creatorId, userResponse.data.username);
            } catch (error) {
              console.error('获取用户信息失败:', error);
              this.users.set(playlist.creatorId, '未知用户');
            }
          }
        }
      } catch (error) {
        console.error('获取歌单列表失败:', error);
      }
    },
    
    handleImageError(event) {
      // 当图片加载失败时，使用默认图片
      const target = event.target;
      if (target.src.endsWith('/covers/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return;
      }
      target.src = '/covers/test.jpg';
    },
    
    // 添加一个新的方法来处理图片路径
    getFullCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg';
      
      // 如果是完整的URL，直接返回
      if (coverPath.startsWith('http://') || coverPath.startsWith('https://')) {
        return coverPath;
      }
      
      // 构造完整的URL路径
      const baseUrl = window.location.origin.replace(':8084', ':8080');
      // 如果路径以/开头，直接拼接
      if (coverPath.startsWith('/')) {
        return `${baseUrl}${coverPath}`;
      }
      // 否则添加/
      return `${baseUrl}/${coverPath}`;
    },
    
    async searchPlaylists() {
      this.currentPage = 0;
      await this.fetchPlaylists(0);
    },
    
    filterPlaylists() {
      this.currentPage = 0;
      this.fetchPlaylists(0);
    },
    
    getCreatorName(creatorId) {
      return this.users.get(creatorId) || '加载中...';
    },
    
    // 处理 isPublic 字段，确保其为布尔值
    getIsPublic(playlist) {
      // 注意：后端返回的字段名是 public，不是 isPublic
      const isPublic = playlist.public;
      
      // 处理严格的布尔值
      if (isPublic === true) return true;
      if (isPublic === false) return false;
      
      // 处理数字类型值 (包括数字 0 和 1)
      if (typeof isPublic === 'number') {
        return isPublic !== 0;  // 只有当值为 0 时才返回 false
      }
      
      // 处理字符串类型值
      if (typeof isPublic === 'string') {
        // 处理字符串数字
        if (isPublic === '1') return true;
        if (isPublic === '0') return false;
        // 处理字符串布尔值
        if (isPublic.toLowerCase() === 'true') return true;
        if (isPublic.toLowerCase() === 'false') return false;
      }
      
      // 处理数字字符串
      if (typeof isPublic === 'string' && !isNaN(isPublic)) {
        return Number(isPublic) !== 0;  // 只有当值为 0 时才返回 false
      }
      
      // 特殊处理 null 或 undefined
      if (isPublic == null) {
        return true;  // 默认为公开
      }
      
      // 默认值 - 公开
      return true;
    },

    async deletePlaylist(playlist) {
      if (!confirm(`确定要删除歌单 "${playlist.name}" 吗？此操作不可恢复！`)) return;
      
      try {
        await adminAPI.deletePlaylist(playlist.id);
        alert('歌单已删除');
        // 重新加载歌单列表
        await this.fetchPlaylists(this.currentPage);
      } catch (error) {
        console.error('删除歌单失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    editPlaylist(playlist) {
      this.editingPlaylist = playlist;
      // 确保isPublic字段是布尔值
      this.currentPlaylist = { 
        ...playlist,
        isPublic: this.getIsPublic(playlist),
        // 确保cover字段正确传递
        cover: playlist.cover || null
      };
      this.coverFile = null;
      this.showEditModal = true;
    },
    
    closeEditModal() {
      this.showEditModal = false;
      this.editingPlaylist = null;
      this.coverFile = null;
    },
    
    handleCoverChange(event) {
      const file = event.target.files[0];
      if (file) {
        this.coverFile = file;
      }
    },
    
    async savePlaylist() {
      try {
        // 更新歌单信息
        const updatedPlaylist = {
          name: this.currentPlaylist.name,
          description: this.currentPlaylist.description,
          isPublic: this.currentPlaylist.isPublic === true
        };
        
        // 先更新歌单基本信息
        await adminAPI.updatePlaylist(this.editingPlaylist.id, updatedPlaylist);
        
        // 如果选择了新的封面文件，则上传封面
        if (this.coverFile) {
          const formData = new FormData();
          formData.append('cover', this.coverFile);
          
          try {
            await adminAPI.updatePlaylistCover(this.editingPlaylist.id, formData);
            alert('歌单信息和封面已更新');
          } catch (avatarError) {
            console.error('上传封面失败:', avatarError);
            alert('封面上传失败，请稍后重试');
          }
        } else {
          alert('歌单信息已更新');
        }
        
        // 关闭模态框
        this.closeEditModal();
        
        // 重新加载歌单列表
        await this.fetchPlaylists(this.currentPage);
      } catch (error) {
        console.error('保存歌单信息失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    formatDate(dateString) {
      if (!dateString) return '未知';
      const date = new Date(dateString);
      return date.toLocaleDateString('zh-CN');
    }
  },
  mounted() {
    this.fetchPlaylists();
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

.table-container {
  overflow-x: auto;
}

.playlists-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 20px;
}

.playlists-table th,
.playlists-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.playlists-table th {
  background-color: #f8f9fa;
  font-weight: bold;
  color: #333;
}

.playlists-table tbody tr:hover {
  background-color: #f5f5f5;
}

.actions {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.actions button {
  padding: 4px 8px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
}

.edit-btn {
  background-color: #007bff;
  color: white;
}

.delete-btn {
  background-color: #dc3545;
  color: white;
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

.status-public {
  color: #28a745;
  font-weight: bold;
}

.status-private {
  color: #6c757d;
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

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  box-sizing: border-box;
}

.current-cover {
  margin-top: 10px;
  text-align: center;
}

.current-cover img {
  width: 120px;
  height: 120px;
  object-fit: cover;
  border: 1px solid #ddd;
}

.current-cover p {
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
</style>
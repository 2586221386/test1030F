<template>
  <div class="admin-section">
    <h2>歌曲管理</h2>
    
    <!-- 搜索和筛选区域 -->
    <div class="search-filter-section">
      <div class="search-box">
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索歌曲名/歌手名" 
          @keyup.enter="searchSongs"
        />
        <button @click="searchSongs">搜索</button>
      </div>
      
      <div class="filter-section">
        <label>状态筛选:</label>
        <select v-model="statusFilter" @change="filterSongs">
          <option value="">全部</option>
          <option value="0">待审核</option>
          <option value="1">已上线</option>
          <option value="2">已下架</option>
        </select>
        
        <label>上传时间:</label>
        <select v-model="timeFilter" @change="filterSongs">
          <option value="">全部时间</option>
          <option value="week">最近一周</option>
          <option value="month">最近一个月</option>
          <option value="threeMonths">最近三个月</option>
        </select>
      </div>
    </div>
    
    <!-- 歌曲列表 -->
    <div v-if="songs.length === 0" class="no-data">
      暂无歌曲数据
    </div>
    <div v-else>
      <div class="table-container">
        <table class="songs-table">
          <thead>
            <tr>
              <th>
                <input 
                  type="checkbox" 
                  v-model="isSelectAll" 
                  @change="toggleSelectAll"
                />
              </th>
              <th>歌曲名</th>
              <th>歌手</th>
              <th>专辑</th>
              <th>时长</th>
              <th>上传者</th>
              <th>上传时间</th>
              <th>状态</th>
              <th>播放量</th>
              <th>喜欢数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="song in songs" :key="song.id">
              <td>
                <input 
                  type="checkbox" 
                  :value="song.id" 
                  v-model="selectedSongs"
                />
              </td>
              <td>{{ song.title }}</td>
              <td>{{ song.artist }}</td>
              <td>{{ song.album || '未知' }}</td>
              <td>{{ formatDuration(song.duration) }}</td>
              <td>{{ users[song.uploadUser] || '加载中...' }}</td>
              <td>{{ formatDate(song.createTime) }}</td>
              <td>
                <span v-if="song.status === 0" class="status-pending">待审核</span>
                <span v-else-if="song.status === 1" class="status-online">已上线</span>
                <span v-else-if="song.status === 2" class="status-offline">已下架</span>
                <span v-else>未知状态</span>
              </td>
              <td>{{ song.playCount || 0 }}</td>
              <td>{{ song.likeCount || 0 }}</td>
              <td class="actions">
                <button 
                  v-if="song.status === 0" 
                  @click="approveSong(song)" 
                  class="approve-btn"
                >
                  上线
                </button>
                <button @click="editSong(song)" class="edit-btn">
                  编辑
                </button>
                <button 
                  v-if="song.status === 1" 
                  @click="offlineSong(song)" 
                  class="offline-btn"
                >
                  下架
                </button>
                <button 
                  v-if="song.status === 2" 
                  @click="deleteSong(song)" 
                  class="delete-btn"
                >
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- 批量操作按钮 -->
      <div class="bulk-actions" v-if="selectedSongs.length > 0">
        <p>已选择 {{ selectedSongs.length }} 首歌曲</p>
        <button @click="bulkApprove" class="approve-btn">批量上线</button>
        <button @click="bulkOffline" class="offline-btn">批量下架</button>
        <button @click="bulkDelete" class="delete-btn">批量删除</button>
        <button @click="clearSelection" class="cancel-btn">取消选择</button>
      </div>
      
      <div class="pagination">
        <button 
          @click="fetchSongs(currentPage - 1)" 
          :disabled="currentPage <= 0"
        >
          上一页
        </button>
        <span>第 {{ currentPage + 1 }} 页</span>
        <button 
          @click="fetchSongs(currentPage + 1)" 
          :disabled="songs.length < pageSize"
        >
          下一页
        </button>
      </div>
    </div>
    
    <!-- 编辑歌曲模态框 -->
    <div v-if="showEditModal" class="modal-overlay" @click="closeEditModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>编辑歌曲信息</h2>
          <button class="close-button" @click="closeEditModal">×</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="saveSong">
            <div class="form-group">
              <label for="title">歌曲名</label>
              <input 
                type="text" 
                id="title" 
                v-model="currentSong.title" 
                placeholder="留空则不修改"
              />
            </div>
            
            <div class="form-group">
              <label for="artist">歌手</label>
              <input 
                type="text" 
                id="artist" 
                v-model="currentSong.artist" 
                placeholder="留空则不修改"
              />
            </div>
            
            <div class="form-group">
              <label for="album">专辑</label>
              <input 
                type="text" 
                id="album" 
                v-model="currentSong.album"
                placeholder="留空则不修改"
              />
            </div>
            
            <div class="form-group">
              <label>当前封面</label>
              <div v-if="currentSong.cover" class="current-cover">
                <img 
                  :src="getFullCoverUrl(currentSong.cover)" 
                  alt="当前封面" 
                  @error="handleImageError"
                />
                <p>当前封面</p>
              </div>
              <div v-else class="no-cover">
                <p>暂无封面</p>
              </div>
            </div>
            
            <div class="form-group">
              <label for="songFile">歌曲文件</label>
              <input 
                type="file" 
                id="songFile" 
                @change="handleSongFileChange"
                accept="audio/*"
              />
              <div v-if="currentSong.url" class="file-info">
                当前文件: {{ getFileName(currentSong.url) }}
              </div>
            </div>
            
            <div class="form-group">
              <label for="coverFile">封面文件</label>
              <input 
                type="file" 
                id="coverFile" 
                @change="handleCoverFileChange"
                accept="image/*"
              />
              <div v-if="currentSong.cover" class="file-info">
                当前文件: {{ getFileName(currentSong.cover) }}
              </div>
            </div>
            
            <div class="form-group">
              <label for="lyricFile">歌词文件 (LRC格式)</label>
              <input 
                type="file" 
                id="lyricFile" 
                @change="handleLyricFileChange"
                accept=".lrc,.txt"
              />
              <div v-if="currentSong.lyric" class="file-info">
                当前歌词: {{ currentSong.lyric.substring(0, 50) }}{{ currentSong.lyric.length > 50 ? '...' : '' }}
              </div>
            </div>
            
            <div class="form-group">
              <label for="lyricText">歌词内容</label>
              <textarea 
                id="lyricText" 
                v-model="currentLyricText"
                placeholder="留空则不修改歌词内容"
                rows="6"
              ></textarea>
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
import { adminAPI, songAPI, userAPI } from '@/services/api';

export default {
  name: 'SongManagement',
  data() {
    return {
      songs: [],
      users: {}, // 缓存用户信息
      currentPage: 0,
      pageSize: 10,
      
      // 搜索和筛选相关
      searchKeyword: '',
      statusFilter: '',
      timeFilter: '',
      
      // 批量操作相关
      selectedSongs: [], // 选中的歌曲ID列表
      isSelectAll: false, // 是否全选
      
      // 编辑相关
      showEditModal: false,
      editingSong: null,
      currentSong: {
        title: '',
        artist: '',
        album: ''
      },
      currentLyricText: '',
      songFile: null,
      coverFile: null,
      lyricFile: null
    };
  },
  methods: {
    async fetchSongs(page = 0) {
      try {
        const params = {
          page,
          size: this.pageSize,
          keyword: this.searchKeyword || undefined,
          status: this.statusFilter || undefined,
          timeFilter: this.timeFilter || undefined
        };
        
        // 获取歌曲列表
        const response = await adminAPI.getAllSongs(params);
        
        this.songs = response.data.content;
        this.currentPage = page;
        
        // 获取所有上传者信息
        await this.fetchUploaders();
      } catch (error) {
        console.error('获取歌曲列表失败:', error);
      }
    },
    
    async fetchUploaders() {
      // 收集所有唯一的上传者ID
      const uploaderIds = [...new Set(this.songs
        .map(song => song.uploadUser)
        .filter(id => id && !this.users[id]))];
      
      // 批量获取上传者信息
      for (const userId of uploaderIds) {
        try {
          const response = await userAPI.getUserById(userId);
          const username = response.data.username;
          this.users[userId] = username;
        } catch (error) {
          console.error('获取用户信息失败:', error);
          this.users[userId] = '未知用户';
        }
      }
    },
    
    async searchSongs() {
      this.currentPage = 0;
      await this.fetchSongs(0);
    },
    
    filterSongs() {
      this.currentPage = 0;
      this.fetchSongs(0);
    },
    
    async approveSong(song) {
      if (!confirm(`确定要上线歌曲 "${song.title}" 吗？`)) return;
      
      try {
        await adminAPI.reviewSong({
          songId: song.id,
          status: 1, // 上线
          rejectReason: ''
        });
        
        alert('歌曲已上线');
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('上线歌曲失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async offlineSong(song) {
      if (!confirm(`确定要下架歌曲 "${song.title}" 吗？`)) return;
      
      try {
        await adminAPI.reviewSong({
          songId: song.id,
          status: 2, // 下架
          rejectReason: ''
        });
        
        alert('歌曲已下架');
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('下架歌曲失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async deleteSong(song) {
      if (!confirm(`确定要删除歌曲 "${song.title}" 吗？此操作不可恢复！`)) return;
      
      try {
        await adminAPI.deleteSong(song.id);
        
        alert('歌曲已删除');
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('删除歌曲失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    editSong(song) {
      this.editingSong = song;
      this.currentSong = { ...song };
      this.currentLyricText = song.lyric || '';
      this.songFile = null;
      this.coverFile = null;
      this.lyricFile = null;
      this.showEditModal = true;
    },
    
    closeEditModal() {
      this.showEditModal = false;
      this.editingSong = null;
      this.songFile = null;
      this.coverFile = null;
      this.lyricFile = null;
    },
    
    handleSongFileChange(event) {
      const file = event.target.files[0];
      if (file) {
        this.songFile = file;
      }
    },
    
    handleCoverFileChange(event) {
      const file = event.target.files[0];
      if (file) {
        this.coverFile = file;
      }
    },
    
    handleLyricFileChange(event) {
      const file = event.target.files[0];
      if (file) {
        this.lyricFile = file;
        // 读取歌词文件内容
        const reader = new FileReader();
        reader.onload = (e) => {
          this.currentLyricText = e.target.result;
        };
        reader.readAsText(file);
      }
    },
    
    getFileName(filePath) {
      if (!filePath) return '';
      return filePath.split('/').pop();
    },
    
    async saveSong() {
      try {
        const formData = new FormData();
        
        // 添加文本字段（仅当不为空时）
        if (this.currentSong.title && this.currentSong.title.trim() !== '') {
          formData.append('title', this.currentSong.title.trim());
        }
        
        if (this.currentSong.artist && this.currentSong.artist.trim() !== '') {
          formData.append('artist', this.currentSong.artist.trim());
        }
        
        if (this.currentSong.album && this.currentSong.album.trim() !== '') {
          formData.append('album', this.currentSong.album.trim());
        }
        
        // 添加文件（如果已选择）
        if (this.songFile) {
          formData.append('songFile', this.songFile);
        }
        
        if (this.coverFile) {
          formData.append('coverFile', this.coverFile);
        }
        
        // 处理歌词
        if (this.lyricFile) {
          // 如果上传了歌词文件，则使用文件内容
          formData.append('lyric', this.currentLyricText);
        } else if (this.currentLyricText && this.currentLyricText.trim() !== '') {
          // 如果直接输入了歌词文本，则使用文本内容
          formData.append('lyric', this.currentLyricText.trim());
        }
        
        // 发送更新请求
        await songAPI.updateSong(this.editingSong.id, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        
        alert('歌曲信息已更新');
        
        // 关闭模态框
        this.closeEditModal();
        
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('保存歌曲信息失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    formatDuration(seconds) {
      if (!seconds) return '0:00';
      
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    },
    
    formatDate(dateString) {
      if (!dateString) return '未知';
      const date = new Date(dateString);
      return date.toLocaleDateString('zh-CN');
    },
    
    // 批量操作相关方法
    toggleSelectAll() {
      if (this.isSelectAll) {
        // 全选
        this.selectedSongs = this.songs.map(song => song.id);
      } else {
        // 取消全选
        this.selectedSongs = [];
      }
    },
    
    clearSelection() {
      this.selectedSongs = [];
      this.isSelectAll = false;
    },
    
    async bulkApprove() {
      if (!confirm(`确定要上线选中的 ${this.selectedSongs.length} 首歌曲吗？`)) return;
      
      try {
        const reviewRequests = this.selectedSongs.map(songId => ({
          songId,
          status: 1, // 上线
          rejectReason: ''
        }));
        
        await adminAPI.bulkReviewSongs(reviewRequests);
        
        alert('歌曲已批量上线');
        this.clearSelection();
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('批量上线歌曲失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async bulkOffline() {
      if (!confirm(`确定要下架选中的 ${this.selectedSongs.length} 首歌曲吗？`)) return;
      
      try {
        const reviewRequests = this.selectedSongs.map(songId => ({
          songId,
          status: 2, // 下架
          rejectReason: ''
        }));
        
        await adminAPI.bulkReviewSongs(reviewRequests);
        
        alert('歌曲已批量下架');
        this.clearSelection();
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('批量下架歌曲失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async bulkDelete() {
      if (!confirm(`确定要删除选中的 ${this.selectedSongs.length} 首歌曲吗？此操作不可恢复！`)) return;
      
      try {
        await adminAPI.bulkDeleteSongs(this.selectedSongs);
        
        alert('歌曲已批量删除');
        this.clearSelection();
        // 重新加载歌曲列表
        await this.fetchSongs(this.currentPage);
      } catch (error) {
        console.error('批量删除歌曲失败:', error);
        alert('操作失败，请重试');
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
    }
  },
  mounted() {
    this.fetchSongs();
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

.songs-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 20px;
}

.songs-table th,
.songs-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.songs-table th {
  background-color: #f8f9fa;
  font-weight: bold;
  color: #333;
}

.songs-table tbody tr:hover {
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

.approve-btn {
  background-color: #28a745;
  color: white;
}

.edit-btn {
  background-color: #007bff;
  color: white;
}

.offline-btn {
  background-color: #fd7e14;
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

.status-pending {
  color: #ffc107;
  font-weight: bold;
}

.status-online {
  color: #28a745;
  font-weight: bold;
}

.status-offline {
  color: #dc3545;
  font-weight: bold;
}

/* 批量操作样式 */
.bulk-actions {
  margin: 20px 0;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 5px;
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.bulk-actions p {
  margin: 0;
  font-weight: bold;
  color: #333;
}

.bulk-actions button {
  padding: 8px 15px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 14px;
}

.bulk-actions .cancel-btn {
  background-color: #6c757d;
  color: white;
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
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  box-sizing: border-box;
}

.file-info {
  font-size: 12px;
  color: #666;
  margin-top: 5px;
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

.no-cover {
  margin-top: 10px;
  text-align: center;
  color: #999;
  font-size: 14px;
}
</style>
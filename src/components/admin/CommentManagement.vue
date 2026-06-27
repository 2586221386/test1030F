<template>
  <div class="admin-section">
    <h2>评论管理</h2>
    
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-controls">
        <select v-model="searchType">
          <option value="content">按评论内容搜索</option>
          <option value="songTitle">按歌曲名搜索</option>
        </select>
        <div class="search-box">
          <input 
            type="text" 
            v-model="searchKeyword" 
            :placeholder="searchType === 'content' ? '搜索评论内容' : '搜索歌曲名'" 
            @keyup.enter="searchComments"
          />
          <button @click="searchComments">搜索</button>
        </div>
      </div>
    </div>
    
    <!-- 评论列表 -->
    <div v-if="comments.length === 0" class="no-data">
      暂无评论数据
    </div>
    <div v-else>
      <div class="table-container">
        <table class="comments-table">
          <thead>
            <tr>
              <th width="5%">
                <input 
                  type="checkbox" 
                  :checked="selectedComments.length === comments.length && comments.length > 0" 
                  @change="toggleSelectAll"
                />
              </th>
              <th width="30%">评论内容</th>
              <th width="15%">点赞数</th>
              <th width="20%">歌曲名</th>
              <th width="15%">用户ID</th>
              <th width="15%">时间</th>
              <th width="10%">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="comment in comments" :key="comment.id">
              <td>
                <input 
                  type="checkbox" 
                  :value="comment.id" 
                  v-model="selectedComments"
                />
              </td>
              <td class="comment-content">{{ comment.content }}</td>
              <td>{{ comment.likeCount || 0 }}</td>
              <td>{{ getSongName(comment.songId) }}</td>
              <td>{{ comment.userId }}</td>
              <td>{{ formatDate(comment.createTime) }}</td>
              <td class="actions">
                <button @click="deleteComment(comment.id)" class="delete-btn">
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- 批量操作 -->
      <div class="bulk-actions" v-if="selectedComments.length > 0">
        <span>已选择 {{ selectedComments.length }} 项</span>
        <button @click="bulkDeleteComments" class="delete-btn">
          批量删除
        </button>
      </div>
      
      <div class="pagination">
        <button 
          @click="fetchComments(currentPage - 1)" 
          :disabled="currentPage <= 0"
        >
          上一页
        </button>
        <span>第 {{ currentPage + 1 }} 页</span>
        <button 
          @click="fetchComments(currentPage + 1)" 
          :disabled="comments.length < pageSize"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { adminAPI, songAPI } from '@/services/api';

export default {
  name: 'CommentManagement',
  data() {
    return {
      comments: [],
      songs: new Map(), // 缓存歌曲信息
      currentPage: 0,
      pageSize: 10,
      
      // 搜索相关
      searchKeyword: '',
      searchType: 'content', // 默认按评论内容搜索
      
      // 批量操作相关
      selectedComments: []
    };
  },
  methods: {
    async fetchComments(page = 0) {
      try {
        const params = {
          page,
          size: this.pageSize,
          keyword: this.searchKeyword || undefined,
          searchType: this.searchType || undefined
        };
        
        const response = await adminAPI.getAllComments(params);
        this.comments = response.data.content;
        this.currentPage = page;
        
        // 获取歌曲信息
        for (const comment of this.comments) {
          if (!this.songs.has(comment.songId)) {
            try {
              const songResponse = await songAPI.getSongById(comment.songId);
              this.songs.set(comment.songId, songResponse.data.title);
            } catch (error) {
              console.error('获取歌曲信息失败:', error);
              this.songs.set(comment.songId, '未知歌曲');
            }
          }
        }
      } catch (error) {
        console.error('获取评论列表失败:', error);
      }
    },
    
    async searchComments() {
      this.currentPage = 0;
      this.selectedComments = [];
      await this.fetchComments(0);
    },
    
    getSongName(songId) {
      return this.songs.get(songId) || '加载中...';
    },
    
    async deleteComment(commentId) {
      if (!confirm('确定要删除这条评论吗？此操作不可恢复！')) return;
      
      try {
        await adminAPI.deleteComment(commentId);
        alert('评论已删除');
        // 重新加载评论列表
        await this.fetchComments(this.currentPage);
        // 清除选择
        this.selectedComments = this.selectedComments.filter(id => id !== commentId);
      } catch (error) {
        console.error('删除评论失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    async bulkDeleteComments() {
      if (!confirm(`确定要删除选中的 ${this.selectedComments.length} 条评论吗？此操作不可恢复！`)) return;
      
      try {
        await adminAPI.bulkDeleteComments(this.selectedComments);
        alert('评论已删除');
        // 重新加载评论列表
        await this.fetchComments(this.currentPage);
        // 清除选择
        this.selectedComments = [];
      } catch (error) {
        console.error('批量删除评论失败:', error);
        alert('操作失败，请重试');
      }
    },
    
    toggleSelectAll(event) {
      if (event.target.checked) {
        this.selectedComments = this.comments.map(comment => comment.id);
      } else {
        this.selectedComments = [];
      }
    },
    
    formatDate(dateString) {
      if (!dateString) return '未知';
      const date = new Date(dateString);
      return date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  },
  mounted() {
    this.fetchComments();
  }
};
</script>

<style scoped>
.admin-section {
  padding: 20px 0;
}

.search-section {
  margin-bottom: 20px;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 5px;
  background-color: #f9f9f9;
}

.search-controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.search-controls select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 3px;
}

.search-box {
  display: flex;
  gap: 10px;
  flex: 1;
  min-width: 200px;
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

.table-container {
  overflow-x: auto;
}

.comments-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 20px;
}

.comments-table th,
.comments-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.comments-table th {
  background-color: #f8f9fa;
  font-weight: bold;
  color: #333;
}

.comments-table tbody tr:hover {
  background-color: #f5f5f5;
}

.comment-content {
  max-width: 300px;
  word-break: break-word;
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

.bulk-actions {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 5px;
}

@media (max-width: 768px) {
  .search-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .search-box {
    min-width: auto;
  }
}
</style>
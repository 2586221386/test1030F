<template>
  <div v-if="visible" class="modal-overlay" @click="closeModal">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>用户详情</h2>
        <button class="close-button" @click="closeModal">×</button>
      </div>
      <div class="modal-body" v-if="user">
        <!-- 基本信息 -->
        <div class="user-basic-info">
          <h3>基本信息</h3>
          <div class="user-avatar">
            <img 
              :src="getAvatarUrl(user.avatar)" 
              :alt="user.username" 
              @error="handleAvatarError"
            />
          </div>
          <div class="info-row">
            <span class="label">用户ID:</span>
            <span>{{ user.id }}</span>
          </div>
          <div class="info-row">
            <span class="label">用户名:</span>
            <span>{{ user.username }}</span>
          </div>
          <div class="info-row">
            <span class="label">邮箱:</span>
            <span>{{ user.email || '未提供' }}</span>
          </div>
          <div class="info-row">
            <span class="label">手机号:</span>
            <span>{{ user.phone || '未提供' }}</span>
          </div>
          <div class="info-row">
            <span class="label">个人介绍:</span>
            <span class="bio-content">{{ user.bio || '未提供' }}</span>
          </div>
          <div class="info-row">
            <span class="label">注册时间:</span>
            <span>{{ formatDate(user.createTime) }}</span>
          </div>
          <div class="info-row">
            <span class="label">最后登录:</span>
            <span>{{ user.lastLogin ? formatDate(user.lastLogin) : '从未登录' }}</span>
          </div>
          <div class="info-row">
            <span class="label">用户状态:</span>
            <span>
              <span v-if="user.status === 0" class="status-admin">管理员</span>
              <span v-else-if="user.status === 1" class="status-active">正常</span>
              <span v-else-if="user.status === 2" class="status-banned">已封禁</span>
              <span v-else>未知</span>
            </span>
          </div>
        </div>

        <!-- 上传的歌曲 -->
        <div class="user-uploaded-content">
          <h3>上传的歌曲 ({{ uploadedSongs.length }})</h3>
          <div v-if="uploadedSongs.length === 0" class="no-content">
            该用户暂未上传任何歌曲
          </div>
          <div v-else class="songs-list">
            <div 
              class="song-item" 
              v-for="song in uploadedSongs" 
              :key="song.id"
            >
              <img 
                :src="getCoverUrl(song.cover)" 
                :alt="song.title" 
                @error="handleImageError"
              />
              <div class="song-info">
                <h4>{{ song.title }}</h4>
                <p>{{ song.artist }}</p>
              </div>
              <div class="song-stats">
                <span>播放: {{ song.playCount || 0 }}</span>
                <span>喜欢: {{ song.likeCount || 0 }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 创建的歌单 -->
        <div class="user-created-playlists">
          <h3>创建的歌单 ({{ createdPlaylists.length }})</h3>
          <div v-if="createdPlaylists.length === 0" class="no-content">
            该用户暂未创建任何歌单
          </div>
          <div v-else class="playlists-grid">
            <div 
              class="playlist-card" 
              v-for="playlist in createdPlaylists" 
              :key="playlist.id"
            >
              <img 
                :src="getCoverUrl(playlist.cover)" 
                :alt="playlist.name" 
                @error="handleImageError"
              />
              <div class="playlist-info">
                <h4>{{ playlist.name }}</h4>
                <p>{{ playlist.songCount || 0 }} 首歌曲</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { userAPI, songAPI, playlistAPI } from '@/services/api'

export default {
  name: 'UserDetailsModal',
  props: {
    userId: {
      type: Number,
      required: true
    },
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      user: null,
      uploadedSongs: [],
      createdPlaylists: [],
      loading: false
    }
  },
  watch: {
    visible: {
      handler(newVal) {
        if (newVal) {
          this.loadUserData()
        } else {
          // 当模态框关闭时，清空数据
          this.user = null
          this.uploadedSongs = []
          this.createdPlaylists = []
        }
      },
      immediate: true
    }
  },
  methods: {
    async loadUserData() {
      if (!this.userId || !this.visible) return
      
      this.loading = true
      try {
        // 获取用户基本信息
        const userResponse = await userAPI.getUserById(this.userId)
        this.user = userResponse.data
        
        // 获取用户上传的歌曲
        const songsResponse = await songAPI.getSongsByUploader(this.userId)
        this.uploadedSongs = songsResponse.data || []
        
        // 获取用户创建的歌单
        const playlistsResponse = await playlistAPI.getUserPlaylistsWithSongCount(this.userId)
        this.createdPlaylists = playlistsResponse.data || []
      } catch (error) {
        console.error('加载用户数据失败:', error)
        alert('加载用户数据失败，请重试')
      } finally {
        this.loading = false
      }
    },
    
    closeModal() {
      this.$emit('close')
    },
    
    formatDate(dateString) {
      if (!dateString) return '未知'
      const date = new Date(dateString)
      return date.toLocaleString('zh-CN')
    },
    
    getAvatarUrl(avatarPath) {
      if (!avatarPath) return '/avatars/test.jpg'
      // 如果是相对路径，添加基础URL
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${avatarPath}`
      }
      return avatarPath
    },
    
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${coverPath}`
      }
      return coverPath
    },
    
    handleAvatarError(event) {
      // 当头像加载失败时，使用默认头像
      const target = event.target
      if (target.src.endsWith('/avatars/test.jpg')) {
        // 已经是默认头像，避免无限循环
        return
      }
      target.src = '/avatars/test.jpg'
    },
    
    handleImageError(event) {
      // 当图片加载失败时，使用默认图片
      const target = event.target
      if (target.src.endsWith('/avatars/test.jpg') || target.src.endsWith('/covers/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return
      }
      target.src = target.alt === 'avatar' ? '/avatars/test.jpg' : '/covers/test.jpg'
    }
  }
}
</script>

<style scoped>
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
  overflow-y: auto;
}

.modal-content {
  background: white;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 800px;
  max-height: 90vh;
  overflow-y: auto;
  margin: 20px;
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

.user-avatar {
  text-align: center;
  margin-bottom: 20px;
}

.user-avatar img {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #eee;
}

.user-basic-info h3,
.user-uploaded-content h3,
.user-created-playlists h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
  border-bottom: 1px solid #eee;
  padding-bottom: 5px;
}

.info-row {
  display: flex;
  margin-bottom: 10px;
}

.label {
  font-weight: bold;
  width: 100px;
  color: #666;
}

.bio-content {
  flex: 1;
  white-space: pre-wrap;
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

.songs-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.song-item {
  display: flex;
  align-items: center;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.3s;
  gap: 15px;
  border: 1px solid #eee;
}

.song-item:hover {
  background-color: #f5f5f5;
}

.song-item img {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 5px;
}

.song-info {
  flex: 1;
}

.song-info h4 {
  margin: 0 0 5px 0;
  font-size: 1rem;
}

.song-info p {
  margin: 0;
  color: #999;
  font-size: 0.9rem;
}

.song-stats {
  display: flex;
  gap: 10px;
  color: #999;
  font-size: 0.9rem;
}

.playlists-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 20px;
}

.playlist-card {
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #eee;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.playlist-card:hover {
  transform: translateY(-5px);
}

.playlist-card img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

.playlist-info {
  padding: 10px;
}

.playlist-info h4 {
  margin: 0 0 5px 0;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-info p {
  margin: 0;
  color: #999;
  font-size: 0.8rem;
}

.no-content {
  text-align: center;
  color: #999;
  padding: 20px;
}
</style>
<template>
  <div class="modal-overlay" @click="closeModal">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>上传者信息</h2>
        <button class="close-button" @click="closeModal">&times;</button>
      </div>
      <div class="modal-body">
        <div v-if="loading" class="loading">
          <p>加载中...</p>
        </div>
        <div v-else-if="error" class="error">
          <p>{{ error }}</p>
        </div>
        <div v-else class="uploader-info">
          <!-- 上传者基本信息 -->
          <div class="uploader-profile">
            <img 
              :src="getAvatarUrl(uploader.avatar)" 
              :alt="uploader.username" 
              class="uploader-avatar"
              @error="handleImageError"
            />
            <div class="uploader-details">
              <h3>{{ uploader.username }}</h3>
              <p v-if="uploader.bio" class="uploader-bio">{{ uploader.bio }}</p>
              <div class="uploader-stats">
                <span>关注: {{ uploader.followingCount || 0 }}</span>
                <span>粉丝: {{ uploader.followerCount || 0 }}</span>
              </div>
              <div class="uploader-actions">
                <button 
                  class="follow-button" 
                  :class="{ following: uploader.isFollowing }"
                  @click="toggleFollow"
                >
                  {{ uploader.isFollowing ? '已关注' : '关注' }}
                </button>
                <button 
                  class="message-button"
                  @click="startChat"
                >
                  私聊
                </button>
              </div>
            </div>
          </div>

          <!-- 上传者的内容 -->
          <div class="uploader-content">
            <div class="tabs">
              <button 
                :class="{ active: activeTab === 'songs' }" 
                @click="activeTab = 'songs'"
              >
                上传的歌曲 ({{ songs.length }})
              </button>
              <button 
                :class="{ active: activeTab === 'playlists' }" 
                @click="activeTab = 'playlists'"
              >
                创建的歌单 ({{ playlists.length }})
              </button>
            </div>

            <div class="tab-content">
              <!-- 上传的歌曲 -->
              <div v-if="activeTab === 'songs'" class="songs-tab">
                <div v-if="songs.length === 0" class="empty-state">
                  <p>该用户暂未上传任何歌曲</p>
                </div>
                <div v-else class="songs-list">
                  <div 
                    class="song-item" 
                    v-for="song in songs" 
                    :key="song.id"
                    @click="playSong(song)"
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
              <div v-if="activeTab === 'playlists'" class="playlists-tab">
                <div v-if="playlists.length === 0" class="empty-state">
                  <p>该用户暂未创建任何歌单</p>
                </div>
                <div v-else class="playlists-grid">
                  <div 
                    class="playlist-card" 
                    v-for="playlist in playlists" 
                    :key="playlist.id"
                    @click="goToPlaylist(playlist.id)"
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
      </div>
    </div>
  </div>
</template>

<script>
import { userAPI, songAPI, playlistAPI, followAPI } from '@/services/api'
import store, { EventBus } from '@/store'

export default {
  name: 'UploaderInfoModal',
  props: {
    uploaderId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      uploader: {
        id: null,
        username: '',
        avatar: '',
        bio: '',
        followingCount: 0,
        followerCount: 0,
        isFollowing: false
      },
      songs: [],
      playlists: [],
      activeTab: 'songs', // 默认显示歌曲
      loading: true,
      error: null
    }
  },
  async created() {
    await this.loadUploaderInfo()
  },
  methods: {
    async loadUploaderInfo() {
      this.loading = true
      this.error = null
      
      try {
        // 获取上传者基本信息
        const userResponse = await userAPI.getUserById(this.uploaderId)
        this.uploader = { ...this.uploader, ...userResponse.data }
        
        // 获取关注和粉丝数量
        const followingResponse = await followAPI.getFollowingCount(this.uploaderId)
        this.uploader.followingCount = followingResponse.data
        
        const followerResponse = await followAPI.getFollowerCount(this.uploaderId)
        this.uploader.followerCount = followerResponse.data
        
        // 检查当前用户是否已关注该上传者
        const currentUserId = store.getState().user.data?.id
        if (currentUserId) {
          const isFollowingResponse = await followAPI.isFollowing(currentUserId, this.uploaderId)
          this.uploader.isFollowing = isFollowingResponse.data
        }
        
        // 获取上传者上传的歌曲
        await this.loadUploaderSongs()
        
        // 获取上传者创建的歌单
        await this.loadUploaderPlaylists()
      } catch (error) {
        console.error('加载上传者信息失败:', error)
        this.error = '加载上传者信息失败'
      } finally {
        this.loading = false
      }
    },
    
    async loadUploaderSongs() {
      try {
        // 获取上传者上传的所有歌曲
        // 这里需要一个根据上传者ID获取歌曲的API，暂时用搜索方式实现
        const response = await songAPI.getSongsByUploader(this.uploaderId)
        this.songs = response.data || []
      } catch (error) {
        console.error('加载上传者歌曲失败:', error)
        this.songs = []
      }
    },
    
    async loadUploaderPlaylists() {
      try {
        // 获取上传者创建的所有歌单
        const response = await playlistAPI.getUserPlaylistsWithSongCount(this.uploaderId)
        this.playlists = response.data || []
      } catch (error) {
        console.error('加载上传者歌单失败:', error)
        this.playlists = []
      }
    },
    
    async toggleFollow() {
      const currentUserId = store.getState().user.data?.id
      if (!currentUserId) {
        alert('请先登录')
        return
      }
      
      try {
        if (this.uploader.isFollowing) {
          // 取消关注
          await followAPI.unfollowUser(currentUserId, this.uploaderId)
          this.uploader.isFollowing = false
          this.uploader.followerCount--
        } else {
          // 关注
          await followAPI.followUser(currentUserId, this.uploaderId)
          this.uploader.isFollowing = true
          this.uploader.followerCount++
        }
      } catch (error) {
        console.error('关注操作失败:', error)
        alert('操作失败，请重试')
      }
    },
    
    closeModal() {
      this.$emit('close')
    },
    
    playSong(song) {
      EventBus.$emit('play-song', song)
    },
    
    goToPlaylist(playlistId) {
      // 跳转到歌单详情页面
      this.$router.push({ name: 'playlist', params: { id: playlistId } })
      this.closeModal()
    },
    
    startChat() {
      // 跳转到聊天页面，并传递要聊天的用户ID
      this.$router.push({ 
        name: 'chat', 
        query: { 
          userId: this.uploaderId 
        } 
      })
      this.closeModal()
    },
    
    getAvatarUrl(avatarPath) {
      if (!avatarPath) return '/avatars/test.jpg'
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${avatarPath}`
      }
      return avatarPath
    },
    
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${encodeURI(coverPath)}`
      }
      return coverPath
    },
    
    handleImageError(event) {
      const target = event.target
      if (target.src.endsWith('/avatars/test.jpg') || target.src.endsWith('/covers/test.jpg')) {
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
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 10px;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.5rem;
}

.close-button {
  background: none;
  border: none;
  font-size: 1.8rem;
  cursor: pointer;
  color: #999;
}

.modal-body {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}

.loading, .error {
  text-align: center;
  padding: 40px 20px;
  color: #999;
}

.uploader-profile {
  display: flex;
  gap: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #eee;
  margin-bottom: 20px;
}

.uploader-avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid #1db954;
}

.uploader-details h3 {
  margin: 0 0 10px 0;
  font-size: 1.5rem;
}

.uploader-bio {
  color: #666;
  margin: 0 0 15px 0;
}

.uploader-stats {
  display: flex;
  gap: 20px;
  margin-bottom: 15px;
  color: #666;
}

.uploader-actions {
  display: flex;
  gap: 10px;
}

.follow-button,
.message-button {
  padding: 8px 16px;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: bold;
  transition: all 0.3s;
}

.follow-button:not(.following),
.message-button {
  background-color: #1db954;
  color: white;
}

.follow-button.following {
  background-color: #f0f0f0;
  color: #333;
}

.message-button:hover {
  background-color: #1ed760;
  transform: translateY(-2px);
}

.tabs {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  border-bottom: 1px solid #eee;
}

.tabs button {
  padding: 10px 0;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.1rem;
  color: #666;
}

.tabs button.active {
  color: #333;
  border-bottom: 2px solid #1db954;
  font-weight: bold;
}

.song-item {
  display: flex;
  align-items: center;
  padding: 10px;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s;
  gap: 15px;
}

.song-item:hover {
  background-color: #f5f5f5;
}

.song-item img {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 3px;
}

.song-info {
  flex: 1;
}

.song-info h4 {
  margin: 0 0 3px 0;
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
  cursor: pointer;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.playlist-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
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
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-info p {
  margin: 0;
  color: #999;
  font-size: 0.9rem;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
  color: #999;
}

@media (max-width: 768px) {
  .modal-content {
    width: 95%;
  }
  
  .uploader-profile {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .uploader-stats {
    justify-content: center;
  }
  
  .playlists-grid {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  }
}
</style>
<template>
  <div class="playlist-container">
    <div class="playlist-header">
      <img :src="getCoverUrl(playlist.cover)" :alt="playlist.name" @error="handleImageError"/>
      <div class="playlist-info">
        <h1>{{ playlist.name }}</h1>
        <p class="creator">创建者: {{ playlist.creatorName || '未知用户' }}</p>
        <p class="description">{{ playlist.description }}</p>
        <div class="stats">
          <span>{{ songs.length }} 首歌曲</span>
          <span v-if="playlist.playCount">播放: {{ playlist.playCount }}</span>
          <span v-if="favoriteCount !== null">收藏: {{ favoriteCount }}</span>
        </div>
        <div class="actions">
          <button class="play-button" @click="playAll">播放全部</button>
          <button 
            class="like-button" 
            @click="toggleFavorite" 
            :class="{ liked: isFavorited }"
            :disabled="favoriteLoading"
          >
            {{ favoriteLoading ? '处理中...' : isFavorited ? '已收藏' : '收藏' }}
          </button>
          <button class="share-button" @click="sharePlaylist">分享</button>
        </div>
      </div>
    </div>

    <div class="playlist-content">
      <div class="songs-table">
        <div class="table-header">
          <div class="table-cell">#</div>
          <div class="table-cell">标题</div>
          <div class="table-cell">艺术家</div>
          <div class="table-cell">专辑</div>
          <div class="table-cell">时长</div>
        </div>
        <div 
          class="table-row" 
          v-for="(song, index) in songs" 
          :key="song.id"
          @click="playSong(song.id)"
        >
          <div class="table-cell">{{ index + 1 }}</div>
          <div class="table-cell">
            <img :src="getCoverUrl(song.cover)" :alt="song.title" @error="handleImageError"/>
            <span>{{ song.title }}</span>
          </div>
          <div class="table-cell">{{ song.artist }}</div>
          <div class="table-cell">{{ song.album }}</div>
          <div class="table-cell">{{ formatDuration(song.duration) }}</div>
        </div>
        <div v-if="songs.length === 0" class="empty-state">
          <p>该歌单暂无歌曲</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { playlistAPI, userAPI, playlistFavoriteAPI } from '@/services/api'
import store, { EventBus } from '@/store'

export default {
  name: 'PlaylistView',
  props: {
    id: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      playlist: {
        id: null,
        name: '',
        creatorId: null,
        creatorName: '',
        description: '',
        cover: '',
        playCount: 0
      },
      songs: [],
      isFavorited: false,
      favoriteCount: null,
      favoriteLoading: false
    }
  },
  async created() {
    await this.loadPlaylist()
    await this.loadSongs()
    await this.checkFavoriteStatus()
    await this.loadFavoriteCount()
  },
  methods: {
    async loadPlaylist() {
      try {
        // 获取歌单基本信息
        const playlistResponse = await playlistAPI.getPlaylistById(this.id)
        this.playlist = playlistResponse.data
        
        // 获取创建者信息
        if (this.playlist.creatorId) {
          const userResponse = await userAPI.getUserById(this.playlist.creatorId)
          this.playlist.creatorName = userResponse.data.username
        }
      } catch (error) {
        console.error('加载歌单信息失败:', error)
      }
    },
    
    async loadSongs() {
      try {
        const response = await playlistAPI.getSongsInPlaylist(this.id)
        this.songs = response.data
      } catch (error) {
        console.error('加载歌单歌曲失败:', error)
      }
    },
    
    async checkFavoriteStatus() {
      try {
        // 获取当前用户信息
        const user = JSON.parse(localStorage.getItem('user'))
        if (user && user.id) {
          const response = await playlistFavoriteAPI.isPlaylistFavorited(user.id, this.id)
          this.isFavorited = response.data
        }
      } catch (error) {
        console.error('检查收藏状态失败:', error)
      }
    },
    
    async loadFavoriteCount() {
      try {
        const response = await playlistFavoriteAPI.getFavoriteCount(this.id)
        this.favoriteCount = response.data
      } catch (error) {
        console.error('加载收藏数失败:', error)
      }
    },
    
    async toggleFavorite() {
      try {
        this.favoriteLoading = true
        const user = JSON.parse(localStorage.getItem('user'))
        if (!user || !user.id) {
          alert('请先登录')
          this.favoriteLoading = false
          return
        }
        
        if (this.isFavorited) {
          // 取消收藏
          await playlistFavoriteAPI.removeFavoritePlaylist(user.id, this.id)
          this.isFavorited = false
          this.favoriteCount = Math.max(0, this.favoriteCount - 1)
        } else {
          // 添加收藏
          await playlistFavoriteAPI.addFavoritePlaylist(user.id, this.id)
          this.isFavorited = true
          this.favoriteCount = (this.favoriteCount || 0) + 1
        }
      } catch (error) {
        console.error('操作失败:', error)
        // 检查是否是权限错误
        if (error.response && error.response.status === 403) {
          alert('权限不足，请重新登录')
        } else {
          alert('操作失败，请重试')
        }
      } finally {
        this.favoriteLoading = false
      }
    },
    
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${encodeURI(coverPath)}`
      }
      return coverPath
    },
    
    handleImageError(event) {
      // 当图片加载失败时，使用默认图片
      const target = event.target;
      if (target.src.endsWith('/covers/test.jpg') || target.src.endsWith('/covers/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return;
      }
      // 根据alt属性判断应该使用哪种默认图片
      target.src = target.alt === 'avatar' ? '/avatars/test.jpg' :
                   target.alt === 'playlist' ? '/covers/test.jpg' :
                   '/covers/test.jpg';
    },
    
    formatDuration(seconds) {
      if (!seconds) return '0:00'
      const mins = Math.floor(seconds / 60)
      const secs = seconds % 60
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`
    },
    
    playAll() {
      // 这里应该触发播放器播放整个歌单
      console.log('播放全部歌曲')
      if (this.songs.length > 0) {
        // 设置播放列表
        store.setPlaylist(this.songs)
        // 通过事件总线触发播放器播放第一首歌曲
        EventBus.$emit('play-song', this.songs[0])
      }
    },
    
    sharePlaylist() {
      // 这里应该实现分享功能
      console.log('分享歌单:', this.playlist.id)
    },
    
    playSong(songId) {
      // 这里应该触发播放器播放指定歌曲
      console.log('播放歌曲:', songId)
      // 查找要播放的歌曲
      const song = this.songs.find(s => s.id == songId)
      if (song) {
        // 通过事件总线触发播放器播放歌曲
        EventBus.$emit('play-song', song)
      }
    }
  }
}
</script>

<style scoped>
.playlist-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.playlist-header {
  display: flex;
  gap: 30px;
  margin-bottom: 40px;
  padding-bottom: 30px;
  border-bottom: 1px solid #eee;
}

.playlist-header img {
  width: 250px;
  height: 250px;
  object-fit: cover;
  border-radius: 10px;
}

.playlist-info h1 {
  margin: 0 0 10px 0;
  font-size: 2rem;
}

.creator {
  font-size: 1.2rem;
  color: #666;
  margin: 0 0 15px 0;
}

.description {
  color: #999;
  margin-bottom: 20px;
}

.stats {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  color: #666;
}

.actions {
  display: flex;
  gap: 10px;
}

.actions button {
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
}

.actions button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.play-button {
  background-color: #1db954;
  color: white;
}

.like-button {
  background-color: #f0f0f0;
  color: #333;
}

.like-button.liked {
  background-color: #1db954;
  color: white;
}

.share-button {
  background-color: #f0f0f0;
  color: #333;
}

.songs-table {
  width: 100%;
}

.table-header {
  display: flex;
  padding: 10px 0;
  border-bottom: 2px solid #eee;
  font-weight: bold;
  color: #999;
}

.table-row {
  display: flex;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background-color 0.3s;
}

.table-row:hover {
  background-color: #f5f5f5;
}

.table-cell {
  display: flex;
  align-items: center;
  padding: 0 10px;
}

.table-cell:first-child {
  width: 5%;
}

.table-cell:nth-child(2) {
  width: 35%;
}

.table-cell:nth-child(3) {
  width: 25%;
}

.table-cell:nth-child(4) {
  width: 25%;
}

.table-cell:nth-child(5) {
  width: 10%;
}

.table-cell img {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 3px;
  margin-right: 15px;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
  color: #999;
}

@media (max-width: 768px) {
  .playlist-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .table-header,
  .table-row {
    display: none;
  }
}
</style>
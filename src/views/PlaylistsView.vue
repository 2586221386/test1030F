<template>
  <div class="playlists-view">
    <div class="header">
      <h1>歌单</h1>
      <p>发现你喜欢的歌单</p>
    </div>

    <div class="playlists-grid" v-if="playlists.length > 0">
      <div 
        class="playlist-card" 
        v-for="playlist in playlists" 
        :key="playlist.id"
        @click="goToPlaylist(playlist.id)"
      >
        <div class="playlist-cover">
          <img :src="getCoverUrl(playlist.cover)" :alt="playlist.name" @error="handleImageError" />
        </div>
        <div class="playlist-name">{{ playlist.name }}</div>
        <div class="playlist-creator" v-if="playlist.creatorName">
          by {{ playlist.creatorName }}
        </div>
        <div class="playlist-songs-count">
          {{ playlist.songCount || 0 }} 首歌曲
        </div>
      </div>
    </div>

    <div class="no-playlists" v-else-if="!loading">
      <p>暂无歌单信息</p>
    </div>

    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
  </div>
</template>

<script>
import { userAPI, recommendationAPI } from '@/services/api'

export default {
  name: 'PlaylistsView',
  data() {
    return {
      playlists: [],
      loading: true,
      error: null
    }
  },
  async created() {
    await this.fetchAllPlaylists()
  },
  methods: {
    async fetchAllPlaylists() {
      this.loading = true
      try {
        // 获取推荐歌单作为展示
        const response = await recommendationAPI.getPopularPlaylists(50)
        this.playlists = response.data
        
        // 获取每个歌单的创建者信息
        await this.fetchPlaylistCreators()
      } catch (error) {
        console.error('获取歌单列表出错:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    
    async fetchPlaylistCreators() {
      // 获取每个歌单的创建者信息
      for (const playlist of this.playlists) {
        try {
          if (playlist.creatorId) {
            const userResponse = await userAPI.getUserById(playlist.creatorId)
            playlist.creatorName = userResponse.data.username
          }
        } catch (error) {
          console.error(`获取歌单 ${playlist.id} 的创建者信息出错:`, error)
        }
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
      event.target.src = '/covers/test.jpg'
    },
    
    goToPlaylist(playlistId) {
      this.$router.push({ name: 'playlist', params: { id: playlistId } })
    }
  }
}
</script>

<style scoped>
.playlists-view {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  text-align: center;
  margin-bottom: 30px;
}

.header h1 {
  font-size: 2rem;
  margin-bottom: 10px;
}

.playlists-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 20px;
}

.playlist-card {
  background-color: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.2s;
}

.playlist-card:hover {
  background-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.playlist-cover {
  width: 150px;
  height: 150px;
  margin: 0 auto 10px;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.playlist-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.playlist-name {
  font-weight: bold;
  margin-bottom: 5px;
  font-size: 1.1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-creator {
  color: #aaa;
  font-size: 0.9rem;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-songs-count {
  color: #aaa;
  font-size: 0.9rem;
}

.no-playlists, .loading {
  text-align: center;
  padding: 40px 0;
  color: #aaa;
}

@media (max-width: 768px) {
  .playlists-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 15px;
  }
  
  .playlist-card {
    padding: 15px;
  }
  
  .playlist-cover {
    width: 120px;
    height: 120px;
  }
}
</style>
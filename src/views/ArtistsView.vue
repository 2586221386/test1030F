<template>
  <div class="artists-view">
    <div class="header">
      <h1>艺术家</h1>
      <p>发现你喜欢的艺术家</p>
    </div>

    <div class="artists-grid" v-if="artists.length > 0">
      <div 
        class="artist-card" 
        v-for="artist in artists" 
        :key="artist"
        @click="goToArtist(artist)"
      >
        <div class="artist-avatar">
          <img :src="getArtistCover(artist)" :alt="artist" @error="handleImageError" />
        </div>
        <div class="artist-name">{{ artist }}</div>
        <div class="artist-songs-count">{{ getArtistSongCount(artist) }} 首歌曲</div>
      </div>
    </div>

    <div class="no-artists" v-else-if="!loading">
      <p>暂无艺术家信息</p>
    </div>

    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
  </div>
</template>

<script>
import { searchAPI, songAPI } from '@/services/api'

export default {
  name: 'ArtistsView',
  data() {
    return {
      artists: [],
      loading: true,
      error: null,
      artistSongCounts: new Map(),
      artistCovers: new Map()
    }
  },
  async created() {
    await this.fetchAllArtists()
  },
  methods: {
    async fetchAllArtists() {
      this.loading = true
      try {
        const response = await searchAPI.getAllArtists()
        this.artists = response.data
        
        // 获取每个艺术家的歌曲数量和封面
        await this.fetchArtistDetails()
      } catch (error) {
        console.error('获取艺术家列表出错:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    
    async fetchArtistDetails() {
      // 为每个艺术家获取歌曲数量和封面
      for (const artist of this.artists) {
        try {
          const encodedArtistName = encodeURIComponent(artist);
          const response = await songAPI.getSongsByArtist(encodedArtistName)
          this.artistSongCounts.set(artist, response.data.length)
          
          // 使用该艺术家第一首歌曲的封面作为头像
          if (response.data.length > 0) {
            this.artistCovers.set(artist, response.data[0].cover)
          }
        } catch (error) {
          console.error(`获取艺术家 ${artist} 的详情出错:`, error)
          this.artistSongCounts.set(artist, 0)
        }
      }
    },
    
    getArtistSongCount(artist) {
      return this.artistSongCounts.get(artist) || 0
    },
    
    getArtistCover(artist) {
      const cover = this.artistCovers.get(artist)
      if (cover) {
        return this.getCoverUrl(cover)
      }
      return '/covers/test.jpg' // 默认图片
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
    
    goToArtist(artistName) {
      this.$router.push({ name: 'artist', params: { artistName } })
    }
  }
}
</script>

<style scoped>
.artists-view {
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

.artists-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 20px;
}

.artist-card {
  background-color: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.2s;
}

.artist-card:hover {
  background-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.artist-avatar {
  width: 100px;
  height: 100px;
  margin: 0 auto 10px;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.artist-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.artist-name {
  font-weight: bold;
  margin-bottom: 5px;
  font-size: 1.1rem;
}

.artist-songs-count {
  color: #aaa;
  font-size: 0.9rem;
}

.no-artists, .loading {
  text-align: center;
  padding: 40px 0;
  color: #aaa;
}

@media (max-width: 768px) {
  .artists-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 15px;
  }
  
  .artist-card {
    padding: 15px;
  }
  
  .artist-avatar {
    width: 80px;
    height: 80px;
  }
}
</style>
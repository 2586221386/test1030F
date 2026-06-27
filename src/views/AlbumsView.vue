<template>
  <div class="albums-view">
    <div class="header">
      <h1>专辑</h1>
      <p>发现你喜欢的专辑</p>
    </div>

    <div class="albums-grid" v-if="albums.length > 0">
      <div 
        class="album-card" 
        v-for="album in albums" 
        :key="album.name"
        @click="goToAlbum(album.name)"
      >
        <div class="album-cover">
          <img :src="getAlbumCover(album)" :alt="album.name" @error="handleImageError" />
        </div>
        <div class="album-name">{{ album.name }}</div>
        <div class="album-artist">{{ album.artist }}</div>
        <div class="album-songs-count">{{ getAlbumSongCount(album.name) }} 首歌曲</div>
      </div>
    </div>

    <div class="no-albums" v-else-if="!loading">
      <p>暂无专辑信息</p>
    </div>

    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
  </div>
</template>

<script>
import { searchAPI, songAPI } from '@/services/api'

export default {
  name: 'AlbumsView',
  data() {
    return {
      albums: [],
      loading: true,
      error: null,
      albumSongCounts: new Map(),
      albumCovers: new Map()
    }
  },
  async created() {
    await this.fetchAllAlbums()
  },
  methods: {
    async fetchAllAlbums() {
      this.loading = true
      try {
        // 获取所有专辑（通过搜索空关键字实现）
        const response = await searchAPI.searchAlbums('', { page: 0, size: 1000 })
        
        // 去重并组织专辑数据
        const uniqueAlbums = []
        const albumMap = new Map()
        
        response.data.content.forEach(song => {
          if (song.album && !albumMap.has(song.album)) {
            const album = {
              name: song.album,
              artist: song.artist,
              cover: song.cover
            }
            albumMap.set(song.album, album)
            uniqueAlbums.push(album)
          }
        })
        
        this.albums = uniqueAlbums
        
        // 获取每个专辑的歌曲数量和封面
        await this.fetchAlbumDetails()
      } catch (error) {
        console.error('获取专辑列表出错:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    
    async fetchAlbumDetails() {
      // 为每个专辑获取歌曲数量
      for (const album of this.albums) {
        try {
          // 使用专门的API获取专辑的所有歌曲，以确保数量准确
          const encodedAlbumName = encodeURIComponent(album.name);
          const response = await songAPI.getSongsByAlbum(encodedAlbumName)
          this.albumSongCounts.set(album.name, response.data.length)
          
          // 存储专辑封面（使用第一首歌曲的封面）
          if (response.data.length > 0 && response.data[0].cover) {
            this.albumCovers.set(album.name, response.data[0].cover)
          }
        } catch (error) {
          console.error(`获取专辑 ${album.name} 的详情出错:`, error)
          this.albumSongCounts.set(album.name, 0)
        }
      }
    },
    
    getAlbumSongCount(albumName) {
      return this.albumSongCounts.get(albumName) || 0
    },
    
    getAlbumCover(album) {
      const cover = this.albumCovers.get(album.name)
      if (cover) {
        return this.getCoverUrl(cover)
      } else if (album.cover) {
        return this.getCoverUrl(album.cover)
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
    
    goToAlbum(albumName) {
      this.$router.push({ name: 'album', params: { albumName } })
    }
  }
}
</script>

<style scoped>
.albums-view {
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

.albums-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 20px;
}

.album-card {
  background-color: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.2s;
}

.album-card:hover {
  background-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.album-cover {
  width: 150px;
  height: 150px;
  margin: 0 auto 10px;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.album-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.album-name {
  font-weight: bold;
  margin-bottom: 5px;
  font-size: 1.1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.album-artist {
  color: #aaa;
  font-size: 0.9rem;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.album-songs-count {
  color: #aaa;
  font-size: 0.9rem;
}

.no-albums, .loading {
  text-align: center;
  padding: 40px 0;
  color: #aaa;
}

@media (max-width: 768px) {
  .albums-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 15px;
  }
  
  .album-card {
    padding: 15px;
  }
  
  .album-cover {
    width: 120px;
    height: 120px;
  }
}
</style>
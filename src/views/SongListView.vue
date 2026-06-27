<template>
  <div class="song-list-container">
    <div class="header">
      <h1>歌曲列表</h1>
      <div class="search-box">
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="搜索歌曲..." 
          @keyup.enter="searchSongs"
        />
        <button @click="searchSongs">搜索</button>
      </div>
    </div>

    <div class="song-list">
      <div 
        class="song-item" 
        v-for="song in songs" 
        :key="song.id"
        @click="goToSongDetail(song.id)"
      >
        <img :src="getCoverUrl(song.cover)" :alt="song.title" />
        <div class="song-info">
          <h3>{{ song.title }}</h3>
          <p>{{ song.artist }}</p>
          <p class="album">{{ song.album }}</p>
        </div>
        <div class="song-stats">
          <span>播放: {{ song.playCount }}</span>
          <span>喜欢: {{ song.likeCount }}</span>
        </div>
        <div class="song-actions">
          <button @click.stop="playSong(song)">▶ 播放</button>
          <button @click.stop="likeSong(song)">❤ 喜欢</button>
        </div>
      </div>
    </div>

    <div class="pagination" v-if="totalPages > 1">
      <button 
        @click="changePage(currentPage - 1)" 
        :disabled="currentPage === 1"
      >
        上一页
      </button>
      <span>{{ currentPage }} / {{ totalPages }}</span>
      <button 
        @click="changePage(currentPage + 1)" 
        :disabled="currentPage === totalPages"
      >
        下一页
      </button>
    </div>
  </div>
</template>

<script>
import { songAPI } from '@/services/api'
import { EventBus } from '@/store'

export default {
  name: 'SongListView',
  data() {
    return {
      songs: [],
      searchQuery: '',
      currentPage: 1,
      totalElements: 0,
      pageSize: 10
    }
  },
  computed: {
    totalPages() {
      return Math.ceil(this.totalElements / this.pageSize)
    }
  },
  async created() {
    await this.loadSongs()
  },
  methods: {
    async loadSongs() {
      try {
        const params = {
          page: this.currentPage - 1,
          size: this.pageSize
        }
        
        if (this.searchQuery) {
          const response = await songAPI.searchSongs(this.searchQuery, params)
          this.songs = response.data.content
          this.totalElements = response.data.totalElements
        } else {
          const response = await songAPI.getAllSongs(params)
          this.songs = response.data.content
          this.totalElements = response.data.totalElements
        }
        
        // 确保每首歌曲都有必要的属性
        this.songs = this.songs.map(song => ({
          ...song,
          cover: song.cover || '/covers/test.jpg',
          playCount: song.playCount || 0,
          likeCount: song.likeCount || 0
        }))
      } catch (error) {
        console.error('加载歌曲列表失败:', error)
        this.songs = []
      }
    },
    searchSongs() {
      this.currentPage = 1
      this.loadSongs()
    },
    changePage(page) {
      if (page >= 1 && page <= this.totalPages) {
        this.currentPage = page
        this.loadSongs()
      }
    },
    playSong(song) {
      // 通过事件总线触发播放器播放歌曲
      EventBus.$emit('play-song', song)
      
      // 播放计数现在由 Player.vue 组件统一处理
    },
    likeSong(song) {
      songAPI.likeSong(song.id)
        .then(() => {
          song.likeCount++
          console.log('喜欢歌曲成功')
        })
        .catch(error => {
          console.error('喜欢歌曲失败:', error)
        })
    },
    goToSongDetail(songId) {
      this.$router.push({ name: 'song-detail', params: { id: songId } })
    },
    
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${coverPath}`
      }
      return coverPath
    }
  }
}
</script>

<style scoped>
.song-list-container {
  padding: 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 20px;
}

.header h1 {
  margin: 0;
}

.search-box {
  display: flex;
  gap: 10px;
}

.search-box input {
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 1rem;
}

.search-box button {
  padding: 10px 20px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.song-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.song-item {
  display: flex;
  align-items: center;
  padding: 15px;
  border-radius: 8px;
  background-color: #f8f9fa;
  cursor: pointer;
  transition: background-color 0.3s;
  gap: 15px;
}

.song-item:hover {
  background-color: #e9ecef;
}

.song-item img {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: 5px;
}

.song-info {
  flex: 1;
}

.song-info h3 {
  margin: 0 0 5px 0;
  font-size: 1.2rem;
}

.song-info p {
  margin: 0 0 3px 0;
  color: #666;
}

.song-info .album {
  color: #999;
  font-size: 0.9rem;
}

.song-stats {
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: #666;
  font-size: 0.9rem;
}

.song-actions {
  display: flex;
  gap: 10px;
}

.song-actions button {
  padding: 8px 15px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.9rem;
}

.song-actions button:first-child {
  background-color: #1db954;
  color: white;
}

.song-actions button:last-child {
  background-color: #f0f0f0;
  color: #333;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  margin-top: 30px;
}

.pagination button {
  padding: 8px 15px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.pagination button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .song-item {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .song-item img {
    width: 100%;
    height: 200px;
  }
  
  .song-actions {
    align-self: flex-end;
  }
}
</style>
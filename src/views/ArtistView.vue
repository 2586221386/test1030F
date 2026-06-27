<template>
  <div class="artist-container" v-if="artist">
    <div class="artist-header">
      <!-- 使用艺术家的第一首歌曲的封面作为头像 -->
      <img :src="getCoverUrl(artistCover)" :alt="artist" class="artist-cover" />
      <div class="artist-info">
        <h1>{{ artist }}</h1>
        <p class="song-count">{{ songs.length }} 首歌曲</p>
        <button @click="playAll" class="play-all-button">播放全部</button>
      </div>
    </div>

    <div class="songs-list">
      <div 
        class="song-item" 
        v-for="(song, index) in songs" 
        :key="song.id"
      >
        <div class="song-index">{{ index + 1 }}</div>
        <img :src="getCoverUrl(song.cover)" :alt="song.title" class="song-cover" />
        <div class="song-details" @click="goToSongDetail(song)">
          <h3>{{ song.title }}</h3>
          <p>{{ song.album || '未知专辑' }} · {{ formatDuration(song.duration) }}</p>
        </div>
        <div class="song-actions">
          <button @click="playSong(song)" class="play-button">播放</button>
        </div>
      </div>
    </div>
  </div>
  <div v-else class="loading">
    加载中...
  </div>
  
  <div class="no-songs" v-if="songs.length === 0 && !loading && artist">
    <p>暂无歌曲</p>
  </div>
  
  <div class="loading" v-if="loading">
    <p>加载中...</p>
  </div>
</template>

<script>
import { songAPI } from '@/services/api';
import store, { EventBus } from '@/store';

export default {
  name: 'ArtistView',
  props: {
    artistName: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      songs: [],
      loading: true,
      error: null
    }
  },
  computed: {
    artist() {
      return this.artistName
    },
    songCount() {
      return this.songs.length
    },
    artistCover() {
      // 使用第一首歌曲的封面作为艺术家封面
      return this.songs.length > 0 ? this.songs[0].cover : null
    }
  },
  created() {
    this.fetchArtistSongs()
  },
  methods: {
    async fetchArtistSongs() {
      this.loading = true
      try {
        // 使用正确的API调用方式
        const encodedArtistName = encodeURIComponent(this.artistName);
        const response = await songAPI.getSongsByArtist(encodedArtistName)
        this.songs = response.data
      } catch (error) {
        console.error('获取艺术家歌曲出错:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    playSong(song) {
      // 通过事件总线触发播放，这是项目中推荐的方式
      EventBus.$emit('play-song', song);
      
      // 播放计数现在由 Player.vue 组件统一处理
    },
    goToSongDetail(song) {
      // 跳转到歌曲详情页
      this.$router.push({ name: 'song-detail', params: { id: song.id } })
    },
    playAll() {
      if (this.songs.length > 0) {
        // 播放所有歌曲
        store.setPlaylist(this.songs);
        store.setCurrentSong(this.songs[0]);
        // 通过事件总线触发播放器播放第一首歌曲
        EventBus.$emit('play-song', this.songs[0]);
      }
    },
    formatDuration(seconds) {
      if (!seconds) return '0:00'
      const mins = Math.floor(seconds / 60)
      const secs = seconds % 60
      return `${mins}:${secs.toString().padStart(2, '0')}`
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
      if (target.src.endsWith('/covers/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return;
      }
      target.src = '/covers/test.jpg';
    }
  }
}
</script>

<style scoped>
.artist-container {
  padding: 20px;
}

.artist-header {
  display: flex;
  gap: 30px;
  margin-bottom: 40px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 10px;
}

.artist-cover {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.artist-info h1 {
  margin: 0 0 10px 0;
  font-size: 2.5rem;
}

.artist-info .song-count {
  font-size: 1rem;
  color: #999;
  margin: 0 0 20px 0;
}

.play-all-button {
  padding: 12px 25px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 25px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: bold;
}

.play-all-button:hover {
  background-color: #1ed760;
  transform: scale(1.05);
  transition: all 0.2s;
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
}

.song-item:hover {
  background-color: #f5f5f5;
}

.song-index {
  width: 30px;
  text-align: center;
  color: #999;
  font-size: 0.9rem;
}

.song-cover {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 5px;
}

.song-details {
  flex: 1;
}

.song-details h3 {
  margin: 0 0 5px 0;
  font-size: 1.1rem;
}

.song-details p {
  margin: 0;
  color: #999;
  font-size: 0.9rem;
}

.song-actions .play-button {
  padding: 8px 15px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  font-size: 0.9rem;
}

.no-songs, .loading {
  text-align: center;
  padding: 50px;
  font-size: 1.2rem;
  color: #666;
}

@media (max-width: 768px) {
  .artist-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .artist-cover {
    width: 150px;
    height: 150px;
  }
  
  .artist-info h1 {
    font-size: 2rem;
  }
}
</style>
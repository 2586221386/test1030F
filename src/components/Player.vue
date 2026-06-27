<template>
  <div class="player" v-if="currentSong">
    <div class="player-container">
      <!-- 歌曲信息 -->
      <div class="song-info" @click="goToSongDetail">
        <img 
          :src="getCoverUrl(currentSong.cover)" 
          :alt="currentSong.title" 
          class="song-cover"
        />
        <div class="song-details">
          <div class="song-title">{{ currentSong.title }}</div>
          <div class="song-artist">{{ currentSong.artist }}</div>
        </div>
      </div>

      <!-- 播放控制 -->
      <div class="player-controls">
        <button class="control-button" @click="previousSong" :disabled="!hasPrevious">
          ⏮
        </button>
        <button class="play-pause-button" @click="togglePlay">
          {{ isPlaying ? '⏸' : '▶' }}
        </button>
        <button class="control-button" @click="nextSong" :disabled="!hasNext">
          ⏭
        </button>
      </div>

      <!-- 进度条 -->
      <div class="progress-container">
        <span class="time">{{ formatTime(currentTime) }}</span>
        <div class="progress-bar" @click="seek">
          <div class="progress" :style="{ width: progressPercent + '%' }"></div>
        </div>
        <span class="time">{{ formatTime(duration) }}</span>
      </div>

      <!-- 音量控制 -->
      <div class="volume-container">
        <button class="volume-button">🔊</button>
        <input 
          type="range" 
          min="0" 
          max="1" 
          step="0.01" 
          :value="volume"
          @input="setVolume"
          class="volume-slider"
        />
      </div>

      <!-- 播放列表按钮 -->
      <button class="playlist-button" @click="togglePlaylist">
        📃
      </button>
    </div>

    <!-- 音频元素 -->
    <audio 
      ref="audioPlayer"
      :src="audioSource"
      @timeupdate="updateTime"
      @loadedmetadata="setDuration"
      @ended="nextSong"
      @play="onPlay"
      @pause="onPause"
      @error="onError"
      crossorigin="anonymous"
    ></audio>

    <!-- 播放列表 -->
    <div class="playlist" v-if="showPlaylist">
      <div class="playlist-header">
        <h3>播放列表</h3>
        <button @click="togglePlaylist" class="close-button">✕</button>
      </div>
      <div class="playlist-items">
        <div 
          v-for="(song, index) in playlist" 
          :key="song.id"
          class="playlist-item"
          :class="{ active: song.id === currentSong.id }"
          @click="playSong(index)"
        >
          <img :src="getCoverUrl(song.cover)" :alt="song.title" />
          <div class="playlist-item-info">
            <div class="playlist-item-title">{{ song.title }}</div>
            <div class="playlist-item-artist">{{ song.artist }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import store, { EventBus } from '@/store'
import { useRouter } from 'vue-router'
import { songAPI } from '@/services/api'

export default {
  name: 'MusicPlayer',
  data() {
    return {
      showPlaylist: false
    }
  },
  setup() {
    const router = useRouter()
    return { router }
  },
  computed: {
    currentSong() {
      return store.getState().player.currentSong
    },
    playlist() {
      return store.getState().player.playlist
    },
    isPlaying: {
      get() {
        return store.getState().player.isPlaying
      },
      set(value) {
        store.setIsPlaying(value)
      }
    },
    currentTime() {
      return store.getState().player.currentTime
    },
    duration() {
      return store.getState().player.duration
    },
    volume: {
      get() {
        return store.getState().player.volume
      },
      set(value) {
        store.setVolume(value)
      }
    },
    progressPercent() {
      if (this.duration === 0) return 0
      return (this.currentTime / this.duration) * 100
    },
    hasPrevious() {
      if (!this.currentSong || this.playlist.length === 0) return false
      const currentIndex = this.playlist.findIndex(song => song.id === this.currentSong.id)
      return currentIndex > 0
    },
    hasNext() {
      if (!this.currentSong || this.playlist.length === 0) return false
      const currentIndex = this.playlist.findIndex(song => song.id === this.currentSong.id)
      return currentIndex < this.playlist.length - 1
    },
    audioSource() {
      if (!this.currentSong) return ''
      // 如果URL是相对路径，则添加基础URL
      if (this.currentSong.url && this.currentSong.url.startsWith('/')) {
        // 使用 encodeURI 处理包含中文的路径
        return `${window.location.origin.replace(':8084', ':8080')}${encodeURI(this.currentSong.url)}`
      }
      // 确保返回有效的音频源URL
      return this.currentSong.url || this.currentSong.previewUrl || ''
    }
  },
  mounted() {
    // 监听全局事件
    EventBus.$on('play-song', this.handlePlaySong)
    EventBus.$on('toggle-play', this.togglePlay)
    
    // 当音频开始播放时，发出事件通知可视化组件
    EventBus.$on('audio-play', this.onAudioPlay)
  },
  beforeUnmount() {
    // 清理事件监听
    EventBus.$off('play-song', this.handlePlaySong)
    EventBus.$off('toggle-play', this.togglePlay)
    EventBus.$off('audio-play', this.onAudioPlay)
  },
  methods: {
    handlePlaySong(song) {
      store.setCurrentSong(song)
      store.addToPlaylist(song)
      
      // 增加播放计数
      this.incrementPlayCount(song.id)
      
      this.$nextTick(() => {
        if (this.$refs.audioPlayer) {
          // 确保音频源有效后再尝试播放
          if (this.audioSource) {
            this.$refs.audioPlayer.load()
            this.$refs.audioPlayer.play().catch(error => {
              console.error('播放音频失败:', error)
            }).then(() => {
              // 发出音频播放事件
              EventBus.$emit('audio-play', this.$refs.audioPlayer)
            })
          } else {
            console.warn('无效的音频源:', song)
          }
        }
      })
    },
    togglePlay() {
      const audio = this.$refs.audioPlayer
      if (this.isPlaying) {
        audio.pause()
      } else {
        audio.play().catch(error => {
          console.error('播放音频失败:', error)
        }).then(() => {
          // 发出音频播放事件
          EventBus.$emit('audio-play', this.$refs.audioPlayer)
        })
      }
    },
    onPlay() {
      this.isPlaying = true
      // 发出音频播放事件
      EventBus.$emit('audio-play', this.$refs.audioPlayer)
    },
    onPause() {
      this.isPlaying = false
    },
    onError(event) {
      console.error('音频播放错误:', event)
    },
    updateTime() {
      store.setCurrentTime(this.$refs.audioPlayer.currentTime)
    },
    setDuration() {
      store.setDuration(this.$refs.audioPlayer.duration)
    },
    formatTime(seconds) {
      const mins = Math.floor(seconds / 60)
      const secs = Math.floor(seconds % 60)
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`
    },
    seek(event) {
      const progressBar = event.target
      const clickPosition = event.offsetX / progressBar.offsetWidth
      const newTime = clickPosition * this.duration
      store.setCurrentTime(newTime)
      this.$refs.audioPlayer.currentTime = newTime
    },
    setVolume(event) {
      const volume = parseFloat(event.target.value)
      store.setVolume(volume)
      this.$refs.audioPlayer.volume = volume
    },
    previousSong() {
      if (!this.currentSong || this.playlist.length === 0) return
      const currentIndex = this.playlist.findIndex(song => song.id === this.currentSong.id)
      if (currentIndex > 0) {
        this.playSong(currentIndex - 1)
      }
    },
    nextSong() {
      if (!this.currentSong || this.playlist.length === 0) return
      const currentIndex = this.playlist.findIndex(song => song.id === this.currentSong.id)
      if (currentIndex < this.playlist.length - 1) {
        this.playSong(currentIndex + 1)
      }
    },
    playSong(index) {
      store.setCurrentSong(this.playlist[index])
      
      // 增加播放计数
      this.incrementPlayCount(this.playlist[index].id)
      
      this.$nextTick(() => {
        if (this.$refs.audioPlayer) {
          // 确保音频源有效后再尝试播放
          if (this.audioSource) {
            this.$refs.audioPlayer.load()
            this.$refs.audioPlayer.play().catch(error => {
              console.error('播放音频失败:', error)
            }).then(() => {
              // 发出音频播放事件
              EventBus.$emit('audio-play', this.$refs.audioPlayer)
            })
          } else {
            console.warn('无效的音频源:', this.playlist[index])
          }
        }
      })
    },
    togglePlaylist() {
      this.showPlaylist = !this.showPlaylist
    },
    
    goToSongDetail() {
      if (this.currentSong && this.currentSong.id) {
        this.router.push({ name: 'song-detail', params: { id: this.currentSong.id } })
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
    
    // 添加一个更强大的URL编码函数来处理中文字符
    encodePath(path) {
      if (!path) return path
      // 分离路径的不同部分
      const parts = path.split('/')
      // 对每个部分进行编码，但保留路径分隔符
      return parts.map(part => encodeURIComponent(part)).join('/')
    },
    
    // 音频播放事件处理
    onAudioPlay() {
      // 这个事件会被 AudioVisualizer 组件监听
    },
    
    // 增加播放计数的方法
    incrementPlayCount(songId) {
      songAPI.playSong(songId).catch(error => {
        console.error('增加播放计数失败:', error)
      })
    }
  }
}
</script>

<style scoped>
.player {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #282828;
  color: white;
  z-index: 1000;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.3);
}

.player-container {
  display: flex;
  align-items: center;
  padding: 10px 20px;
  gap: 20px;
}

.song-info {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 250px;
  cursor: pointer;
}

.song-info:hover {
  opacity: 0.8;
}

.song-cover {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 5px;
}

.song-details {
  display: flex;
  flex-direction: column;
}

.song-title {
  font-weight: bold;
  font-size: 0.9rem;
}

.song-artist {
  font-size: 0.8rem;
  color: #b3b3b3;
}

.player-controls {
  display: flex;
  align-items: center;
  gap: 15px;
}

.control-button,
.play-pause-button {
  background: none;
  border: none;
  color: white;
  font-size: 1rem;
  cursor: pointer;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.play-pause-button {
  width: 40px;
  height: 40px;
  font-size: 1.2rem;
  background-color: #1db954;
  border-radius: 50%;
}

.control-button:disabled {
  color: #555;
  cursor: not-allowed;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  max-width: 500px;
}

.time {
  font-size: 0.8rem;
  color: #b3b3b3;
  width: 40px;
}

.progress-bar {
  flex: 1;
  height: 4px;
  background-color: #555;
  border-radius: 2px;
  cursor: pointer;
  position: relative;
}

.progress {
  height: 100%;
  background-color: #1db954;
  border-radius: 2px;
}

.volume-container {
  display: flex;
  align-items: center;
  gap: 5px;
}

.volume-button {
  background: none;
  border: none;
  color: white;
  font-size: 1rem;
  cursor: pointer;
}

.volume-slider {
  width: 100px;
}

.playlist-button {
  background: none;
  border: none;
  color: white;
  font-size: 1.2rem;
  cursor: pointer;
}

.playlist {
  position: fixed;
  bottom: 80px;
  right: 20px;
  width: 350px;
  max-height: 500px;
  background-color: #282828;
  border-radius: 10px;
  box-shadow: 0 -2px 20px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

.playlist-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border-bottom: 1px solid #444;
}

.playlist-header h3 {
  margin: 0;
}

.close-button {
  background: none;
  border: none;
  color: white;
  font-size: 1.2rem;
  cursor: pointer;
}

.playlist-items {
  max-height: 400px;
  overflow-y: auto;
}

.playlist-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 15px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.playlist-item:hover {
  background-color: #333;
}

.playlist-item.active {
  background-color: #555;
}

.playlist-item img {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 3px;
}

.playlist-item-info {
  display: flex;
  flex-direction: column;
}

.playlist-item-title {
  font-size: 0.9rem;
  font-weight: bold;
}

.playlist-item-artist {
  font-size: 0.8rem;
  color: #b3b3b3;
}

@media (max-width: 768px) {
  .player-container {
    flex-wrap: wrap;
    gap: 10px;
  }
  
  .song-info {
    width: auto;
  }
  
  .progress-container {
    order: 2;
    width: 100%;
    max-width: none;
  }
  
  .playlist {
    width: 90%;
    right: 5%;
  }
}
</style>
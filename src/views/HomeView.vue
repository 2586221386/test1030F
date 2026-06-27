<template>
  <div class="home">
    <div class="hero-section">
      <h1>欢迎来到 MelodySphere</h1>
      <p>发现和分享最好的音乐</p>
      <div class="search-box">
        <input 
          type="text" 
          placeholder="搜索歌曲、艺术家..." 
          v-model="searchQuery"
          @keyup.enter="search"
        />
        <button @click="search">搜索</button>
      </div>
    </div>

    <!-- 轮播图 -->
    <div class="carousel-container" v-if="topSongs.length > 0">
      <div class="carousel" ref="carousel">
        <div 
          class="carousel-item" 
          v-for="(song, index) in topSongs" 
          :key="song.id"
          :class="{ active: index === currentSlide }"
          @click="playSongFromCarousel(song, index)"
        >
          <img :src="getCoverUrl(song.cover)" :alt="song.title" @error="handleImageError" />
          <div class="carousel-info">
            <h3>{{ song.title }}</h3>
            <p>{{ song.artist }}</p>
            <div class="play-count">
              <i class="fas fa-play-circle"></i>
              {{ song.playCount }} 播放
            </div>
          </div>
        </div>
      </div>
      <div class="carousel-controls">
        <button class="prev-btn" @click="prevSlide">‹</button>
        <button class="next-btn" @click="nextSlide">›</button>
      </div>
      <div class="carousel-indicators">
        <span 
          v-for="(song, index) in topSongs" 
          :key="song.id"
          :class="{ active: index === currentSlide }"
          @click="goToSlide(index)"
        ></span>
      </div>
    </div>

    <div class="content-section">
      <div class="recommendations">
        <h2>热门推荐</h2>
        <div class="song-list">
          <div 
            class="song-item" 
            v-for="song in recommendedSongs" 
            :key="song.id"
            @click="playSong(song)"
          >
            <img :src="getCoverUrl(song.cover)" :alt="song.title" />
            <div class="song-info">
              <h3>{{ song.title }}</h3>
              <p>{{ song.artist }}</p>
              <p class="like-count">❤ {{ song.likeCount || 0 }} 点赞</p>
            </div>
            <button class="play-button" @click.stop="playSong(song)">▶</button>
          </div>
        </div>
      </div>

      <div class="popular-playlists">
        <h2>热门歌单</h2>
        <div class="playlist-list">
          <div 
            class="playlist-item" 
            v-for="playlist in popularPlaylists" 
            :key="playlist.id"
            @click="goToPlaylist(playlist.id)"
          >
            <img :src="getCoverUrl(playlist.cover)" :alt="playlist.name" />
            <div class="playlist-info">
              <h3>{{ playlist.name }}</h3>
              <p>{{ playlist.songCount }} 首歌曲</p>
              <p class="play-count">播放量: {{ playlist.totalPlayCount }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { songAPI, recommendationAPI } from '@/services/api'
import { EventBus } from '@/store'
import store from '@/store'

export default {
  name: 'HomeView',
  data() {
    return {
      searchQuery: '',
      recommendedSongs: [],
      popularPlaylists: [],
      topSongs: [],
      currentSlide: 0,
      slideInterval: null
    }
  },
  computed: {
  },
  async created() {
    await this.loadRecommendedSongs()
    await this.loadPopularPlaylists()
    await this.loadTopSongs()
    this.startSlideShow()
  },
  beforeUnmount() {
    this.stopSlideShow()
  },
  methods: {
    async loadRecommendedSongs() {
      try {
        const response = await songAPI.getTopLikedSongs({ limit: 5 })
        this.recommendedSongs = response.data
      } catch (error) {
        console.error('加载推荐歌曲失败:', error)
        // 使用示例数据
        this.recommendedSongs = [
          { id: 1, title: '示例歌曲1', artist: '艺术家1', cover: '', likeCount: 100 },
          { id: 2, title: '示例歌曲2', artist: '艺术家2', cover: '', likeCount: 80 },
          { id: 3, title: '示例歌曲3', artist: '艺术家3', cover: '', likeCount: 60 },
          { id: 4, title: '示例歌曲4', artist: '艺术家4', cover: '', likeCount: 40 },
          { id: 5, title: '示例歌曲5', artist: '艺术家5', cover: '', likeCount: 20 }
        ]
      }
    },
    async loadPopularPlaylists() {
      try {
        // 使用推荐API获取热门歌单
        const response = await recommendationAPI.getPopularPlaylists(5);
        this.popularPlaylists = response.data;
      } catch (error) {
        console.error('加载热门歌单失败:', error);
        // 使用示例数据
        this.popularPlaylists = [
          { id: 1, name: '流行音乐', songCount: 20, cover: '', totalPlayCount: 1500 },
          { id: 2, name: '摇滚经典', songCount: 15, cover: '', totalPlayCount: 1200 },
          { id: 3, name: '电子音乐', songCount: 18, cover: '', totalPlayCount: 1000 },
          { id: 4, name: '古典音乐', songCount: 25, cover: '', totalPlayCount: 800 },
          { id: 5, name: '爵士乐', songCount: 12, cover: '', totalPlayCount: 600 }
        ];
      }
    },
    async loadTopSongs() {
      try {
        const response = await songAPI.getTopPlayedSongs({ limit: 4 })
        this.topSongs = response.data
        console.log('加载的热门歌曲:', this.topSongs)
      } catch (error) {
        console.error('加载热门歌曲失败:', error)
        // 使用示例数据
        this.topSongs = [
          { id: 1, title: '热门歌曲1', artist: '艺术家1', cover: '', playCount: 1000 },
          { id: 2, title: '热门歌曲2', artist: '艺术家2', cover: '', playCount: 800 },
          { id: 3, title: '热门歌曲3', artist: '艺术家3', cover: '', playCount: 1200 },
          { id: 4, title: '热门歌曲4', artist: '艺术家4', cover: '', playCount: 900 }
        ]
      }
    },
    search() {
      if (this.searchQuery.trim()) {
        this.$router.push({ name: 'search', query: { q: this.searchQuery } })
      }
    },
    playSong(song) {
      console.log('播放推荐歌曲:', song);
      // 通过事件总线触发播放器播放歌曲
      EventBus.$emit('play-song', song);
      
      // 增加播放计数并记录播放历史
      const currentUserId = store.getState().user.data?.id;
      if (currentUserId) {
        songAPI.playSong(song.id, currentUserId).catch(error => {
          console.error('增加播放计数失败:', error)
        })
      } else {
        console.warn('用户未登录，无法记录播放历史')
      }
    },
    playSongFromCarousel(song, index) {
      console.log('点击轮播图歌曲:', song);
      console.log('点击的索引:', index);
      console.log('当前幻灯片索引:', this.currentSlide);
      console.log('当前幻灯片歌曲:', this.topSongs[this.currentSlide]);
      
      // 确保我们播放的是正确的歌曲
      const actualSong = this.topSongs[index];
      console.log('实际要播放的歌曲:', actualSong);
      
      // 通过事件总线触发播放器播放歌曲
      EventBus.$emit('play-song', actualSong);
      
      // 增加播放计数并记录播放历史
      const currentUserId = store.getState().user.data?.id;
      if (currentUserId) {
        songAPI.playSong(actualSong.id, currentUserId).catch(error => {
          console.error('增加播放计数失败:', error)
        })
      } else {
        console.warn('用户未登录，无法记录播放历史')
      }
    },
    goToSong(id) {
      this.$router.push({ name: 'song-detail', params: { id } })
    },
    goToPlaylist(id) {
      this.$router.push({ name: 'playlist', params: { id } })
    },
    startSlideShow() {
      this.slideInterval = setInterval(() => {
        this.nextSlide()
      }, 5000)
    },
    stopSlideShow() {
      clearInterval(this.slideInterval)
    },
    nextSlide() {
      this.currentSlide = (this.currentSlide + 1) % this.topSongs.length
    },
    prevSlide() {
      this.currentSlide = (this.currentSlide - 1 + this.topSongs.length) % this.topSongs.length
    },
    goToSlide(index) {
      this.currentSlide = index
    },
    handleImageError(event) {
      // 当图片加载失败时，使用默认图片
      const target = event.target;
      if (target.src.endsWith('/covers/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return;
      }
      target.src = '/covers/test.jpg';
    },
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${encodeURI(coverPath)}`
      }
      return coverPath
    },
    
  }
}
</script>

<style scoped>
.home {
  padding: 20px;
}

.hero-section {
  text-align: center;
  margin-bottom: 40px;
}

.hero-section h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
}

.hero-section p {
  font-size: 1.2rem;
  color: #666;
  margin-bottom: 30px;
}

.search-box {
  display: flex;
  justify-content: center;
  gap: 10px;
}

.search-box input {
  padding: 12px 20px;
  font-size: 1rem;
  border: 1px solid #ddd;
  border-radius: 25px;
  width: 300px;
  outline: none;
}

.search-box button {
  padding: 12px 25px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 25px;
  cursor: pointer;
  font-size: 1rem;
}

.content-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
}

.recommendations h2,
.popular-playlists h2 {
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.song-list,
.playlist-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.song-item,
.playlist-item {
  display: flex;
  align-items: center;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.song-item:hover,
.playlist-item:hover {
  background-color: #f5f5f5;
}

.song-item img,
.playlist-item img {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 5px;
  margin-right: 15px;
}

.song-info h3,
.playlist-info h3 {
  margin: 0 0 5px 0;
  font-size: 1.1rem;
}

.song-info p,
.playlist-info p {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
}

.like-count {
  color: #e74c3c;
  font-weight: bold;
  margin-top: 5px;
}

.play-button {
  margin-left: auto;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

@media (max-width: 768px) {
  .content-section {
    grid-template-columns: 1fr;
  }
  
  .search-box input {
    width: 200px;
  }
}

/* 轮播图样式 */
.carousel-container {
  position: relative;
  margin: 30px 0;
  height: 300px;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}



.carousel {
  position: relative;
  width: 100%;
  height: 100%;
}

.carousel-item {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.5s ease-in-out;
  cursor: pointer;
  z-index: 1;
}

.carousel-item.active {
  opacity: 1;
  z-index: 2;
}

.carousel-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.carousel-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
  color: white;
  padding: 30px 20px 20px;
}

.carousel-info h3 {
  margin: 0 0 10px 0;
  font-size: 1.8rem;
}

.carousel-info p {
  margin: 0 0 10px 0;
  font-size: 1.2rem;
  opacity: 0.9;
}

.play-count {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.9rem;
  opacity: 0.8;
}

.carousel-controls {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 100%;
  display: flex;
  justify-content: space-between;
  padding: 0 20px;
  z-index: 10;
}

.carousel-controls button {
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border: none;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  font-size: 1.5rem;
  cursor: pointer;
  transition: all 0.3s;
  opacity: 1;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}

.carousel-controls button:hover {
  background: rgba(0, 0, 0, 0.9);
  transform: scale(1.1);
}

.carousel-indicators {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
  z-index: 10;
}

.carousel-indicators span {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: background 0.3s;
  box-shadow: 0 0 2px rgba(0, 0, 0, 0.5);
}

.carousel-indicators span.active {
  background: white;
}
</style>
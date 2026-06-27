<template>
  <div class="album-container" v-if="album">
    <div class="album-header">
      <img :src="getCoverUrl(album.cover)" :alt="album.album" class="album-cover" />
      <div class="album-info">
        <h1>{{ album.album }}</h1>
        <p class="artist">{{ album.artist }}</p>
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
        <div class="song-details" @click="goToSongDetail(song.id)">
          <h3>{{ song.title }}</h3>
          <p>{{ formatDuration(song.duration) }}</p>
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
</template>

<script>
import { songAPI } from '@/services/api';
import store, { EventBus } from '@/store';

export default {
  name: 'AlbumView',
  data() {
    return {
      album: null,
      songs: [],
      currentSong: null
    }
  },
  methods: {
    async fetchAlbumSongs() {
      try {
        // 通过路由参数获取专辑名称
        const albumName = this.$route.params.albumName;
        
        // 调用API获取专辑中的所有歌曲
        const response = await songAPI.getSongsByAlbum(albumName);
        this.songs = response.data;
        
        // 设置专辑信息（从第一首歌曲中获取）
        if (this.songs.length > 0) {
          this.album = {
            album: this.songs[0].album,
            artist: this.songs[0].artist,
            cover: this.songs[0].cover
          };
        }
      } catch (error) {
        console.error('获取专辑歌曲失败:', error);
      }
    },
    
    playSong(song) {
      // 通过事件总线触发播放器播放歌曲
      EventBus.$emit('play-song', song);
      
      // 播放计数现在由 Player.vue 组件统一处理
    },
    
    goToSongDetail(songId) {
      // 跳转到歌曲详情页
      this.$router.push({ name: 'song-detail', params: { id: songId } });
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
    
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg';
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${coverPath}`;
      }
      return coverPath;
    },
    
    formatDuration(seconds) {
      if (!seconds) return '0:00';
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
  },
  created() {
    this.fetchAlbumSongs();
  }
}
</script>

<style scoped>
.album-container {
  padding: 20px;
}

.album-header {
  display: flex;
  gap: 30px;
  margin-bottom: 40px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 10px;
}

.album-cover {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.album-info h1 {
  margin: 0 0 10px 0;
  font-size: 2.5rem;
}

.album-info .artist {
  font-size: 1.2rem;
  color: #666;
  margin: 0 0 10px 0;
}

.album-info .song-count {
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

.loading {
  text-align: center;
  padding: 50px;
  font-size: 1.2rem;
  color: #666;
}

@media (max-width: 768px) {
  .album-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .album-cover {
    width: 150px;
    height: 150px;
  }
  
  .album-info h1 {
    font-size: 2rem;
  }
}
</style>
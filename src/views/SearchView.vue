<template>
  <div class="search-container">
    <div class="search-header">
      <h1>搜索</h1>
      <div class="search-box">
        <input 
          type="text" 
          placeholder="搜索歌曲、艺术家、专辑或歌单..." 
          v-model="searchQuery"
          @keyup.enter="performSearch"
        />
        <button @click="performSearch">搜索</button>
      </div>
    </div>

    <div class="search-filters">
      <button 
        v-for="filter in filters" 
        :key="filter.key"
        :class="{ active: activeFilter === filter.key }"
        @click="setFilter(filter.key)"
      >
        {{ filter.label }}
      </button>
    </div>

    <div class="search-results">
      <div v-if="activeFilter === 'all'" class="songs-results">
        <h2>综合</h2>
        <div v-if="searchResults.all.length === 0" class="no-results">
          没有找到相关结果
        </div>
        <div v-else class="songs-list">
          <div 
            class="song-item" 
            v-for="song in searchResults.all" 
            :key="song.id"
            @click="goToSong(song.id)"
          >
            <img :src="getCoverUrl(song.cover)" :alt="song.title" />
            <div class="song-info">
              <h3>{{ song.title }}</h3>
              <p>{{ song.artist }}</p>
              <p class="album">{{ song.album }}</p>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeFilter === 'songs'" class="songs-results">
        <h2>歌曲</h2>
        <div v-if="searchResults.songs.length === 0" class="no-results">
          没有找到相关歌曲
        </div>
        <div v-else class="songs-list">
          <div 
            class="song-item" 
            v-for="song in searchResults.songs" 
            :key="song.id"
            @click="goToSong(song.id)"
          >
            <img :src="getCoverUrl(song.cover)" :alt="song.title" />
            <div class="song-info">
              <h3>{{ song.title }}</h3>
              <p>{{ song.artist }}</p>
              <p class="album">{{ song.album }}</p>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeFilter === 'artists'" class="artists-results">
        <h2>艺术家</h2>
        <div v-if="searchResults.artists.length === 0" class="no-results">
          没有找到相关艺术家
        </div>
        <div v-else class="artists-grid">
          <div 
            class="artist-card" 
            v-for="artist in searchResults.artists" 
            :key="artist.id"
            @click="goToArtist(artist.id)"
          >
            <img :src="getCoverUrl(artist.cover)" :alt="artist.artist" />
            <h3>{{ artist.artist }}</h3>
            <!-- <p>{{ artist.followers }} 粉丝</p> -->
          </div>
        </div>
      </div>

      <div v-if="activeFilter === 'albums'" class="albums-results">
        <h2>专辑</h2>
        <div v-if="searchResults.albums.length === 0" class="no-results">
          没有找到相关专辑
        </div>
        <div v-else class="albums-grid">
          <div 
            class="album-card" 
            v-for="album in searchResults.albums" 
            :key="album.id"
            @click="goToAlbum(album.id)"
          >
            <img :src="getCoverUrl(album.cover)" :alt="album.album" />
            <h3>{{ album.album }}</h3>
            <p>{{ album.artist }}</p>
            <!-- <p class="song-count">{{ album.songCount }} 首歌曲</p> -->
          </div>
        </div>
      </div>

      <div v-if="activeFilter === 'playlists'" class="playlists-results">
        <h2>歌单</h2>
        <div v-if="searchResults.playlists.length === 0" class="no-results">
          没有找到相关歌单
        </div>
        <div v-else class="playlists-grid">
          <div 
            class="playlist-card" 
            v-for="playlist in searchResults.playlists" 
            :key="playlist.id"
            @click="goToPlaylist(playlist.id)"
          >
            <img :src="getCoverUrl(playlist.cover)" :alt="playlist.name" />
            <div class="playlist-info">
              <h3>{{ playlist.name }}</h3>
              <!-- <p>{{ playlist.creator }}</p> -->
              <!-- <p class="song-count">{{ playlist.songCount }} 首歌曲</p> -->
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { searchAPI, songAPI } from '@/services/api';

export default {
  name: 'SearchView',
  data() {
    return {
      searchQuery: this.$route.query.q || '',
      activeFilter: 'all',
      filters: [
        { key: 'all', label: '综合' },
        { key: 'songs', label: '歌曲' },
        { key: 'artists', label: '艺术家' },
        { key: 'albums', label: '专辑' },
        { key: 'playlists', label: '歌单' }
      ],
      searchResults: {
        all: [],
        songs: [],
        artists: [],
        albums: [],
        playlists: []
      }
    }
  },
  methods: {
    async performSearch() {
      if (this.searchQuery.trim()) {
        try {
          // 调用API进行综合搜索
          const response = await searchAPI.searchAll(this.searchQuery, {
            page: 0,
            size: 20
          });
          
          // 获取综合搜索结果
          const allResponse = await songAPI.searchAllFields(this.searchQuery, {
            page: 0,
            size: 20
          });
          
          this.searchResults.all = allResponse.data.content || [];
          this.searchResults.songs = response.data.songs.content || [];
          this.searchResults.artists = response.data.artists.content || [];
          this.searchResults.albums = response.data.albums.content || [];
          this.searchResults.playlists = response.data.playlists.content || [];
        } catch (error) {
          console.error('搜索失败:', error);
        }
      }
    },
    setFilter(filter) {
      this.activeFilter = filter
    },
    goToSong(id) {
      this.$router.push({ name: 'song-detail', params: { id } })
    },
    goToArtist(id) {
      // 获取艺术家名称并跳转到艺术家页面
      const artist = this.searchResults.artists.find(a => a.id === id);
      if (artist) {
        this.$router.push({ name: 'artist', params: { artistName: artist.artist } })
      }
    },
    goToAlbum(id) {
      // 跳转到专辑页面
      // 由于我们没有专辑ID，而是使用专辑名称进行查询，我们需要获取点击的专辑名称
      const album = this.searchResults.albums.find(a => a.id === id);
      if (album) {
        this.$router.push({ name: 'album', params: { albumName: album.album } })
      }
    },
    goToPlaylist(id) {
      this.$router.push({ name: 'playlist', params: { id } })
    },
    
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${coverPath}`
      }
      return coverPath
    },
    
    getAvatarUrl(avatarPath) {
      if (!avatarPath) return '/avatars/test.jpg'
      // 如果是相对路径，添加基础URL
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${avatarPath}`
      }
      return avatarPath
    }
  },
  created() {
    if (this.searchQuery) {
      this.performSearch()
    }
  }
}
</script>

<style scoped>
.search-container {
  padding: 20px;
}

.search-header h1 {
  margin-bottom: 20px;
}

.search-box {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
}

.search-box input {
  flex: 1;
  padding: 12px 20px;
  font-size: 1rem;
  border: 1px solid #ddd;
  border-radius: 25px;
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

.search-filters {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.search-filters button {
  padding: 8px 15px;
  background-color: #f0f0f0;
  color: #333;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9rem;
}

.search-filters button.active {
  background-color: #1db954;
  color: white;
}

.search-results h2 {
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.songs-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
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

.song-item img {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 5px;
}

.song-info h3 {
  margin: 0 0 5px 0;
  font-size: 1.1rem;
}

.song-info p {
  margin: 0 0 3px 0;
  color: #666;
}

.song-info .album {
  color: #999;
  font-size: 0.9rem;
}

.artists-grid,
.albums-grid,
.playlists-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 20px;
}

.artist-card,
.album-card,
.playlist-card {
  text-align: center;
  cursor: pointer;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.3s;
}

.artist-card:hover,
.album-card:hover,
.playlist-card:hover {
  transform: translateY(-5px);
}

.artist-card img,
.album-card img,
.playlist-card img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

.artist-card h3,
.album-card h3,
.playlist-card h3 {
  margin: 10px 0 5px 0;
  font-size: 1rem;
}

.artist-card p,
.album-card p,
.playlist-card p {
  margin: 0 0 3px 0;
  color: #999;
  font-size: 0.9rem;
}

.no-results {
  text-align: center;
  padding: 40px 0;
  color: #999;
}

@media (max-width: 768px) {
  .search-box {
    flex-direction: column;
  }
  
  .artists-grid,
  .albums-grid,
  .playlists-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  }
}
</style>
<template>
  <div class="modal-overlay" @click="closeModal">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>添加到歌单</h2>
        <button class="close-button" @click="closeModal">&times;</button>
      </div>
      <div class="modal-body">
        <div v-if="playlists.length === 0" class="no-playlists">
          <p>您还没有创建任何歌单</p>
        </div>
        <div v-else class="playlist-list">
          <div 
            v-for="playlist in playlists" 
            :key="playlist.id"
            class="playlist-item"
            :class="{ selected: selectedPlaylistId === playlist.id }"
            @click="selectPlaylist(playlist.id)"
          >
            <div class="playlist-info">
              <h3>{{ playlist.name }}</h3>
              <p>{{ playlist.songCount }} 首歌曲</p>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button 
          class="confirm-button" 
          :disabled="!selectedPlaylistId || addingSong"
          @click="addToPlaylist"
        >
          {{ addingSong ? '添加中...' : '确定' }}
        </button>
        <button class="cancel-button" @click="closeModal">取消</button>
      </div>
    </div>
  </div>
</template>

<script>
import { playlistAPI } from '@/services/api'

export default {
  name: 'AddToPlaylistModal',
  props: {
    song: {
      type: Object,
      required: true
    },
    userId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      playlists: [],
      selectedPlaylistId: null,
      addingSong: false
    }
  },
  async created() {
    await this.loadUserPlaylists()
  },
  methods: {
    async loadUserPlaylists() {
      try {
        const response = await playlistAPI.getUserPlaylistsWithSongCount(this.userId)
        this.playlists = response.data
      } catch (error) {
        console.error('加载用户歌单失败:', error)
      }
    },
    selectPlaylist(playlistId) {
      this.selectedPlaylistId = playlistId
    },
    closeModal() {
      this.$emit('close')
    },
    async addToPlaylist() {
      if (!this.selectedPlaylistId) return
      
      this.addingSong = true
      try {
        await playlistAPI.addSongToPlaylist(this.selectedPlaylistId, this.song.id)
        this.$emit('added')
        this.closeModal()
      } catch (error) {
        console.error('添加歌曲到歌单失败:', error)
        alert('添加失败，请重试')
      } finally {
        this.addingSong = false
      }
    }
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 10px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.5rem;
}

.close-button {
  background: none;
  border: none;
  font-size: 1.8rem;
  cursor: pointer;
  color: #999;
}

.modal-body {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}

.no-playlists {
  text-align: center;
  padding: 40px 20px;
  color: #999;
}

.playlist-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.playlist-item {
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.playlist-item:hover {
  border-color: #1db954;
  background-color: #f8f9fa;
}

.playlist-item.selected {
  border-color: #1db954;
  background-color: #e8f5e9;
}

.playlist-info h3 {
  margin: 0 0 5px 0;
  font-size: 1.1rem;
}

.playlist-info p {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
}

.modal-footer {
  padding: 20px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.confirm-button, .cancel-button {
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
}

.confirm-button {
  background-color: #1db954;
  color: white;
}

.confirm-button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.cancel-button {
  background-color: #f0f0f0;
  color: #333;
}
</style>
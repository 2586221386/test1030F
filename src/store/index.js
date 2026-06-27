import { reactive, readonly } from 'vue'

// 初始状态
const initialState = {
  // 用户状态
  user: {
    isAuthenticated: false,
    data: null
  },
  
  // 播放器状态
  player: {
    currentSong: null,
    playlist: [],
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.7
  },
  
  // UI状态
  ui: {
    showPlayer: false,
    showPlaylist: false
  }
}

// 创建响应式状态
const state = reactive(JSON.parse(JSON.stringify(initialState)))

// 状态管理器
const store = {
  // 订阅者列表
  subscribers: [],
  
  // 获取状态
  getState: () => readonly(state),
  
  // 订阅状态变化
  subscribe(callback) {
    this.subscribers.push(callback)
    // 返回取消订阅函数
    return () => {
      const index = this.subscribers.indexOf(callback)
      if (index > -1) {
        this.subscribers.splice(index, 1)
      }
    }
  },
  
  // 通知所有订阅者
  notify() {
    this.subscribers.forEach(callback => callback())
  },
  
  // 用户相关操作
  setUser(user) {
    state.user.data = user
    state.user.isAuthenticated = true
    this.notify()
  },
  
  clearUser() {
    state.user.data = null
    state.user.isAuthenticated = false
    this.notify()
  },
  
  // 播放器相关操作
  setCurrentSong(song) {
    // 避免无限循环，检查歌曲是否已经设置
    if (JSON.stringify(state.player.currentSong) !== JSON.stringify(song)) {
      state.player.currentSong = song
      state.ui.showPlayer = !!song
      this.notify()
    }
  },
  
  setPlaylist(playlist) {
    state.player.playlist = playlist
    this.notify()
  },
  
  addToPlaylist(song) {
    // 检查歌曲是否已在播放列表中
    const exists = state.player.playlist.some(s => s.id === song.id)
    if (!exists) {
      state.player.playlist.push(song)
    }
    this.notify()
  },
  
  removeFromPlaylist(songId) {
    const index = state.player.playlist.findIndex(song => song.id === songId)
    if (index > -1) {
      state.player.playlist.splice(index, 1)
    }
    this.notify()
  },
  
  setIsPlaying(isPlaying) {
    state.player.isPlaying = isPlaying
    this.notify()
  },
  
  setCurrentTime(time) {
    state.player.currentTime = time
    // 不需要每次都通知，避免过于频繁的更新
  },
  
  setDuration(duration) {
    state.player.duration = duration
    this.notify()
  },
  
  setVolume(volume) {
    state.player.volume = Math.max(0, Math.min(1, volume))
    this.notify()
  },
  
  // UI相关操作
  setShowPlayer(show) {
    state.ui.showPlayer = show
    this.notify()
  },
  
  setShowPlaylist(show) {
    state.ui.showPlaylist = show
    this.notify()
  },
  
  // 重置状态
  reset() {
    Object.assign(state, JSON.parse(JSON.stringify(initialState)))
    this.notify()
  }
}

// 创建事件总线
export const EventBus = {
  events: {},
  
  $on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = []
    }
    this.events[event].push(callback)
  },
  
  $off(event, callback) {
    if (this.events[event]) {
      const index = this.events[event].indexOf(callback)
      if (index > -1) {
        this.events[event].splice(index, 1)
      }
    }
  },
  
  $emit(event, data) {
    if (this.events[event]) {
      this.events[event].forEach(callback => callback(data))
    }
  }
}

export default store
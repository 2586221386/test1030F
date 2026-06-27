import axios from 'axios'

const api = axios.create({
  baseURL: `${window.location.origin.replace(':8084', ':8080')}/api`,
  timeout: 10000
})

// 请求拦截器，添加JWT token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器，处理错误
api.interceptors.response.use(
  response => {
    return response
  },
  error => {
    if (error.response && error.response.status === 401) {
      // token过期或无效，清除本地存储并跳转到登录页
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// 认证相关API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  sendVerificationCode: (email) => api.post('/verification/send-code', null, { params: { email } }),
  verifyCode: (email, code) => api.post('/verification/verify-code', null, { params: { email, code } })
}

// 用户相关API
export const userAPI = {
  getUserById: (id) => api.get(`/users/${id}`),
  updateUser: (id, userData) => api.put(`/users/${id}`, userData),
  deleteUser: (id) => api.delete(`/users/${id}`),
  updateUserAvatar: (id, formData) => api.post(`/users/${id}/avatar`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  createUser: (userData) => api.post('/admin/users', userData)
}

// 歌曲相关API
export const songAPI = {
  getAllSongs: (params) => api.get('/songs', { params }),
  getSongById: (id) => api.get(`/songs/${id}`),
  searchSongs: (keyword, params) => api.get('/songs/search', { params: { keyword, ...params } }),
  searchAllFields: (keyword, params) => api.get('/songs/search/all', { params: { keyword, ...params } }),
  getSongsByAlbum: (albumName) => api.get(`/songs/album/${albumName}`),
  getSongsByArtist: (artistName) => api.get(`/songs/artist/${artistName}`),
  getSongsByUploader: (uploaderId) => api.get(`/songs/uploader/${uploaderId}`), // 添加上传者歌曲获取API
  getTopPlayedSongs: (params) => api.get('/songs/top-played', { params }),
  getTopLikedSongs: (params) => api.get('/songs/top-liked', { params }),
  playSong: (id, userId = 1) => api.post(`/songs/${id}/play`, null, { params: { userId } }),
  likeSong: (id) => api.post(`/songs/${id}/like`),
  updateSong: (id, songData, config = {}) => {
    // 如果是FormData（文件上传），使用不同的请求格式
    if (songData instanceof FormData) {
      return api.put(`/songs/${id}`, songData, config);
    } else {
      // 否则使用默认的JSON格式
      return api.put(`/songs/${id}`, songData);
    }
  },
  uploadSong: (formData) => api.post('/upload/song', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 歌单相关API
export const playlistAPI = {
  getPlaylistsByUserId: (userId) => api.get(`/playlists/user/${userId}`),
  getUserPlaylistsWithSongCount: (userId) => api.get(`/playlists/user/${userId}/with-songs`),
  getPlaylistById: (id) => api.get(`/playlists/${id}`),
  createPlaylist: (playlist) => api.post('/playlists', playlist),
  createPlaylistWithCover: (formData) => api.post('/playlists/cover', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  updatePlaylist: (id, playlist) => api.put(`/playlists/${id}`, playlist),
  deletePlaylist: (id) => api.delete(`/playlists/${id}`),
  addSongToPlaylist: (id, songId) => api.post(`/playlists/${id}/songs`, null, {
    params: { songId }
  }),
  removeSongFromPlaylist: (id, songId) => api.delete(`/playlists/${id}/songs`, {
    params: { songId }
  }),
  getSongsInPlaylist: (id) => api.get(`/playlists/${id}/songs`)
}

// 收藏歌曲相关API
export const favoriteAPI = {
  addFavoriteSong: (userId, songId) => api.post('/favorites', null, {
    params: { userId, songId }
  }),
  removeFavoriteSong: (userId, songId) => api.delete('/favorites', {
    params: { userId, songId }
  }),
  getFavoriteSongs: (userId) => api.get(`/favorites/user/${userId}`),
  getFavoriteSongsWithTime: (userId) => api.get(`/favorites/user/${userId}/with-time`),
  isSongFavorited: (userId, songId) => api.get('/favorites/check', {
    params: { userId, songId }
  })
}

// 歌单收藏相关API
export const playlistFavoriteAPI = {
  addFavoritePlaylist: (userId, playlistId) => api.post('/playlist-favorites', null, {
    params: { userId, playlistId }
  }),
  removeFavoritePlaylist: (userId, playlistId) => api.delete('/playlist-favorites', {
    params: { userId, playlistId }
  }),
  getFavoritePlaylists: (userId) => api.get(`/playlist-favorites/user/${userId}`),
  isPlaylistFavorited: (userId, playlistId) => api.get('/playlist-favorites/check', {
    params: { userId, playlistId }
  }),
  getFavoriteCount: (playlistId) => api.get(`/playlist-favorites/count/${playlistId}`)
}

// 播放历史相关API
export const historyAPI = {
  recordPlayHistory: (userId, songId) => api.post('/history', null, {
    params: { userId, songId }
  }),
  getUserPlayHistory: (userId, page = 0, size = 10) => api.get(`/history/user/${userId}`, {
    params: { page, size }
  }),
  getUserPlayedSongs: (userId) => api.get(`/history/user/${userId}/songs`)
}

// 评论相关API
export const commentAPI = {
  getCommentsBySongId: (songId, params) => api.get(`/comments/song/${songId}`, { params }),
  getCommentsByUserId: (userId) => api.get(`/comments/user/${userId}`),
  getRepliesByCommentId: (songId, parentId) => api.get(`/comments/song/${songId}/replies/${parentId}`),
  createComment: (data) => api.post('/comments', data),
  deleteComment: (id) => api.delete(`/comments/${id}`),
  likeComment: (id) => api.post(`/comments/${id}/like`)
}

// 关注相关API
export const followAPI = {
  followUser: (userId, followUserId) => api.post('/follow', null, {
    params: { userId, followUserId }
  }),
  unfollowUser: (userId, followUserId) => api.delete('/follow', {
    params: { userId, followUserId }
  }),
  isFollowing: (userId, followUserId) => api.get('/follow/check', {
    params: { userId, followUserId }
  }),
  getFollowerCount: (userId) => api.get('/follow/followers/count', {
    params: { userId }
  }),
  getFollowingCount: (userId) => api.get('/follow/following/count', {
    params: { userId }
  }),
  getFollowingList: (userId) => api.get('/follow/following', {
    params: { userId }
  }),
  getFollowersList: (userId) => api.get('/follow/followers', {
    params: { userId }
  })
}

// 推荐相关API
export const recommendationAPI = {
  getDailyRecommendations: (limit) => api.get('/recommendations/daily', { params: { limit } }),
  getPopularPlaylists: (limit) => api.get('/recommendations/playlists', { params: { limit } }),
  getPopularSongs: (limit) => api.get('/recommendations/songs', { params: { limit } }),
  getUserRecommendations: (userId, limit) => api.get(`/recommendations/user/${userId}`, { 
    params: { limit } 
  })
}

// 搜索相关API
export const searchAPI = {
  searchAll: (keyword, params) => api.get('/search', { params: { keyword, ...params } }),
  searchSongs: (keyword, params) => api.get('/search/songs', { params: { keyword, ...params } }),
  searchArtists: (keyword, params) => api.get('/search/artists', { params: { keyword, ...params } }),
  searchAlbums: (keyword, params) => api.get('/search/albums', { params: { keyword, ...params } }),
  searchPlaylists: (keyword, params) => api.get('/search/playlists', { params: { keyword, ...params } }),
  getAllArtists: () => api.get('/search/artists/all')
}

// 后台管理相关API
export const adminAPI = {
  getPendingSongs: (params) => api.get('/admin/songs/pending', { params }),
  reviewSong: (data) => api.post('/admin/songs/review', data),
  deleteSong: (id) => api.delete(`/admin/songs/${id}`),
  bulkReviewSongs: (data) => api.post('/admin/songs/bulk-review', data),
  bulkDeleteSongs: (songIds) => api.delete('/admin/songs/bulk-delete', { data: songIds }),
  getAllSongs: (params) => api.get('/admin/songs', { params }), // 添加获取所有歌曲API
  getAllUsers: (params) => api.get('/admin/users', { params }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  banUser: (id) => api.post(`/admin/users/${id}/ban`),
  unbanUser: (id) => api.post(`/admin/users/${id}/unban`),
  resetUserPassword: (id, newPassword) => api.post(`/admin/users/${id}/reset-password`, null, {
    params: { newPassword }
  }),
  updateUserAvatar: (id, formData) => api.post(`/admin/users/${id}/avatar`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  getPopularSongs: (params) => api.get('/admin/songs/popular', { params }),
  bulkEnableUsers: (userIds) => api.post('/admin/users/bulk-enable', userIds),
  bulkDisableUsers: (userIds) => api.post('/admin/users/bulk-disable', userIds),
  
  // 歌单管理相关API
  getAllPlaylists: (params) => api.get('/admin/playlists', { params }),
  getPlaylistById: (id) => api.get(`/admin/playlists/${id}`),
  updatePlaylist: (id, playlist) => api.put(`/admin/playlists/${id}`, playlist),
  updatePlaylistCover: (id, formData) => api.post(`/admin/playlists/${id}/cover`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  deletePlaylist: (id) => api.delete(`/admin/playlists/${id}`),
  
  // 评论管理相关API
  getAllComments: (params) => api.get('/admin/comments', { params }),
  deleteComment: (id) => api.delete(`/admin/comments/${id}`),
  bulkDeleteComments: (commentIds) => api.delete('/admin/comments/bulk-delete', { data: commentIds })
}

// 聊天相关API
export const chatAPI = {
  // 发送消息
  sendMessage: (senderId, receiverId, content) => api.post('/chat/send', null, {
    params: { senderId, receiverId, content }
  }),
  
  // 获取聊天记录
  getChatHistory: (userId1, userId2) => api.get('/chat/history', {
    params: { userId1, userId2 }
  }),
  
  // 获取未读消息
  getUnreadMessages: (userId) => api.get('/chat/unread', {
    params: { userId }
  }),
  
  // 标记消息为已读
  markAsRead: (messageId) => api.put(`/chat/read/${messageId}`),
  
  // 标记所有来自特定发送者的消息为已读
  markAllAsRead: (receiverId, senderId) => api.put('/chat/read-all', null, {
    params: { receiverId, senderId }
  }),
  
  // 获取未读消息数量
  getUnreadMessageCount: (userId) => api.get('/chat/unread-count', {
    params: { userId }
  }),
  
  // 获取来自特定发送者的未读消息数量
  getUnreadMessageCountFromSender: (receiverId, senderId) => api.get('/chat/unread-count-from', {
    params: { receiverId, senderId }
  }),
  
  // 获取用户参与的所有聊天消息
  getUserChatMessages: (userId) => api.get('/chat/user-messages', {
    params: { userId }
  })
}

export default api
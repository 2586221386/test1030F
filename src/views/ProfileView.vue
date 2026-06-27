<template>
  <div class="profile-container">
    <div class="profile-header">
      <div class="avatar-container" @click="triggerAvatarUpload()">
        <img :src="getAvatarUrl(user.avatar)" :alt="user.username" class="avatar" @error="handleImageError" />
        <div v-if="isCurrentUser" class="avatar-overlay">
          <span>点击更换头像</span>
        </div>
        <input 
          ref="avatarInput" 
          type="file" 
          accept="image/*" 
          @change="handleAvatarUpload" 
          style="display: none;"
        />
      </div>
      <div class="user-info">
        <h1>{{ user.username }}</h1>
        <p class="bio">{{ user.bio || '暂无个人简介' }}</p>
        <div class="stats">
          <span class="stat-item" @click="openFollowingModal">关注: {{ user.following || 0 }}</span>
          <span class="stat-item" @click="openFollowersModal">粉丝: {{ user.followers || 0 }}</span>
          <span>歌单: {{ playlists.length || 0 }}</span>
        </div>
        <div class="actions">
          <button class="edit-button" @click="editProfile" v-if="isCurrentUser">编辑资料</button>
        </div>
      </div>
    </div>

    <div class="profile-content">
      <div class="tabs">
        <button 
          :class="{ active: activeTab === 'playlists' }" 
          @click="activeTab = 'playlists'"
        >
          歌单
        </button>
        <button 
          :class="{ active: activeTab === 'favoritePlaylists' }" 
          @click="activeTab = 'favoritePlaylists'"
        >
          收藏的歌单
        </button>
        <button 
          :class="{ active: activeTab === 'favorites' }" 
          @click="activeTab = 'favorites'"
        >
          收藏的歌曲
        </button>
        <button 
          :class="{ active: activeTab === 'history' }" 
          @click="activeTab = 'history'"
        >
          播放历史
        </button>
        <button 
          :class="{ active: activeTab === 'uploaded' }" 
          @click="activeTab = 'uploaded'"
        >
          我上传的歌曲
        </button>
      </div>

      <div class="tab-content">
        <div v-if="activeTab === 'playlists'" class="playlists-tab">
          <div class="playlist-header">
            <h2>我的歌单</h2>
          </div>
          <div v-if="playlists.length === 0" class="playlists-grid">
            <div class="empty-state">
              <p>暂无歌单</p>
            </div>
            <!-- 新建歌单按钮 - 空状态时 -->
            <div class="playlist-card create-playlist-card" @click="showCreatePlaylistModal = true">
              <div class="create-playlist-placeholder">
                <div class="create-icon">+</div>
              </div>
              <div class="playlist-info">
                <h3>新建歌单</h3>
              </div>
            </div>
          </div>
          <div v-else class="playlists-grid">
            <div 
              class="playlist-card" 
              v-for="playlist in playlists" 
              :key="playlist.id"
              @click="goToPlaylist(playlist.id)"
            >
              <img :src="getCoverUrl(playlist.cover)" :alt="playlist.name" @error="handleImageError" />
              <div class="playlist-info">
                <h3>{{ playlist.name }}</h3>
                <p>{{ playlist.songCount || 0 }} 首歌曲</p>
              </div>
            </div>
            <!-- 新建歌单按钮 - 有歌单时 -->
            <div class="playlist-card create-playlist-card" @click="showCreatePlaylistModal = true">
              <div class="create-playlist-placeholder">
                <div class="create-icon">+</div>
              </div>
              <div class="playlist-info">
                <h3>新建歌单</h3>
              </div>
            </div>
          </div>
        </div>

        <div v-if="activeTab === 'favoritePlaylists'" class="favorite-playlists-tab">
          <div v-if="favoritePlaylists.length === 0" class="empty-state">
            <p>暂无收藏的歌单</p>
          </div>
          <div v-else class="playlists-grid">
            <div 
              class="playlist-card" 
              v-for="playlist in favoritePlaylists" 
              :key="playlist.id"
              @click="goToPlaylist(playlist.id)"
            >
              <img :src="getCoverUrl(playlist.cover)" :alt="playlist.name" @error="handleImageError" />
              <div class="playlist-info">
                <h3>{{ playlist.name }}</h3>
                <p class="creator">{{ playlist.creatorName }}</p>
                <p>{{ playlist.songCount || 0 }} 首歌曲</p>
              </div>
            </div>
          </div>
        </div>

        <div v-if="activeTab === 'favorites'" class="favorites-tab">
          <div v-if="favoriteSongs.length === 0" class="empty-state">
            <p>暂无收藏的歌曲</p>
          </div>
          <div v-else class="songs-list">
            <div 
              class="song-item" 
              v-for="(favorite, index) in favoriteSongs" 
              :key="favorite.song.id"
              @click="playSong(favorite.song.id)"
            >
              <span class="index">{{ index + 1 }}</span>
              <img :src="getCoverUrl(favorite.song.cover)" :alt="favorite.song.title" @error="handleImageError" />
              <div class="song-info">
                <h4>{{ favorite.song.title }}</h4>
                <p>{{ favorite.song.artist }}</p>
              </div>
              <div class="favorite-time">{{ formatPlayedAt(favorite.favoritedAt) }}</div>
            </div>
          </div>
        </div>

        <div v-if="activeTab === 'history'" class="history-tab">
          <div v-if="historySongs.length === 0" class="empty-state">
            <p>暂无播放历史</p>
          </div>
          <div v-else class="songs-list">
            <div 
              class="song-item" 
              v-for="(song, index) in historySongs" 
              :key="song.id"
              @click="playSong(song.id)"
            >
              <span class="index">{{ index + 1 }}</span>
              <img :src="getCoverUrl(song.cover)" :alt="song.title" @error="handleImageError" />
              <div class="song-info">
                <h4>{{ song.title }}</h4>
                <p>{{ song.artist }}</p>
              </div>
              <div class="play-time">{{ song.playedAt || '时间未知' }}</div>
            </div>
          </div>
        </div>

        <div v-if="activeTab === 'uploaded'" class="uploaded-songs-tab">
          <div v-if="uploadedSongs.length === 0" class="empty-state">
            <p>暂无上传的歌曲</p>
          </div>
          <div v-else class="songs-list">
            <div 
              class="song-item" 
              v-for="(song, index) in uploadedSongs" 
              :key="song.id"
              @click="playSong(song.id)"
            >
              <span class="index">{{ index + 1 }}</span>
              <img :src="getCoverUrl(song.cover)" :alt="song.title" @error="handleImageError" />
              <div class="song-info">
                <h4>{{ song.title }}</h4>
                <p>{{ song.artist }}</p>
              </div>
              <div class="upload-time">{{ formatUploadTime(song.createTime) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 编辑资料模态框 -->
    <EditProfileModal 
      v-if="showEditModal"
      :user="user"
      :visible="showEditModal"
      @close="showEditModal = false"
      @save="onProfileUpdated"
    />
    
    <!-- 新建歌单模态框 -->
    <div v-if="showCreatePlaylistModal" class="modal-overlay" @click.self="showCreatePlaylistModal = false">
      <div class="modal-content">
        <h2>新建歌单</h2>
        <div class="form-group">
          <label for="playlist-name">歌单名称</label>
          <input 
            id="playlist-name"
            v-model="newPlaylist.name" 
            type="text" 
            placeholder="请输入歌单名称"
            maxlength="200"
          />
        </div>
        <div class="form-group">
          <label for="playlist-description">歌单描述（可选）</label>
          <textarea 
            id="playlist-description"
            v-model="newPlaylist.description" 
            placeholder="请输入歌单描述"
            rows="4"
            maxlength="500"
          ></textarea>
        </div>
        <div class="form-group">
          <label for="playlist-cover">歌单封面（可选）</label>
          <input 
            id="playlist-cover"
            type="file" 
            @change="handlePlaylistCoverUpload"
            accept="image/*"
          />
          <div class="file-info" v-if="newPlaylist.coverFile">
            <p>{{ newPlaylist.coverFile.name }} ({{ formatFileSize(newPlaylist.coverFile.size) }})</p>
          </div>
        </div>
        <div class="form-group checkbox-group">
          <label>
            <input 
              v-model="newPlaylist.isPublic" 
              type="checkbox"
            />
            <span>公开歌单</span>
          </label>
        </div>
        <div class="form-actions">
          <button class="cancel-button" @click="showCreatePlaylistModal = false">取消</button>
          <button class="submit-button" @click="createPlaylist">创建</button>
        </div>
      </div>
    </div>
    
    <!-- 关注列表模态框 -->
    <div v-if="showFollowingModal" class="modal-overlay" @click.self="showFollowingModal = false">
      <div class="modal-content followers-modal">
        <h2>{{ currentModalTitle }}</h2>
        <div class="user-list">
          <div v-if="followingList.length === 0" class="empty-state">
            <p>暂无关注用户</p>
          </div>
          <div 
            class="user-item" 
            v-for="user in followingList" 
            :key="user.id"
            @click="goToProfile(user.id)"
          >
            <img :src="getAvatarUrl(user.avatar)" :alt="user.username" @error="handleImageError" />
            <div class="user-item-info">
              <h3>{{ user.username }}</h3>
              <p v-if="user.bio" class="user-bio">{{ user.bio }}</p>
            </div>
          </div>
        </div>
        <div class="form-actions">
          <button class="cancel-button" @click="showFollowingModal = false">关闭</button>
        </div>
      </div>
    </div>
    
    <!-- 粉丝列表模态框 -->
    <div v-if="showFollowersModal" class="modal-overlay" @click.self="showFollowersModal = false">
      <div class="modal-content followers-modal">
        <h2>{{ currentModalTitle }}</h2>
        <div class="user-list">
          <div v-if="followersList.length === 0" class="empty-state">
            <p>暂无粉丝</p>
          </div>
          <div 
            class="user-item" 
            v-for="user in followersList" 
            :key="user.id"
            @click="goToProfile(user.id)"
          >
            <img :src="getAvatarUrl(user.avatar)" :alt="user.username" @error="handleImageError" />
            <div class="user-item-info">
              <h3>{{ user.username }}</h3>
              <p v-if="user.bio" class="user-bio">{{ user.bio }}</p>
            </div>
          </div>
        </div>
        <div class="form-actions">
          <button class="cancel-button" @click="showFollowersModal = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { userAPI, playlistAPI, favoriteAPI, historyAPI, followAPI, songAPI, playlistFavoriteAPI } from '@/services/api'
import EditProfileModal from '@/components/EditProfileModal.vue'

export default {
  name: 'ProfileView',
  components: {
    EditProfileModal
  },
  props: {
    id: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      user: {
        id: null,
        username: '',
        avatar: '',
        bio: '',
        following: 0,
        followers: 0,
        playlists: 0
      },
      isCurrentUser: true,
      activeTab: 'playlists',
      playlists: [],
      favoritePlaylists: [],
      favoriteSongs: [],
      historySongs: [],
      uploadedSongs: [], // 添加上传歌曲数据
      showEditModal: false,
      showCreatePlaylistModal: false,
      newPlaylist: {
        name: '',
        description: '',
        coverFile: null,
        isPublic: true
      },
      // 关注和粉丝相关数据
      showFollowingModal: false,
      showFollowersModal: false,
      followingList: [],
      followersList: [],
      currentModalTitle: ''
    }
  },
  async created() {
    await this.loadUserProfile()
    // 加载其他数据
    await this.loadPlaylists()
    await this.loadFavoritePlaylists()
    await this.loadFavoriteSongs()
    await this.loadHistorySongs()
    await this.loadUploadedSongs() // 加载上传的歌曲
  },
  methods: {
    async loadUserProfile() {
      try {
        const response = await userAPI.getUserById(this.id)
        this.user = { ...this.user, ...response.data }
        
        // 检查是否是当前用户
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        console.log('当前用户:', currentUser);
        console.log('访问的用户ID:', this.id);
        this.isCurrentUser = currentUser.id == this.id;
        console.log('是否是当前用户:', this.isCurrentUser);
        
        // 加载关注和粉丝数量
        await this.loadFollowCounts();
      } catch (error) {
        console.error('加载用户资料失败:', error)
      }
    },
    
    triggerAvatarUpload() {
      // 触发文件选择对话框
      console.log('触发头像上传，当前用户：', this.isCurrentUser);
      // 检查是否有当前用户
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      console.log('localStorage中的当前用户:', currentUser);
      if (currentUser && currentUser.id) {
        // 使用当前登录用户的ID而不是页面用户ID
        this.$refs.avatarInput.click();
      } else {
        console.log('用户未登录，无法更改头像');
        alert('请先登录');
      }
    },
    
    async handleAvatarUpload(event) {
      const file = event.target.files[0];
      if (!file) {
        console.log('未选择文件');
        return;
      }
      
      console.log('选择的文件：', file);
      
      // 验证文件类型
      if (!file.type.startsWith('image/')) {
        alert('请选择图片文件');
        return;
      }
      
      // 验证文件大小（限制为5MB）
      if (file.size > 5 * 1024 * 1024) {
        alert('图片大小不能超过5MB');
        return;
      }
      
      try {
        // 获取当前登录用户信息
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        console.log('准备上传头像，localStorage中的用户:', currentUser);
        if (!currentUser || !currentUser.id) {
          alert('用户未登录，请重新登录');
          return;
        }
        
        // 创建FormData对象
        const formData = new FormData();
        formData.append('avatar', file);
        
        console.log('准备上传头像，用户ID：', currentUser.id);
        
        // 调用API更新头像，使用当前登录用户的ID
        const response = await userAPI.updateUserAvatar(currentUser.id, formData);
        
        console.log('头像上传响应：', response);
        
        // 更新页面显示的用户头像（如果正在查看自己的资料）
        if (currentUser.id == this.id) {
          this.user.avatar = response.data.avatar;
        }
        
        // 更新本地存储的用户信息
        const updatedUser = { ...currentUser, avatar: response.data.avatar };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        alert('头像更新成功!');
      } catch (error) {
        console.error('更新头像失败:', error);
        alert('更新头像失败，请重试');
      }
    },
    
    // 创建歌单
    async createPlaylist() {
      if (!this.newPlaylist.name.trim()) {
        alert('请输入歌单名称');
        return;
      }
      
      try {
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        
        // 如果上传了封面文件，使用multipart/form-data格式
        if (this.newPlaylist.coverFile) {
          const formData = new FormData();
          formData.append('name', this.newPlaylist.name.trim());
          formData.append('description', this.newPlaylist.description.trim() || '');
          formData.append('isPublic', this.newPlaylist.isPublic);
          formData.append('cover', this.newPlaylist.coverFile);
          
          await playlistAPI.createPlaylistWithCover(formData);
        } else {
          // 没有上传封面文件，使用默认封面
          const playlistData = {
            name: this.newPlaylist.name.trim(),
            description: this.newPlaylist.description.trim(),
            creatorId: currentUser.id,
            isPublic: this.newPlaylist.isPublic,
            cover: '/covers/test.jpg'
          };
          
          await playlistAPI.createPlaylist(playlistData);
        }
        
        // 隐藏模态框
        this.showCreatePlaylistModal = false;
        
        // 重置表单
        this.newPlaylist = {
          name: '',
          description: '',
          coverFile: null,
          isPublic: true
        };
        
        // 刷新歌单列表
        await this.loadPlaylists();
        
        alert('歌单创建成功!');
      } catch (error) {
        console.error('创建歌单失败:', error);
        alert('创建歌单失败，请重试');
      }
    },
    
    handlePlaylistCoverUpload(event) {
      const file = event.target.files[0];
      if (file) {
        this.newPlaylist.coverFile = file;
      }
    },
    
    formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },
    
    async loadPlaylists() {
      try {
        const response = await playlistAPI.getUserPlaylistsWithSongCount(this.id)
        this.playlists = response.data || []
        console.log('加载的歌单:', this.playlists)
      } catch (error) {
        console.error('加载歌单失败:', error)
        // 模拟加载歌单数据
        this.playlists = [
          { id: 1, name: '我的收藏', songCount: 25, cover: '' },
          { id: 2, name: '学习专注', songCount: 18, cover: '' },
          { id: 3, name: '运动节拍', songCount: 22, cover: '' }
        ]
      }
    },
    
    async loadFavoritePlaylists() {
      try {
        // 获取当前用户ID
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (!currentUser || !currentUser.id) {
          console.log('用户未登录，无法加载收藏的歌单');
          return;
        }
        
        // 获取用户收藏的歌单ID列表
        const response = await playlistFavoriteAPI.getFavoritePlaylists(currentUser.id);
        const favoritePlaylistIds = response.data || [];
        
        if (favoritePlaylistIds.length === 0) {
          this.favoritePlaylists = [];
          return;
        }
        
        // 获取每个歌单的详细信息
        const playlistPromises = favoritePlaylistIds.map(id => playlistAPI.getPlaylistById(id));
        const playlistResponses = await Promise.all(playlistPromises);
        
        // 获取歌单创建者信息
        const creatorPromises = playlistResponses.map(response => {
          const playlist = response.data;
          return userAPI.getUserById(playlist.creatorId).then(creatorResponse => ({
            ...playlist,
            creatorName: creatorResponse.data.username
          }));
        });
        
        // 获取歌单歌曲数量
        const playlistsWithSongCountPromises = creatorPromises.map(promise => 
          promise.then(playlist => 
            playlistAPI.getSongsInPlaylist(playlist.id).then(songsResponse => ({
              ...playlist,
              songCount: songsResponse.data.length
            }))
          )
        );
        
        this.favoritePlaylists = await Promise.all(playlistsWithSongCountPromises);
      } catch (error) {
        console.error('加载收藏的歌单失败:', error);
        this.favoritePlaylists = [];
      }
    },
    
    async loadFavoriteSongs() {
      try {
        // 确保使用正确的用户ID加载收藏的歌曲
        const userId = this.user.id || this.id;
        const response = await favoriteAPI.getFavoriteSongsWithTime(userId)
        this.favoriteSongs = response.data || []
        console.log('加载收藏的歌曲:', this.favoriteSongs)
      } catch (error) {
        console.error('加载收藏的歌曲失败:', error)
        // 模拟加载收藏的歌曲数据
        this.favoriteSongs = [
          { song: { id: 1, title: '收藏的歌曲1', artist: '艺术家1', cover: '' }, favoritedAt: new Date() },
          { song: { id: 2, title: '收藏的歌曲2', artist: '艺术家2', cover: '' }, favoritedAt: new Date() },
          { song: { id: 3, title: '收藏的歌曲3', artist: '艺术家3', cover: '' }, favoritedAt: new Date() }
        ]
      }
    },
    
    async loadHistorySongs() {
      try {
        const response = await historyAPI.getUserPlayHistory(this.id)
        // 将历史记录转换为歌曲对象格式
        this.historySongs = response.data.content.map(history => ({
          id: history.songId,
          title: history.songTitle,
          artist: history.songArtist,
          cover: history.songCover,
          playedAt: this.formatPlayedAt(history.playedAt)
        })) || []
      } catch (error) {
        console.error('加载播放历史失败:', error)
        // 模拟加载播放历史数据
        this.historySongs = [
          { id: 4, title: '历史播放1', artist: '艺术家4', cover: '', playedAt: '2小时前' },
          { id: 5, title: '历史播放2', artist: '艺术家5', cover: '', playedAt: '昨天' },
          { id: 6, title: '历史播放3', artist: '艺术家6', cover: '', playedAt: '3天前' }
        ]
      }
    },
    
    async loadFollowCounts() {
      try {
        // 获取关注数量
        const followingResponse = await followAPI.getFollowingCount(this.id);
        this.user.following = followingResponse.data;
        
        // 获取粉丝数量
        const followersResponse = await followAPI.getFollowerCount(this.id);
        this.user.followers = followersResponse.data;
      } catch (error) {
        console.error('加载关注和粉丝数量失败:', error);
      }
    },
    
    // 加载关注列表
    async loadFollowingList() {
      try {
        const response = await followAPI.getFollowingList(this.id);
        console.log('关注列表数据:', response.data);
        
        if (Array.isArray(response.data) && response.data.length > 0) {
          // 从Follow实体中提取被关注用户ID
          const followUserIds = response.data.map(follow => follow.followUserId);
          console.log('被关注用户ID列表:', followUserIds);
          
          // 批量获取用户详情
          const userPromises = followUserIds.map(userId => 
            userAPI.getUserById(userId).catch(error => {
              console.error(`获取用户ID ${userId} 详情失败:`, error);
              return { data: { id: userId, username: '未知用户', avatar: '', bio: '' } };
            })
          );
          const userResponses = await Promise.all(userPromises);
          
          // 处理用户数据
          this.followingList = userResponses
            .filter(response => response && response.data) // 过滤掉失败的请求
            .map(response => ({
              id: response.data.id || '未知',
              username: response.data.username || '未知用户',
              avatar: response.data.avatar || '',
              bio: response.data.bio || ''
            }));
        } else {
          this.followingList = [];
        }
      } catch (error) {
        console.error('加载关注列表失败:', error);
        this.followingList = [];
      }
    },
    
    // 加载粉丝列表
    async loadFollowersList() {
      try {
        const response = await followAPI.getFollowersList(this.id);
        console.log('粉丝列表数据:', response.data);
        
        if (Array.isArray(response.data) && response.data.length > 0) {
          // 从Follow实体中提取粉丝用户ID
          const followerIds = response.data.map(follow => follow.userId);
          console.log('粉丝用户ID列表:', followerIds);
          
          // 批量获取用户详情
          const userPromises = followerIds.map(userId => 
            userAPI.getUserById(userId).catch(error => {
              console.error(`获取用户ID ${userId} 详情失败:`, error);
              return { data: { id: userId, username: '未知用户', avatar: '', bio: '' } };
            })
          );
          const userResponses = await Promise.all(userPromises);
          
          // 处理用户数据
          this.followersList = userResponses
            .filter(response => response && response.data) // 过滤掉失败的请求
            .map(response => ({
              id: response.data.id || '未知',
              username: response.data.username || '未知用户',
              avatar: response.data.avatar || '',
              bio: response.data.bio || ''
            }));
        } else {
          this.followersList = [];
        }
      } catch (error) {
        console.error('加载粉丝列表失败:', error);
        this.followersList = [];
      }
    },
    
    // 打开关注列表模态框
    openFollowingModal() {
      this.currentModalTitle = '关注';
      this.loadFollowingList();
      this.showFollowingModal = true;
    },
    
    // 打开粉丝列表模态框
    openFollowersModal() {
      this.currentModalTitle = '粉丝';
      this.loadFollowersList();
      this.showFollowersModal = true;
    },
    
    formatPlayedAt(playedAt) {
      if (!playedAt) return '时间未知'
      
      const now = new Date()
      const playedTime = new Date(playedAt)
      const diffMs = now - playedTime
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMins / 60)
      const diffDays = Math.floor(diffHours / 24)
      
      if (diffMins < 1) return '刚刚'
      if (diffMins < 60) return `${diffMins}分钟前`
      if (diffHours < 24) return `${diffHours}小时前`
      if (diffDays < 30) return `${diffDays}天前`
      
      return playedTime.toLocaleDateString()
    },
    
    // 添加编辑资料方法
    editProfile() {
      // 显示编辑资料模态框
      this.showEditModal = true
    },
    
    // 当个人资料更新后调用
    onProfileUpdated(updatedUser) {
      // 更新用户信息
      this.user = { ...this.user, ...updatedUser }
      alert('个人资料更新成功!')
    },
    
    getAvatarUrl(avatarPath) {
      if (!avatarPath) return '/avatars/test.jpg'
      // 如果是相对路径，添加基础URL
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${avatarPath}`
      }
      return avatarPath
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
      if (target.src.endsWith('/avatars/test.jpg') || target.src.endsWith('/covers/test.jpg')) {
        // 已经是默认图片，避免无限循环
        return;
      }
      target.src = target.alt === 'avatar' ? '/avatars/test.jpg' : '/covers/test.jpg';
    },
    
    goToPlaylist(id) {
      this.$router.push({ name: 'playlist', params: { id } })
    },
    
    goToProfile(userId) {
      this.$router.push({ name: 'profile', params: { id: userId } })
    },
    
    // 开始与当前用户聊天
    startChat() {
      // 跳转到聊天页面，并传递当前用户ID作为查询参数
      this.$router.push({ 
        name: 'chat', 
        query: { 
          userId: this.user.id 
        } 
      })
    },
    
    playSong(songId) {
      // 这里应该触发播放器播放指定歌曲
      console.log('播放歌曲:', songId)
      this.$router.push({ name: 'song-detail', params: { id: songId } })
    },
    
    async loadUploadedSongs() {
      try {
        const response = await songAPI.getSongsByUploader(this.id)
        this.uploadedSongs = response.data || []
        console.log('加载上传的歌曲:', this.uploadedSongs)
      } catch (error) {
        console.error('加载上传的歌曲失败:', error)
        this.uploadedSongs = []
      }
    },
    
    formatUploadTime(createTime) {
      if (!createTime) return '时间未知'
      
      const now = new Date()
      const uploadTime = new Date(createTime)
      const diffMs = now - uploadTime
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMins / 60)
      const diffDays = Math.floor(diffHours / 24)
      
      if (diffMins < 1) return '刚刚上传'
      if (diffMins < 60) return `${diffMins}分钟前`
      if (diffHours < 24) return `${diffHours}小时前`
      if (diffDays < 30) return `${diffDays}天前`
      
      return uploadTime.toLocaleDateString() + '上传'
    },
  }
}
</script>

<style scoped>
.profile-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.profile-header {
  display: flex;
  gap: 30px;
  margin-bottom: 40px;
  padding-bottom: 30px;
  border-bottom: 1px solid #eee;
}

.avatar-container {
  position: relative;
  cursor: pointer;
}

.avatar-container:hover .avatar-overlay {
  display: flex;
}

.avatar {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 50%;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  border-radius: 50%;
  display: none;
  justify-content: center;
  align-items: center;
  color: white;
  font-size: 1.1rem;
  text-align: center;
}

.user-info h1 {
  margin: 0 0 10px 0;
  font-size: 2rem;
}

.bio {
  color: #666;
  margin-bottom: 20px;
}

.stats {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  color: #666;
}

.stat-item {
  cursor: pointer;
  transition: color 0.3s;
}

.stat-item:hover {
  color: #1db954;
  text-decoration: underline;
}

.actions {
  display: flex;
  gap: 10px;
}

.actions button {
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
}

.edit-button,
.follow-button.following,
.message-button {
  background-color: #1db954;
  color: white;
}

.follow-button {
  background-color: #f0f0f0;
  color: #333;
}

.tabs {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
  border-bottom: 1px solid #eee;
}

.tabs button {
  padding: 10px 0;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.1rem;
  color: #666;
}

.tabs button.active {
  color: #333;
  border-bottom: 2px solid #1db954;
  font-weight: bold;
}

.playlist-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.playlist-header h2 {
  margin: 0;
}

.create-playlist-button {
  background-color: #1db954;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
}

.playlists-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 20px;
}

.playlist-card {
  cursor: pointer;
  border-radius: 8px;
  overflow: hidden;
  /* 预先定义 transform 和 box-shadow 避免页面抖动 */
  transform: translateY(0);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.playlist-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.create-playlist-card {
  /* 确保新建歌单卡片在空状态时也具有相同的尺寸 */
  min-width: 180px;
}

.playlist-card img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

.playlist-info {
  padding: 10px;
}

.playlist-info h3 {
  margin: 0 0 5px 0;
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-info p {
  margin: 0;
  color: #999;
  font-size: 0.9rem;
}

.playlist-info .creator {
  margin-top: 3px;
  color: #666;
  font-size: 0.8rem;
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
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s;
  gap: 15px;
}

.song-item:hover {
  background-color: #f5f5f5;
}

.index {
  width: 20px;
  color: #999;
  font-size: 0.9rem;
}

.song-item img {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 3px;
}

.song-info h4 {
  margin: 0 0 3px 0;
  font-size: 1rem;
}

.song-info p {
  margin: 0;
  color: #999;
  font-size: 0.9rem;
}

.play-time,
.favorite-time {
  margin-left: auto;
  color: #999;
  font-size: 0.9rem;
}

.upload-time {
  margin-left: auto;
  color: #999;
  font-size: 0.9rem;
}

.empty-state {
  grid-column: 1 / -1; /* 跨越整个网格宽度 */
  text-align: center;
  padding: 40px 0;
  color: #999;
}

/* 新建歌单按钮样式 */
.create-playlist-placeholder {
  width: 100%;
  aspect-ratio: 1;
  background-color: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.create-icon {
  font-size: 3rem;
  color: #ccc;
  transition: color 0.3s ease;
}

.playlist-card:hover .create-icon {
  color: #1db954;
}

/* 模态框样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-content h2 {
  margin-top: 0;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.form-group.checkbox-group {
  display: flex;
  align-items: center;
}

.form-group.checkbox-group label {
  display: flex;
  align-items: center;
  margin-bottom: 0;
  cursor: pointer;
}

.form-group.checkbox-group input {
  width: auto;
  margin-right: 8px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 30px;
}

.cancel-button,
.submit-button {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
}

.cancel-button {
  background-color: #f0f0f0;
  color: #333;
}

.submit-button {
  background-color: #1db954;
  color: white;
}

/* 关注和粉丝模态框样式 */
.followers-modal .user-list {
  max-height: 500px;
  overflow-y: auto;
  margin: 20px 0;
}

.followers-modal .user-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background-color 0.3s;
}

.followers-modal .user-item:hover {
  background-color: #f5f5f5;
}

.followers-modal .user-item:last-child {
  border-bottom: none;
}

.followers-modal .user-item img {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  object-fit: cover;
}

.followers-modal .user-item-info {
  flex: 1;
}

.followers-modal .user-item-info h3 {
  margin: 0 0 5px 0;
  font-size: 1.1rem;
}

.followers-modal .user-bio {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.followers-modal .empty-state {
  text-align: center;
  padding: 40px 0;
  color: #999;
}

@media (max-width: 768px) {
  .profile-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .stats {
    justify-content: center;
  }
  
  .actions {
    justify-content: center;
  }
  
  .playlists-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  }
  
  .create-playlist-card {
    /* 在移动端保持一致的最小宽度 */
    min-width: 140px;
  }
  
  .playlist-header {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }
  
  .followers-modal .user-item {
    padding: 12px;
  }
  
  .followers-modal .user-item img {
    width: 50px;
    height: 50px;
  }
}
</style>
<template>
  <div class="song-detail-container">
    <div class="song-header">
      <img :src="getCoverUrl(song.cover)" :alt="song.title" />
      <div class="song-info">
        <h1>{{ song.title }}</h1>
        <p class="artist">{{ song.artist }}</p>
        <p class="album">{{ song.album }}</p>
        <div class="stats">
          <span>播放: {{ song.playCount }}</span>
          <span>喜欢: {{ song.likeCount }}</span>
        </div>
        <div class="actions">
          <button class="play-button" @click="playSong">播放</button>
          <button class="like-button" @click="toggleLike" :class="{ liked: isLiked }">
            {{ isLiked ? '已收藏' : '收藏' }}
          </button>
          <button class="add-to-playlist-button" @click="openAddToPlaylistModal">添加到歌单</button>
        </div>
      </div>
      <!-- 上传者信息 -->
      <div class="uploader-info" v-if="uploader.username">
        <div class="uploader-avatar" @click="openUploaderInfoModal">
          <img :src="getAvatarUrl(uploader.avatar)" :alt="uploader.username" />
        </div>
        <div class="uploader-details">
          <h3>上传者</h3>
          <p class="uploader-name">{{ uploader.username }}</p>
          <p class="follower-count">{{ uploader.followerCount }} 粉丝</p>
          <button 
            class="follow-button" 
            :class="{ following: uploader.isFollowing }"
            @click="toggleFollow"
          >
            {{ uploader.isFollowing ? '已关注' : '关注' }}
          </button>
        </div>
      </div>
    </div>

    <div class="song-content">
      <div class="lyrics-section">
        <LyricsDisplay 
          :lyrics="song.lyric"
          :current-time="currentPlayTime"
          :is-playing="isCurrentSongPlaying"
          :song-title="song.title"
          @fullscreen-change="onLyricsFullscreenChange"
          @play-toggle="togglePlay"
        />
      </div>

      <div class="comments-section">
        <h2>评论 ({{ comments.length }})</h2>
        <div class="comment-form">
          <textarea 
            v-model="newComment" 
            placeholder="添加评论..." 
            rows="3"
          ></textarea>
          <button @click="submitComment">发表评论</button>
        </div>
        <div class="comments-list">
          <div 
            class="comment-item" 
            v-for="comment in comments" 
            :key="comment.id"
          >
            <div class="comment-author">
              <strong>{{ comment.username || '匿名用户' }}</strong>
              <span class="comment-date">{{ formatDate(comment.createTime) }}</span>
            </div>
            <p class="comment-content">{{ comment.content }}</p>
            <div class="comment-actions">
              <button @click="likeComment(comment.id)">
                👍 {{ comment.likeCount || 0 }}
              </button>
              <button class="reply-button" @click="toggleReplyForm(comment.id)">
                💬 回复
              </button>
            </div>
            
            <!-- 回复表单 -->
            <div class="reply-form" v-if="showReplyForm === comment.id">
              <textarea 
                v-model="replyContent" 
                placeholder="写下你的回复..." 
                rows="2"
              ></textarea>
              <div class="reply-form-actions">
                <button @click="submitReply(comment.id)">发表回复</button>
                <button @click="toggleReplyForm(comment.id)" class="cancel-button">取消</button>
              </div>
            </div>
            
            <!-- 回复列表 -->
            <div class="replies-list" v-if="replies[comment.id] && replies[comment.id].length > 0">
              <div 
                class="reply-item" 
                v-for="reply in replies[comment.id]" 
                :key="reply.id"
              >
                <div class="reply-author">
                  <strong>{{ reply.username || '匿名用户' }}</strong>
                  <span class="reply-date">{{ formatDate(reply.createTime) }}</span>
                </div>
                <p class="reply-content">{{ reply.content }}</p>
                <div class="reply-actions">
                  <button @click="likeComment(reply.id)">
                    👍 {{ reply.likeCount || 0 }}
                  </button>
                  <button class="reply-button" @click="toggleReplyForm(comment.id)">
                    💬 回复
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 添加到歌单模态框 -->
    <AddToPlaylistModal 
      v-if="showAddToPlaylistModal" 
      :song="song" 
      :user-id="currentUserId"
      @close="closeAddToPlaylistModal"
      @added="onSongAddedToPlaylist"
    />
    
    <!-- 上传者信息模态框 -->
    <UploaderInfoModal 
      v-if="showUploaderInfoModal"
      :uploader-id="song.uploadUser"
      @close="closeUploaderInfoModal"
    />
  </div>
</template>

<script>
import LyricsDisplay from '@/components/LyricsDisplay.vue'
import AddToPlaylistModal from '@/components/AddToPlaylistModal.vue'
import UploaderInfoModal from '@/components/UploaderInfoModal.vue'
import { songAPI, userAPI, followAPI, favoriteAPI } from '@/services/api'
import { commentAPI } from '@/services/api'
import store, { EventBus } from '@/store'

export default {
  name: 'SongDetailView',
  components: {
    LyricsDisplay,
    AddToPlaylistModal,
    UploaderInfoModal
  },
  props: {
    id: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      song: {
        id: 1,
        title: '示例歌曲',
        artist: '艺术家',
        album: '专辑名称',
        cover: '',
        playCount: 1234,
        likeCount: 56,
        lyric: '[00:00.00]示例歌词第一行\n[00:05.00]示例歌词第二行\n[00:10.00]示例歌词第三行'
      },
      uploader: {
        username: '',
        avatar: '',
        followerCount: 0,
        isFollowing: false
      },
      isLiked: false,
      newComment: '',
      comments: [],
      showAddToPlaylistModal: false,
      showUploaderInfoModal: false,
      currentUserId: null,
      currentSongId: null, // 添加一个内部数据属性来存储当前歌曲ID
      // 回复相关数据
      replyToComment: null,
      showReplyForm: null, // 存储当前显示回复表单的评论ID
      replyContent: '',
      replies: {} // 存储所有评论的回复，格式：{ commentId: [replies] }
    }
  },
  computed: {
    currentPlayTime() {
      return store.getState().player.currentTime
    },
    isPlaying() {
      return store.getState().player.isPlaying
    },
    currentSong() {
      return store.getState().player.currentSong
    },
    isCurrentSongPlaying() {
      // 只有当当前歌曲是正在播放的歌曲且处于播放状态时，才启用歌词滚动
      // 修复：只有当当前页面显示的歌曲就是正在播放的歌曲时，才启用歌词滚动
      return this.currentSong && this.currentSong.id == this.song.id && this.isPlaying
    }
  },
  async created() {
    // 获取当前用户ID
    this.currentUserId = store.getState().user.data?.id;
    // 设置当前歌曲ID
    this.currentSongId = this.id;
    await this.loadSongDetail(this.id);
  },
  // 添加路由监听，当路由参数变化时重新加载数据
  watch: {
    '$route'(to, from) {
      // 当路由参数id发生变化时，重新加载歌曲详情
      if (to.params.id !== from.params.id) {
        this.loadSongDetail(to.params.id);
      }
    }
  },
  methods: {
    async loadSongDetail(songId) {
      // 更新当前歌曲ID（使用内部数据属性而不是props）
      this.currentSongId = songId;
      
      // 重新获取用户信息
      this.currentUserId = store.getState().user.data?.id;
      
      // 重新加载数据
      await this.fetchSongDetails();
      await this.fetchComments();
      await this.fetchUploaderInfo();
      
      // 重新检查收藏状态
      if (this.currentUserId) {
        await this.checkIfLiked();
      }
    },
    
    async fetchSongDetails() {
      try {
        const response = await songAPI.getSongById(this.currentSongId)
        this.song = response.data
        
        // 确保歌曲对象有默认值
        if (!this.song.cover) this.song.cover = '/covers/test.jpg'
        if (!this.song.playCount) this.song.playCount = 0
        if (!this.song.likeCount) this.song.likeCount = 0
      } catch (error) {
        console.error('加载歌曲详情失败:', error)
        
        // 设置默认歌曲数据以防API失败
        this.song = {
          id: this.currentSongId,
          title: '未知歌曲',
          artist: '未知艺术家',
          album: '未知专辑',
          cover: '/covers/test.jpg',
          playCount: 0,
          likeCount: 0,
          lyric: '[00:00.00]暂无歌词'
        }
      }
    },
    playSong() {
      // 通过事件总线触发播放器播放歌曲
      EventBus.$emit('play-song', this.song)
      
      // 播放计数现在由 Player.vue 组件统一处理
    },
    async toggleLike() {
      // 确保用户已登录
      this.currentUserId = store.getState().user.data?.id; // 重新获取用户ID
      if (!this.currentUserId) {
        alert('请先登录再进行操作');
        return;
      }
      
      try {
        if (this.isLiked) {
          // 取消收藏
          await favoriteAPI.removeFavoriteSong(this.currentUserId, this.song.id);
          this.isLiked = false;
          console.log('取消收藏歌曲成功');
        } else {
          // 添加收藏
          await favoriteAPI.addFavoriteSong(this.currentUserId, this.song.id);
          this.isLiked = true;
          console.log('收藏歌曲成功');
        }
      } catch (error) {
        console.error('收藏/取消收藏歌曲失败:', error);
        alert('操作失败，请重试');
      }
    },
    async fetchUploaderInfo() {
      try {
        // 获取上传者信息
        if (this.song.uploadUser) {
          const userResponse = await userAPI.getUserById(this.song.uploadUser)
          this.uploader.username = userResponse.data.username
          this.uploader.avatar = userResponse.data.avatar
          
          // 获取粉丝数量
          const followerCountResponse = await followAPI.getFollowerCount(this.song.uploadUser)
          this.uploader.followerCount = followerCountResponse.data
          
          // 检查当前用户是否已关注该上传者
          const currentUserId = store.getState().user.data?.id;
          if (currentUserId) {
            const isFollowingResponse = await followAPI.isFollowing(currentUserId, this.song.uploadUser);
            this.uploader.isFollowing = isFollowingResponse.data;
          } else {
            // 用户未登录时，默认关注状态为false
            this.uploader.isFollowing = false;
          }
        }
      } catch (error) {
        console.error('加载上传者信息失败:', error)
      }
    },
    async toggleFollow() {
      // 从store中获取当前用户ID
      this.currentUserId = store.getState().user.data?.id; // 重新获取用户ID
      
      // 检查用户是否已登录
      if (!this.currentUserId) {
        alert('请先登录再进行操作');
        return;
      }
      
      try {
        const uploadUserId = this.song.uploadUser
        
        if (this.uploader.isFollowing) {
          // 取消关注
          await followAPI.unfollowUser(this.currentUserId, uploadUserId)
          this.uploader.isFollowing = false
          this.uploader.followerCount--
        } else {
          // 关注
          await followAPI.followUser(this.currentUserId, uploadUserId)
          this.uploader.isFollowing = true
          this.uploader.followerCount++
        }
      } catch (error) {
        console.error('关注/取消关注失败:', error)
        alert('操作失败，请重试')
      }
    },
    async fetchComments() {
      try {
        const response = await commentAPI.getCommentsBySongId(this.currentSongId, { page: 0, size: 100 })
        const allComments = response.data.content || response.data
        
        // 确保所有评论都有必要的字段
        const processedComments = allComments.map(comment => ({
          ...comment,
          username: comment.username || '匿名用户',
          likeCount: comment.likeCount || 0
        }))
        
        // 将评论分为顶级评论和回复评论
        const topLevelComments = processedComments.filter(comment => comment.parentId === 0)
        const replies = processedComments.filter(comment => comment.parentId !== 0)
        
        // 组织回复到对应的顶级评论下
        this.replies = {}
        replies.forEach(reply => {
          if (!this.replies[reply.parentId]) {
            this.replies[reply.parentId] = []
          }
          this.replies[reply.parentId].push(reply)
        })
        
        this.comments = topLevelComments
      } catch (error) {
        console.error('加载评论失败:', error)
      }
    },
    async submitComment() {
      if (this.newComment.trim()) {
        // 从store中获取当前用户ID
        this.currentUserId = store.getState().user.data?.id; // 重新获取用户ID
        if (!this.currentUserId) {
          alert('请先登录再发表评论');
          return;
        }
        
        try {
          const commentData = {
            userId: this.currentUserId,
            songId: parseInt(this.currentSongId),
            parentId: 0, // 顶级评论
            content: this.newComment
          }
          
          const response = await commentAPI.createComment(commentData)
          // 重新加载评论
          await this.fetchComments()
          this.newComment = ''
          console.log('评论发表成功:', response.data)
        } catch (error) {
          console.error('发表评论失败:', error)
          alert('发表评论失败，请重试')
        }
      }
    },
    async submitReply(commentId) {
      if (this.replyContent.trim()) {
        // 从store中获取当前用户ID
        this.currentUserId = store.getState().user.data?.id; // 重新获取用户ID
        if (!this.currentUserId) {
          alert('请先登录再发表回复');
          return;
        }
        
        try {
          const commentData = {
            userId: this.currentUserId,
            songId: parseInt(this.currentSongId),
            parentId: commentId,
            content: this.replyContent
          }
          
          const response = await commentAPI.createComment(commentData)
          // 重新加载评论
          await this.fetchComments()
          this.replyContent = ''
          this.showReplyForm = null // 隐藏回复表单
          console.log('回复发表成功:', response.data)
        } catch (error) {
          console.error('发表回复失败:', error)
          alert('发表回复失败，请重试')
        }
      }
    },
    toggleReplyForm(commentId) {
      if (this.showReplyForm === commentId) {
        this.showReplyForm = null
        this.replyContent = ''
      } else {
        this.showReplyForm = commentId
      }
    },
    async deleteComment(commentId) {
      try {
        await commentAPI.deleteComment(commentId)
        // 重新加载评论
        await this.fetchComments()
        console.log('评论删除成功')
      } catch (error) {
        console.error('删除评论失败:', error)
        alert('删除评论失败，请重试')
      }
    },
    async likeComment(commentId) {
      try {
        await commentAPI.likeComment(commentId)
        // 重新加载评论以获取更新后的点赞数
        await this.fetchComments()
        console.log('评论点赞成功')
      } catch (error) {
        console.error('评论点赞失败:', error)
        alert('点赞失败，请重试')
      }
    },
    formatDate(dateString) {
      if (!dateString) return '未知时间'
      const date = new Date(dateString)
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
    },
    openAddToPlaylistModal() {
      // 显示添加到歌单模态框
      this.showAddToPlaylistModal = true
    },
    closeAddToPlaylistModal() {
      this.showAddToPlaylistModal = false
    },
    openUploaderInfoModal() {
      this.showUploaderInfoModal = true;
    },
    closeUploaderInfoModal() {
      this.showUploaderInfoModal = false
    },
    getCoverUrl(coverPath) {
      if (!coverPath) return '/covers/test.jpg'
      // 如果是相对路径，添加基础URL
      if (coverPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${encodeURI(coverPath)}`
      }
      return coverPath
    },
    // 添加获取头像URL的方法
    getAvatarUrl(avatarPath) {
      if (!avatarPath) return '/avatars/default.png'
      // 如果是相对路径，添加基础URL
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${encodeURI(avatarPath)}`
      }
      return avatarPath
    },
    handleImageError(event) {
      event.target.src = '/covers/test.jpg'
    },
    // 添加检查是否已收藏的方法
    async checkIfLiked() {
      try {
        if (this.currentUserId) {
          const response = await favoriteAPI.isSongFavorited(this.currentUserId, this.song.id);
          this.isLiked = response.data;
        }
      } catch (error) {
        console.error('检查收藏状态失败:', error);
      }
    },
    onSongAddedToPlaylist() {
      // 歌曲添加到歌单后的回调
      console.log('歌曲已添加到歌单');
    },
    onLyricsFullscreenChange(isFullscreen) {
      // 歌词全屏切换回调
      console.log('歌词全屏状态:', isFullscreen);
    },
    togglePlay() {
      // 切换播放状态
      EventBus.$emit('toggle-play');
    }
  }
}
</script>

<style scoped>
.song-detail-container {
  padding: 20px;
}

.song-header {
  display: flex;
  gap: 30px;
  margin-bottom: 40px;
  padding-bottom: 30px;
  border-bottom: 1px solid #eee;
}

.song-header img {
  width: 250px;
  height: 250px;
  object-fit: cover;
  border-radius: 10px;
}

.song-info {
  flex: 1;
}

.song-info h1 {
  margin: 0 0 10px 0;
  font-size: 2rem;
}

.song-info .artist {
  font-size: 1.3rem;
  color: #666;
  margin: 0 0 5px 0;
}

.song-info .album {
  font-size: 1.1rem;
  color: #999;
  margin: 0 0 15px 0;
}

.stats {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  color: #666;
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

.play-button {
  background-color: #1db954;
  color: white;
}

.like-button {
  background-color: #f0f0f0;
  color: #333;
}

.like-button.liked {
  background-color: #1db954;
  color: white;
}

.add-to-playlist-button {
  background-color: #f0f0f0;
  color: #333;
}

/* 上传者信息样式 */
.uploader-info {
  width: 200px;
  text-align: center;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.uploader-avatar img {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 15px;
  border: 3px solid #1db954;
  cursor: pointer; /* 添加指针样式 */
}

.uploader-details h3 {
  margin: 0 0 10px 0;
  color: #333;
  font-size: 1.1rem;
}

.uploader-name {
  font-weight: bold;
  margin: 0 0 5px 0;
  color: #1db954;
}

.follower-count {
  color: #666;
  margin: 0 0 15px 0;
  font-size: 0.9rem;
}

.follow-button {
  padding: 8px 16px;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: bold;
  transition: all 0.3s;
  width: 100%;
}

.follow-button:not(.following) {
  background-color: #1db954;
  color: white;
}

.follow-button.following {
  background-color: #f0f0f0;
  color: #333;
}

.follow-button:hover:not(.following) {
  background-color: #1ed760;
}

.follow-button:hover.following {
  background-color: #e0e0e0;
}

.song-content {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 40px;
}

.lyrics-section h2,
.comments-section h2 {
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.comment-form textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  resize: vertical;
  margin-bottom: 10px;
  box-sizing: border-box;
}

.comment-form button {
  padding: 8px 15px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.comments-list {
  margin-top: 20px;
}

.comment-item {
  padding: 15px 0;
  border-bottom: 1px solid #eee;
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-author {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.comment-author strong {
  color: #333;
}

.comment-date {
  color: #999;
  font-size: 0.9rem;
}

.comment-content {
  margin-bottom: 10px;
  line-height: 1.5;
}

.comment-actions button {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 0.9rem;
}

.comment-actions button {
  margin-right: 15px;
}

.comment-actions button:hover {
  color: #1db954;
}

.reply-button {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 0.9rem;
}

.reply-button:hover {
  color: #1db954;
}

.reply-form {
  margin-top: 15px;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 5px;
}

.reply-form textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  resize: vertical;
  margin-bottom: 10px;
  box-sizing: border-box;
}

.reply-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.reply-form-actions button {
  padding: 8px 15px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.9rem;
}

.reply-form-actions button:first-child {
  background-color: #1db954;
  color: white;
}

.cancel-button {
  background-color: #f0f0f0;
  color: #333;
}

.replies-list {
  margin-top: 15px;
  margin-left: 40px;
  border-left: 2px solid #eee;
  padding-left: 20px;
}

.reply-item {
  padding: 15px 0;
  border-bottom: 1px solid #eee;
}

.reply-item:last-child {
  border-bottom: none;
}

.reply-author {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.reply-author strong {
  color: #333;
  font-size: 0.9rem;
}

.reply-date {
  color: #999;
  font-size: 0.8rem;
}

.reply-content {
  margin-bottom: 8px;
  line-height: 1.5;
  font-size: 0.9rem;
}

.reply-actions {
  display: flex;
  gap: 15px;
}

.reply-actions button {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 0.8rem;
}

.reply-actions button:hover {
  color: #1db954;
}

@media (max-width: 768px) {
  .song-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .song-content {
    grid-template-columns: 1fr;
  }
  
  .actions {
    justify-content: center;
  }
  
  .uploader-info {
    width: 100%;
    max-width: 300px;
  }
}
</style>

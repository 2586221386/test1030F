<template>
  <div class="admin-container">
    <h1>管理员面板</h1>
    
    <!-- 导航标签 -->
    <div class="admin-tabs">
      <button 
        :class="{ active: activeTab === 'songs' }" 
        @click="activeTab = 'songs'"
      >
        歌曲管理
      </button>
      <button 
        :class="{ active: activeTab === 'users' }" 
        @click="activeTab = 'users'"
      >
        用户管理
      </button>
      <button 
        :class="{ active: activeTab === 'playlists' }" 
        @click="activeTab = 'playlists'"
      >
        歌单管理
      </button>
      <button 
        :class="{ active: activeTab === 'comments' }" 
        @click="activeTab = 'comments'"
      >
        评论管理
      </button>
      <button 
        :class="{ active: activeTab === 'statistics' }" 
        @click="activeTab = 'statistics'"
      >
        数据统计
      </button>
    </div>

    <!-- 歌曲管理 -->
    <SongManagement v-show="activeTab === 'songs'" />

    <!-- 用户管理 -->
    <UserManagement v-show="activeTab === 'users'" />

    <!-- 歌单管理 -->
    <PlaylistManagement v-show="activeTab === 'playlists'" />

    <!-- 评论管理 -->
    <CommentManagement v-show="activeTab === 'comments'" />

    <!-- 数据统计 -->
    <AdminStatistics v-show="activeTab === 'statistics'" />
  </div>
</template>

<script>
import SongManagement from '@/components/admin/SongManagement.vue';
import UserManagement from '@/components/admin/UserManagement.vue';
import PlaylistManagement from '@/components/admin/PlaylistManagement.vue';
import CommentManagement from '@/components/admin/CommentManagement.vue';
import AdminStatistics from '@/components/admin/AdminStatistics.vue';

export default {
  name: 'AdminView',
  components: {
    SongManagement,
    UserManagement,
    PlaylistManagement,
    CommentManagement,
    AdminStatistics
  },
  data() {
    return {
      activeTab: 'songs'
    };
  }
};
</script>

<style scoped>
.admin-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.admin-tabs {
  display: flex;
  margin-bottom: 20px;
  border-bottom: 1px solid #ddd;
}

.admin-tabs button {
  padding: 10px 20px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: #666;
}

.admin-tabs button.active {
  color: #333;
  border-bottom: 2px solid #007bff;
  font-weight: bold;
}
</style>
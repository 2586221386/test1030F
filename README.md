# MelodySphere 前端项目

这是MelodySphere音乐网站的前端项目，基于Vue 3构建，实现了音乐播放、用户管理、内容浏览、社交互动和后台管理等功能。

## 项目结构

```
src/
├── assets/                 # 静态资源文件
├── components/             # 可复用组件
│   ├── admin/              # 后台管理组件
│   ├── Player.vue          # 音乐播放器组件
│   ├── LyricsDisplay.vue   # 歌词显示组件
│   ├── AudioVisualizer.vue # 音频可视化组件
│   └── ...                 # 其他组件
├── views/                  # 页面组件
│   ├── HomeView.vue        # 首页
│   ├── LoginView.vue       # 登录页
│   ├── RegisterView.vue    # 注册页
│   ├── SongListView.vue    # 歌曲列表页
│   ├── SongDetailView.vue  # 歌曲详情页
│   ├── PlaylistView.vue    # 歌单页
│   ├── PlaylistsView.vue   # 歌单列表页
│   ├── ProfileView.vue     # 个人资料页
│   ├── SearchView.vue      # 搜索页
│   ├── UploadView.vue      # 上传页
│   ├── ArtistsView.vue     # 艺术家列表页
│   ├── ArtistView.vue      # 艺术家详情页
│   ├── AlbumsView.vue      # 专辑列表页
│   ├── AlbumView.vue       # 专辑详情页
│   └── AdminView.vue       # 后台管理页
├── router/                 # 路由配置
│   └── index.js
├── services/               # API服务
│   └── api.js              # API接口封装
├── store/                  # 状态管理
│   └── index.js            # 全局状态管理
├── App.vue                 # 根组件
└── main.js                 # 入口文件
```

## 功能模块

1. **用户认证**
   - 用户注册/登录
   - JWT Token管理
   - 用户资料编辑
   - 头像上传

2. **音乐播放**
   - 在线播放控制（播放/暂停、上一首/下一首）
   - 进度控制和音量调节
   - 歌词同步显示
   - 播放列表管理
   - 音频可视化效果

3. **内容浏览**
   - 歌曲浏览和搜索
   - 歌单浏览
   - 个人资料查看
   - 艺术家浏览
   - 专辑浏览
   - 播放历史查看
   - 收藏内容管理

4. **社交互动**
   - 评论和点赞
   - 关注/粉丝功能
   - 歌曲收藏
   - 歌单收藏

5. **内容管理**
   - 音乐上传
   - 歌单创建和管理
   - 个人资料编辑

6. **后台管理**
   - 歌曲审核
   - 用户管理
   - 歌单管理
   - 评论管理
   - 数据统计和可视化

## 技术栈

- Vue 3
- Vue Router 4
- Axios
- JavaScript (ES6+)
- Chart.js (数据可视化)

## 开发环境要求

- Node.js >= 12.0.0
- npm >= 6.0.0

## 安装依赖

```bash
npm install
```

## 运行开发服务器

```bash
npm run serve
```

默认运行在 http://localhost:8084

## 构建生产版本

```bash
npm run build
```

## 与后端API对接

前端通过Axios与后端Spring Boot API进行通信：
- 后端API地址: http://localhost:8080/api
- 使用JWT Token进行身份验证
- 支持CORS跨域请求

## 核心组件

### 1. Player.vue (音乐播放器)
- 固定在页面底部的播放器组件
- 支持播放控制、进度调节、音量控制
- 播放列表管理
- 歌词同步显示

### 2. LyricsDisplay.vue (歌词显示)
- LRC格式歌词解析
- 歌词同步高亮
- 全屏显示模式

### 3. AudioVisualizer.vue (音频可视化)
- 实时音频频谱可视化
- 动态视觉效果

### 4. 管理员组件 (admin/)
- SongManagement.vue (歌曲管理)
- UserManagement.vue (用户管理)
- PlaylistManagement.vue (歌单管理)
- CommentManagement.vue (评论管理)
- AdminStatistics.vue (数据统计)
- UserDetailsModal.vue (用户详情)

## 状态管理

使用自定义状态管理方案（store/index.js）管理全局状态：
- 用户认证状态
- 播放器状态
- UI状态

## 路由配置

通过Vue Router管理页面路由，支持：
- 首页推荐
- 歌曲浏览和详情
- 歌单浏览和详情
- 用户个人资料
- 搜索功能
- 上传功能
- 登录/注册
- 艺术家浏览
- 专辑浏览
- 后台管理

## 响应式设计

支持多种设备屏幕：
- 桌面端
- 平板端
- 移动端

## 注意事项

1. 需要后端Spring Boot服务运行在 http://localhost:8080
2. 音频文件和图片资源需要后端提供访问接口
3. 用户认证通过JWT Token实现
4. 播放器组件通过全局事件总线与其他组件通信
5. 前端开发服务器默认运行在 http://localhost:8084
6. 管理员功能仅对状态为0的用户开放
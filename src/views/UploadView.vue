<template>
  <div class="upload-container">
    <div class="upload-form">
      <h1>上传音乐</h1>
      <form @submit.prevent="submitUpload">
        <div class="form-group">
          <label for="title">歌曲标题 *</label>
          <input 
            type="text" 
            id="title" 
            v-model="uploadForm.title" 
            required
            :disabled="uploading"
          />
        </div>

        <div class="form-group">
          <label for="artist">艺术家 *</label>
          <input 
            type="text" 
            id="artist" 
            v-model="uploadForm.artist" 
            required
            :disabled="uploading"
          />
        </div>

        <div class="form-group">
          <label for="album">专辑</label>
          <input 
            type="text" 
            id="album" 
            v-model="uploadForm.album"
            :disabled="uploading"
          />
        </div>

        <div class="form-group">
          <label for="audio">音频文件 *</label>
          <input 
            type="file" 
            id="audio" 
            @change="handleAudioUpload"
            accept="audio/*"
            required
            :disabled="uploading"
          />
          <div class="file-info" v-if="audioFile">
            <p>{{ audioFile.name }} ({{ formatFileSize(audioFile.size) }})</p>
          </div>
        </div>

        <div class="form-group">
          <label for="cover">封面图片</label>
          <input 
            type="file" 
            id="cover" 
            @change="handleCoverUpload"
            accept="image/*"
            :disabled="uploading"
          />
          <div class="file-info" v-if="coverFile">
            <p>{{ coverFile.name }} ({{ formatFileSize(coverFile.size) }})</p>
          </div>
        </div>

        <div class="form-group">
          <label for="lyrics">歌词 (LRC格式)</label>
          <textarea 
            id="lyrics" 
            v-model="uploadForm.lyrics" 
            rows="6"
            placeholder="[00:00.00]第一行歌词&#10;[00:05.00]第二行歌词"
            :disabled="uploading"
          ></textarea>
        </div>

        <div class="form-group">
          <label for="tags">标签</label>
          <input 
            type="text" 
            id="tags" 
            v-model="uploadForm.tags"
            placeholder="用逗号分隔多个标签"
            :disabled="uploading"
          />
        </div>

        <div class="form-actions">
          <button type="button" @click="resetForm" class="reset-button" :disabled="uploading">
            重置
          </button>
          <button type="submit" class="submit-button" :disabled="uploading">
            {{ uploading ? '上传中...' : '上传' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import { songAPI } from '@/services/api'

export default {
  name: 'UploadView',
  data() {
    return {
      uploadForm: {
        title: '',
        artist: '',
        album: '',
        lyrics: '',
        tags: ''
      },
      audioFile: null,
      coverFile: null,
      uploading: false // 添加上传状态
    }
  },
  methods: {
    handleAudioUpload(event) {
      const file = event.target.files[0]
      if (file) {
        this.audioFile = file
      }
    },
    handleCoverUpload(event) {
      const file = event.target.files[0]
      if (file) {
        this.coverFile = file
      }
    },
    formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes'
      const k = 1024
      const sizes = ['Bytes', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    },
    async submitUpload() {
      // 验证必填字段
      if (!this.uploadForm.title || !this.uploadForm.artist || !this.audioFile) {
        alert('请填写所有必填字段并选择音频文件')
        return
      }

      this.uploading = true

      try {
        // 创建FormData对象
        const formData = new FormData()
        formData.append('title', this.uploadForm.title)
        formData.append('artist', this.uploadForm.artist)
        formData.append('album', this.uploadForm.album || '')
        formData.append('lyrics', this.uploadForm.lyrics || '')
        formData.append('audio', this.audioFile)
        if (this.coverFile) {
          formData.append('cover', this.coverFile)
        }

        // 发送上传请求
        const response = await songAPI.uploadSong(formData)

        if (response.status === 200) {
          alert('上传成功！歌曲正在审核中。')
          this.resetForm()
        } else {
          alert('上传失败，请重试')
        }
      } catch (error) {
        console.error('上传失败:', error)
        alert('上传失败：' + (error.response?.data || error.message))
      } finally {
        this.uploading = false
      }
    },
    resetForm() {
      this.uploadForm = {
        title: '',
        artist: '',
        album: '',
        lyrics: '',
        tags: ''
      }
      this.audioFile = null
      this.coverFile = null
      const audioInput = document.getElementById('audio')
      const coverInput = document.getElementById('cover')
      if (audioInput) audioInput.value = ''
      if (coverInput) coverInput.value = ''
    }
  }
}
</script>

<style scoped>
.upload-container {
  padding: 20px;
  display: flex;
  justify-content: center;
}

.upload-form {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 600px;
}

.upload-form h1 {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #555;
}

.form-group input[type="text"],
.form-group textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 1rem;
  box-sizing: border-box;
}

.form-group input[type="text"]:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #1db954;
}

.form-group input[type="file"] {
  width: 100%;
  padding: 10px 0;
}

.file-info {
  margin-top: 10px;
  padding: 10px;
  background-color: #f5f5f5;
  border-radius: 5px;
}

.file-info p {
  margin: 0;
  font-size: 0.9rem;
  color: #666;
}

.form-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 30px;
}

.form-actions button {
  padding: 12px 30px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
}

.reset-button {
  background-color: #f0f0f0;
  color: #333;
}

.submit-button {
  background-color: #1db954;
  color: white;
}

@media (max-width: 768px) {
  .upload-form {
    padding: 20px;
  }
  
  .form-actions {
    flex-direction: column;
    gap: 10px;
  }
  
  .form-actions button {
    width: 100%;
  }
}
</style>
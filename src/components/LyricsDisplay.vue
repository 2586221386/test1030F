<template>
  <div class="lyrics-container" :class="{ 'full-screen': isFullScreen }">
    <div class="lyrics-header" v-if="isFullScreen">
      <h2>{{ songTitle }}</h2>
      <button class="close-button" @click="closeFullScreen">✕</button>
    </div>
    <div class="lyrics-content" ref="lyricsContent">
      <div class="lyrics-placeholder"></div>
      <div 
        v-for="(line, index) in lyricsLines" 
        :key="index"
        class="lyrics-line"
        :class="{ active: index === currentLineIndex }"
        :ref="el => { if (el) lyricsLineRefs[index] = el }"
      >
        {{ line.text }}
      </div>
      <div class="lyrics-placeholder"></div>
    </div>
    <div class="lyrics-controls" v-if="isFullScreen">
      <button @click="togglePlay">{{ isPlaying ? '⏸' : '▶' }}</button>
      <button @click="toggleFullScreen">❐</button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LyricsDisplay',
  props: {
    lyrics: {
      type: String,
      default: ''
    },
    currentTime: {
      type: Number,
      default: 0
    },
    isPlaying: {
      type: Boolean,
      default: false
    },
    songTitle: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      isFullScreen: false,
      lyricsLines: [],
      currentLineIndex: -1,
      lyricsLineRefs: [],
      lastScrollTime: 0
    }
  },
  watch: {
    lyrics: {
      handler(newLyrics) {
        this.parseLyrics(newLyrics)
      },
      immediate: true
    },
    currentTime: {
      handler(newTime) {
        // 只有在播放状态下才更新当前行
        if (this.isPlaying) {
          this.updateCurrentLine(newTime)
        }
      },
      immediate: true
    },
    isPlaying: {
      handler(newPlaying) {
        // 如果开始播放，更新当前行
        if (newPlaying) {
          this.updateCurrentLine(this.currentTime)
        }
      }
    },
    // 监听歌曲标题变化，确保在切换歌曲时重置状态
    songTitle: {
      handler(newTitle, oldTitle) {
        if (newTitle !== oldTitle) {
          // 重置当前行索引
          this.currentLineIndex = -1
          // 确保歌词重新解析
          this.parseLyrics(this.lyrics)
        }
      }
    }
  },
  methods: {
    parseLyrics(lyricsText) {
      if (!lyricsText) {
        this.lyricsLines = []
        return
      }

      const lines = lyricsText.split('\n')
      const parsedLines = []

      for (const line of lines) {
        // 匹配LRC时间标签格式 [mm:ss.xx] 或 [mm:ss]
        const timeMatch = line.match(/\[(\d{2}):(\d{2})\.?(\d{2})?\]/)
        if (timeMatch) {
          const minutes = parseInt(timeMatch[1])
          const seconds = parseInt(timeMatch[2])
          const milliseconds = timeMatch[3] ? parseInt(timeMatch[3]) * 10 : 0
          const timeInSeconds = minutes * 60 + seconds + milliseconds / 1000
          
          const text = line.replace(/\[\d{2}:\d{2}\.?\d*\]/g, '').trim()
          
          if (text) {
            parsedLines.push({
              time: timeInSeconds,
              text: text
            })
          }
        }
      }

      // 按时间排序
      parsedLines.sort((a, b) => a.time - b.time)
      this.lyricsLines = parsedLines
    },
    updateCurrentLine(currentTime) {
      if (this.lyricsLines.length === 0) return

      let newIndex = -1
      // 找到当前时间对应的歌词行
      for (let i = 0; i < this.lyricsLines.length; i++) {
        // 如果是最后一行或者下一行的时间大于当前时间
        if (i === this.lyricsLines.length - 1 || this.lyricsLines[i + 1].time > currentTime) {
          newIndex = i
          break
        }
      }

      if (newIndex !== this.currentLineIndex) {
        this.currentLineIndex = newIndex
        
        // 滚动到当前歌词行
        this.$nextTick(() => {
          this.scrollToCurrentLine()
        })
      }
    },
    scrollToCurrentLine() {
      // 只有在播放状态下才滚动
      if (this.isPlaying && this.currentLineIndex >= 0 && this.lyricsLineRefs[this.currentLineIndex]) {
        const container = this.$refs.lyricsContent
        const activeLine = this.lyricsLineRefs[this.currentLineIndex]
        
        // 计算使当前行居中的位置
        const scrollPosition = activeLine.offsetTop - (container.clientHeight / 2) + (activeLine.clientHeight / 2)
        
        // 使用平滑滚动
        container.scrollTo({
          top: scrollPosition,
          behavior: 'smooth'
        })
      }
    },
    toggleFullScreen() {
      this.isFullScreen = !this.isFullScreen
      this.$emit('fullscreen-change', this.isFullScreen)
      
      // 全屏切换后重新滚动到当前行
      if (this.isFullScreen && this.isPlaying) {
        this.$nextTick(() => {
          this.scrollToCurrentLine()
        })
      }
    },
    closeFullScreen() {
      this.isFullScreen = false
      this.$emit('fullscreen-change', false)
    },
    togglePlay() {
      this.$emit('play-toggle')
    }
  }
}
</script>

<style scoped>
.lyrics-container {
  height: 300px;
  overflow-y: hidden;
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 8px;
  margin: 20px 0;
  position: relative;
}

.lyrics-container.full-screen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.9);
  z-index: 2000;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow-y: hidden;
}

.lyrics-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background-color: rgba(30, 30, 30, 0.9);
  color: white;
}

.lyrics-header h2 {
  margin: 0;
  font-size: 1.5rem;
}

.close-button {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
}

.lyrics-content {
  flex: 1;
  overflow-y: auto;
  padding: 0 20px;
  display: block;
  height: calc(100% - 40px);
  scroll-behavior: smooth;
}

.lyrics-placeholder {
  height: 80px;
}

.lyrics-line {
  text-align: center;
  color: #666;
  font-size: 1.1rem;
  transition: all 0.3s ease;
  padding: 8px 0;
  opacity: 0.5;
  line-height: 1.5;
  min-height: 20px;
}

.lyrics-container.full-screen .lyrics-line {
  color: #999;
  font-size: 1.3rem;
}

.lyrics-line.active {
  color: #1db954;
  font-size: 1.2rem;
  font-weight: bold;
  opacity: 1;
  transform: scale(1.05);
}

.lyrics-container.full-screen .lyrics-line.active {
  color: white;
  font-size: 1.5rem;
}

.lyrics-controls {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 20px;
  background-color: rgba(30, 30, 30, 0.9);
}

.lyrics-controls button {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lyrics-controls button:hover {
  background-color: rgba(255, 255, 255, 0.1);
}
</style>
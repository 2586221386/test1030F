<template>
  <div class="audio-visualizer" ref="visualizerContainer">
    <canvas ref="visualizerCanvas" class="visualizer-canvas"></canvas>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'
import store from '@/store'
import { EventBus } from '@/store'

export default {
  name: 'AudioVisualizer',
  setup() {
    const visualizerContainer = ref(null)
    const visualizerCanvas = ref(null)
    let canvasContext = null
    let audioContext = null
    let analyser = null
    let audioElement = null
    let animationFrameId = null
    let source = null
    let unsubscribe = null
    
    // 可视化模式：'bars'(柱状), 'circle'(圆形), 'wave'(波形)
    const visualMode = ref('bars')
    
    // 呼吸待机动画参数
    let standbyAnimationId = null
    let standbyTime = 0
    
    // 初始化音频上下文和分析器
    const initAudioContext = () => {
      try {
        // 获取音频元素
        const playerComponent = document.querySelector('audio')
        if (!playerComponent) {
          console.log('未找到音频元素')
          return false
        }
        
        audioElement = playerComponent
        
        // 创建音频上下文
        if (!audioContext) {
          audioContext = new (window.AudioContext || window.webkitAudioContext)()
          console.log('创建音频上下文')
        }
        
        // 创建分析器
        if (!analyser) {
          analyser = audioContext.createAnalyser()
          analyser.fftSize = 256
          console.log('创建分析器')
        }
        
        // 连接音频源
        if (!source || source.mediaElement !== audioElement) {
          // 如果已有连接，先断开
          if (source) {
            source.disconnect()
          }
          
          source = audioContext.createMediaElementSource(audioElement)
          source.connect(analyser)
          analyser.connect(audioContext.destination)
          console.log('连接音频源')
        }
        
        return true
      } catch (error) {
        console.error('初始化音频上下文失败:', error)
        return false
      }
    }
    
    // 切换可视化模式
    const switchVisualMode = () => {
      const modes = ['bars', 'circle', 'wave']
      const currentIndex = modes.indexOf(visualMode.value)
      visualMode.value = modes[(currentIndex + 1) % modes.length]
      console.log('切换可视化模式到:', visualMode.value)
    }
    
    // 绘制柱状可视化
    const drawBars = (dataArray) => {
      const width = visualizerCanvas.value.width
      const height = visualizerCanvas.value.height
      const barWidth = (width / dataArray.length) * 2.5
      let barHeight
      let x = 0
      
      canvasContext.clearRect(0, 0, width, height)
      
      for (let i = 0; i < dataArray.length; i++) {
        barHeight = dataArray[i] / 255 * height
        
        // 创建渐变色
        const gradient = canvasContext.createLinearGradient(0, height - barHeight, 0, height)
        gradient.addColorStop(0, '#1db954') // Spotify绿色
        gradient.addColorStop(1, '#191414') // 深黑色
        
        canvasContext.fillStyle = gradient
        canvasContext.fillRect(x, height - barHeight, barWidth, barHeight)
        
        x += barWidth + 1
      }
    }
    
    // 绘制圆形可视化
    const drawCircle = (dataArray) => {
      const width = visualizerCanvas.value.width
      const height = visualizerCanvas.value.height
      const centerX = width / 2
      const centerY = height / 2
      const radius = Math.min(width, height) * 0.3
      
      canvasContext.clearRect(0, 0, width, height)
      
      const sliceWidth = (2 * Math.PI) / dataArray.length
      
      for (let i = 0; i < dataArray.length; i++) {
        const amplitude = dataArray[i] / 255
        const angle = i * sliceWidth
        
        // 内半径和外半径
        const innerRadius = radius
        const outerRadius = radius + amplitude * radius * 0.5
        
        // 创建弧形
        canvasContext.beginPath()
        canvasContext.arc(centerX, centerY, innerRadius, angle, angle + sliceWidth, false)
        canvasContext.arc(centerX, centerY, outerRadius, angle + sliceWidth, angle, true)
        canvasContext.closePath()
        
        // 创建渐变色
        const gradient = canvasContext.createRadialGradient(
          centerX, centerY, innerRadius,
          centerX, centerY, outerRadius
        )
        gradient.addColorStop(0, `rgba(29, 185, 84, ${amplitude * 0.7})`) // 半透明绿色
        gradient.addColorStop(1, `rgba(25, 20, 20, ${amplitude * 0.3})`) // 半透明黑色
        
        canvasContext.fillStyle = gradient
        canvasContext.fill()
      }
    }
    
    // 绘制波形可视化
    const drawWave = (dataArray) => {
      const width = visualizerCanvas.value.width
      const height = visualizerCanvas.value.height
      
      canvasContext.clearRect(0, 0, width, height)
      
      // 设置线条样式
      canvasContext.lineWidth = 2
      canvasContext.strokeStyle = '#1db954' // Spotify绿色
      canvasContext.beginPath()
      
      const sliceWidth = width / dataArray.length
      let x = 0
      
      for (let i = 0; i < dataArray.length; i++) {
        const v = dataArray[i] / 128.0
        const y = v * height / 2
        
        if (i === 0) {
          canvasContext.moveTo(x, y)
        } else {
          canvasContext.lineTo(x, y)
        }
        
        x += sliceWidth
      }
      
      canvasContext.lineTo(width, height / 2)
      canvasContext.stroke()
      
      // 绘制镜像
      canvasContext.beginPath()
      x = 0
      
      for (let i = 0; i < dataArray.length; i++) {
        const v = dataArray[i] / 128.0
        const y = height - (v * height / 2)
        
        if (i === 0) {
          canvasContext.moveTo(x, y)
        } else {
          canvasContext.lineTo(x, y)
        }
        
        x += sliceWidth
      }
      
      canvasContext.lineTo(width, height / 2)
      canvasContext.stroke()
    }
    
    // 绘制呼吸待机效果
    const drawStandby = () => {
      const width = visualizerCanvas.value.width
      const height = visualizerCanvas.value.height
      const centerX = width / 2
      const centerY = height / 2
      
      canvasContext.clearRect(0, 0, width, height)
      
      // 呼吸效果参数
      standbyTime += 0.02
      const scale = 0.8 + 0.2 * Math.sin(standbyTime)
      const radius = Math.min(width, height) * 0.3 * scale  // 增大基础半径
      
      // 创建渐变色
      const gradient = canvasContext.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, radius
      )
      gradient.addColorStop(0, 'rgba(29, 185, 84, 0.8)') // Spotify绿色中心
      gradient.addColorStop(1, 'rgba(25, 20, 20, 0)') // 透明边缘
      
      // 绘制圆形
      canvasContext.beginPath()
      canvasContext.arc(centerX, centerY, radius, 0, 2 * Math.PI)
      canvasContext.fillStyle = gradient
      canvasContext.fill()
      
      // 绘制多个同心圆，创建涟漪效果
      for (let i = 1; i <= 5; i++) {  // 增加涟漪圆圈数量
        const rippleRadius = radius + i * 30 * scale  // 增大涟漪间距
        const opacity = 0.7 * (1 - i / 5) * (0.7 + 0.3 * Math.sin(standbyTime - i))  // 调整透明度计算
        
        const rippleGradient = canvasContext.createRadialGradient(
          centerX, centerY, 0,
          centerX, centerY, rippleRadius
        )
        rippleGradient.addColorStop(0, `rgba(29, 185, 84, 0)`)
        rippleGradient.addColorStop(0.7, `rgba(29, 185, 84, ${opacity * 0.5})`)  // 增强涟漪可见度
        rippleGradient.addColorStop(1, `rgba(29, 185, 84, 0)`)
        
        canvasContext.beginPath()
        canvasContext.arc(centerX, centerY, rippleRadius, 0, 2 * Math.PI)
        canvasContext.fillStyle = rippleGradient
        canvasContext.fill()
      }
    }
    
    // 动画循环
    const animate = () => {
      if (!analyser) return
      
      const bufferLength = analyser.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)
      
      analyser.getByteFrequencyData(dataArray)
      
      // 根据当前模式绘制可视化效果
      switch (visualMode.value) {
        case 'bars':
          drawBars(dataArray)
          break
        case 'circle':
          drawCircle(dataArray)
          break
        case 'wave':
          drawWave(dataArray)
          break
      }
      
      animationFrameId = requestAnimationFrame(animate)
    }
    
    // 呼吸待机动画循环
    const standbyAnimate = () => {
      drawStandby()
      standbyAnimationId = requestAnimationFrame(standbyAnimate)
    }
    
    // 调整画布大小
    const resizeCanvas = () => {
      if (visualizerCanvas.value && visualizerContainer.value) {
        visualizerCanvas.value.width = visualizerContainer.value.clientWidth
        visualizerCanvas.value.height = visualizerContainer.value.clientHeight
      }
    }
    
    // 开始可视化
    const startVisualization = () => {
      console.log('尝试启动可视化')
      // 停止待机动画
      if (standbyAnimationId) {
        cancelAnimationFrame(standbyAnimationId)
        standbyAnimationId = null
      }
      
      if (!audioElement) {
        console.log('未找到音频元素，重新初始化')
        const success = initAudioContext()
        if (!success) {
          console.log('初始化音频上下文失败')
          return
        }
      }
      
      if (!audioElement || audioElement.paused) {
        console.log('音频未播放')
        return
      }
      
      console.log('音频正在播放')
      if (analyser && !animationFrameId) {
        console.log('启动动画循环')
        animate()
      }
    }
    
    // 开始待机动画
    const startStandbyAnimation = () => {
      // 停止音乐可视化动画
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
      
      // 启动待机动画
      if (!standbyAnimationId) {
        console.log('启动待机动画')
        standbyAnimate()
      }
    }
    
    // 停止所有可视化
    const stopVisualization = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
      
      if (standbyAnimationId) {
        cancelAnimationFrame(standbyAnimationId)
        standbyAnimationId = null
      }
      
      if (canvasContext && visualizerCanvas.value) {
        canvasContext.clearRect(0, 0, visualizerCanvas.value.width, visualizerCanvas.value.height)
      }
    }
    
    // 处理播放状态变化
    const handlePlayStateChange = () => {
      const isPlaying = store.getState().player.isPlaying
      console.log('播放状态变化:', isPlaying)
      if (isPlaying) {
        startVisualization()
      } else {
        startStandbyAnimation()
      }
    }
    
    // 处理音频播放事件
    const handleAudioPlay = (audioElem) => {
      console.log('收到音频播放事件')
      audioElement = audioElem
      startVisualization()
    }
    
    // 监听窗口大小变化
    const handleResize = () => {
      resizeCanvas()
    }
    
    // 键盘事件处理程序
    const handleKeyDown = (event) => {
      // 按 V 键切换可视化模式
      if (event.key && event.key.toLowerCase() === 'v') {
        switchVisualMode()
      }
      
      // 按 Alt+R 重新初始化音频上下文
      if (event.altKey && event.key.toLowerCase() === 'r') {
        if (audioContext) {
          audioContext.close().then(() => {
            audioContext = null
            analyser = null
            source = null
            initAudioContext()
          })
        }
      }
    }
    
    onMounted(() => {
      console.log('音频可视化组件已挂载')
      // 初始化画布
      canvasContext = visualizerCanvas.value.getContext('2d')
      resizeCanvas()
      
      // 添加事件监听器
      window.addEventListener('resize', handleResize)
      window.addEventListener('keydown', handleKeyDown)
      
      // 监听播放状态变化
      unsubscribe = store.subscribe(handlePlayStateChange)
      
      // 监听音频播放事件
      EventBus.$on('audio-play', handleAudioPlay)
      
      // 启动待机动画
      setTimeout(startStandbyAnimation, 500)
      
      // 尝试初始化音频上下文
      setTimeout(initAudioContext, 1000)
    })
    
    onUnmounted(() => {
      console.log('音频可视化组件已卸载')
      // 清理事件监听器
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleKeyDown)
      
      // 取消订阅状态变化
      if (unsubscribe) {
        unsubscribe()
      }
      
      // 取消监听音频播放事件
      EventBus.$off('audio-play', handleAudioPlay)
      
      // 停止所有可视化
      stopVisualization()
      
      // 断开音频节点连接
      if (source) {
        source.disconnect()
      }
      
      if (analyser) {
        analyser.disconnect()
      }
      
      if (audioContext) {
        audioContext.close()
      }
    })
    
    return {
      visualizerContainer,
      visualizerCanvas
    }
  }
}
</script>

<style scoped>
.audio-visualizer {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1; /* 置于所有内容之后 */
  pointer-events: none; /* 不拦截鼠标事件 */
  opacity: 0.6; /* 增加透明度使效果更明显 */
}

.visualizer-canvas {
  width: 100%;
  height: 100%;
}
</style>
<template>
  <div class="admin-section">
    <h2>数据统计</h2>
    
    <!-- 综合统计数据 -->
    <div class="statistics-content">
      <div class="stat-card">
        <h3>总用户数</h3>
        <p>{{ overviewData.totalUsers || 0 }}</p>
      </div>
      <div class="stat-card">
        <h3>总歌曲数</h3>
        <p>{{ overviewData.totalSongs || 0 }}</p>
      </div>
      <div class="stat-card">
        <h3>总歌单数</h3>
        <p>{{ overviewData.totalPlaylists || 0 }}</p>
      </div>
      <div class="stat-card">
        <h3>待审核歌曲</h3>
        <p>{{ overviewData.pendingSongs || 0 }}</p>
      </div>
    </div>
    
    <!-- 近期增长数据 -->
    <div class="statistics-content">
      <div class="stat-card">
        <h3>近7天新增用户</h3>
        <p>{{ overviewData.newUsers || 0 }}</p>
      </div>
      <div class="stat-card">
        <h3>近7天新增歌曲</h3>
        <p>{{ overviewData.newSongs || 0 }}</p>
      </div>
    </div>
    
    <!-- 图表区域 -->
    <div class="charts-container">
      <!-- 用户增长趋势图表 -->
      <div class="chart-section">
        <div class="chart-header">
          <h3>用户增长趋势</h3>
          <div class="chart-controls">
            <select v-model="userGrowthDays" @change="fetchUserGrowthData">
              <option value="7">最近7天</option>
              <option value="30">最近30天</option>
              <option value="90">最近90天</option>
            </select>
          </div>
        </div>
        <div v-if="Object.keys(userGrowthData).length === 0" class="no-data">
          暂无数据
        </div>
        <div v-else class="chart-container">
          <canvas ref="userGrowthChart"></canvas>
        </div>
      </div>
      
      <!-- 歌曲上传趋势图表 -->
      <div class="chart-section">
        <div class="chart-header">
          <h3>歌曲上传趋势</h3>
          <div class="chart-controls">
            <select v-model="songUploadDays" @change="fetchSongUploadTrendData">
              <option value="7">最近7天</option>
              <option value="30">最近30天</option>
              <option value="90">最近90天</option>
            </select>
          </div>
        </div>
        <div v-if="Object.keys(songUploadTrendData).length === 0" class="no-data">
          暂无数据
        </div>
        <div v-else class="chart-container">
          <canvas ref="songUploadTrendChart"></canvas>
        </div>
      </div>
      
      <!-- 热门歌曲排行榜 -->
      <div class="chart-section">
        <h3>热门歌曲排行榜</h3>
        <div v-if="popularSongs.length === 0" class="no-data">
          暂无数据
        </div>
        <div v-else class="chart-container">
          <canvas ref="popularSongsChart"></canvas>
        </div>
      </div>
      
      <!-- 艺术家分布图表 -->
      <div class="chart-section">
        <h3>艺术家分布</h3>
        <div v-if="Object.keys(artistDistributionData).length === 0" class="no-data">
          暂无数据
        </div>
        <div v-else class="chart-container">
          <canvas ref="artistDistributionChart"></canvas>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/services/api';
import {
  Chart,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  PieController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

Chart.register(
  BarController, 
  BarElement, 
  LineController,
  LineElement,
  PointElement,
  PieController,
  ArcElement,
  CategoryScale, 
  LinearScale, 
  Title, 
  Tooltip, 
  Legend,
  Filler
);

export default {
  name: 'AdminStatistics',
  data() {
    return {
      // 综合统计数据
      overviewData: {},
      
      // 图表数据
      popularSongs: [],
      userGrowthData: {},
      songUploadTrendData: {},
      artistDistributionData: {},
      
      // 图表控制选项
      userGrowthDays: 30,
      songUploadDays: 30,
      
      // 图表实例
      charts: {
        popularSongsChart: null,
        userGrowthChart: null,
        songUploadTrendChart: null,
        artistDistributionChart: null
      }
    };
  },
  watch: {
    popularSongs: {
      handler() {
        this.$nextTick(() => {
          this.renderPopularSongsChart();
        });
      },
      deep: true
    },
    userGrowthData: {
      handler() {
        this.$nextTick(() => {
          this.renderUserGrowthChart();
        });
      },
      deep: true
    },
    songUploadTrendData: {
      handler() {
        this.$nextTick(() => {
          this.renderSongUploadTrendChart();
        });
      },
      deep: true
    },
    artistDistributionData: {
      handler() {
        this.$nextTick(() => {
          this.renderArtistDistributionChart();
        });
      },
      deep: true
    }
  },
  beforeUnmount() {
    // 组件销毁前清理所有图表实例
    this.destroyAllCharts();
  },
  methods: {
    destroyChart(chartName) {
      if (this.charts[chartName]) {
        try {
          // 停止所有动画
          if (this.charts[chartName].animating) {
            this.charts[chartName].stop();
          }
          
          // 清理所有事件监听器
          if (this.charts[chartName].canvas) {
            const canvas = this.charts[chartName].canvas;
            canvas.onclick = null;
            canvas.onmousemove = null;
            canvas.onmouseout = null;
          }
          
          // 确保在销毁前取消所有可能的重绘请求
          if (this.charts[chartName].animator) {
            this.charts[chartName].animator.stop();
          }
          
          // 销毁图表实例
          this.charts[chartName].destroy();
        } catch (e) {
          console.warn(`图表 ${chartName} 销毁时出错:`, e);
        } finally {
          this.charts[chartName] = null;
        }
      }
    },
    
    destroyAllCharts() {
      Object.keys(this.charts).forEach(chartName => {
        this.destroyChart(chartName);
      });
    },
    
    async fetchOverviewData() {
      try {
        const response = await api.get('/admin/statistics/overview');
        this.overviewData = response.data;
      } catch (error) {
        console.error('获取综合统计数据失败:', error);
      }
    },
    
    async fetchPopularSongs() {
      try {
        const response = await api.get('/admin/songs/popular?page=0&size=10');
        this.popularSongs = response.data.content;
      } catch (error) {
        console.error('获取热门歌曲失败:', error);
      }
    },
    
    async fetchUserGrowthData() {
      try {
        const response = await api.get(`/admin/statistics/user-growth?days=${this.userGrowthDays}`);
        this.userGrowthData = response.data.data;
      } catch (error) {
        console.error('获取用户增长数据失败:', error);
      }
    },
    
    async fetchSongUploadTrendData() {
      try {
        const response = await api.get(`/admin/statistics/song-upload-trend?days=${this.songUploadDays}`);
        this.songUploadTrendData = response.data.data;
      } catch (error) {
        console.error('获取歌曲上传趋势数据失败:', error);
      }
    },
    
    async fetchArtistDistributionData() {
      try {
        const response = await api.get('/admin/statistics/artist-distribution');
        this.artistDistributionData = response.data.data;
      } catch (error) {
        console.error('获取艺术家分布数据失败:', error);
      }
    },
    
    renderPopularSongsChart() {
      this.destroyChart('popularSongsChart');
      
      if (!this.$refs.popularSongsChart) {
        return;
      }
      
      // 检查元素是否在文档中
      if (!document.contains(this.$refs.popularSongsChart)) {
        return;
      }
      
      const ctx = this.$refs.popularSongsChart.getContext('2d');
      
      // 准备数据
      const labels = this.popularSongs.map(song => 
        song.title.length > 10 ? song.title.substring(0, 10) + '...' : song.title
      );
      const playCounts = this.popularSongs.map(song => song.playCount);
      
      // 创建渐变色
      const gradient = ctx.createLinearGradient(0, 0, 0, 400);
      gradient.addColorStop(0, 'rgba(138, 43, 226, 1)');  // 紫色
      gradient.addColorStop(1, 'rgba(75, 0, 130, 0.5)');  // 靛蓝色
      
      try {
        // 创建图表
        this.charts.popularSongsChart = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: labels,
            datasets: [{
              label: '播放次数',
              data: playCounts,
              backgroundColor: gradient,
              borderColor: 'rgba(138, 43, 226, 1)',
              borderWidth: 2,
              borderRadius: 8,
              hoverBackgroundColor: 'rgba(255, 105, 180, 0.8)', // 热粉色
              hoverBorderColor: 'rgba(255, 20, 147, 1)', // 深粉色
              hoverBorderWidth: 3
              }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: false
              },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleFont: {
                  size: 16,
                  weight: 'bold'
                },
                bodyFont: {
                  size: 14
                },
                callbacks: {
                  label: (context) => {
                    const songIndex = context.dataIndex;
                    const song = this.popularSongs[songIndex];
                    return [
                      `歌曲: ${song.title}`,
                      `艺术家: ${song.artist}`,
                      `播放次数: ${context.raw}`
                    ];
                  }
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                grid: {
                  color: 'rgba(128, 128, 128, 0.2)'
                },
                ticks: {
                  color: '#666',
                  font: {
                    size: 12
                  }
                },
                title: {
                  display: true,
                  text: '播放次数',
                  color: '#333',
                  font: {
                    size: 14,
                    weight: 'bold'
                  }
                }
              },
              x: {
                grid: {
                  display: false
                },
                ticks: {
                  color: '#333',
                  font: {
                    size: 11
                  },
                  maxRotation: 45,
                  minRotation: 45
                }
              }
            },
            animation: {
              duration: 2000,
              easing: 'easeOutQuart'
            }
          }
        });
      } catch (error) {
        console.error('创建热门歌曲图表时出错:', error);
      }
    },
    
    async renderUserGrowthChart() {
      this.destroyChart('userGrowthChart');
      
      if (!this.$refs.userGrowthChart || Object.keys(this.userGrowthData).length === 0) {
        return;
      }
      
      // 确保DOM已更新且元素在文档中
      await this.$nextTick();
      if (!document.contains(this.$refs.userGrowthChart)) {
        return;
      }
      
      const ctx = this.$refs.userGrowthChart.getContext('2d');
      
      // 准备数据
      const labels = Object.keys(this.userGrowthData);
      const data = Object.values(this.userGrowthData);
      
      try {
        // 创建图表
        this.charts.userGrowthChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels: labels,
            datasets: [{
              label: '新增用户数',
              data: data,
              fill: true,
              borderColor: 'rgba(75, 192, 192, 1)',
              backgroundColor: 'rgba(75, 192, 192, 0.2)',
              tension: 0.4,
              pointBackgroundColor: 'rgba(75, 192, 192, 1)',
              pointBorderColor: '#fff',
              pointRadius: 4,
              pointHoverRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: false
              },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleFont: {
                  size: 16,
                  weight: 'bold'
                },
                bodyFont: {
                  size: 14
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                grid: {
                  color: 'rgba(128, 128, 128, 0.2)'
                },
                ticks: {
                  color: '#666',
                  font: {
                    size: 12
                  }
                },
                title: {
                  display: true,
                  text: '新增用户数',
                  color: '#333',
                  font: {
                    size: 14,
                    weight: 'bold'
                  }
                }
              },
              x: {
                grid: {
                  display: false
                },
                ticks: {
                  color: '#333',
                  font: {
                    size: 11
                  },
                  maxRotation: 45,
                  minRotation: 45
                }
              }
            },
            animation: {
              duration: 2000,
              easing: 'easeOutQuart'
            }
          }
        });
      } catch (error) {
        console.error('创建用户增长趋势图表时出错:', error);
      }
    },
    
    async renderSongUploadTrendChart() {
      this.destroyChart('songUploadTrendChart');
      
      if (!this.$refs.songUploadTrendChart || Object.keys(this.songUploadTrendData).length === 0) {
        return;
      }
      
      // 确保DOM已更新且元素在文档中
      await this.$nextTick();
      if (!document.contains(this.$refs.songUploadTrendChart)) {
        return;
      }
      
      const ctx = this.$refs.songUploadTrendChart.getContext('2d');
      
      // 准备数据
      const labels = Object.keys(this.songUploadTrendData);
      const data = Object.values(this.songUploadTrendData);
      
      try {
        // 创建图表
        this.charts.songUploadTrendChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels: labels,
            datasets: [{
              label: '新增歌曲数',
              data: data,
              fill: true,
              borderColor: 'rgba(153, 102, 255, 1)',
              backgroundColor: 'rgba(153, 102, 255, 0.2)',
              tension: 0.4,
              pointBackgroundColor: 'rgba(153, 102, 255, 1)',
              pointBorderColor: '#fff',
              pointRadius: 4,
              pointHoverRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: false
              },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleFont: {
                  size: 16,
                  weight: 'bold'
                },
                bodyFont: {
                  size: 14
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                grid: {
                  color: 'rgba(128, 128, 128, 0.2)'
                },
                ticks: {
                  color: '#666',
                  font: {
                    size: 12
                  }
                },
                title: {
                  display: true,
                  text: '新增歌曲数',
                  color: '#333',
                  font: {
                    size: 14,
                    weight: 'bold'
                  }
                }
              },
              x: {
                grid: {
                  display: false
                },
                ticks: {
                  color: '#333',
                  font: {
                    size: 11
                  },
                  maxRotation: 45,
                  minRotation: 45
                }
              }
            },
            animation: {
              duration: 2000,
              easing: 'easeOutQuart'
            }
          }
        });
      } catch (error) {
        console.error('创建歌曲上传趋势图表时出错:', error);
      }
    },
    
    async renderArtistDistributionChart() {
      this.destroyChart('artistDistributionChart');
      
      if (!this.$refs.artistDistributionChart || Object.keys(this.artistDistributionData).length === 0) {
        return;
      }
      
      // 确保DOM已更新且元素在文档中
      await this.$nextTick();
      if (!document.contains(this.$refs.artistDistributionChart)) {
        return;
      }
      
      const ctx = this.$refs.artistDistributionChart.getContext('2d');
      
      // 准备数据
      const labels = Object.keys(this.artistDistributionData);
      const data = Object.values(this.artistDistributionData);
      
      // 生成颜色数组
      const backgroundColors = labels.map((_, index) => {
        const colors = [
          'rgba(255, 99, 132, 0.8)',
          'rgba(54, 162, 235, 0.8)',
          'rgba(255, 206, 86, 0.8)',
          'rgba(75, 192, 192, 0.8)',
          'rgba(153, 102, 255, 0.8)',
          'rgba(255, 159, 64, 0.8)',
          'rgba(199, 199, 199, 0.8)'
        ];
        return colors[index % colors.length];
      });
      
      try {
        // 创建图表
        this.charts.artistDistributionChart = new Chart(ctx, {
          type: 'pie',
          data: {
            labels: labels,
            datasets: [{
              data: data,
              backgroundColor: backgroundColors,
              borderColor: '#fff',
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'right',
                labels: {
                  font: {
                    size: 12
                  },
                  padding: 15
                }
              },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleFont: {
                  size: 16,
                  weight: 'bold'
                },
                bodyFont: {
                  size: 14
                },
                callbacks: {
                  label: (context) => {
                    const label = context.label || '';
                    const value = context.raw || 0;
                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                    const percentage = Math.round((value / total) * 100);
                    return `${label}: ${value} (${percentage}%)`;
                  }
                }
              }
            },
            animation: {
              duration: 2000,
              easing: 'easeOutQuart'
            }
          }
        });
      } catch (error) {
        console.error('创建艺术家分布图表时出错:', error);
      }
    }
  },
  async mounted() {
    // 获取所有统计数据
    await this.fetchOverviewData();
    await this.fetchPopularSongs();
    await this.fetchUserGrowthData();
    await this.fetchSongUploadTrendData();
    await this.fetchArtistDistributionData();
  }
};
</script>

<style scoped>
.admin-section {
  padding: 20px 0;
}

.statistics-content {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  flex: 1;
  text-align: center;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 5px;
  background-color: #f8f9fa;
}

.stat-card h3 {
  margin: 0 0 10px 0;
  color: #666;
}

.stat-card p {
  font-size: 24px;
  font-weight: bold;
  margin: 0;
  color: #333;
}

.charts-container {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.chart-section {
  border: 1px solid #ddd;
  border-radius: 5px;
  padding: 20px;
  background-color: #fff;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.chart-header h3 {
  margin: 0;
  color: #333;
}

.chart-controls select {
  padding: 5px 10px;
  border: 1px solid #ddd;
  border-radius: 3px;
  background-color: #fff;
}

.no-data {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.chart-container {
  height: 400px;
  position: relative;
}
</style>
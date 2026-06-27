<template>
  <div class="chat-container">
    <!-- 左侧联系人列表 -->
    <div class="chat-contacts">
      <div class="contacts-header">
        <h2>消息</h2>
      </div>
      <div class="contacts-list">
        <!-- 加载状态 -->
        <div v-if="loading && contacts.length === 0" class="loading-state">
          <p>加载联系人中...</p>
        </div>
        <!-- 错误状态 -->
        <div v-else-if="error && contacts.length === 0" class="error-state">
          <p>{{ error }}</p>
          <button @click="loadContacts" class="retry-button">重试</button>
        </div>
        <!-- 联系人列表项 -->
        <div 
          v-for="contact in contacts" 
          :key="contact.id"
          class="contact-item"
          :class="{ active: currentContact.id === contact.id }"
          @click="selectContact(contact)"
        >
          <img :src="getAvatarUrl(contact.avatar)" :alt="contact.username" @error="handleImageError" />
          <div class="contact-info">
            <h3>{{ contact.username }}</h3>
            <p class="last-message">{{ contact.lastMessage }}</p>
          </div>
          <div class="contact-meta">
            <span class="time">{{ formatTime(contact.lastMessageTime) }}</span>
            <span v-if="contact.unreadCount > 0" class="unread-count">{{ contact.unreadCount }}</span>
          </div>
        </div>
        <!-- 空状态 -->
        <div v-if="!loading && contacts.length === 0" class="empty-state">
          <p>暂无联系人</p>
        </div>
      </div>
    </div>
    
    <!-- 右侧聊天内容 -->
    <div class="chat-content">
      <!-- 聊天头部 -->
      <div class="chat-header">
        <div class="current-contact" v-if="currentContact.id">
          <img :src="getAvatarUrl(currentContact.avatar)" :alt="currentContact.username" @error="handleImageError" />
          <h2>{{ currentContact.username }}</h2>
        </div>
        <div v-else class="no-contact-selected">
          <h2>选择一个联系人开始聊天</h2>
        </div>
      </div>
      
      <!-- 聊天记录 -->
      <div class="chat-messages">
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <p>加载聊天记录中...</p>
        </div>
        <!-- 错误状态 -->
        <div v-else-if="error" class="error-state">
          <p>{{ error }}</p>
          <button @click="loadChatHistory(currentContact.id)" class="retry-button">重试</button>
        </div>
        <!-- 聊天记录列表 -->
        <div v-else-if="currentContact.id">
          <div 
            v-for="message in messages" 
            :key="message.id"
            :class="['message-item', message.senderId === currentUserId ? 'sent' : 'received']"
          >
            <div class="message-content">
              <p>{{ message.content }}</p>
              <div class="message-meta">
                <span class="message-time">{{ formatTime(message.sendTime) }}</span>
                <span v-if="message.senderId === currentUserId" class="read-status">
                  {{ message.readStatus ? '已读' : '未读' }}
                </span>
                <span v-if="message.isSending" class="sending-status">发送中...</span>
                <span v-if="message.sendFailed" class="send-failed-status">发送失败</span>
              </div>
            </div>
          </div>
          <!-- 空聊天记录 -->
          <div v-if="messages.length === 0" class="empty-chat">
            <p>暂无聊天记录，开始发送消息吧！</p>
          </div>
        </div>
        <!-- 未选择联系人 -->
        <div v-else class="no-contact-selected">
          <p>请从左侧选择一个联系人开始聊天</p>
        </div>
      </div>
      
      <!-- 消息输入区域 -->
      <div class="message-input-area" v-if="currentContact.id">
        <input 
          type="text" 
          v-model="newMessage" 
          placeholder="输入消息..."
          @keyup.enter="sendMessage"
          class="message-input"
          :disabled="loading"
        />
        <button @click="sendMessage" class="send-button" :disabled="loading">
          {{ loading ? '发送中...' : '发送' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import store from '../store'
import { chatAPI, userAPI } from '../services/api'
import { useRoute } from 'vue-router'

export default {
  name: 'ChatView',
  setup() {
    const currentUserId = computed(() => store.getState().user.data?.id)
    const route = useRoute()
    
    // 聊天状态
    const contacts = ref([])
    const currentContact = ref({
      id: null,
      username: '',
      avatar: ''
    })
    const messages = ref([])
    const newMessage = ref('')
    const loading = ref(false)
    const error = ref(null)
    
    // 加载联系人列表
    const loadContacts = async () => {
      if (!currentUserId.value) return
      
      loading.value = true
      error.value = null
      
      try {
        // 获取当前用户参与的所有聊天记录
        const response = await chatAPI.getUserChatMessages(currentUserId.value)
        const chatMessages = response.data || []
        
        // 从聊天记录中提取唯一的联系人ID
        const contactIds = [...new Set([
          ...chatMessages.map(msg => msg.senderId),
          ...chatMessages.map(msg => msg.receiverId)
        ])].filter(id => id !== currentUserId.value) // 过滤掉当前用户自己
        
        // 为每个联系人获取用户详情和最后一条消息
        const contactsWithDetails = await Promise.all(
          contactIds.map(async contactId => {
            try {
              const userResponse = await userAPI.getUserById(contactId)
              
              // 获取与该联系人的最后一条消息
              const historyResponse = await chatAPI.getChatHistory(currentUserId.value, contactId)
              const chatHistory = historyResponse.data || []
              const lastMessage = chatHistory.length > 0 ? chatHistory[chatHistory.length - 1] : null
              
              // 获取未读消息数量
              const unreadCountResponse = await chatAPI.getUnreadMessageCountFromSender(currentUserId.value, contactId)
              const unreadCount = unreadCountResponse.data || 0
              
              return {
                id: contactId,
                username: userResponse.data.username,
                avatar: userResponse.data.avatar,
                lastMessage: lastMessage ? lastMessage.content : '暂无消息',
                lastMessageTime: lastMessage ? lastMessage.sendTime : new Date(),
                unreadCount: unreadCount
              }
            } catch (err) {
              console.error(`获取用户${contactId}详情失败:`, err)
              return null
            }
          })
        )
        
        // 过滤掉null值并按最后消息时间排序
        contacts.value = contactsWithDetails
          .filter(contact => contact !== null)
          .sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime))
        
        // 检查是否有通过URL传入的用户ID，如果有且不在联系人列表中，则添加到联系人列表
        const targetUserId = parseInt(route.query.userId)
        if (targetUserId && targetUserId !== currentUserId.value) {
          // 检查目标用户是否已在联系人列表中
          const existingContact = contacts.value.find(contact => contact.id === targetUserId)
          if (!existingContact) {
            // 如果不在联系人列表中，获取用户信息并添加到列表开头
            try {
              const userResponse = await userAPI.getUserById(targetUserId)
              const newContact = {
                id: targetUserId,
                username: userResponse.data.username,
                avatar: userResponse.data.avatar,
                lastMessage: '暂无消息',
                lastMessageTime: new Date(),
                unreadCount: 0
              }
              contacts.value.unshift(newContact)
              selectContact(newContact)
              return
            } catch (err) {
              console.error(`获取用户${targetUserId}详情失败:`, err)
            }
          } else {
            // 如果已在联系人列表中，直接选中该联系人
            selectContact(existingContact)
            return
          }
        }
        
        // 如果有联系人，默认选择第一个
        if (contacts.value.length > 0 && !currentContact.value.id) {
          selectContact(contacts.value[0])
        }
      } catch (err) {
        error.value = '加载联系人失败'
        console.error('加载联系人失败:', err)
      } finally {
        loading.value = false
      }
    }
    
    // 加载聊天记录
    const loadChatHistory = async (contactId) => {
      if (!currentUserId.value || !contactId) return
      
      loading.value = true
      error.value = null
      
      try {
        const response = await chatAPI.getChatHistory(currentUserId.value, contactId)
        messages.value = response.data || []
        
        // 标记所有消息为已读
        await chatAPI.markAllAsRead(currentUserId.value, contactId)
      } catch (err) {
        error.value = '加载聊天记录失败'
        console.error('加载聊天记录失败:', err)
        // 使用模拟数据
        messages.value = [
          {
            id: 1,
            senderId: contactId,
            receiverId: currentUserId.value,
            content: '你好！',
            sendTime: new Date(Date.now() - 7200000),
            readStatus: true
          },
          {
            id: 2,
            senderId: currentUserId.value,
            receiverId: contactId,
            content: '你好，有什么事吗？',
            sendTime: new Date(Date.now() - 7100000),
            readStatus: true
          }
        ]
      } finally {
        loading.value = false
      }
    }
    
    // 选择联系人
    const selectContact = (contact) => {
      currentContact.value = contact
      loadChatHistory(contact.id)
    }
    
    // 发送消息
    const sendMessage = async () => {
      if (!newMessage.value.trim() || !currentContact.value.id || !currentUserId.value) return
      
      const messageContent = newMessage.value.trim()
      
      // 先添加到本地消息列表，提供即时反馈
      const tempMessage = {
        id: Date.now(),
        senderId: currentUserId.value,
        receiverId: currentContact.value.id,
        content: messageContent,
        sendTime: new Date(),
        readStatus: false,
        isSending: true
      }
      
      messages.value.push(tempMessage)
      newMessage.value = ''
      
      try {
        // 调用API发送消息
        const response = await chatAPI.sendMessage(
          currentUserId.value, 
          currentContact.value.id, 
          messageContent
        )
        
        // 更新消息状态为已发送
        const index = messages.value.findIndex(msg => msg.id === tempMessage.id)
        if (index !== -1) {
          messages.value[index] = {
            ...response.data,
            isSending: false
          }
        }
        
        // 如果这是一个新联系人（之前没有聊天记录），重新加载联系人列表
        const existingContact = contacts.value.find(contact => contact.id === currentContact.value.id)
        if (existingContact && existingContact.lastMessage === '暂无消息') {
          // 更新联系人信息
          existingContact.lastMessage = messageContent
          existingContact.lastMessageTime = new Date()
          // 重新排序联系人列表
          contacts.value.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime))
        }
      } catch (err) {
        error.value = '发送消息失败'
        console.error('发送消息失败:', err)
        
        // 更新消息状态为发送失败
        const index = messages.value.findIndex(msg => msg.id === tempMessage.id)
        if (index !== -1) {
          messages.value[index].isSending = false
          messages.value[index].sendFailed = true
        }
      }
    }
    
    // 格式化时间
    const formatTime = (time) => {
      if (!time) return ''
      const date = new Date(time)
      const now = new Date()
      
      if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      } else {
        return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
      }
    }
    
    // 获取头像URL
    const getAvatarUrl = (avatarPath) => {
      if (!avatarPath) return '/avatars/test.jpg'
      if (avatarPath.startsWith('/')) {
        return `${window.location.origin.replace(':8084', ':8080')}${avatarPath}`
      }
      return avatarPath
    }
    
    // 处理图片加载错误
    const handleImageError = (event) => {
      event.target.src = '/avatars/test.jpg'
    }
    
    // 组件挂载时加载联系人
    onMounted(() => {
      loadContacts()
    })
    
    return {
      contacts,
      currentContact,
      messages,
      newMessage,
      loading,
      error,
      currentUserId,
      selectContact,
      sendMessage,
      formatTime,
      getAvatarUrl,
      handleImageError,
      loadContacts
    }
  }
}
</script>

<style scoped>
.chat-container {
  display: flex;
  height: calc(100vh - 140px);
  background-color: #f5f5f5;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.chat-contacts {
  width: 25%;
  background-color: white;
  border-right: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
}

.contacts-header {
  padding: 20px;
  border-bottom: 1px solid #e0e0e0;
}

.contacts-header h2 {
  margin: 0;
  font-size: 1.5rem;
  color: #333;
}

.contacts-list {
  flex: 1;
  overflow-y: auto;
}

.contact-item {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  cursor: pointer;
  transition: background-color 0.3s;
  border-bottom: 1px solid #f0f0f0;
}

.contact-item:hover {
  background-color: #f5f5f5;
}

.contact-item.active {
  background-color: #e8f5e8;
}

.contact-item img {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
  margin-right: 15px;
}

.contact-info {
  flex: 1;
  min-width: 0;
}

.contact-info h3 {
  margin: 0 0 5px 0;
  font-size: 1rem;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.last-message {
  margin: 0;
  font-size: 0.9rem;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.contact-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}

.contact-meta .time {
  font-size: 0.8rem;
  color: #999;
}

.unread-count {
  background-color: #1db954;
  color: white;
  font-size: 0.8rem;
  padding: 2px 8px;
  border-radius: 12px;
  min-width: 24px;
  text-align: center;
}

.chat-content {
  width: 75%;
  display: flex;
  flex-direction: column;
  background-color: #fafafa;
}

.chat-header {
  padding: 20px;
  background-color: white;
  border-bottom: 1px solid #e0e0e0;
}

.current-contact {
  display: flex;
  align-items: center;
}

.current-contact img {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
  margin-right: 15px;
}

.current-contact h2 {
  margin: 0;
  font-size: 1.3rem;
  color: #333;
}

.chat-messages {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.message-item {
  display: flex;
  margin-bottom: 10px;
}

.message-item.sent {
  justify-content: flex-end;
}

.message-item.received {
  justify-content: flex-start;
}

.message-content {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 18px;
  position: relative;
}

.message-item.sent .message-content {
  background-color: #1db954;
  color: white;
  border-bottom-right-radius: 4px;
}

.message-item.received .message-content {
  background-color: white;
  color: #333;
  border-bottom-left-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.message-content p {
  margin: 0 0 5px 0;
  line-height: 1.4;
  word-wrap: break-word;
}

.message-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.8rem;
}

.message-time {
  opacity: 0.8;
}

.read-status {
  font-weight: bold;
}

.message-input-area {
  display: flex;
  gap: 10px;
  padding: 20px;
  background-color: white;
  border-top: 1px solid #e0e0e0;
}

.message-input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 25px;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.3s;
}

.message-input:focus {
  border-color: #1db954;
}

.send-button {
  padding: 12px 24px;
  background-color: #1db954;
  color: white;
  border: none;
  border-radius: 25px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
}

.send-button:hover {
  background-color: #1ed760;
}

.send-button:active {
  transform: scale(0.98);
}

::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a1a1a1;
}

@media (max-width: 768px) {
  .chat-container {
    flex-direction: column;
    height: calc(100vh - 140px);
  }
  
  .chat-contacts {
    width: 100%;
    height: 30%;
  }
  
  .chat-content {
    width: 100%;
    height: 70%;
  }
  
  .message-content {
    max-width: 85%;
  }
}
</style>

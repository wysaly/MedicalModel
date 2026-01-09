<template>
  <div class="chat-page">
    <!-- 顶部导航栏 -->
    <div class="chat-navbar">
      <div class="navbar-left">
        <el-button 
          type="text" 
          @click="toggleSidebar" 
          class="nav-btn toggle-btn"
        >
          <el-icon><Expand v-if="!sidebarVisible" /><Fold v-else /></el-icon>
          <span class="btn-text">{{ sidebarVisible ? '收起' : '展开' }}</span>
        </el-button>
        <el-divider direction="vertical" />
        <el-button type="text" @click="goDiagnosis" class="nav-btn">
          <el-icon><Document /></el-icon>
          <span>诊断</span>
        </el-button>
      </div>
      <div class="navbar-center">
        <h1 class="navbar-title">👨‍⚕️AI医学助手</h1>
      </div>
      <div class="navbar-right">
        <el-button type="text" @click="goProfile" class="nav-btn">
          <el-icon><User /></el-icon>
          <span>个人中心</span>
        </el-button>
      </div>
    </div>

    <!-- 主体内容 -->
    <div class="chat-body">
      <!-- 左侧侧栏 -->
      <transition name="sidebar">
        <div class="chat-sidebar" v-show="sidebarVisible">
          <div class="sidebar-header">
            <el-button type="primary" @click="startNewChat" class="new-chat-btn">
              <el-icon><Plus /></el-icon>
              <span>新建对话</span>
            </el-button>
          </div>
          
          <div class="chat-history" v-loading="historyLoading">
            <div 
              v-for="chat in chatHistory" 
              :key="chat.memoryId"
              :class="['chat-item', { active: currentMemoryId === chat.memoryId }]"
              @click="selectChat(chat.memoryId)"
            >
              <div class="chat-item-content">
                <div class="chat-item-title">{{ chat.firstQuestion || '新对话' }}</div>
                <div class="chat-item-time">{{ formatTime(chat.createTime) }}</div>
              </div>
              <el-button 
                type="text" 
                size="small"
                @click.stop="deleteChat(chat.memoryId)"
                class="delete-btn"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            
            <div v-if="chatHistory.length === 0 && !historyLoading" class="empty-history">
              <el-icon class="empty-icon"><ChatDotRound /></el-icon>
              <p>暂无对话记录</p>
              <p class="tip">点击"新建对话"开始</p>
            </div>
          </div>

          <!-- 分页 -->
          <div class="sidebar-footer" v-if="totalHistory > pageSize">
            <el-pagination
              small
              layout="prev, pager, next"
              :total="totalHistory"
              :page-size="pageSize"
              :current-page="currentPage"
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </transition>

      <!-- 右侧对话区 -->
      <div class="chat-content">
        <!-- 对话区域 -->
        <div class="chat-messages-container" ref="messagesContainer">
          <div v-if="messages.length === 0" class="empty-messages">
            <div class="empty-icon">💬</div>
            <h2>您好！我是AI医学助手</h2>
            <p class="empty-tip">我可以帮您解答医学问题、分析诊断结果</p>
            <div class="suggestion-cards">
              <div class="suggestion-card" @click="useSuggestion('请帮我分析一下最近的诊断结果')">
                <el-icon><Document /></el-icon>
                <span>分析诊断结果</span>
              </div>
              <div class="suggestion-card" @click="useSuggestion('我想了解这个疾病的症状和治疗方法')">
                <el-icon><Search /></el-icon>
                <span>疾病咨询</span>
              </div>
              <div class="suggestion-card" @click="useSuggestion('这些药物有什么副作用吗？')">
                <el-icon><Warning /></el-icon>
                <span>用药咨询</span>
              </div>
            </div>
          </div>
          
          <div v-else class="messages-list">
            <div v-for="(msg, idx) in messages" :key="idx" :class="['message', msg.role]">
              <div class="message-avatar">
                <el-avatar v-if="msg.role === 'user'" :size="36" :src="userStore.userInfo?.avatarUrl">
                  <el-icon><User /></el-icon>
                </el-avatar>
                <el-avatar v-else :size="36" style="background: linear-gradient(135deg, #667eea, #764ba2)">
                  <span style="font-size: 20px;">👨‍⚕️</span>
                </el-avatar>
              </div>
              <div class="message-bubble">
                <div class="message-header">
                  <span class="message-role">{{ msg.role === 'user' ? '您' : 'AI助手' }}</span>
                  <span class="message-time">{{ formatMessageTime(msg.timestamp) }}</span>
                </div>
                <div class="message-content" v-html="renderMarkdown(msg.content)"></div>
              </div>
            </div>

            <!-- AI正在输入提示 -->
            <div v-if="chatLoading" class="message assistant typing">
              <el-avatar :size="36" style="background: linear-gradient(135deg, #667eea, #764ba2)">
                <span style="font-size: 20px;">👨‍⚕️</span>
              </el-avatar>
              <div class="message-bubble">
                <div class="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 输入区域 -->
        <div class="chat-input-section">
          <div class="input-wrapper">
            <el-input
              v-model="question"
              type="textarea"
              :autosize="{ minRows: 1, maxRows: 4 }"
              placeholder="输入您的医学问题... (Shift+Enter 换行，Enter 发送)"
              @keydown="handleKeydown"
              class="message-input"
              :disabled="chatLoading"
            />
            <el-button
              :loading="chatLoading"
              type="primary"
              @click="sendMessage"
              class="send-btn"
              :disabled="!question.trim()"
            >
              <el-icon v-if="!chatLoading"><Promotion /></el-icon>
              <span>{{ chatLoading ? '发送中...' : '发送' }}</span>
            </el-button>
          </div>
          <div class="input-tips">
            <span class="tip-text">💡 提示：AI助手可以帮您分析医学影像、解答疾病问题</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/stores/user'
import { aiApi } from '@/utils/api'
import { markdownToHtml } from '@/utils/markdown'
import { ChatDotRound, Delete, Document, Expand, Fold, Plus, Promotion, Search, User, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const userStore = useUserStore()
const question = ref('')
const chatLoading = ref(false)
const historyLoading = ref(false)
const sidebarVisible = ref(true)
const currentMemoryId = ref<string>('')
const messagesContainer = ref<HTMLElement | null>(null)

// 分页
const currentPage = ref(1)
const pageSize = ref(10)
const totalHistory = ref(0)

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface ChatRecord {
  chatRecodeId: number
  memoryId: string
  firstQuestion: string
  createTime: string
  expirationTime: string
  userId: number
}

const messages = ref<Message[]>([])
const chatHistory = ref<ChatRecord[]>([])

onMounted(async () => {
  // 加载用户信息（确保头像可用）
  if (!userStore.userInfo) {
    await userStore.getUserInfo()
  }
  // 加载聊天历史
  loadChatHistory()
})

// 加载聊天历史记录
const loadChatHistory = async () => {
  historyLoading.value = true
  try {
    const response: any = await aiApi.chatRecodePageQuery({
      page: currentPage.value,
      pageSize: pageSize.value
    })
    
    if (response.data) {
      chatHistory.value = response.data.records || []
      totalHistory.value = response.data.total || 0
      
      // 如果有历史记录且没有选中对话，选择第一个
      if (chatHistory.value.length > 0 && !currentMemoryId.value) {
        currentMemoryId.value = chatHistory.value[0]?.memoryId || ''
      }
    }
  } catch (error: any) {
    console.error('[Chat] 加载历史记录失败:', error)
  } finally {
    historyLoading.value = false
  }
}

// 分页切换
const handlePageChange = (page: number) => {
  currentPage.value = page
  loadChatHistory()
}

// 切换侧栏显示/隐藏
const toggleSidebar = () => {
  sidebarVisible.value = !sidebarVisible.value
}

// 新建对话
const startNewChat = () => {
  // 生成新的memoryId：memoryid + 当前时间戳（毫秒）
  currentMemoryId.value = 'memoryid' + Date.now()
  messages.value = []
  ElMessage.success('已开始新对话')
}

// 选择对话
const selectChat = async (memoryId: string) => {
  if (currentMemoryId.value === memoryId) return
  
  currentMemoryId.value = memoryId
  messages.value = []
  
  // 加载历史对话详情
  chatLoading.value = true
  try {
    const response: any = await aiApi.chatRecodeDetail(memoryId)
    
    if (response.data && response.data.messages) {
      console.log('[Chat] 历史对话详情:', response.data)
      
      // 过滤系统提示词，只保留用户和AI助手的对话
      const filteredMessages = response.data.messages
        .filter((msg: any) => msg.role === 'user' || msg.role === 'assistant')
        .map((msg: any) => ({
          role: msg.role,
          content: msg.content,
          timestamp: new Date() // 使用当前时间作为时间戳
        }))
      
      messages.value = filteredMessages
      ElMessage.success('历史对话已加载')
      
      // 滚动到底部
      await nextTick()
      scrollToBottom()
    }
  } catch (error: any) {
    console.error('[Chat] 加载历史对话失败:', error)
    ElMessage.error('加载历史对话失败')
  } finally {
    chatLoading.value = false
  }
}

// 删除对话
const deleteChat = async (memoryId: string) => {
  try {
    await ElMessageBox.confirm('确定要删除这个对话吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    // 这里可以调用删除接口
    // await aiApi.deleteChat(memoryId)
    
    // 从列表中移除
    const index = chatHistory.value.findIndex(chat => chat.memoryId === memoryId)
    if (index > -1) {
      chatHistory.value.splice(index, 1)
      if (currentMemoryId.value === memoryId) {
        currentMemoryId.value = chatHistory.value.length > 0 ? (chatHistory.value[0]?.memoryId || '') : ''
        messages.value = []
      }
      ElMessage.success('对话已删除')
    }
  } catch {
    // 用户取消
  }
}

// 使用建议问题
const useSuggestion = (text: string) => {
  question.value = text
  sendMessage()
}

// 处理键盘事件
const handleKeydown = (event: KeyboardEvent) => {
  // Enter发送，Shift+Enter换行
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    sendMessage()
  }
}

// 发送消息
const sendMessage = async () => {
  if (!question.value.trim()) {
    ElMessage.warning('请输入问题')
    return
  }
  
  const userMessage = question.value.trim()
  const isFirstMessage = messages.value.length === 0
  
  // 添加用户消息
  messages.value.push({
    role: 'user',
    content: userMessage,
    timestamp: new Date()
  })
  
  question.value = ''
  chatLoading.value = true
  
  // 滚动到底部
  await nextTick()
  scrollToBottom()
  
  try {
    const response: any = await aiApi.chat(currentMemoryId.value, userMessage)
    
    if (response.data) {
      // 添加AI回复
      messages.value.push({
        role: 'assistant',
        content: response.data,
        timestamp: new Date()
      })
      
      // 如果是新对话的第一条消息，刷新历史记录
      if (isFirstMessage && !currentMemoryId.value) {
        await loadChatHistory()
      }
      
      await nextTick()
      scrollToBottom()
    }
  } catch (error: any) {
    console.error('[Chat] 发送消息失败:', error)
    ElMessage.error('发送失败，请重试')
    // 移除用户消息
    messages.value.pop()
  } finally {
    chatLoading.value = false
  }
}

// 滚动到底部
const scrollToBottom = () => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

// 渲染Markdown
const renderMarkdown = (text: string) => {
  return markdownToHtml(text)
}

// 格式化时间
const formatTime = (timeStr: string) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  
  return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}

// 格式化消息时间
const formatMessageTime = (date: Date) => {
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

// 导航方法
const goDiagnosis = () => {
  router.push('/diagnosis')
}

const goProfile = () => {
  router.push('/profile')
}
</script>

<style scoped>
.chat-page {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8fbfb;
  overflow: hidden;
}

/* 顶部导航栏 */
.chat-navbar {
  height: 60px;
  background: rgba(255, 255, 255, 0.98);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  flex-shrink: 0;
  backdrop-filter: blur(10px);
}

.navbar-left,
.navbar-right {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.navbar-left {
  justify-content: flex-start;
}

.navbar-right {
  justify-content: flex-end;
}

.navbar-center {
  flex: 2;
  text-align: center;
}

.navbar-title {
  font-size: 20px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0;
  letter-spacing: 0.5px;
}

.nav-btn {
  color: #606266;
  font-size: 14px;
  transition: all 0.3s ease;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-btn:hover {
  color: #7ed6d4;
  background: rgba(126, 214, 212, 0.1);
}

.toggle-btn {
  font-weight: 500;
}

/* 主体布局 */
.chat-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 侧边栏过渡动画 */
.sidebar-enter-active,
.sidebar-leave-active {
  transition: all 0.3s ease;
}

.sidebar-enter-from,
.sidebar-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}

/* 左侧侧栏 */
.chat-sidebar {
  width: 280px;
  background: rgb(250, 244, 244);
  border-right: 1px solid rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.new-chat-btn {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: white;
  font-weight: 500;
  height: 40px;
  border-radius: 8px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.new-chat-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(102, 126, 234, 0.3);
}

.chat-history {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.chat-item {
  padding: 12px 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 12px;
  border-left: 3px solid transparent;
  margin: 2px 0;
}

.chat-item:hover {
  background: rgba(126, 214, 212, 0.05);
}

.chat-item.active {
  background: rgba(126, 214, 212, 0.1);
  border-left-color: #7ed6d4;
}

.chat-item-content {
  flex: 1;
  min-width: 0;
}

.chat-item-title {
  font-size: 14px;
  color: #333;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}

.chat-item.active .chat-item-title {
  color: #7ed6d4;
}

.chat-item-time {
  font-size: 12px;
  color: #999;
}

.delete-btn {
  opacity: 0;
  color: #ccc;
  padding: 4px;
  transition: all 0.2s ease;
}

.delete-btn:hover {
  color: #ff4d4f;
}

.chat-item:hover .delete-btn {
  opacity: 1;
}

.empty-history {
  padding: 60px 20px;
  text-align: center;
  color: #999;
}

.empty-history .empty-icon {
  font-size: 48px;
  color: #ddd;
  margin-bottom: 12px;
}

.empty-history p {
  margin: 8px 0;
  font-size: 14px;
}

.empty-history .tip {
  font-size: 12px;
  color: #bbb;
}

.sidebar-footer {
  padding: 12px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.sidebar-footer :deep(.el-pagination) {
  justify-content: center;
}

/* 右侧对话区 */
.chat-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f3f7f5;
}

/* 消息区域 */
.chat-messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  scroll-behavior: smooth;
}

.empty-messages {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.empty-icon {
  font-size: 80px;
  margin-bottom: 24px;
  opacity: 0.6;
}

.empty-messages h2 {
  font-size: 24px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 12px 0;
}

.empty-tip {
  font-size: 15px;
  color: #7f8c8d;
  margin: 0 0 32px 0;
}

/* 建议卡片 */
.suggestion-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  max-width: 700px;
  width: 100%;
}

.suggestion-card {
  padding: 20px;
  background: white;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.suggestion-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(126, 214, 212, 0.2);
  border-color: #7ed6d4;
}

.suggestion-card .el-icon {
  font-size: 24px;
  color: #7ed6d4;
}

.suggestion-card span {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

/* 消息列表 */
.messages-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.message {
  display: flex;
  gap: 12px;
  animation: messageSlideIn 0.3s ease;
  align-items: flex-start;
}

@keyframes messageSlideIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message.user {
  flex-direction: row-reverse;
}

.message-avatar {
  flex-shrink: 0;
}

.message-bubble {
  max-width: 65%;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.message.user .message-bubble {
  align-items: flex-end;
}

.message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
  font-size: 12px;
  color: #999;
}

.message.user .message-header {
  flex-direction: row-reverse;
}

.message-role {
  font-weight: 500;
}

.message-time {
  font-size: 11px;
}

.message-content {
  padding: 14px 18px;
  border-radius: 12px;
  line-height: 1.6;
  font-size: 14px;
  word-wrap: break-word;
}

.message.user .message-content {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-bottom-right-radius: 4px;
}

.message.assistant .message-content {
  background: white;
  color: #2c3e50;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-bottom-left-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

/* Markdown 样式 */
.message-content :deep(p) {
  margin: 8px 0;
}

.message-content :deep(h1),
.message-content :deep(h2),
.message-content :deep(h3) {
  margin: 12px 0 8px;
  font-weight: 600;
}

.message-content :deep(ul),
.message-content :deep(ol) {
  margin: 8px 0;
  padding-left: 24px;
}

.message-content :deep(code) {
  background: rgba(0, 0, 0, 0.05);
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Monaco', 'Courier New', monospace;
}

.message.user .message-content :deep(code) {
  background: rgba(255, 255, 255, 0.2);
}

.message-content :deep(pre) {
  background: rgba(0, 0, 0, 0.05);
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
}

/* AI输入动画 */
.typing-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 14px 18px;
  background: white;
  border-radius: 12px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  background: #7ed6d4;
  border-radius: 50%;
  animation: typingBounce 1.4s infinite;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typingBounce {
  0%, 60%, 100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-10px);
  }
}

/* 输入区域 */
.chat-input-section {
  padding: 16px 24px 20px;
  background: white;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
  flex-shrink: 0;
}

.input-wrapper {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  margin-bottom: 8px;
}

.message-input {
  flex: 1;
}

.message-input :deep(.el-textarea__inner) {
  background: #f7f9fc;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 14px;
  resize: none;
  transition: all 0.3s ease;
}

.message-input :deep(.el-textarea__inner:hover) {
  border-color: #7ed6d4;
  background: white;
}

.message-input :deep(.el-textarea__inner:focus) {
  border-color: #7ed6d4;
  background: white;
  box-shadow: 0 0 0 3px rgba(126, 214, 212, 0.1);
}

.send-btn {
  padding: 12px 28px;
  height: auto;
  font-weight: 500;
  font-size: 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: white;
  transition: all 0.3s ease;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 6px;
}

.send-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.input-tips {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
}

.tip-text {
  font-size: 12px;
  color: #999;
}

/* 滚动条 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

/* 响应式 */
@media (max-width: 768px) {
  .chat-sidebar {
    position: absolute;
    left: 0;
    top: 60px;
    bottom: 0;
    z-index: 100;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
  }

  .suggestion-cards {
    grid-template-columns: 1fr;
  }

  .message-bubble {
    max-width: 85%;
  }
}
</style>

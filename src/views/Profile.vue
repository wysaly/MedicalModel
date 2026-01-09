<template>
  <div class="profile-page">
    <!-- 顶部导航栏 -->
    <div class="profile-navbar">
      <div class="navbar-left">
        <el-button type="text" @click="goDiagnosis" class="nav-btn">
          <span>📊 诊断</span>
        </el-button>
      </div>
      <div class="navbar-center">
        <h1 class="navbar-title">个人中心</h1>
      </div>
      <div class="navbar-right">
        <el-button type="text" @click="goChat" class="nav-btn">
          <span>💬 对话</span>
        </el-button>
      </div>
    </div>

    <!-- 内容区域 -->
    <div class="profile-content">
      <div class="profile-container">
        <!-- 用户信息卡片 -->
        <el-card class="profile-info-card">
          <div class="user-profile-header">
            <!-- 头像区域 -->
            <div class="avatar-section">
              <el-upload
                class="avatar-uploader"
                :show-file-list="false"
                :before-upload="beforeAvatarUpload"
                :http-request="handleAvatarUpload"
                accept="image/*"
              >
                <img v-if="userInfo.avatarUrl" :src="userInfo.avatarUrl" class="avatar" />
                <div v-else class="avatar-placeholder">
                  <el-icon :size="50"><UserFilled /></el-icon>
                </div>
                <div class="avatar-overlay">
                  <el-icon :size="24"><Camera /></el-icon>
                  <span>更换头像</span>
                </div>
              </el-upload>
            </div>

            <!-- 基本信息显示 -->
            <div class="user-basic-info">
              <h2 class="username">{{ userInfo.username || '用户' }}</h2>
              <p class="user-id">ID: {{ userInfo.userId || '---' }}</p>
            </div>
          </div>

          <!-- 详细信息 -->
          <div class="user-details">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Message /></el-icon>
                <span>邮箱</span>
              </div>
              <div class="detail-value" v-if="!isEditing">
                {{ userInfo.email || '未设置' }}
              </div>
              <el-input v-else v-model="editForm.email" placeholder="请输入邮箱" />
            </div>

            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Iphone /></el-icon>
                <span>手机号</span>
              </div>
              <div class="detail-value" v-if="!isEditing">
                {{ userInfo.phone || '未设置' }}
              </div>
              <el-input v-else v-model="editForm.phone" placeholder="请输入手机号" />
            </div>

            <div class="detail-item">
              <div class="detail-label">
                <el-icon><User /></el-icon>
                <span>用户名</span>
              </div>
              <div class="detail-value" v-if="!isEditing">
                {{ userInfo.username || '未设置' }}
              </div>
              <el-input v-else v-model="editForm.username" placeholder="请输入用户名" />
            </div>

            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Clock /></el-icon>
                <span>注册时间</span>
              </div>
              <div class="detail-value">
                {{ userInfo.createTime || '---' }}
              </div>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="action-buttons">
            <el-button 
              v-if="!isEditing" 
              type="primary" 
              @click="startEdit"
              class="edit-btn"
            >
              <el-icon><Edit /></el-icon>
              编辑资料
            </el-button>
            <template v-else>
              <el-button @click="cancelEdit" class="cancel-btn">取消</el-button>
              <el-button type="primary" @click="saveEdit" :loading="saving" class="save-btn">
                保存修改
              </el-button>
            </template>
          </div>
        </el-card>
        
        <!-- 诊断历史卡片 -->
        <el-card class="diagnosis-history-card">
          <template #header>
            <div class="card-header">
              <el-icon><Document /></el-icon>
              <span>诊断历史</span>
            </div>
          </template>
          
          <el-table :data="diagnosisHistory" v-loading="historyLoading" stripe>
            <el-table-column prop="detectionRecordId" label="记录ID" width="100" />
            <el-table-column prop="diagnosis" label="诊断摘要" show-overflow-tooltip>
              <template #default="{ row }">
                {{ row.diagnosis?.substring(0, 50) || '---' }}...
              </template>
            </el-table-column>
            <el-table-column prop="createTime" label="诊断时间" width="180" />
            <el-table-column label="操作" width="120" align="center">
              <template #default="{ row }">
                <el-button type="primary" size="small" @click="viewDetail(row.detectionRecordId)">
                  查看详情
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!historyLoading && diagnosisHistory.length === 0" description="暂无诊断记录" />
        </el-card>
        
        <!-- 登出按钮 -->
        <el-button type="danger" @click="handleLogout" class="logout-btn">
          <el-icon><SwitchButton /></el-icon>
          退出登录
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/stores/user'
import { aiApi, userApi } from '@/utils/api'
import { Camera, Clock, Document, Edit, Iphone, Message, SwitchButton, User, UserFilled } from '@element-plus/icons-vue'
import type { UploadRequestOptions } from 'element-plus'
import { ElLoading, ElMessage, ElMessageBox } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const userStore = useUserStore()
const diagnosisHistory = ref<any[]>([])
const historyLoading = ref(false)
const isEditing = ref(false)
const saving = ref(false)

// 用户信息
const userInfo = reactive({
  userId: null,
  username: '',
  email: '',
  phone: '',
  avatarUrl: '',
  createTime: ''
})

// 编辑表单
const editForm = reactive({
  username: '',
  email: '',
  phone: ''
})

onMounted(async () => {
  console.log('[Profile] 页面加载')
  await loadUserInfo()
  await loadDiagnosisHistory()
})

// 加载用户信息
const loadUserInfo = async () => {
  try {
    const response: any = await userApi.getUserInfo()
    if (response.data) {
      Object.assign(userInfo, response.data)
      console.log('[Profile] 用户信息加载成功:', userInfo)
    }
  } catch (error: any) {
    console.error('[Profile] 加载用户信息失败:', error)
  }
}

// 加载诊断历史
const loadDiagnosisHistory = async () => {
  historyLoading.value = true
  try {
    console.log('[Profile] 开始加载诊断历史')
    const response: any = await aiApi.getDetectionRecords({
      page: 1,
      pageSize: 10
    })
    console.log('[Profile] 诊断历史加载成功:', response)
    diagnosisHistory.value = response.data?.records || []
  } catch (error: any) {
    console.error('[Profile] 加载诊断历史失败:', error.message)
    diagnosisHistory.value = []
  } finally {
    historyLoading.value = false
  }
}

// 开始编辑
const startEdit = () => {
  isEditing.value = true
  editForm.username = userInfo.username
  editForm.email = userInfo.email
  editForm.phone = userInfo.phone
}

// 取消编辑
const cancelEdit = () => {
  isEditing.value = false
}

// 保存编辑
const saveEdit = async () => {
  if (!editForm.username || !editForm.email) {
    ElMessage.warning('用户名和邮箱不能为空')
    return
  }

  saving.value = true
  try {
    const response: any = await userApi.updateUser({
      userId: userInfo.userId,
      username: editForm.username,
      email: editForm.email,
      phone: editForm.phone,
      avatarUrl: userInfo.avatarUrl
    })
    
    if (response.data) {
      Object.assign(userInfo, response.data)
      ElMessage.success('保存成功')
      isEditing.value = false
    }
  } catch (error: any) {
    console.error('[Profile] 保存失败:', error)
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

// 头像上传前校验
const beforeAvatarUpload = (file: File) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB!')
    return false
  }
  return true
}

// 处理头像上传
const handleAvatarUpload = async (options: UploadRequestOptions) => {
  const loading = ElLoading.service({
    lock: true,
    text: '正在上传头像...',
    background: 'rgba(0, 0, 0, 0.7)'
  })

  try {
    const file = options.file as File
    const response: any = await userApi.uploadImage(file)
    
    let avatarUrl = ''
    if (typeof response.data === 'string') {
      avatarUrl = response.data
    } else if (response.data?.url) {
      avatarUrl = response.data.url
    } else if (response.data?.imgUrl) {
      avatarUrl = response.data.imgUrl
    }

    if (avatarUrl) {
      // 更新用户头像
      const updateResp: any = await userApi.updateUser({
        userId: userInfo.userId,
        username: userInfo.username,
        email: userInfo.email,
        phone: userInfo.phone,
        avatarUrl: avatarUrl
      })

      if (updateResp.data) {
        userInfo.avatarUrl = updateResp.data.avatarUrl || avatarUrl
        ElMessage.success('头像更新成功')
      }
    } else {
      ElMessage.error('上传失败，未获取到图片URL')
    }
  } catch (error: any) {
    console.error('[Profile] 头像上传失败:', error)
    ElMessage.error('头像上传失败')
  } finally {
    loading.close()
  }
}

// 查看诊断详情
const viewDetail = (id: number) => {
  router.push('/diagnosis')
  // 可以通过路由参数传递 id，在诊断页面加载对应的历史记录
}

// 退出登录
const handleLogout = () => {
  ElMessageBox.confirm(
    '确定要退出登录吗？',
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
    .then(() => {
      userStore.logout()
      ElMessage.success('已退出登录')
      router.push('/login')
    })
    .catch(() => {})
}

const goDiagnosis = () => {
  router.push('/diagnosis')
}

const goChat = () => {
  router.push('/chat')
}
</script>

<style scoped>
.profile-page {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #b2e1e0 0%, #a8d8ea 100%);
  overflow: hidden;
}

/* 导航栏 */
.profile-navbar {
  height: 70px;
  background: rgba(255, 255, 255, 0.95);
  border-bottom: 2px solid rgba(126, 214, 212, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  backdrop-filter: blur(10px);
}

.navbar-left,
.navbar-right {
  flex: 1;
  display: flex;
  align-items: center;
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
  font-size: 24px;
  font-weight: bold;
  background: linear-gradient(135deg, #7ed6d4 0%, #52c41a 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}

.nav-btn {
  color: #7ed6d4;
  font-size: 16px;
  transition: all 0.3s ease;
}

.nav-btn:hover {
  color: #52c41a;
  transform: translateY(-2px);
}

/* 内容区域 */
.profile-content {
  flex: 1;
  overflow-y: auto;
  padding: 30px 20px;
}

.profile-container {
  max-width: 900px;
  margin: 0 auto;
}

/* 用户信息卡片 */
.profile-info-card {
  margin-bottom: 30px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border: none;
  background: white;
  overflow: hidden;
}

.profile-info-card :deep(.el-card__body) {
  padding: 0;
}

/* 用户头部区域 */
.user-profile-header {
  display: flex;
  align-items: center;
  padding: 40px 30px;
  background: linear-gradient(135deg, #7ed6d4 0%, #52c41a 100%);
  position: relative;
}

.user-profile-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320"><path fill="rgba(255,255,255,0.1)" d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path></svg>') no-repeat bottom;
  background-size: cover;
  opacity: 0.3;
}

/* 头像区域 */
.avatar-section {
  position: relative;
  z-index: 1;
}

.avatar-uploader {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  overflow: hidden;
  position: relative;
  cursor: pointer;
  border: 4px solid white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
}

.avatar-uploader:hover {
  transform: scale(1.05);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
}

.avatar-uploader:hover .avatar-overlay {
  opacity: 1;
}

.avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f0f0f0, #e0e0e0);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  opacity: 0;
  transition: opacity 0.3s ease;
  gap: 5px;
}

.avatar-overlay span {
  font-size: 12px;
}

/* 基本信息 */
.user-basic-info {
  margin-left: 25px;
  color: white;
  z-index: 1;
  flex: 1;
}

.username {
  font-size: 28px;
  font-weight: bold;
  margin: 0 0 8px 0;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.user-id {
  font-size: 14px;
  margin: 0;
  opacity: 0.9;
}

/* 详细信息 */
.user-details {
  padding: 30px;
}

.detail-item {
  display: flex;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid #f0f0f0;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-label {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 120px;
  font-weight: 600;
  color: #666;
  font-size: 15px;
}

.detail-label .el-icon {
  color: #7ed6d4;
  font-size: 18px;
}

.detail-value {
  flex: 1;
  color: #333;
  font-size: 15px;
}

.detail-item .el-input {
  flex: 1;
}

/* 操作按钮 */
.action-buttons {
  padding: 20px 30px 30px;
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.edit-btn,
.save-btn,
.cancel-btn {
  min-width: 120px;
  height: 40px;
  font-size: 15px;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.edit-btn {
  background: linear-gradient(135deg, #7ed6d4, #52c41a);
  border: none;
  color: white;
}

.edit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(126, 214, 212, 0.4);
}

.save-btn {
  background: linear-gradient(135deg, #52c41a, #73d13d);
  border: none;
}

.save-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(82, 196, 26, 0.4);
}

/* 诊断历史卡片 */
.diagnosis-history-card {
  margin-bottom: 25px;
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  border: none;
  background: white;
}

.diagnosis-history-card :deep(.el-card__header) {
  border-bottom: 2px solid #f0f0f0;
  padding: 20px 25px;
  background: #fafafa;
}

.diagnosis-history-card :deep(.el-card__body) {
  padding: 25px;
}

.card-header {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-header .el-icon {
  color: #7ed6d4;
  font-size: 20px;
}

.diagnosis-history-card :deep(.el-table) {
  font-size: 14px;
}

.diagnosis-history-card :deep(.el-table th) {
  background: #f5f7fa;
  color: #666;
  font-weight: 600;
}

.diagnosis-history-card :deep(.el-table td) {
  padding: 16px 0;
}

/* 登出按钮 */
.logout-btn {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 12px;
  background: linear-gradient(135deg, #ff4d4f, #ff7875);
  border: none;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(255, 77, 79, 0.2);
}

.logout-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(255, 77, 79, 0.3);
}

/* 滚动条 */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(126, 214, 212, 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(126, 214, 212, 0.6);
}

/* 响应式 */
@media (max-width: 768px) {
  .user-profile-header {
    flex-direction: column;
    text-align: center;
    padding: 30px 20px;
  }

  .user-basic-info {
    margin-left: 0;
    margin-top: 15px;
  }

  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .detail-label {
    min-width: auto;
  }

  .action-buttons {
    flex-direction: column;
  }

  .edit-btn,
  .save-btn,
  .cancel-btn {
    width: 100%;
  }
}
</style>

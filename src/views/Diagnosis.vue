<template>
  <div class="diagnosis-page">
    <!-- 顶部导航栏 -->
    <div class="diagnosis-navbar">
      <div class="navbar-left">
        <h1 class="navbar-title">AI医学影像诊断系统</h1>
      </div>
      <div class="navbar-right">
        <el-button type="text" @click="showHistoryDrawer = true" class="nav-btn">
          <span>📋 历史记录</span>
        </el-button>
        <el-divider direction="vertical" />
        <el-button type="text" @click="goChatPage" class="nav-btn">
          <span>对话</span>
        </el-button>
        <el-divider direction="vertical" />
        <el-button type="text" @click="goProfile" class="nav-btn">
          <span>个人中心</span>
        </el-button>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="diagnosis-main">
      <!-- 左侧：图片上传和预览 -->
      <div class="diagnosis-left">
        <el-card class="upload-card">
          <template #header>
            <div class="card-header">
              <span>📁 上传医学影像</span>
            </div>
          </template>

          <!-- 患者信息输入：性别、年龄、症状描述 -->
          <div class="patient-inputs">
            <div class="input-item">
              <label class="input-label">性别</label>
              <el-select v-model="sex" placeholder="选择性别" class="full-width">
                <el-option label="女" :value="0" />
                <el-option label="男" :value="1" />
              </el-select>
            </div>

            <div class="input-item">
              <label class="input-label">年龄</label>
              <el-input-number v-model="age" :min="0" :max="150" class="full-width" />
            </div>

            <div class="input-item">
              <label class="input-label">症状描述</label>
              <el-input 
                v-model="desc" 
                placeholder="请详细描述症状或患者信息"
                type="textarea"
                :rows="3"
              />
            </div>
          </div>

          <el-upload
            v-if="!selectedFile"
            class="image-upload"
            drag
            action="#"
            :auto-upload="false"
            :on-change="handleImageChange"
            accept="image/*"
          >
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">
              拖拽图片到此或<em>点击上传</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                支持 JPG、PNG 等格式，大小不超过 20MB
              </div>
            </template>
          </el-upload>

          <!-- 已选择文件的预览 -->
          <div v-else class="file-selected">
            <div class="image-preview">
              <img :src="imagePreviewUrl" alt="preview" />
            </div>
            <div class="file-info">
              <p class="file-name">📄 {{ selectedFile.name }}</p>
              <p class="file-size">大小: {{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB</p>
            </div>
            <div class="file-actions">
              <el-button @click="resetFile" type="info" size="small">清除</el-button>
              <el-button
                :loading="diagnosisLoading"
                type="primary"
                size="small"
                @click="startDiagnosis"
              >
                开始诊断
              </el-button>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 右侧：诊断结果 -->
      <div class="diagnosis-right">
        <el-card v-if="!diagnosisResult && !diagnosisLoading" class="empty-result">
          <div class="empty-state">
            <div class="empty-icon">🔍</div>
            <p>上传影像后，AI诊断结果将显示在这里</p>
          </div>
        </el-card>

        <el-card v-else-if="diagnosisLoading" class="loading-result">
          <div class="loading-state">
            <el-skeleton animated />
          </div>
        </el-card>

        <el-card v-else class="result-card">
          <template #header>
            <div class="card-header">
              <span>✅ 诊断结果</span>
            </div>
          </template>

          <div class="diagnosis-result">
            <div v-if="diagnosisResult.data" class="result-content">
              <!-- 原始图像 -->
              <div v-if="diagnosisResult.data.imgUrl" class="result-item">
                <span class="result-label">原始图像：</span>
                <div class="segment-image-wrapper">
                  <img 
                    :src="diagnosisResult.data.imgUrl" 
                    alt="original"
                    class="segment-image"
                  />
                </div>
              </div>

              <!-- 分析结果 -->
              <div class="result-item">
                <span class="result-label">AI分析结果：</span>
                <div class="analysis-box" v-html="markdownToHtml(diagnosisResult.data.analysisResult)"></div>
              </div>

              <!-- 合并图像 -->
              <div v-if="diagnosisResult.data.mergedImageUrl" class="result-item">
                <span class="result-label">合并图像：</span>
                <div class="segment-image-wrapper">
                  <img 
                    :src="diagnosisResult.data.mergedImageUrl" 
                    alt="merged"
                    class="segment-image"
                  />
                </div>
              </div>

              <!-- 二值掩码图像 -->
              <div v-if="diagnosisResult.data.binaryMaskUrl" class="result-item">
                <span class="result-label">二值掩码：</span>
                <div class="segment-image-wrapper">
                  <img 
                    :src="diagnosisResult.data.binaryMaskUrl" 
                    alt="binary mask"
                    class="segment-image"
                  />
                </div>
              </div>

              <!-- 创建时间 -->
              <div class="result-item">
                <span class="result-label">诊断时间：</span>
                <span class="result-value">{{ diagnosisResult.data.createTime }}</span>
              </div>

              <!-- 记录ID -->
              <div class="result-item">
                <span class="result-label">检测记录ID：</span>
                <span class="result-value">{{ diagnosisResult.data.detectionRecordId }}</span>
              </div>

              <!-- 内存ID -->
              <div class="result-item">
                <span class="result-label">会话ID：</span>
                <span class="result-value">{{ diagnosisResult.data.memoryId }}</span>
              </div>
            </div>

            <div v-else class="result-content">
              <div class="result-section">
                <h3>诊断详情</h3>
                <pre>{{ JSON.stringify(diagnosisResult, null, 2) }}</pre>
              </div>
            </div>

            <!-- 操作按钮 -->
            <div class="result-actions">
              <el-button @click="downloadResult" type="primary" size="small">
                📥 下载报告
              </el-button>
              <el-button @click="resetFile" type="info" size="small">
                🔄 重新诊断
              </el-button>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 历史记录抽屉 -->
    <el-drawer
      v-model="showHistoryDrawer"
      title="诊断历史记录"
      direction="rtl"
      size="50%"
    >
      <div class="history-container">
        <!-- 历史记录列表 -->
        <el-table 
          :data="historyRecords" 
          v-loading="historyLoading"
          @row-click="handleHistoryRowClick"
          class="history-table"
        >
          <el-table-column prop="detectionRecordId" label="记录ID" width="80" />
          <el-table-column prop="diagnosis" label="诊断摘要" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.diagnosis?.substring(0, 50) }}...
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="诊断时间" width="180" />
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-button 
                type="primary" 
                size="small" 
                @click.stop="loadHistoryDetail(row.detectionRecordId)"
              >
                查看
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页 -->
        <el-pagination
          v-model:current-page="historyPage"
          v-model:page-size="historyPageSize"
          :total="historyTotal"
          :page-sizes="[5, 10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadHistoryRecords"
          @size-change="loadHistoryRecords"
          class="history-pagination"
        />
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { aiApi, userApi } from '@/utils/api'
import { markdownToHtml } from '@/utils/markdown'
import { UploadFilled } from '@element-plus/icons-vue'
import { ElLoading, ElMessage } from 'element-plus'
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const selectedFile = ref<File | null>(null)
const imagePreviewUrl = ref('')
const uploadedImageUrl = ref<string>('') // 存储已上传的图片URL
const isUploading = ref(false) // 上传状态
const diagnosisLoading = ref(false)
const diagnosisResult = ref<any>(null)
const age = ref<number | null>(null)
const sex = ref<number | null>(null) // 0 female, 1 male
const desc = ref<string>('')

// 历史记录相关状态
const showHistoryDrawer = ref(false)
const historyRecords = ref<any[]>([])
const historyLoading = ref(false)
const historyPage = ref(1)
const historyPageSize = ref(10)
const historyTotal = ref(0)

const handleImageChange = async (file: any) => {
  const rawFile = file.raw as File
  selectedFile.value = rawFile
  
  // 创建图片预览
  const reader = new FileReader()
  reader.onload = (e) => {
    imagePreviewUrl.value = e.target?.result as string
  }
  reader.readAsDataURL(rawFile)
  
  // 立即上传图片
  isUploading.value = true
  try {
    console.log('[Diagnosis] 开始上传图片，文件:', rawFile.name)
    const uploadResp: any = await userApi.uploadImage(rawFile)
    console.log('[Diagnosis] 上传响应:', uploadResp)
    
    // 从响应中解析 imgUrl
    let imgUrl = ''
    if (typeof uploadResp.data === 'string') {
      imgUrl = uploadResp.data
    } else if (uploadResp.data && uploadResp.data.url) {
      imgUrl = uploadResp.data.url
    } else if (uploadResp.data && uploadResp.data.imgUrl) {
      imgUrl = uploadResp.data.imgUrl
    }
    
    if (imgUrl) {
      uploadedImageUrl.value = imgUrl
      ElMessage.success('图片上传成功')
      console.log('[Diagnosis] 图片URL:', imgUrl)
    } else {
      ElMessage.error('无法获取图片URL，请重新选择')
      selectedFile.value = null
      imagePreviewUrl.value = ''
    }
  } catch (error: any) {
    console.error('[Diagnosis] 上传失败:', error)
    ElMessage.error(error?.message || '图片上传失败')
    selectedFile.value = null
    imagePreviewUrl.value = ''
  } finally {
    isUploading.value = false
  }
}

const resetFile = () => {
  selectedFile.value = null
  imagePreviewUrl.value = ''
  uploadedImageUrl.value = ''
  diagnosisResult.value = null
}

const startDiagnosis = async () => {
  if (!uploadedImageUrl.value) {
    ElMessage.warning('请先上传图片')
    return
  }

  if (age.value === null || sex.value === null || desc.value.trim() === '') {
    ElMessage.warning('请填写性别、年龄和症状描述')
    return
  }

  diagnosisLoading.value = true
  try {
    const payload = {
      age: age.value,
      gender: sex.value,
      description: desc.value,
      imageUrl: uploadedImageUrl.value
    }

    console.log('[Diagnosis] 调用诊断接口，payload:', payload)
    const result = await aiApi.diagnosis(payload)
    console.log('[Diagnosis] 诊断结果:', result)
    diagnosisResult.value = result
    ElMessage.success('诊断完成')
  } catch (error: any) {
    console.error('[Diagnosis] 诊断失败:', error)
    ElMessage.error(error?.message || '诊断失败')
  } finally {
    diagnosisLoading.value = false
  }
}

const downloadResult = async () => {
  if (!diagnosisResult.value?.data) {
    ElMessage.error('无法生成报告')
    return
  }
  
  const loading = ElLoading.service({
    lock: true,
    text: '正在生成PDF报告...',
    background: 'rgba(0, 0, 0, 0.7)'
  })
  
  try {
    const { generateDiagnosisPDF } = await import('@/utils/pdf')
    
    await generateDiagnosisPDF(
      diagnosisResult.value.data.analysisResult,
      diagnosisResult.value.data.detectionRecordId,
      diagnosisResult.value.data.createTime,
      diagnosisResult.value.data.mergedImageUrl
    )
    
    ElMessage.success('报告已下载')
  } catch (error) {
    console.error('生成报告失败:', error)
    ElMessage.error('生成报告失败，请重试')
  } finally {
    loading.close()
  }
}

const goChatPage = () => {
  router.push('/chat')
}

const goProfile = () => {
  router.push('/profile')
}

// 加载历史记录列表
const loadHistoryRecords = async () => {
  historyLoading.value = true
  try {
    const response = await aiApi.getDetectionRecords({
      page: historyPage.value,
      pageSize: historyPageSize.value
    })
    
    if (response.data) {
      historyRecords.value = response.data.records || []
      historyTotal.value = response.data.total || 0
    }
  } catch (error: any) {
    console.error('[History] 加载历史记录失败:', error)
    ElMessage.error('加载历史记录失败')
  } finally {
    historyLoading.value = false
  }
}

// 加载历史记录详情
const loadHistoryDetail = async (id: number) => {
  const loading = ElLoading.service({
    lock: true,
    text: '正在加载历史记录...',
    background: 'rgba(0, 0, 0, 0.7)'
  })
  
  try {
    const response: any = await aiApi.getDetectionRecordDetail(String(id))
    
    if (response.data) {
      // 将历史记录数据填充到当前诊断结果中
      diagnosisResult.value = {
        code: response.code,
        message: response.message,
        data: response.data
      }
      
      // 关闭抽屉
      showHistoryDrawer.value = false
      
      ElMessage.success('历史记录已加载')
    }
  } catch (error: any) {
    console.error('[History] 加载历史详情失败:', error)
    ElMessage.error('加载历史详情失败')
  } finally {
    loading.close()
  }
}

// 表格行点击事件
const handleHistoryRowClick = (row: any) => {
  loadHistoryDetail(row.detectionRecordId)
}

// 监听抽屉打开，自动加载历史记录
watch(showHistoryDrawer, (newVal) => {
  if (newVal) {
    loadHistoryRecords()
  }
})
</script>

<style scoped>
.diagnosis-page {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #b2e1e0;
  overflow: hidden;
}

/* 导航栏样式 */
.diagnosis-navbar {
  height: 70px;
  background: rgba(255, 255, 255, 0.95);
  border-bottom: 2px solid rgba(126, 214, 212, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.navbar-left {
  flex: 1;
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

.navbar-right {
  display: flex;
  align-items: center;
  gap: 20px;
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

/* 主要内容区域 */
.diagnosis-main {
  flex: 1;
  display: flex;
  gap: 20px;
  padding: 20px;
  overflow: hidden;
}

/* 左侧：上传区域 */
.diagnosis-left {
  flex: 0 0 35%;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: visible;
  position: relative;
}

.upload-card {
  height: 100%;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(126, 214, 212, 0.2);
  overflow: visible;
}

.upload-card :deep(.el-card__header) {
  border-bottom: 2px solid rgba(126, 214, 212, 0.2);
  padding: 20px;
}

.upload-card :deep(.el-card__body) {
  padding: 20px;
  height: calc(100% - 70px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  overflow: visible;
}

.card-header {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.image-upload {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 15px;
}

.image-upload :deep(.el-upload-dragger) {
  width: 100%;
  height: 280px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/* 患者信息输入 */
.patient-inputs {
  width: 100%;
  max-width: 400px;
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.input-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.input-label {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.full-width {
  width: 100%;
}

.patient-inputs :deep(.el-input__wrapper) {
  background: #f5f7fa;
  border: 1px solid rgba(126, 214, 212, 0.2);
  border-radius: 8px;
  transition: all 0.3s ease;
}

.patient-inputs :deep(.el-input__wrapper:hover) {
  border-color: #7ed6d4;
  background: white;
}

.patient-inputs :deep(.el-input__wrapper.is-focus) {
  border-color: #7ed6d4;
  background: white;
  box-shadow: 0 0 0 2px rgba(126, 214, 212, 0.1);
}

.patient-inputs :deep(.el-select) {
  width: 100%;
  z-index: 1000;
}

.patient-inputs :deep(.el-select__popper) {
  z-index: 2000;
}

.patient-inputs :deep(.el-input-number) {
  width: 100%;
}

.patient-inputs :deep(.el-textarea__inner) {
  background: #f5f7fa;
  border-radius: 8px;
}

.image-upload :deep(.el-icon--upload) {
  margin-bottom: 10px;
}

.image-upload :deep(.el-upload__text) {
  text-align: center;
  font-size: 14px;
}

.image-upload :deep(.el-upload__tip) {
  margin-top: 0;
  color: #999;
  font-size: 12px;
  text-align: center;
  line-height: 1.5;
}

/* 文件已选择状态 */
.file-selected {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.image-preview {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  border-radius: 8px;
  overflow: hidden;
  min-height: 250px;
}

.image-preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.file-info {
  padding: 15px;
  background: #f9f9f9;
  border-radius: 8px;
  border-left: 4px solid #7ed6d4;
}

.file-name {
  margin: 0;
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.file-size {
  margin: 5px 0 0 0;
  color: #999;
  font-size: 12px;
}

.file-actions {
  display: flex;
  gap: 10px;
}

.file-actions :deep(.el-button) {
  flex: 1;
}

/* 右侧：结果区域 */
.diagnosis-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.empty-result,
.loading-result,
.result-card {
  height: 100%;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(126, 214, 212, 0.2);
}

.result-card :deep(.el-card__header) {
  border-bottom: 2px solid rgba(126, 214, 212, 0.2);
  padding: 20px;
}

.result-card :deep(.el-card__body) {
  padding: 20px;
  height: calc(100% - 70px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
}

.empty-icon {
  font-size: 60px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.loading-state {
  padding: 20px;
}

.diagnosis-result {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
  overflow-y: auto;
}

.result-content {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.result-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  background: white;
  border-radius: 8px;
  border-left: 4px solid #7ed6d4;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.result-label {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.result-value {
  color: #666;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
}

.analysis-box {
  color: #333;
  font-size: 14px;
  line-height: 1.8;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 6px;
  word-break: break-word;
  white-space: pre-wrap;
}

/* Markdown渲染样式 */
.analysis-box :deep(h1),
.analysis-box :deep(h2),
.analysis-box :deep(h3),
.analysis-box :deep(h4),
.analysis-box :deep(h5),
.analysis-box :deep(h6) {
  margin: 12px 0 8px 0;
  font-weight: 600;
  line-height: 1.5;
  color: #333;
}

.analysis-box :deep(h1) {
  font-size: 18px;
}

.analysis-box :deep(h2) {
  font-size: 16px;
}

.analysis-box :deep(h3) {
  font-size: 15px;
}

.analysis-box :deep(h4),
.analysis-box :deep(h5),
.analysis-box :deep(h6) {
  font-size: 14px;
}

.analysis-box :deep(p) {
  margin: 8px 0;
  line-height: 1.8;
}

.analysis-box :deep(ul),
.analysis-box :deep(ol) {
  margin: 8px 0;
  padding-left: 24px;
}

.analysis-box :deep(li) {
  margin: 4px 0;
  line-height: 1.6;
}

.analysis-box :deep(strong) {
  font-weight: 600;
  color: #222;
}

.analysis-box :deep(em) {
  font-style: italic;
}

.analysis-box :deep(code) {
  background: #e8eaed;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  color: #d63384;
}

.analysis-box :deep(pre) {
  background: #e8eaed;
  padding: 12px;
  border-radius: 4px;
  overflow-x: auto;
  margin: 8px 0;
}

.analysis-box :deep(pre code) {
  background: none;
  padding: 0;
  color: #333;
}

.analysis-box :deep(blockquote) {
  border-left: 4px solid #7ed6d4;
  padding-left: 12px;
  margin: 8px 0;
  color: #666;
  font-style: italic;
}

.analysis-box :deep(a) {
  color: #7ed6d4;
  text-decoration: none;
}

.analysis-box :deep(a:hover) {
  text-decoration: underline;
  color: #52c41a;
}

.analysis-box :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 8px 0;
}

.analysis-box :deep(th),
.analysis-box :deep(td) {
  border: 1px solid #ddd;
  padding: 8px 12px;
  text-align: left;
}

.analysis-box :deep(th) {
  background: #f5f7fa;
  font-weight: 600;
}

.segment-image-wrapper {
  width: 100%;
  height: auto;
  padding: 8px 0;
}

.segment-image {
  width: 100%;
  max-height: 300px;
  border-radius: 6px;
  object-fit: contain;
}

.result-section {
  margin-bottom: 20px;
}

.result-section h3 {
  margin: 0 0 10px 0;
  color: #333;
  font-size: 14px;
  font-weight: 600;
}

.result-section pre {
  margin: 0;
  padding: 10px;
  background: white;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
  overflow-x: auto;
  color: #333;
}

.result-actions {
  display: flex;
  gap: 10px;
  padding-top: 15px;
  border-top: 1px solid #f0f0f0;
}

.result-actions :deep(.el-button) {
  flex: 1;
}

/* 响应式适配 */
@media (max-width: 1200px) {
  .diagnosis-main {
    flex-direction: column;
  }
  
  .diagnosis-left {
    flex: 0 0 45%;
  }
  
  .diagnosis-right {
    flex: 1;
  }
}

/* URL链接样式 */
.url-link {
  color: #0066cc;
  text-decoration: none;
  word-break: break-all;
  transition: all 0.3s ease;
  font-size: 14px;
  line-height: 1.6;
}

.url-link:hover {
  color: #004399;
  text-decoration: underline;
}

/* 历史记录抽屉样式 */
.history-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.history-table {
  flex: 1;
  margin-bottom: 20px;
}

.history-table :deep(.el-table__row) {
  cursor: pointer;
}

.history-table :deep(.el-table__row:hover) {
  background-color: #f5f7fa;
}

.history-pagination {
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

/* 滚动条美化 */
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
</style>

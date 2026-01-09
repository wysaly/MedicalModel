import { ElMessage } from 'element-plus'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { userApi } from '../utils/api'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem('token') || '')
  const userInfo = ref<any>(null)
  const isLoggedIn = ref<boolean>(!!token.value)

  const login = async (credentials: { username: string; password: string }) => {
    try {
      console.log('[Login] 开始登录，用户名:', credentials.username)
      const response = await userApi.login(credentials)
      console.log('[Login] 登录响应:', response)
      
      // 从响应中获取 token，token 直接在 data 字段中作为字符串
      const tokenValue = response.data
      console.log('[Login] 获取到的 token:', tokenValue)
      
      if (!tokenValue) {
        throw new Error('未获取到 token')
      }
      
      token.value = tokenValue
      isLoggedIn.value = true
      localStorage.setItem('token', token.value)
      console.log('[Login] token 已保存，登录状态已更新')
      
      // 后续页面加载时再获取完整用户信息
      console.log('[Login] 登录完成')
      
      return { success: true }
    } catch (error: any) {
      console.error('[Login] 登录失败:', error.message)
      // 只有在确实出现错误时才弹窗
      if (error.message === '未获取到 token') {
        ElMessage.error('服务器返回数据格式错误')
      } else {
        ElMessage.error(error.message || '登录失败')
      }
      return { success: false, message: error.message }
    }
  }

  const register = async (data: { username: string; password: string; email: string }) => {
    try {
      console.log('[Register] 开始注册，用户名:', data.username)
      const response = await userApi.register({
        username: data.username,
        password: data.password,
        email: data.email
      })
      console.log('[Register] 注册响应:', response)
      ElMessage.success('注册成功，请登录')
      return { success: true }
    } catch (error: any) {
      console.error('[Register] 注册失败:', error.message)
      ElMessage.error(error.message || '注册失败')
      return { success: false, message: error.message }
    }
  }

  const getUserInfo = async () => {
    try {
      const response = await userApi.getUserInfo()
      userInfo.value = response.data || response
      return response
    } catch (error: any) {
      console.error('获取用户信息失败', error)
      return null
    }
  }

  const updateUser = async (data: any) => {
    try {
      await userApi.updateUser(data)
      await getUserInfo()
      ElMessage.success('更新成功')
      return { success: true }
    } catch (error: any) {
      ElMessage.error('更新失败')
      return { success: false, message: error.message }
    }
  }

  const logout = () => {
    token.value = ''
    userInfo.value = null
    isLoggedIn.value = false
    localStorage.removeItem('token')
    userApi.logout().catch(() => {})
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    login,
    register,
    getUserInfo,
    updateUser,
    logout
  }
})

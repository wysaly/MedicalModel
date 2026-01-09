import type { AxiosInstance, AxiosRequestConfig } from 'axios'
import axios from 'axios'
import { ElMessage } from 'element-plus'

const BASE_URL = 'http://10.141.47.32:8080'

const service: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000
})

// 标记是否正在处理 401，防止循环调用
let is401Handling = false

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    // 动态获取 token，避免循环导入
    const token = localStorage.getItem('token')
    
    if (token) {
      config.headers.Authorization = `${token}`
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    const data = response.data
    console.log('[API Response]', data)
    
    // 假设后端返回格式：{ code, message, data }
    // code "0" 表示错误，"200" 或 "1" 表示成功
    const code = String(data.code)
    if (code === '200' || code === '1' || data.success === true) {
      console.log('[API Success]', data)
      return data
    } else {
      console.error('[API Error]', data.message)
      // 不要在拦截器中弹窗，让调用方处理
      return Promise.reject(new Error(data.message || '请求失败'))
    }
  },
  (error) => {
    console.error('[Request Error]', error.message, error.response?.status)
    
    // 处理 401 未授权错误
    if (error.response?.status === 401 && !is401Handling) {
      is401Handling = true
      
      console.warn('[401 Error] Token 失效，正在清除并跳转到登录')
      
      // 清除 token
      localStorage.removeItem('token')
      
      // 显示错误信息
      ElMessage.error('登录已过期，请重新登录')
      
      // // 重定向到登录页面
      // setTimeout(() => {
      //   window.location.href = '/login'
      // }, 1000)
      
      // 重置标记
      setTimeout(() => {
        is401Handling = false
      }, 1500)
    }
    
    return Promise.reject(error)
  }
)

export const request = (config: AxiosRequestConfig) => {
  return service(config)
}

export const uploadFile = (url: string, file: File, fieldName: string = 'file') => {
  const formData = new FormData()
  formData.append(fieldName, file)
  
  return request({
    url,
    method: 'POST',
    data: formData
  })
}

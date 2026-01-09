import { request, uploadFile } from './request'

export const userApi = {
  login: (data: any) => request({
    url: '/user/user/login',
    method: 'POST',
    data
  }),
  
  register: (data: any) => request({
    url: '/user/user/register',
    method: 'POST',
    data
  }),
  
  getUserInfo: () => request({
    url: '/user/user/getUserInfo',
    method: 'GET'
  }),
  
  updateUser: (data: any) => request({
    url: '/user/user/updateUser',
    method: 'POST',
    data
  }),
  
  logout: () => request({
    url: '/user/user/logout',
    method: 'POST'
  }),
  
  uploadImage: (file: File) => uploadFile('/common/file/upload/image', file, 'image')
}

export const aiApi = {
  classify: (file: File) => uploadFile('/user/ai/classify', file),
  
  segment: (file: File) => uploadFile('/user/ai/segment', file),
  
  diagnosis: (data: any) => request({
    url: '/user/ai/diagnosis',
    method: 'POST',
    data
  }),
  
  getDetectionRecords: (data: any) => request({
    url: '/user/ai/detectionRecodePageQuery',
    method: 'POST',
    data
  }),
  
  getDetectionRecordDetail: (id: string) => request({
    url: `/user/ai/detectionRecodeDetail/${id}`,
    method: 'GET'
  }),
  
  chat: (memoryId: string, question: string) => request({
    url: '/user/ai/chat',
    method: 'POST',
    data: {
      memoryId,
      question
    },
    headers: {
      'Content-Type': 'application/json'
    }
  }),
  
  chatRecodePageQuery: (params: any) => request({
    url: '/user/ai/chatRecodePageQuery',
    method: 'POST',
    data: params
  }),
  
  chatRecodeDetail: (memoryId: string) => request({
    url: `/user/ai/chatRecodeDetail/${memoryId}`,
    method: 'GET'
  })
}

import type { RouteRecordRaw } from 'vue-router'
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/diagnosis'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/diagnosis',
    name: 'Diagnosis',
    component: () => import('../views/Diagnosis.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/chat',
    name: 'Chat',
    component: () => import('../views/Chat.vue'),
    meta: { requiresAuth: false}
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('../views/Profile.vue'),
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  console.log(`[Router Guard] 导航从 ${from.path} 到 ${to.path}, isLoggedIn: ${userStore.isLoggedIn}, token: ${!!userStore.token}`)
  
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    console.warn(`[Router Guard] 页面 ${to.path} 需要认证，但用户未登录，跳转到登录页面`)
    next('/login')
  } else if (to.path === '/login' && userStore.isLoggedIn) {
    console.info(`[Router Guard] 用户已登录，跳转到诊断页面`)
    next('/diagnosis')
  } else {
    console.log(`[Router Guard] 允许导航`)
    next()
  }
})

export default router

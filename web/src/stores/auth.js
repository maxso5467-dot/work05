import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const token = ref(localStorage.getItem('token') || '')
  const loading = ref(false)
  const error = ref('')

  const isLoggedIn = computed(() => !!token.value)

  // 注册
  async function register(username, email, password) {
    loading.value = true
    error.value = ''
    try {
      const res = await api.post('/users/register', { username, email, password })
      setAuth(res.data.token, res.data.user)
      return res
    } catch (err) {
      error.value = err.message || '注册失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 登录
  async function login(username, password) {
    loading.value = true
    error.value = ''
    try {
      const res = await api.post('/users/login', { username, password })
      setAuth(res.data.token, res.data.user)
      return res
    } catch (err) {
      error.value = err.message || '登录失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 退出
  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  // 保存认证信息
  function setAuth(t, u) {
    token.value = t
    user.value = u
    localStorage.setItem('token', t)
    localStorage.setItem('user', JSON.stringify(u))
  }

  return { user, token, loading, error, isLoggedIn, register, login, logout, setAuth }
})

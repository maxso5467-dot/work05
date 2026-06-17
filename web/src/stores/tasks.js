import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../api'

export const useTaskStore = defineStore('tasks', () => {
  const list = ref([])
  const total = ref(0)
  const page = ref(1)
  const totalPages = ref(1)
  const stats = ref({ total: 0, done: 0, pending: 0, overdue: 0 })
  const loading = ref(false)
  const error = ref('')

  // 获取任务列表
  async function fetchTasks(params = {}) {
    loading.value = true
    error.value = ''
    try {
      const res = await api.get('/tasks', { params })
      list.value = res.data.list
      total.value = res.data.total
      page.value = res.data.page
      totalPages.value = res.data.totalPages
    } catch (err) {
      error.value = err.message || '加载失败'
    } finally {
      loading.value = false
    }
  }

  // 获取统计
  async function fetchStats() {
    try {
      const res = await api.get('/tasks/stats')
      stats.value = res.data
    } catch (err) {
      // 静默失败
    }
  }

  // 创建任务
  async function createTask(data) {
    const res = await api.post('/tasks', data)
    return res
  }

  // 获取单个任务
  async function getTask(id) {
    const res = await api.get(`/tasks/${id}`)
    return res.data
  }

  // 更新任务
  async function updateTask(id, data) {
    const res = await api.put(`/tasks/${id}`, data)
    return res
  }

  // 删除任务
  async function deleteTask(id) {
    const res = await api.delete(`/tasks/${id}`)
    return res
  }

  // 批量操作
  async function batchAction(ids, action) {
    const res = await api.patch('/tasks/batch', { ids, action })
    return res
  }

  return {
    list, total, page, totalPages, stats, loading, error,
    fetchTasks, fetchStats, createTask, getTask, updateTask, deleteTask, batchAction,
  }
})

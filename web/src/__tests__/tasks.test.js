import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// Mock the api module
vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}))

import { useTaskStore } from '../stores/tasks'
import api from '../api'

const mockTasks = [
  { _id: '1', title: 'Task 1', status: 'pending', priority: 'high', dueDate: null },
  { _id: '2', title: 'Task 2', status: 'done', priority: 'medium', dueDate: null },
  { _id: '3', title: 'Task 3', status: 'pending', priority: 'low', dueDate: null },
]

const mockStats = { total: 10, done: 4, pending: 5, overdue: 1 }

describe('Task Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('state', () => {
    it('initializes with default values', () => {
      const store = useTaskStore()
      expect(store.list).toEqual([])
      expect(store.total).toBe(0)
      expect(store.page).toBe(1)
      expect(store.totalPages).toBe(1)
      expect(store.stats).toEqual({ total: 0, done: 0, pending: 0, overdue: 0 })
      expect(store.loading).toBe(false)
      expect(store.error).toBe('')
    })
  })

  describe('fetchTasks', () => {
    it('fetches task list and updates state', async () => {
      const store = useTaskStore()
      api.get.mockResolvedValueOnce({
        data: { list: mockTasks, total: 3, page: 1, totalPages: 1 },
      })

      await store.fetchTasks()

      expect(store.list).toEqual(mockTasks)
      expect(store.total).toBe(3)
      expect(store.page).toBe(1)
      expect(store.totalPages).toBe(1)
      expect(store.loading).toBe(false)
      expect(api.get).toHaveBeenCalledWith('/tasks', { params: {} })
    })

    it('passes filter params to the API', async () => {
      const store = useTaskStore()
      api.get.mockResolvedValueOnce({
        data: { list: [], total: 0, page: 1, totalPages: 1 },
      })

      await store.fetchTasks({ status: 'done', keyword: 'hello' })

      expect(api.get).toHaveBeenCalledWith('/tasks', {
        params: { status: 'done', keyword: 'hello' },
      })
    })

    it('handles fetch failure', async () => {
      const store = useTaskStore()
      api.get.mockRejectedValueOnce({ message: '服务器错误' })

      await store.fetchTasks()

      expect(store.error).toBe('服务器错误')
      expect(store.loading).toBe(false)
    })
  })

  describe('fetchStats', () => {
    it('fetches stats and updates state', async () => {
      const store = useTaskStore()
      api.get.mockResolvedValueOnce({ data: mockStats })

      await store.fetchStats()

      expect(store.stats).toEqual(mockStats)
      expect(api.get).toHaveBeenCalledWith('/tasks/stats')
    })

    it('handles stats failure silently', async () => {
      const store = useTaskStore()
      api.get.mockRejectedValueOnce(new Error('Network error'))

      await store.fetchStats()

      // Stats should remain unchanged on failure
      expect(store.stats).toEqual({ total: 0, done: 0, pending: 0, overdue: 0 })
    })
  })

  describe('createTask', () => {
    it('creates a task via API', async () => {
      const store = useTaskStore()
      const newTask = { title: 'New Task', priority: 'high', status: 'pending' }
      api.post.mockResolvedValueOnce({ data: { _id: '4', ...newTask } })

      const res = await store.createTask(newTask)

      expect(res.data).toMatchObject(newTask)
      expect(api.post).toHaveBeenCalledWith('/tasks', newTask)
    })
  })

  describe('getTask', () => {
    it('returns a single task', async () => {
      const store = useTaskStore()
      api.get.mockResolvedValueOnce({ data: mockTasks[0] })

      const task = await store.getTask('1')

      expect(task).toEqual(mockTasks[0])
      expect(api.get).toHaveBeenCalledWith('/tasks/1')
    })
  })

  describe('updateTask', () => {
    it('updates a task via API', async () => {
      const store = useTaskStore()
      const updates = { status: 'done' }
      api.put.mockResolvedValueOnce({ data: { _id: '1', status: 'done' } })

      const res = await store.updateTask('1', updates)

      expect(res.data.status).toBe('done')
      expect(api.put).toHaveBeenCalledWith('/tasks/1', updates)
    })
  })

  describe('deleteTask', () => {
    it('deletes a task via API', async () => {
      const store = useTaskStore()
      api.delete.mockResolvedValueOnce({ data: { message: 'ok' } })

      const res = await store.deleteTask('1')

      expect(res.data.message).toBe('ok')
      expect(api.delete).toHaveBeenCalledWith('/tasks/1')
    })
  })

  describe('batchAction', () => {
    it('sends batch action to API', async () => {
      const store = useTaskStore()
      api.patch.mockResolvedValueOnce({ data: { modifiedCount: 2 } })

      const res = await store.batchAction(['1', '2'], 'done')

      expect(res.data.modifiedCount).toBe(2)
      expect(api.patch).toHaveBeenCalledWith('/tasks/batch', {
        ids: ['1', '2'],
        action: 'done',
      })
    })
  })
})

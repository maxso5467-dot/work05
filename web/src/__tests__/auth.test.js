import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// Mock the api module before importing the store
vi.mock('../api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}))

import { useAuthStore } from '../stores/auth'
import api from '../api'

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  describe('state', () => {
    it('initializes with empty state', () => {
      const auth = useAuthStore()
      expect(auth.user).toBeNull()
      expect(auth.token).toBe('')
      expect(auth.loading).toBe(false)
      expect(auth.error).toBe('')
      expect(auth.isLoggedIn).toBe(false)
    })

    it('restores user and token from localStorage', () => {
      const fakeUser = { username: 'testuser', email: 'test@test.com' }
      localStorage.setItem('user', JSON.stringify(fakeUser))
      localStorage.setItem('token', 'fake-token-123')

      const auth = useAuthStore()
      expect(auth.user).toEqual(fakeUser)
      expect(auth.token).toBe('fake-token-123')
      expect(auth.isLoggedIn).toBe(true)
    })
  })

  describe('login', () => {
    it('logs in successfully and stores token', async () => {
      const auth = useAuthStore()
      const fakeResponse = {
        data: {
          token: 'login-token',
          user: { username: 'alice', email: 'alice@test.com' },
        },
      }
      api.post.mockResolvedValueOnce(fakeResponse)

      await auth.login('alice', 'password123')

      expect(auth.token).toBe('login-token')
      expect(auth.user).toEqual({ username: 'alice', email: 'alice@test.com' })
      expect(auth.isLoggedIn).toBe(true)
      expect(localStorage.getItem('token')).toBe('login-token')
      expect(auth.loading).toBe(false)
      expect(auth.error).toBe('')
    })

    it('handles login failure', async () => {
      const auth = useAuthStore()
      api.post.mockRejectedValueOnce({ message: '密码错误' })

      await expect(auth.login('alice', 'wrong')).rejects.toBeDefined()
      expect(auth.error).toBe('密码错误')
      expect(auth.isLoggedIn).toBe(false)
      expect(auth.loading).toBe(false)
    })
  })

  describe('register', () => {
    it('registers successfully', async () => {
      const auth = useAuthStore()
      const fakeResponse = {
        data: {
          token: 'reg-token',
          user: { username: 'bob', email: 'bob@test.com' },
        },
      }
      api.post.mockResolvedValueOnce(fakeResponse)

      await auth.register('bob', 'bob@test.com', 'pass123')

      expect(auth.token).toBe('reg-token')
      expect(auth.user).toEqual({ username: 'bob', email: 'bob@test.com' })
      expect(auth.isLoggedIn).toBe(true)
      expect(auth.loading).toBe(false)
      expect(auth.error).toBe('')
    })

    it('handles register failure', async () => {
      const auth = useAuthStore()
      api.post.mockRejectedValueOnce({ message: '用户名已存在' })

      await expect(
        auth.register('bob', 'bob@test.com', 'pass123'),
      ).rejects.toBeDefined()
      expect(auth.error).toBe('用户名已存在')
      expect(auth.isLoggedIn).toBe(false)
    })
  })

  describe('logout', () => {
    it('clears token and user', () => {
      localStorage.setItem('token', 'some-token')
      localStorage.setItem('user', JSON.stringify({ username: 'x' }))

      const auth = useAuthStore()
      // Re-init so it picks up localStorage
      expect(auth.isLoggedIn).toBe(true)

      auth.logout()

      expect(auth.token).toBe('')
      expect(auth.user).toBeNull()
      expect(auth.isLoggedIn).toBe(false)
      expect(localStorage.getItem('token')).toBeNull()
      expect(localStorage.getItem('user')).toBeNull()
    })
  })

  describe('setAuth', () => {
    it('persists token and user to localStorage', () => {
      const auth = useAuthStore()
      auth.setAuth('my-token', { username: 'charlie' })

      expect(auth.token).toBe('my-token')
      expect(auth.user).toEqual({ username: 'charlie' })
      expect(localStorage.getItem('token')).toBe('my-token')
      expect(JSON.parse(localStorage.getItem('user'))).toEqual({ username: 'charlie' })
    })
  })
})

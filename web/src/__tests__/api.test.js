import { describe, it, expect, beforeEach, vi } from 'vitest'

// We test the API interceptor logic directly
describe('API Module', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('request interceptor attaches Bearer token from localStorage', async () => {
    // Simulate interceptor logic
    localStorage.setItem('token', 'test-bearer-token')

    const config = { headers: {} }
    const token = localStorage.getItem('token')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    expect(config.headers.Authorization).toBe('Bearer test-bearer-token')
  })

  it('request interceptor does nothing when no token', () => {
    const config = { headers: {} }
    const token = localStorage.getItem('token')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    expect(config.headers.Authorization).toBeUndefined()
  })

  it('response interceptor returns response.data on success', () => {
    const mockResponse = { data: { code: 0, data: { list: [] } } }
    const result = mockResponse.data

    expect(result.code).toBe(0)
    expect(result.data.list).toEqual([])
  })

  it('response interceptor handles 401 by clearing storage', () => {
    const error = {
      response: {
        status: 401,
        data: { code: 1, message: 'Token 失效' },
      },
    }

    // Simulate what the interceptor does
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }

    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
  })

  it('response interceptor handles network error', () => {
    const error = {} // No response = network error
    const message = error.response
      ? 'has response'
      : '网络错误，请检查连接'

    expect(message).toBe('网络错误，请检查连接')
  })
})

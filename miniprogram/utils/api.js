// TaskFlow 微信小程序 — 统一请求封装
const app = getApp()

// 请求函数
function request(options) {
  return new Promise((resolve, reject) => {
    const { url, method = 'GET', data = {}, showLoading = true } = options

    if (showLoading) {
      wx.showNavigationBarLoading()
    }

    const header = {
      'Content-Type': 'application/json'
    }

    // 自动携带 Bearer Token
    const token = app.globalData.token
    if (token) {
      header['Authorization'] = 'Bearer ' + token
    }

    wx.request({
      url: app.globalData.apiBase + url,
      method,
      header,
      data,
      success(res) {
        if (showLoading) {
          wx.hideNavigationBarLoading()
        }

        // 401: Token 失效
        if (res.statusCode === 401) {
          app.clearAuth()
          wx.reLaunch({ url: '/pages/login/login' })
          reject({ code: 1, message: '登录已失效，请重新登录' })
          return
        }

        // 业务成功
        if (res.data && res.data.code === 0) {
          resolve(res.data)
          return
        }

        // 业务失败
        if (res.data && res.data.code === 1) {
          reject({ code: 1, message: res.data.message || '请求失败' })
          return
        }

        // HTTP 错误
        reject({
          code: 1,
          message: '请求失败（' + res.statusCode + '）'
        })
      },
      fail(err) {
        if (showLoading) {
          wx.hideNavigationBarLoading()
        }
        reject({
          code: 1,
          message: '网络错误，请检查网络连接'
        })
      }
    })
  })
}

// 便捷方法
const api = {
  get(url, data, showLoading) {
    return request({ url, method: 'GET', data, showLoading })
  },
  post(url, data, showLoading) {
    return request({ url, method: 'POST', data, showLoading })
  },
  put(url, data, showLoading) {
    return request({ url, method: 'PUT', data, showLoading })
  },
  del(url, data, showLoading) {
    return request({ url, method: 'DELETE', data, showLoading })
  },
  patch(url, data, showLoading) {
    return request({ url, method: 'PATCH', data, showLoading })
  }
}

module.exports = api

App({
  globalData: {
    token: '',
    userInfo: null,
    apiBase: 'http://127.0.0.1:3000/api'
  },

  onLaunch() {
    // 恢复登录状态
    const token = wx.getStorageSync('token')
    const raw = wx.getStorageSync('userInfo')
    let userInfo = null
    if (raw) {
      try {
        userInfo = typeof raw === 'string' ? JSON.parse(raw) : raw
      } catch (e) {
        userInfo = null
      }
    }
    if (token) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
    }
  },

  // 设置登录态
  setAuth(token, userInfo) {
    this.globalData.token = token
    this.globalData.userInfo = userInfo
    wx.setStorageSync('token', token)
    if (userInfo) {
      wx.setStorageSync('userInfo', JSON.stringify(userInfo))
    }
  },

  // 清除登录态
  clearAuth() {
    this.globalData.token = ''
    this.globalData.userInfo = null
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
  },

  // 检查是否登录
  isLoggedIn() {
    return !!this.globalData.token
  }
})

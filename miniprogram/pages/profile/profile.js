const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    user: null,
    stats: { total: 0, done: 0, pending: 0, overdue: 0 },
    // 修改密码
    showPwdModal: false,
    pwdForm: { oldPassword: '', newPassword: '', confirm: '' },
    pwdSubmitting: false
  },

  onLoad() {
    if (!app.isLoggedIn()) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.setData({ user: this.formatUser(app.globalData.userInfo) })
    this.loadStats()
  },

  onShow() {
    this.setData({ user: this.formatUser(app.globalData.userInfo) })
  },

  formatUser(u) {
    if (!u) return null
    const createdAt = u.createdAt
      ? new Date(u.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
      : ''
    return { ...u, _createdAt: createdAt }
  },

  async loadStats() {
    try {
      const res = await api.get('/tasks/stats', {}, false)
      this.setData({ stats: res.data })
    } catch (err) {
      // 静默失败
    }
  },

  // 修改密码
  openPwdModal() {
    this.setData({ showPwdModal: true })
  },
  closePwdModal() {
    this.setData({ showPwdModal: false, pwdForm: { oldPassword: '', newPassword: '', confirm: '' } })
  },
  onPwdInput(e) {
    const { field } = e.currentTarget.dataset
    const pwdForm = { ...this.data.pwdForm, [field]: e.detail.value }
    this.setData({ pwdForm })
  },
  async handleChangePwd() {
    const { oldPassword, newPassword, confirm } = this.data.pwdForm
    if (!oldPassword || !newPassword) {
      wx.showToast({ title: '请填写旧密码和新密码', icon: 'none' })
      return
    }
    if (newPassword !== confirm) {
      wx.showToast({ title: '两次新密码不一致', icon: 'none' })
      return
    }
    if (newPassword.length < 6) {
      wx.showToast({ title: '新密码至少6个字符', icon: 'none' })
      return
    }

    this.setData({ pwdSubmitting: true })
    try {
      await api.put('/users/password', { oldPassword, newPassword })
      wx.showToast({ title: '密码修改成功', icon: 'success' })
      this.closePwdModal()
    } catch (err) {
      wx.showToast({ title: err.message || '修改失败', icon: 'none' })
    } finally {
      this.setData({ pwdSubmitting: false })
    }
  },

  // 退出登录
  handleLogout() {
    wx.showModal({
      title: '退出确认',
      content: '确定要退出当前账号吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearAuth()
          wx.showToast({ title: '已退出', icon: 'none' })
          wx.reLaunch({ url: '/pages/login/login' })
        }
      }
    })
  },

})

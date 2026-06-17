const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    username: '',
    email: '',
    password: '',
    confirm: '',
    loading: false
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset
    this.setData({ [field]: e.detail.value })
  },

  async handleRegister() {
    const { username, email, password, confirm } = this.data
    if (!username || !email || !password) {
      wx.showToast({ title: '请填写所有必填字段', icon: 'none' })
      return
    }
    if (password !== confirm) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' })
      return
    }
    if (password.length < 6) {
      wx.showToast({ title: '密码至少6个字符', icon: 'none' })
      return
    }

    this.setData({ loading: true })
    try {
      const res = await api.post('/users/register', { username, email, password })
      app.setAuth(res.data.token, res.data.user)
      wx.showToast({ title: '注册成功', icon: 'success' })
      wx.reLaunch({ url: '/pages/index/index' })
    } catch (err) {
      wx.showToast({ title: err.message || '注册失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  goLogin() {
    wx.redirectTo({ url: '/pages/login/login' })
  }
})

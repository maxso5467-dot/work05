const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    isEdit: false,
    taskId: '',
    form: {
      title: '',
      description: '',
      dueDate: '',
      priority: 'medium',
      status: 'pending'
    },
    loading: true,
    submitting: false,
    notFound: false,
    priorities: [
      { value: 'high', label: '高', color: 'red' },
      { value: 'medium', label: '中', color: 'yellow' },
      { value: 'low', label: '低', color: 'blue' }
    ]
  },

  goBack() {
    wx.navigateBack()
  },

  onLoad(options) {
    if (!app.isLoggedIn()) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    if (options.id) {
      this.setData({ isEdit: true, taskId: options.id })
      wx.setNavigationBarTitle({ title: '编辑任务' })
      this.loadTask(options.id)
    } else {
      wx.setNavigationBarTitle({ title: '新建任务' })
      this.setData({ loading: false })
    }
  },

  async loadTask(id) {
    try {
      const res = await api.get('/tasks/' + id)
      const t = res.data
      this.setData({
        form: {
          title: t.title,
          description: t.description || '',
          dueDate: t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : '',
          priority: t.priority,
          status: t.status
        },
        loading: false
      })
    } catch (err) {
      this.setData({ loading: false })
      if (err.code === 1) {
        this.setData({ notFound: true })
      }
      wx.showToast({ title: err.message || '加载失败', icon: 'none' })
    }
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset
    const form = { ...this.data.form, [field]: e.detail.value }
    this.setData({ form })
  },

  onDateChange(e) {
    const form = { ...this.data.form, dueDate: e.detail.value }
    this.setData({ form })
  },

  onPriorityChange(e) {
    const { priority } = e.currentTarget.dataset
    const form = { ...this.data.form, priority }
    this.setData({ form })
  },

  toggleStatus() {
    const newStatus = this.data.form.status === 'done' ? 'pending' : 'done'
    const form = { ...this.data.form, status: newStatus }
    this.setData({ form })
  },

  async handleSubmit() {
    const { title, description, dueDate, priority, status } = this.data.form
    if (!title.trim()) {
      wx.showToast({ title: '请输入任务标题', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    const data = {
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || null,
      priority,
      status
    }

    try {
      if (this.data.isEdit) {
        await api.put('/tasks/' + this.data.taskId, data)
        wx.showToast({ title: '修改已保存', icon: 'success' })
      } else {
        await api.post('/tasks', data)
        wx.showToast({ title: '创建成功', icon: 'success' })
      }
      setTimeout(() => wx.navigateBack(), 500)
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  async handleDelete() {
    const res = await new Promise(r => {
      wx.showModal({
        title: '确认删除',
        content: '确定要删除该任务吗？此操作不可撤销。',
        success: s => r(s.confirm),
        fail: () => r(false)
      })
    })
    if (!res) return

    try {
      await api.del('/tasks/' + this.data.taskId)
      wx.showToast({ title: '已删除', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (err) {
      wx.showToast({ title: err.message || '删除失败', icon: 'none' })
    }
  }
})

const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    // 任务列表
    tasks: [],
    // 分页
    page: 1,
    totalPages: 1,
    total: 0,
    // 统计
    stats: { total: 0, done: 0, pending: 0, overdue: 0 },
    // 筛选
    activeFilter: 'all',
    filterTabs: [
      { key: 'all', label: '全部' },
      { key: 'pending', label: '未完成' },
      { key: 'done', label: '已完成' }
    ],
    keyword: '',
    // 批量选择
    selectMode: false,
    selectedIds: [],
    // 状态
    loading: true,
    hasMore: true,
    loadingMore: false,
    // 下拉刷新
    refreshing: false
  },

  onLoad() {
    this.checkAuth()
  },

  onShow() {
    // 如果已登录则加载数据
    if (app.isLoggedIn()) {
      this.loadFirstPage()
    }
  },

  checkAuth() {
    if (!app.isLoggedIn()) {
      wx.reLaunch({ url: '/pages/login/login' })
    }
  },

  // 首次加载（重置列表 + 统计）
  async loadFirstPage() {
    this.setData({ loading: true, page: 1 })
    try {
      await Promise.all([this.loadTasks(), this.loadStats()])
    } finally {
      this.setData({ loading: false, refreshing: false })
    }
  },

  // 加载任务列表
  async loadTasks() {
    const { activeFilter, keyword, page } = this.data
    const params = { page, pageSize: 20 }
    if (activeFilter !== 'all') params.status = activeFilter
    if (keyword) params.keyword = keyword

    try {
      const res = await api.get('/tasks', params, false)
      const list = (res.data.list || []).map(t => this.formatTask(t))
      const newTasks = page === 1 ? list : [...this.data.tasks, ...list]
      this.setData({
        tasks: newTasks,
        total: res.data.total || 0,
        totalPages: res.data.totalPages || 1,
        hasMore: page < res.data.totalPages
      })
    } catch (err) {
      if (page === 1) this.setData({ tasks: [] })
    }
  },

  // 加载统计
  async loadStats() {
    try {
      const res = await api.get('/tasks/stats', {}, false)
      this.setData({ stats: res.data })
    } catch (err) {
      // 静默失败
    }
  },

  // 刷新（下拉）
  async onPullDownRefresh() {
    this.setData({ page: 1, refreshing: true })
    await this.loadFirstPage()
    wx.stopPullDownRefresh()
  },

  // 加载更多
  async onReachBottom() {
    if (!this.data.hasMore || this.data.loadingMore) return
    this.setData({ loadingMore: true, page: this.data.page + 1 })
    await this.loadTasks()
    this.setData({ loadingMore: false })
  },

  // 筛选切换
  onFilterChange(e) {
    const { filter } = e.currentTarget.dataset
    if (filter !== this.data.activeFilter) {
      this.setData({ activeFilter: filter })
      this.loadFirstPage()
    }
  },

  // 搜索
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },
  onSearchConfirm() {
    this.loadFirstPage()
  },
  onSearchClear() {
    this.setData({ keyword: '' })
    this.loadFirstPage()
  },

  // 切换任务完成状态
  async toggleStatus(e) {
    const { id, status } = e.currentTarget.dataset
    const newStatus = status === 'done' ? 'pending' : 'done'
    try {
      await api.put('/tasks/' + id, { status: newStatus }, false)
      // 本地更新
      const tasks = this.data.tasks.map(t => {
        if (t._id === id) {
          return this.formatTask({ ...t, status: newStatus })
        }
        return t
      })
      this.setData({ tasks })
      this.loadStats()
      wx.showToast({ title: newStatus === 'done' ? '已完成' : '已重置', icon: 'success' })
    } catch (err) {
      wx.showToast({ title: err.message || '操作失败', icon: 'none' })
    }
  },

  // 进入新增页面
  goAdd() {
    wx.navigateTo({ url: '/pages/task-form/task-form' })
  },

  // 进入编辑页面
  goEdit(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({ url: '/pages/task-form/task-form?id=' + id })
  },

  // 删除单个任务
  async confirmDelete(e) {
    const { id } = e.currentTarget.dataset
    const res = await this.showModal('确定删除该任务？')
    if (!res) return
    try {
      await api.del('/tasks/' + id)
      wx.showToast({ title: '已删除', icon: 'success' })
      this.loadFirstPage()
    } catch (err) {
      wx.showToast({ title: err.message || '删除失败', icon: 'none' })
    }
  },

  // ---- 批量操作 ----
  toggleSelectMode() {
    const selectMode = !this.data.selectMode
    this.setData({ selectMode, selectedIds: [] })
    this.updateTaskSelection()
  },

  onSelectItem(e) {
    const { id } = e.currentTarget.dataset
    let { selectedIds } = this.data
    const idx = selectedIds.indexOf(id)
    if (idx > -1) selectedIds.splice(idx, 1)
    else selectedIds.push(id)
    this.setData({ selectedIds })
    this.updateTaskSelection()
  },

  // 将 selectedIds 同步到每个 task 的 _selected 字段
  updateTaskSelection() {
    const { tasks, selectedIds } = this.data
    const set = new Set(selectedIds)
    this.setData({ tasks: tasks.map(t => ({ ...t, _selected: set.has(t._id) })) })
  },

  async batchComplete() {
    const { selectedIds } = this.data
    if (selectedIds.length === 0) {
      wx.showToast({ title: '请先选择任务', icon: 'none' })
      return
    }
    try {
      await api.patch('/tasks/batch', { ids: selectedIds, action: 'done' })
      wx.showToast({ title: '已批量完成 ' + selectedIds.length + ' 个', icon: 'success' })
      this.setData({ selectMode: false, selectedIds: [] })
      this.loadFirstPage()
    } catch (err) {
      wx.showToast({ title: err.message || '操作失败', icon: 'none' })
    }
  },

  async batchDelete() {
    const { selectedIds } = this.data
    if (selectedIds.length === 0) {
      wx.showToast({ title: '请先选择任务', icon: 'none' })
      return
    }
    const res = await this.showModal('确定删除所选 ' + selectedIds.length + ' 个任务？')
    if (!res) return
    try {
      await api.patch('/tasks/batch', { ids: selectedIds, action: 'delete' })
      wx.showToast({ title: '已批量删除', icon: 'success' })
      this.setData({ selectMode: false, selectedIds: [] })
      this.loadFirstPage()
    } catch (err) {
      wx.showToast({ title: err.message || '操作失败', icon: 'none' })
    }
  },

  // 封装 showModal 为 Promise
  showModal(content) {
    return new Promise(resolve => {
      wx.showModal({
        title: '确认操作',
        content,
        success(r) { resolve(r.confirm) },
        fail() { resolve(false) }
      })
    })
  },

  // 预处理任务显示字段（禁止 WXML 调用函数）
  formatTask(task) {
    const p = task.priority || 'medium'
    const priorityLabel = p === 'high' ? '高' : p === 'medium' ? '中' : '低'
    const dueDateStr = task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '未设置'
    const isOverdue = task.status !== 'done' && task.dueDate && new Date(task.dueDate) < new Date(new Date().toDateString())
    let statusText = '未完成'
    let statusClass = 'badge-pending'
    if (task.status === 'done') {
      statusText = '已完成'
      statusClass = 'badge-done'
    } else if (isOverdue) {
      statusText = '已逾期'
      statusClass = 'badge-overdue'
    }
    return { ...task, _selected: false, _priorityLabel: priorityLabel, _dueDate: dueDateStr, _statusText: statusText, _statusClass: statusClass }
  },

  goProfile() {
    wx.navigateTo({ url: '/pages/profile/profile' })
  }
})

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useTaskStore } from '../stores/tasks'
import NavBar from '../components/NavBar.vue'

const router = useRouter()
const store = useTaskStore()

// 筛选与搜索
const activeFilter = ref('all')
const keyword = ref('')
const selectAll = ref(false)
const selectedIds = ref(new Set())

const filters = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '未完成' },
  { key: 'done', label: '已完成' },
]

// 加载数据
async function loadTasks() {
  const params = {}
  if (activeFilter.value !== 'all') params.status = activeFilter.value
  if (keyword.value) params.keyword = keyword.value
  await store.fetchTasks(params)
}

// 刷新列表和统计
async function refreshAll() {
  await loadTasks()
  store.fetchStats()
}

onMounted(() => {
  refreshAll()
})

watch(activeFilter, loadTasks)

// 搜索防抖
let timer = null
function onSearch() {
  clearTimeout(timer)
  timer = setTimeout(loadTasks, 300)
}

// 优先级标签
function priorityLabel(p) {
  return p === 'high' ? '高' : p === 'medium' ? '中' : '低'
}

// 逾期判断
function isOverdue(task) {
  if (task.status === 'done') return false
  if (!task.dueDate) return false
  return new Date(task.dueDate) < new Date(new Date().toDateString())
}

function statusText(task) {
  if (task.status === 'done') return '已完成'
  if (isOverdue(task)) return '已逾期'
  return '未完成'
}

function statusClass(task) {
  if (task.status === 'done') return 'status-done'
  if (isOverdue(task)) return 'status-overdue'
  return 'status-pending'
}

// 格式化日期
function fmtDate(date) {
  if (!date) return '未设置'
  return new Date(date).toISOString().split('T')[0]
}

// 切换任务状态
async function toggleStatus(task) {
  const newStatus = task.status === 'done' ? 'pending' : 'done'
  try {
    await store.updateTask(task._id, { status: newStatus })
    task.status = newStatus
    store.fetchStats()
    window.$toast(newStatus === 'done' ? '任务已标记为完成' : '任务已重置', 'success')
  } catch (err) {
    window.$toast(err.message || '操作失败', 'error')
  }
}

// 多选
function toggleSelect(id) {
  if (selectedIds.value.has(id)) selectedIds.value.delete(id)
  else selectedIds.value.add(id)
  selectAll.value = false
}

function toggleSelectAll() {
  if (selectAll.value) {
    store.list.forEach(t => selectedIds.value.add(t._id))
  } else {
    selectedIds.value.clear()
  }
}

const anySelected = computed(() => selectedIds.value.size > 0)

async function batchComplete() {
  try {
    await store.batchAction([...selectedIds.value], 'done')
    window.$toast(`已批量完成 ${selectedIds.value.size} 个任务`, 'success')
    selectedIds.value.clear()
    refreshAll()
  } catch (err) {
    window.$toast(err.message || '操作失败', 'error')
  }
}

async function batchDelete() {
  if (!confirm('确定删除所选任务？')) return
  try {
    await store.batchAction([...selectedIds.value], 'delete')
    window.$toast(`已批量删除 ${selectedIds.value.size} 个任务`, 'success')
    selectedIds.value.clear()
    refreshAll()
  } catch (err) {
    window.$toast(err.message || '操作失败', 'error')
  }
}

function goNew() { router.push('/tasks/new') }
function goEdit(id) { router.push(`/tasks/${id}/edit`) }

async function confirmDelete(id) {
  if (!confirm('确定删除该任务？')) return
  try {
    await store.deleteTask(id)
    window.$toast('任务已删除', 'success')
    refreshAll()
  } catch (err) {
    window.$toast(err.message || '删除失败', 'error')
  }
}
</script>

<template>
  <div class="layout">
    <NavBar />
    <div class="page-container content">
      <!-- 标题行 -->
      <div class="header-row">
        <div>
          <h1>我的任务</h1>
          <p class="summary">共 {{ store.total }} 个任务 · 已完成 {{ store.stats.done || 0 }} 个</p>
        </div>
        <button class="btn btn-primary" @click="goNew">
          <i class="fas fa-plus"></i> 新建任务
        </button>
      </div>

      <!-- 筛选搜索栏 -->
      <div class="card toolbar">
        <div class="filter-btns">
          <button
            v-for="f in filters" :key="f.key"
            :class="['btn btn-sm', activeFilter === f.key ? 'btn-primary' : 'btn-ghost']"
            @click="activeFilter = f.key"
          >{{ f.label }}</button>
        </div>
        <div class="search-wrap">
          <i class="fas fa-search"></i>
          <input v-model="keyword" class="input" placeholder="搜索任务标题..." @input="onSearch" />
        </div>
      </div>

      <!-- 批量操作栏 -->
      <div v-if="anySelected" class="batch-bar">
        <span>已选择 {{ selectedIds.size }} 项</span>
        <div class="batch-actions">
          <button class="btn btn-sm" style="background:var(--green-100);color:var(--green-600)" @click="batchComplete">
            <i class="fas fa-check"></i> 批量完成
          </button>
          <button class="btn btn-sm" style="background:var(--red-100);color:var(--red-600)" @click="batchDelete">
            <i class="fas fa-trash"></i> 批量删除
          </button>
        </div>
      </div>

      <!-- 加载中 -->
      <div v-if="store.loading" class="empty">加载中...</div>

      <!-- 空状态 -->
      <div v-else-if="store.list.length === 0" class="empty">
        <i class="fas fa-clipboard-list empty-icon"></i>
        <p>暂无匹配的任务</p>
      </div>

      <!-- 任务表格 -->
      <div v-else class="card table-card">
        <!-- 表头 -->
        <div class="table-header">
          <div class="col-check"><input type="checkbox" v-model="selectAll" @change="toggleSelectAll" /></div>
          <div class="col-title">任务标题</div>
          <div class="col-priority">优先级</div>
          <div class="col-date">截止日期</div>
          <div class="col-status">状态</div>
          <div class="col-actions">操作</div>
        </div>
        <!-- 行 -->
        <div
          v-for="task in store.list" :key="task._id"
          class="table-row"
        >
          <div class="col-check">
            <input type="checkbox" :checked="selectedIds.has(task._id)" @change="toggleSelect(task._id)" />
          </div>
          <div class="col-title" @click="goEdit(task._id)">
            <div
              :class="['check-circle', { checked: task.status === 'done' }]"
              @click.stop="toggleStatus(task)"
            >
              <i v-if="task.status === 'done'" class="fas fa-check"></i>
            </div>
            <div>
              <span :class="['task-name', { done: task.status === 'done' }]">{{ task.title }}</span>
              <p class="task-desc">{{ task.description || '' }}</p>
            </div>
          </div>
          <div class="col-priority">
            <span :class="['priority-tag', `priority-${task.priority}`]">{{ priorityLabel(task.priority) }}优先级</span>
          </div>
          <div class="col-date">{{ fmtDate(task.dueDate) }}</div>
          <div class="col-status">
            <span :class="['status-tag', statusClass(task)]">{{ statusText(task) }}</span>
          </div>
          <div class="col-actions">
            <button class="icon-btn" title="编辑" @click="goEdit(task._id)"><i class="fas fa-edit"></i></button>
            <button class="icon-btn danger" title="删除" @click.stop="confirmDelete(task._id)"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layout { min-height: 100vh; background: var(--gray-100); }
.content { padding-top: 24px; padding-bottom: 48px; }
.header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
.header-row h1 { font-size: 24px; margin: 0; }
.summary { font-size: 14px; color: var(--gray-400); margin-top: 4px; }

.toolbar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px; margin-bottom: 16px; gap: 16px; flex-wrap: wrap;
}
.filter-btns { display: flex; gap: 6px; }
.search-wrap { position: relative; flex: 0 0 260px; }
.search-wrap i { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--gray-400); font-size: 13px; }
.search-wrap .input { padding-left: 36px; }

.batch-bar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 16px; background: var(--gray-50); border-radius: var(--radius-sm);
  margin-bottom: 12px; font-size: 14px; color: var(--gray-500);
}
.batch-actions { display: flex; gap: 8px; }

.table-card { overflow: hidden; }
.table-header {
  display: grid; grid-template-columns: 40px 1fr 80px 120px 80px 100px;
  padding: 14px 20px; background: var(--gray-50); border-bottom: 1px solid var(--gray-100);
  font-size: 12px; font-weight: 600; color: var(--gray-400); text-transform: uppercase;
}
.table-row {
  display: grid; grid-template-columns: 40px 1fr 80px 120px 80px 100px;
  padding: 14px 20px; border-bottom: 1px solid var(--gray-50); align-items: center;
  transition: background 0.1s; font-size: 14px;
}
.table-row:hover { background: var(--gray-50); }
.table-row:last-child { border-bottom: none; }

.col-check { display: flex; align-items: center; }
.col-title { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.check-circle {
  width: 22px; height: 22px; border: 2px solid var(--gray-300); border-radius: 6px;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  transition: all 0.15s; cursor: pointer;
}
.check-circle.checked { background: var(--green-500); border-color: var(--green-500); }
.check-circle.checked i { color: white; font-size: 11px; }
.task-name { font-weight: 500; }
.task-name.done { color: var(--gray-400); text-decoration: line-through; }
.task-desc { font-size: 12px; color: var(--gray-400); margin-top: 2px; max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.icon-btn { width: 32px; height: 32px; border: none; border-radius: 6px; background: transparent; color: var(--gray-400); cursor: pointer; transition: all 0.15s; }
.icon-btn:hover { color: var(--primary); background: var(--primary-light); }
.icon-btn.danger:hover { color: var(--red-500); background: var(--red-50); }

.empty { text-align: center; padding: 80px 20px; color: var(--gray-400); }
.empty-icon { font-size: 64px; margin-bottom: 16px; display: block; color: var(--gray-200); }
.empty p { font-size: 14px; }

input[type="checkbox"] { accent-color: var(--primary); }

/* 移动端适配 */
@media (max-width: 768px) {
  .table-header { display: none; }
  .table-row {
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 16px;
    border-bottom: 1px solid var(--gray-200);
  }
  .col-check { order: 1; }
  .col-title { order: 2; }
  .col-priority { order: 3; display: flex; align-items: center; gap: 8px; }
  .col-date { order: 4; font-size: 12px; color: var(--gray-400); }
  .col-status { order: 5; }
  .col-actions { order: 6; display: flex; justify-content: flex-end; }
  .task-desc { max-width: 100%; }
  .toolbar { flex-direction: column; align-items: stretch; }
  .search-wrap { flex: 1 1 auto; width: 100%; }
  .header-row { flex-direction: column; align-items: flex-start; gap: 12px; }
  .header-row .btn { width: 100%; }
}
</style>

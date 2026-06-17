<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTaskStore } from '../stores/tasks'
import NavBar from '../components/NavBar.vue'

const route = useRoute()
const router = useRouter()
const store = useTaskStore()

const taskId = route.params.id

const form = reactive({ title: '', description: '', dueDate: '', priority: 'medium', status: 'pending' })
const loading = ref(true)
const submitting = ref(false)
const notFound = ref(false)

const priorities = [
  { value: 'high', label: '高', color: 'red' },
  { value: 'medium', label: '中', color: 'yellow' },
  { value: 'low', label: '低', color: 'blue' },
]

onMounted(async () => {
  try {
    const task = await store.getTask(taskId)
    form.title = task.title
    form.description = task.description || ''
    form.dueDate = task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''
    form.priority = task.priority
    form.status = task.status
  } catch (err) {
    if (err.code === 1) notFound.value = true
    window.$toast(err.message || '加载失败', 'error')
  } finally {
    loading.value = false
  }
})

async function handleSubmit() {
  if (!form.title.trim()) {
    window.$toast('请输入任务标题', 'error')
    return
  }
  submitting.value = true
  try {
    await store.updateTask(taskId, {
      title: form.title,
      description: form.description,
      dueDate: form.dueDate || null,
      priority: form.priority,
      status: form.status,
    })
    window.$toast('任务修改已保存', 'success')
    router.push('/tasks')
  } catch (err) {
    window.$toast(err.message || '更新失败', 'error')
  } finally {
    submitting.value = false
  }
}

async function handleDelete() {
  if (!confirm('确定要删除该任务吗？此操作不可撤销。')) return
  try {
    await store.deleteTask(taskId)
    window.$toast('任务已删除', 'success')
    router.push('/tasks')
  } catch (err) {
    window.$toast(err.message || '删除失败', 'error')
  }
}

function toggleStatus() {
  form.status = form.status === 'done' ? 'pending' : 'done'
}
</script>

<template>
  <div class="layout">
    <NavBar />
    <div class="page-container form-page">
      <!-- 加载中 -->
      <div v-if="loading" class="empty">加载中...</div>

      <!-- 404 -->
      <div v-else-if="notFound" class="empty">
        <i class="fas fa-exclamation-circle empty-icon"></i>
        <p>任务不存在</p>
        <button class="btn btn-primary" style="margin-top:16px" @click="router.push('/tasks')">返回任务列表</button>
      </div>

      <!-- 编辑表单 -->
      <div v-else class="card form-card">
        <h2><i class="fas fa-edit" style="color:var(--primary)"></i> 编辑任务</h2>
        <form @submit.prevent="handleSubmit">
          <div class="field">
            <label>任务标题 <span style="color:var(--red-500)">*</span></label>
            <input v-model="form.title" class="input" placeholder="请输入任务标题" />
          </div>
          <div class="field">
            <label>任务详情</label>
            <textarea v-model="form.description" class="input" rows="4" placeholder="补充更多细节信息..."></textarea>
          </div>
          <div class="row">
            <div class="field flex-1">
              <label>截止日期</label>
              <input v-model="form.dueDate" class="input" type="date" />
            </div>
            <div class="field flex-1">
              <label>优先级</label>
              <div class="priority-picker">
                <button
                  v-for="p in priorities" :key="p.value" type="button"
                  :class="['priority-btn', `pri-${p.value}`, { active: form.priority === p.value }]"
                  @click="form.priority = p.value"
                >
                  <i class="fas fa-flag"></i> {{ p.label }}
                </button>
              </div>
            </div>
          </div>
          <!-- 状态切换 -->
          <div class="toggle-row">
            <div>
              <span class="toggle-label">任务已完成</span>
              <p class="toggle-hint">切换此选项可更改任务状态</p>
            </div>
            <div :class="['toggle', { active: form.status === 'done' }]" @click="toggleStatus">
              <div class="toggle-knob"></div>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn btn-danger" @click="handleDelete">
              <i class="fas fa-trash"></i> 删除任务
            </button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              <i class="fas fa-save"></i> {{ submitting ? '保存中...' : '确认修改' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layout { min-height: 100vh; background: var(--gray-100); }
.form-page { padding-top: 32px; padding-bottom: 48px; display: flex; justify-content: center; }
.form-card { width: 100%; max-width: 680px; padding: 32px; }
.form-card h2 { font-size: 20px; margin-bottom: 24px; display: flex; align-items: center; gap: 10px; }
.field { margin-bottom: 20px; }
.field label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; }
textarea.input { resize: vertical; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.flex-1 { flex: 1; }
.priority-picker { display: flex; gap: 8px; }
.priority-btn {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px;
  padding: 10px; border-radius: var(--radius-sm); border: 2px solid var(--gray-200);
  font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s;
}
.pri-high { color: var(--red-600); background: var(--red-50); }
.pri-high.active { border-color: var(--red-500); }
.pri-medium { color: var(--yellow-600); background: var(--yellow-50); }
.pri-medium.active { border-color: var(--yellow-500); }
.pri-low { color: var(--blue-500); background: var(--blue-50); }
.pri-low.active { border-color: var(--blue-500); }

.toggle-row {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--gray-50); border-radius: var(--radius-sm); padding: 16px;
  margin-bottom: 8px;
}
.toggle-label { font-size: 14px; font-weight: 600; }
.toggle-hint { font-size: 12px; color: var(--gray-400); margin-top: 2px; }
.toggle {
  width: 44px; height: 24px; border-radius: 12px; background: var(--gray-300);
  position: relative; cursor: pointer; transition: background 0.2s; flex-shrink: 0;
}
.toggle.active { background: var(--green-500); }
.toggle-knob {
  width: 20px; height: 20px; border-radius: 50%; background: white;
  position: absolute; top: 2px; left: 2px; transition: transform 0.2s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}
.toggle.active .toggle-knob { transform: translateX(20px); }

.form-actions { display: flex; gap: 12px; margin-top: 32px; }
.form-actions .btn-primary { flex: 2; padding: 12px; }
.form-actions .btn-danger { flex: 1; padding: 12px; }

.empty { text-align: center; padding: 80px 20px; color: var(--gray-400); }
.empty-icon { font-size: 64px; margin-bottom: 16px; display: block; color: var(--gray-200); }

@media (max-width: 600px) { .row { grid-template-columns: 1fr; } }
</style>

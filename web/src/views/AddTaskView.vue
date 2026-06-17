<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTaskStore } from '../stores/tasks'
import NavBar from '../components/NavBar.vue'

const router = useRouter()
const store = useTaskStore()

const form = reactive({
  title: '',
  description: '',
  dueDate: '',
  priority: 'medium',
  status: 'pending',
})

const priorities = [
  { value: 'high', label: '高', color: 'red' },
  { value: 'medium', label: '中', color: 'yellow' },
  { value: 'low', label: '低', color: 'blue' },
]

const submitting = ref(false)

async function handleSubmit() {
  if (!form.title.trim()) {
    window.$toast('请输入任务标题', 'error')
    return
  }
  submitting.value = true
  try {
    await store.createTask({
      title: form.title,
      description: form.description,
      dueDate: form.dueDate || null,
      priority: form.priority,
      status: form.status,
    })
    window.$toast('任务创建成功', 'success')
    router.push('/tasks')
  } catch (err) {
    window.$toast(err.message || '创建失败', 'error')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="layout">
    <NavBar />
    <div class="page-container form-page">
      <div class="card form-card">
        <h2><i class="fas fa-plus-circle" style="color:var(--primary)"></i> 新建任务</h2>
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
          <div class="form-actions">
            <button type="button" class="btn btn-ghost" @click="router.push('/tasks')">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              <i class="fas fa-check"></i> {{ submitting ? '保存中...' : '保存并发布' }}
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
.form-actions { display: flex; gap: 12px; margin-top: 32px; }
.form-actions .btn-primary { flex: 2; padding: 12px; }
.form-actions .btn-ghost { flex: 1; padding: 12px; }
@media (max-width: 600px) { .row { grid-template-columns: 1fr; } }
</style>

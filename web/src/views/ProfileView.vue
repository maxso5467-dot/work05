<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useTaskStore } from '../stores/tasks'
import api from '../api'
import NavBar from '../components/NavBar.vue'

const router = useRouter()
const auth = useAuthStore()
const taskStore = useTaskStore()

const user = auth.user

// 统计数据
onMounted(() => {
  taskStore.fetchStats()
})

// 修改密码
const showPwdModal = ref(false)
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirm: '' })
const pwdSubmitting = ref(false)

async function handleChangePassword() {
  if (!pwdForm.oldPassword || !pwdForm.newPassword) {
    window.$toast('请填写旧密码和新密码', 'error')
    return
  }
  if (pwdForm.newPassword !== pwdForm.confirm) {
    window.$toast('两次新密码不一致', 'error')
    return
  }
  pwdSubmitting.value = true
  try {
    await api.put('/users/password', {
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword,
    })
    window.$toast('密码修改成功', 'success')
    showPwdModal.value = false
    pwdForm.oldPassword = ''
    pwdForm.newPassword = ''
    pwdForm.confirm = ''
  } catch (err) {
    window.$toast(err.message || '修改失败', 'error')
  } finally {
    pwdSubmitting.value = false
  }
}

function handleLogout() {
  auth.logout()
  window.$toast('已退出登录', 'info')
  router.push('/login')
}

function fmtDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}
</script>

<template>
  <div class="layout">
    <NavBar />
    <div class="page-container profile-content">
      <!-- 用户信息卡片 -->
      <div class="card profile-card">
        <div class="profile-banner"></div>
        <div class="profile-body">
          <div class="avatar">
            <img src="https://api.dicebear.com/9.x/initials/svg?seed=TaskFlow&background=1a56db&textColor=fff" alt="avatar" />
          </div>
          <div class="profile-info">
            <h2>{{ user?.username || '用户' }}</h2>
            <p>注册时间：{{ fmtDate(user?.createdAt) }}</p>
          </div>
        </div>
      </div>

      <!-- 统计 -->
      <div class="stats-grid">
        <div class="card stat-item">
          <div class="stat-num">{{ taskStore.stats.total }}</div>
          <div class="stat-label">总任务数</div>
        </div>
        <div class="card stat-item">
          <div class="stat-num" style="color:var(--green-600)">{{ taskStore.stats.done }}</div>
          <div class="stat-label">已完成</div>
        </div>
        <div class="card stat-item">
          <div class="stat-num" style="color:var(--orange-500)">{{ taskStore.stats.pending }}</div>
          <div class="stat-label">未完成</div>
        </div>
        <div class="card stat-item">
          <div class="stat-num" style="color:var(--red-500)">{{ taskStore.stats.overdue }}</div>
          <div class="stat-label">已逾期</div>
        </div>
      </div>

      <!-- 菜单 -->
      <div class="card menu-card">
        <div class="menu-item" @click="showPwdModal = true">
          <div class="menu-icon"><i class="fas fa-key"></i></div>
          <div>
            <div class="menu-title">修改登录密码</div>
            <div class="menu-sub">定期更换密码保障账号安全</div>
          </div>
          <i class="fas fa-chevron-right"></i>
        </div>
        <div class="menu-item">
          <div class="menu-icon" style="background:var(--blue-50)"><i class="fas fa-info-circle" style="color:var(--blue-500)"></i></div>
          <div>
            <div class="menu-title">关于系统版本</div>
            <div class="menu-sub">当前版本与更新日志</div>
          </div>
          <span class="version">v1.0.0</span>
        </div>
      </div>

      <!-- 退出 -->
      <button class="btn logout-btn" @click="handleLogout">
        <i class="fas fa-sign-out-alt"></i> 退出当前账号
      </button>
    </div>

    <!-- 修改密码弹窗 -->
    <div v-if="showPwdModal" class="modal-overlay" @click.self="showPwdModal = false">
      <div class="modal">
        <h3>修改密码</h3>
        <form @submit.prevent="handleChangePassword">
          <div class="field">
            <label>旧密码</label>
            <input v-model="pwdForm.oldPassword" class="input" type="password" placeholder="请输入旧密码" />
          </div>
          <div class="field">
            <label>新密码</label>
            <input v-model="pwdForm.newPassword" class="input" type="password" placeholder="请输入新密码" />
          </div>
          <div class="field">
            <label>确认新密码</label>
            <input v-model="pwdForm.confirm" class="input" type="password" placeholder="请再次输入新密码" />
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="showPwdModal = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="pwdSubmitting">
              {{ pwdSubmitting ? '保存中...' : '确认修改' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layout { min-height: 100vh; background: var(--gray-100); }
.profile-content { max-width: 720px; padding-top: 24px; padding-bottom: 48px; }

.profile-card { overflow: hidden; margin-bottom: 20px; }
.profile-banner { height: 96px; background: var(--primary); }
.profile-body { padding: 0 32px 28px; margin-top: -48px; display: flex; align-items: flex-end; gap: 20px; }
.avatar {
  width: 96px; height: 96px; border-radius: 50%; border: 4px solid white;
  overflow: hidden; box-shadow: var(--shadow-lg); background: white; flex-shrink: 0;
}
.avatar img { width: 100%; height: 100%; }
.profile-info h2 { font-size: 22px; margin: 0 0 4px; }
.profile-info p { font-size: 14px; color: var(--gray-400); }

.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
.stat-item { padding: 24px; text-align: center; }
.stat-num { font-size: 36px; font-weight: 700; color: var(--gray-900); }
.stat-label { font-size: 13px; color: var(--gray-400); margin-top: 4px; }

.menu-card { overflow: hidden; margin-bottom: 20px; }
.menu-item {
  display: flex; align-items: center; gap: 14px; padding: 18px 20px;
  cursor: pointer; transition: background 0.15s;
}
.menu-item:hover { background: var(--gray-50); }
.menu-item + .menu-item { border-top: 1px solid var(--gray-100); }
.menu-icon {
  width: 40px; height: 40px; border-radius: 10px; background: var(--primary-light);
  display: flex; align-items: center; justify-content: center; color: var(--primary);
}
.menu-title { font-size: 14px; font-weight: 600; }
.menu-sub { font-size: 12px; color: var(--gray-400); margin-top: 2px; }
.menu-item > i.fa-chevron-right { color: var(--gray-300); margin-left: auto; }
.version { font-size: 12px; color: var(--gray-400); font-family: monospace; margin-left: auto; }

.logout-btn {
  width: 100%; color: var(--red-500); background: var(--white); border: 1px solid var(--gray-200);
  padding: 14px; border-radius: var(--radius); font-weight: 600;
}
.logout-btn:hover { background: var(--red-50); }

/* 弹窗 */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.4);
  display: flex; align-items: center; justify-content: center; z-index: 200;
}
.modal {
  background: var(--white); border-radius: 16px; padding: 32px;
  width: 400px; max-width: 90vw; box-shadow: var(--shadow-lg);
}
.modal h3 { font-size: 18px; margin-bottom: 20px; }
.field { margin-bottom: 16px; }
.field label { display: block; font-size: 14px; font-weight: 500; margin-bottom: 6px; }
.modal-actions { display: flex; gap: 10px; margin-top: 24px; }
.modal-actions .btn { flex: 1; padding: 10px; }

@media (max-width: 600px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .profile-content { padding-left: 16px; padding-right: 16px; }
  .profile-body { flex-direction: column; align-items: center; text-align: center; }
}
</style>

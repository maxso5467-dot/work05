<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const form = ref({ username: '', password: '' })
const submitting = ref(false)

async function handleLogin() {
  if (!form.value.username || !form.value.password) {
    window.$toast('请输入用户名和密码', 'error')
    return
  }
  submitting.value = true
  try {
    await auth.login(form.value.username, form.value.password)
    window.$toast('登录成功', 'success')
    router.push('/tasks')
  } catch (err) {
    window.$toast(err.message || '登录失败', 'error')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- 品牌 -->
      <div class="auth-left">
        <div class="brand-area">
          <div class="brand-icon"><i class="fas fa-rocket"></i></div>
          <span class="brand-name">TaskFlow</span>
        </div>
        <h2>专业高效<br/>任务管理专家</h2>
        <p>让每一次协作都井井有条，让每一个项目都如期交付</p>
        <div class="auth-footer-text"><i class="fas fa-shield-alt"></i> 企业级安全加密保障</div>
      </div>

      <!-- 表单 -->
      <div class="auth-right">
        <h3>欢迎回来</h3>
        <p class="subtitle">请登录您的账号以继续</p>
        <form @submit.prevent="handleLogin">
          <div class="field">
            <label>用户名</label>
            <div class="input-wrap">
              <i class="fas fa-user"></i>
              <input v-model="form.username" class="input" placeholder="请输入用户名" />
            </div>
          </div>
          <div class="field">
            <label>密码</label>
            <div class="input-wrap">
              <i class="fas fa-lock"></i>
              <input v-model="form.password" class="input" type="password" placeholder="请输入密码" />
            </div>
          </div>
          <button class="btn btn-primary auth-btn" :disabled="submitting">
            {{ submitting ? '登录中...' : '立即登录' }}
          </button>
        </form>
        <p class="switch-text">
          还没有账号？<router-link to="/register">立即注册</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
  background: var(--gray-100); padding: 24px;
}
.auth-card {
  display: flex; max-width: 900px; width: 100%; background: var(--white);
  border-radius: 16px; box-shadow: var(--shadow-lg); overflow: hidden;
}
.auth-left {
  width: 42%; background: var(--primary); color: white; padding: 48px 40px;
  display: flex; flex-direction: column; justify-content: space-between;
}
.brand-area { display: flex; align-items: center; gap: 10px; margin-bottom: 32px; }
.brand-icon {
  width: 48px; height: 48px; background: rgba(255,255,255,0.2);
  border-radius: 12px; display: flex; align-items: center; justify-content: center;
  font-size: 20px;
}
.brand-name { font-size: 24px; font-weight: 700; }
.auth-left h2 { font-size: 28px; line-height: 1.3; margin-bottom: 12px; }
.auth-left p { font-size: 14px; opacity: 0.85; }
.auth-footer-text { font-size: 12px; opacity: 0.7; }
.auth-right { width: 58%; padding: 48px 40px; display: flex; flex-direction: column; justify-content: center; }
.auth-right h3 { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.subtitle { color: var(--gray-400); font-size: 14px; margin-bottom: 28px; }
.field { margin-bottom: 20px; }
.field label { display: block; font-size: 14px; font-weight: 500; margin-bottom: 6px; }
.input-wrap { position: relative; }
.input-wrap i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--gray-400); font-size: 14px; }
.input-wrap .input { padding-left: 40px; }
.auth-btn { width: 100%; padding: 12px; margin-top: 8px; }
.switch-text { text-align: center; font-size: 14px; color: var(--gray-500); margin-top: 28px; }
.switch-text a { color: var(--primary); font-weight: 600; text-decoration: none; }

@media (max-width: 768px) {
  .auth-card { flex-direction: column; }
  .auth-left { width: 100%; padding: 32px 24px; }
  .auth-left h2 { font-size: 22px; }
  .auth-right { width: 100%; padding: 32px 24px; }
}
</style>

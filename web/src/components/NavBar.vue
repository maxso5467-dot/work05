<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const user = computed(() => auth.user)

function go(path) {
  router.push(path)
}

function handleLogout() {
  auth.logout()
  window.$toast('已退出登录', 'info')
  router.push('/login')
}
</script>

<template>
  <nav class="navbar">
    <div class="page-container nav-inner">
      <div class="nav-left">
        <div class="brand" @click="go('/tasks')">
          <div class="brand-icon"><i class="fas fa-rocket"></i></div>
          <span class="brand-text">TaskFlow</span>
        </div>
        <div class="nav-links">
          <a :class="{ active: route.path.startsWith('/tasks') }" @click="go('/tasks')">
            <i class="fas fa-list-check"></i> 任务管理
          </a>
          <a :class="{ active: route.path === '/profile' }" @click="go('/profile')">
            <i class="fas fa-user"></i> 个人中心
          </a>
        </div>
      </div>
      <div class="nav-right">
        <span class="nav-user">{{ user?.username || '' }}</span>
        <button class="btn btn-ghost btn-sm" @click="handleLogout">
          <i class="fas fa-sign-out-alt"></i> 退出
        </button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.navbar {
  background: var(--white); border-bottom: 1px solid var(--gray-200);
  position: sticky; top: 0; z-index: 100;
}
.nav-inner {
  display: flex; align-items: center; justify-content: space-between;
  height: 64px;
}
.nav-left { display: flex; align-items: center; gap: 32px; }
.brand {
  display: flex; align-items: center; gap: 8px; cursor: pointer;
}
.brand-icon {
  width: 36px; height: 36px; background: var(--primary);
  border-radius: 8px; display: flex; align-items: center; justify-content: center;
  color: white; font-size: 14px;
}
.brand-text { font-size: 18px; font-weight: 700; }
.nav-links { display: flex; gap: 4px; }
.nav-links a {
  padding: 8px 12px; border-radius: 6px; font-size: 14px;
  color: var(--gray-500); cursor: pointer; transition: all 0.15s;
  text-decoration: none;
}
.nav-links a:hover { color: var(--primary); background: var(--primary-light); }
.nav-links a.active { color: var(--primary); font-weight: 600; }
.nav-right { display: flex; align-items: center; gap: 12px; }
.nav-user { font-size: 14px; color: var(--gray-500); }

@media (max-width: 600px) {
  .nav-inner { height: auto; padding: 12px 16px; flex-wrap: wrap; gap: 8px; }
  .nav-left { flex-direction: column; align-items: flex-start; gap: 8px; width: 100%; }
  .nav-links { width: 100%; justify-content: space-around; }
  .nav-right { width: 100%; justify-content: space-between; }
}
</style>

<script setup>
import { ref } from 'vue'

const toast = ref({ show: false, message: '', type: 'info' })
let toastTimer = null

// 全局 Toast 方法
window.$toast = (message, type = 'info') => {
  clearTimeout(toastTimer)
  toast.value = { show: true, message, type }
  toastTimer = setTimeout(() => { toast.value.show = false }, 2500)
}
</script>

<template>
  <router-view />
  <Transition name="fade">
    <div v-if="toast.show" :class="['toast', `toast-${toast.type}`]">
      {{ toast.message }}
    </div>
  </Transition>
</template>

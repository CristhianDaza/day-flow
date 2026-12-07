<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useActivityStore } from '../stores/activityStore'
import { clock, refreshClock } from '../composables/clock'
import { checkReminders } from '../services/reminderNotifications'
import AppDialog from '../components/base/AppDialog.vue'
import SidebarNav from '../components/navigation/SidebarNav.vue'
import MobileNav from '../components/navigation/MobileNav.vue'
import { storageStatus } from '../services/storageService'

const activityStore = useActivityStore()
let timer
function tick() {
  refreshClock()
  checkReminders(activityStore.activities, clock.value)
}
onMounted(() => {
  tick()
  timer = window.setInterval(tick, 15000)
  document.addEventListener('visibilitychange', tick)
  window.addEventListener('focus', tick)
})
onBeforeUnmount(() => {
  window.clearInterval(timer)
  document.removeEventListener('visibilitychange', tick)
  window.removeEventListener('focus', tick)
})
</script>

<template>
  <div class="app-shell">
    <SidebarNav />
    <main class="app-main">
      <p v-if="storageStatus.error" class="storage-alert" role="alert">{{ storageStatus.error }}</p>
      <RouterView />
    </main>
    <MobileNav />
    <AppDialog />
  </div>
</template>

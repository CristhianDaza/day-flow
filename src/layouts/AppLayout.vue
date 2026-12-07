<script setup>
import SidebarNav from '../components/navigation/SidebarNav.vue'
import MobileNav from '../components/navigation/MobileNav.vue'
import { storageStatus } from '../services/storageService'
</script>

<template>
  <div class="app-shell">
    <SidebarNav />
    <main class="app-main">
      <p v-if="storageStatus.error" class="storage-alert" role="alert">{{ storageStatus.error }}</p>
      <RouterView />
    </main>
    <MobileNav />
  </div>
</template>

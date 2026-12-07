<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MetricIcon from '../dashboard/MetricIcon.vue'

const route = useRoute()
const isOpen = ref(false)
const navigation = ref(null)
const menuButton = ref(null)

const links = [
  { to: '/', label: 'Inicio', icon: 'dashboard' },
  { to: '/activities', label: 'Actividad', icon: 'activity' },
  { to: '/tasks', label: 'Tareas', icon: 'task' },
  { to: '/daily-log', label: 'Diario', icon: 'log' },
]
const extraLinks = [
  { to: '/habits', label: 'Hábitos', icon: 'habit' },
  { to: '/reminders', label: 'Recordatorios', icon: 'reminder' },
  { to: '/routines', label: 'Rutinas', icon: 'routine' },
  { to: '/categories', label: 'Categorías', icon: 'category' },
]
const moreActive = computed(() => extraLinks.some((link) => isActive(link.to)))

function isActive(path) {
  return path === '/' ? route.path === '/' : route.path === path || route.path.startsWith(`${path}/`)
}
function handleKeydown(event) {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
    menuButton.value?.focus()
  }
}
function handleOutsideClick(event) {
  if (isOpen.value && !navigation.value?.contains(event.target)) isOpen.value = false
}
watch(() => route.fullPath, () => { isOpen.value = false })
onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
  document.addEventListener('pointerdown', handleOutsideClick)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.removeEventListener('pointerdown', handleOutsideClick)
})
</script>

<template>
  <nav ref="navigation" class="mobile-nav" aria-label="Navegación móvil">
    <div v-show="isOpen" id="mobile-more-menu" class="mobile-nav__menu" aria-label="Más secciones">
      <RouterLink v-for="link in extraLinks" :key="link.to" :to="link.to" class="mobile-nav__extra" :class="{ 'is-active': isActive(link.to) }" @click="isOpen = false">
        <MetricIcon :name="link.icon" />
        <span>{{ link.label }}</span>
      </RouterLink>
    </div>
    <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="mobile-nav__item" :class="{ 'is-active': isActive(link.to) }" @click="isOpen = false">
      <MetricIcon :name="link.icon" />
      <span>{{ link.label }}</span>
    </RouterLink>
    <button ref="menuButton" type="button" class="mobile-nav__item mobile-nav__more" :class="{ 'is-active': isOpen || moreActive }" :aria-expanded="isOpen" aria-controls="mobile-more-menu" @click="isOpen = !isOpen">
      <svg class="metric-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>
      <span>Más</span>
    </button>
  </nav>
</template>

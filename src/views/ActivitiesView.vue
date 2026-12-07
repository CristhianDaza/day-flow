<script setup>
import { computed, reactive, ref, watch } from 'vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import ActivityForm from '../components/activities/ActivityForm.vue'
import ActivityFilters from '../components/activities/ActivityFilters.vue'
import ActivityList from '../components/activities/ActivityList.vue'
import HabitHistory from '../components/activities/HabitHistory.vue'
import { getOverdueTasks } from '../utils/progress'
import { clock } from '../composables/clock'
import SummaryCard from '../components/dashboard/SummaryCard.vue'
import { useActivityStore } from '../stores/activityStore'
import { useCategoryStore } from '../stores/categoryStore'
import { getTodayDate } from '../utils/dates'

const props = defineProps({
  lockedType: String,
  viewTitle: {
    type: String,
    default: 'Actividades',
  },
  viewDescription: {
    type: String,
    default: 'Crea, filtra y administra cualquier seguimiento personal.',
  },
})

const activityStore = useActivityStore()
const categoryStore = useCategoryStore()
const showForm = ref(false)
const editingActivity = ref(null)

const filters = reactive({
  date: getTodayDate(),
  category: '',
  type: props.lockedType || '',
  status: '',
  query: '',
  priority: '',
})

const filteredActivities = computed(() =>
  activityStore.getFilteredActivities({
    ...filters,
    type: props.lockedType || filters.type,
  }),
)
const overdueTasks = computed(() => getOverdueTasks(activityStore.activities, clock.value, {
  query: filters.query,
  priority: filters.priority,
  category: filters.category,
}))
const showAllOverdue = ref(false)
const visibleOverdue = computed(() => showAllOverdue.value ? overdueTasks.value : overdueTasks.value.slice(0, 6))
const visiblePending = computed(() => filteredActivities.value.filter((activity) => !activity.completed).length)
const visibleCompleted = computed(() => filteredActivities.value.filter((activity) => activity.completed).length)

function saveActivity(payload) {
  if (editingActivity.value) {
    activityStore.updateActivity(editingActivity.value.id, payload)
    editingActivity.value = null
  } else {
    activityStore.createActivity(payload)
  }
  showForm.value = false
}

function toggleForm() {
  if (showForm.value) editingActivity.value = null
  showForm.value = !showForm.value
}

function editActivity(activity) {
  editingActivity.value = activity
  showForm.value = true
}

function updateFilters(nextFilters) {
  Object.assign(filters, nextFilters)
}

watch(
  () => props.lockedType,
  (type) => {
    filters.type = type || ''
  },
  { immediate: true },
)
</script>

<template>
  <section class="page">
    <header class="page-header">
      <div>
        <p class="eyebrow">DayFlow</p>
        <h1>{{ viewTitle }}</h1>
        <p class="page-description">{{ viewDescription }}</p>
      </div>
      <BaseButton @click="toggleForm">{{ showForm ? 'Cerrar' : 'Nueva actividad' }}</BaseButton>
    </header>

    <BaseCard v-if="showForm" class="stack">
      <h2>{{ editingActivity ? 'Editar actividad' : 'Crear actividad' }}</h2>
      <ActivityForm
        :activity="editingActivity"
        :categories="categoryStore.categories"
        :locked-type="lockedType"
        @save="saveActivity"
        @cancel="editingActivity = null; showForm = false"
      />
    </BaseCard>

    <div class="metric-grid">
      <SummaryCard
        label="Vista filtrada"
        :value="filteredActivities.length"
        :detail="filteredActivities.length === 1 ? 'resultado' : 'resultados'"
        icon="filter"
      />
      <SummaryCard
        label="Por resolver"
        :value="visiblePending"
        :detail="visiblePending === 1 ? 'pendiente' : 'pendientes'"
        tone="cyan"
        icon="pending"
      />
      <SummaryCard
        label="Cerradas"
        :value="visibleCompleted"
        :detail="visibleCompleted === 1 ? 'completada' : 'completadas'"
        tone="green"
        icon="done"
      />
    </div>

    <HabitHistory v-if="lockedType === 'habit'" />

    <BaseCard v-if="lockedType === 'task'" class="stack">
      <div>
        <h2>Tareas vencidas</h2>
        <p class="muted">Pendientes anteriores a hoy. En tareas repetidas se muestran los últimos 30 días. Aplican búsqueda, categoría y prioridad.</p>
      </div>
      <ActivityList
        :activities="visibleOverdue"
        :categories="categoryStore.categories"
        empty-title="No hay tareas vencidas"
        empty-message="No hay pendientes vencidos con estos filtros."
        @toggle-completed="activityStore.toggleCompleted"
        @toggle-routine-item="activityStore.toggleRoutineItem($event.activityId, $event.itemId, $event.date)"
        @edit="editActivity"
        @delete="activityStore.deleteActivity"
      />
      <BaseButton v-if="overdueTasks.length > 6" variant="secondary" @click="showAllOverdue = !showAllOverdue">
        {{ showAllOverdue ? 'Mostrar menos' : `Ver todas (${overdueTasks.length})` }}
      </BaseButton>
    </BaseCard>

    <BaseCard class="stack">
      <div class="section-heading">
        <div>
          <h2>Espacio de trabajo</h2>
          <p class="muted">Ajusta la vista y opera sobre las actividades visibles.</p>
        </div>
      </div>

      <ActivityFilters
        :model-value="filters"
        :categories="categoryStore.categories"
        :locked-type="lockedType"
        @update:model-value="updateFilters"
      />

      <ActivityList
        :activities="filteredActivities"
        :categories="categoryStore.categories"
        @toggle-completed="activityStore.toggleCompleted"
        @toggle-routine-item="activityStore.toggleRoutineItem($event.activityId, $event.itemId, $event.date)"
        @edit="editActivity"
        @delete="activityStore.deleteActivity"
      />
    </BaseCard>
  </section>
</template>

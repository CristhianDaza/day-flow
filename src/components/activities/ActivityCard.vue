<script setup>
import { computed } from 'vue'
import { confirmDialog } from '../../services/dialogService'
import BaseButton from '../base/BaseButton.vue'
import ActivityStatusBadge from './ActivityStatusBadge.vue'
import { PRIORITY_LABELS, REPEAT_LABELS, TYPE_LABELS } from '../../constants/activityTypes'
import { formatDisplayDate, formatDateInput, isBeforeNow } from '../../utils/dates'
import { clock } from '../../composables/clock'

const props = defineProps({
  activity: {
    type: Object,
    required: true,
  },
  category: Object,
})

const emit = defineEmits(['toggle-completed', 'toggle-routine-item', 'edit', 'delete'])

async function confirmDelete() {
  const activity = props.activity
  const confirmed = await confirmDialog({
    title: 'Eliminar actividad',
    message: activity.repeat !== 'none'
      ? `¿Eliminar “${activity.title}” y todas sus repeticiones? Esta acción no se puede deshacer.`
      : `¿Eliminar “${activity.title}”? Esta acción no se puede deshacer.`,
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (confirmed) emit('delete', activity.id)
}

const overdue = computed(() => {
  if (props.activity.completed) return false
  const date = props.activity.occurrenceDate || props.activity.date
  if (props.activity.type === 'task') return date < formatDateInput(clock.value)
  return props.activity.type === 'reminder' && isBeforeNow(date, props.activity.time, clock.value)
})
</script>

<template>
  <article class="activity-card" :class="{ 'is-completed': activity.completed }">
    <div class="activity-card__main">
      <span class="category-dot" :style="{ backgroundColor: category?.color || '#38bdf8' }" />
      <div>
        <div class="activity-card__header">
          <h3>{{ activity.title }}</h3>
          <ActivityStatusBadge :completed="activity.completed" :overdue="overdue" />
        </div>
        <p v-if="activity.description" class="muted">{{ activity.description }}</p>
        <div class="activity-meta">
          <span>{{ TYPE_LABELS[activity.type] }}</span>
          <span>{{ activity.category }}</span>
          <span>{{ PRIORITY_LABELS[activity.priority] }}</span>
          <span>{{ formatDisplayDate(activity.occurrenceDate || activity.date) }}</span>
          <span v-if="activity.time">{{ activity.time }}</span>
          <span>{{ activity.repeat === 'custom' ? `Cada ${activity.repeatInterval} días` : REPEAT_LABELS[activity.repeat] }}</span>
        </div>
      </div>
    </div>

    <div v-if="activity.type === 'routine' && activity.routineItems.length" class="routine-items">
      <label v-for="item in activity.routineItems" :key="item.id" class="routine-item">
        <input
          type="checkbox"
          :checked="item.completed"
          @change="$emit('toggle-routine-item', { activityId: activity.id, itemId: item.id, date: activity.occurrenceDate })"
        />
        <span>{{ item.title }}</span>
      </label>
    </div>

    <div class="activity-actions">
      <BaseButton variant="ghost" @click="$emit('toggle-completed', { id: activity.id, date: activity.occurrenceDate })">
        {{ activity.completed ? 'Reabrir' : 'Completar' }}
      </BaseButton>
      <BaseButton variant="secondary" :aria-label="`Editar ${activity.title}`" @click="$emit('edit', activity)">Editar</BaseButton>
      <BaseButton variant="danger" :aria-label="`Eliminar ${activity.title}`" @click="confirmDelete">Eliminar</BaseButton>
    </div>
  </article>
</template>

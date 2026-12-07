<script setup>
import { computed, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseCard from '../base/BaseCard.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { useActivityStore } from '../../stores/activityStore'
import { clock } from '../../composables/clock'
import { formatDateInput, formatDisplayDate } from '../../utils/dates'
import { addDays, getHabitDays, getHabitStreak } from '../../utils/progress'

const store = useActivityStore()
const habits = computed(() => store.activities.filter((activity) => activity.type === 'habit'))
const selectedId = ref('')
const offset = ref(0)
const selectedHabit = computed(() => habits.value.find((habit) => habit.id === selectedId.value))
const today = computed(() => formatDateInput(clock.value))
const endDate = computed(() => addDays(today.value, -offset.value))
const days = computed(() => selectedHabit.value ? getHabitDays(selectedHabit.value, endDate.value) : [])
const streak = computed(() => selectedHabit.value ? getHabitStreak(selectedHabit.value, today.value) : 0)
const completed = computed(() => days.value.filter((day) => day.completed).length)
const scheduled = computed(() => days.value.filter((day) => day.scheduled).length)

watch(habits, (value) => {
  if (!value.some((habit) => habit.id === selectedId.value)) selectedId.value = value[0]?.id || ''
}, { immediate: true })
</script>

<template>
  <BaseCard class="stack">
    <div>
      <h2>Historial de hábitos</h2>
      <p class="muted">Consulta y actualiza cada día programado. La racha cuenta las repeticiones consecutivas completadas; el día de hoy aún puede estar pendiente.</p>
    </div>
    <p v-if="!habits.length" class="muted">Crea un hábito para empezar a registrar tu progreso.</p>
    <template v-else>
      <BaseSelect id="history-habit" v-model="selectedId" label="Hábito" :options="habits.map((habit) => ({ value: habit.id, label: habit.title }))" />
      <div class="habit-history__summary">
        <p><strong>{{ streak }}</strong> {{ streak === 1 ? 'vez consecutiva' : 'veces consecutivas' }}</p>
        <p><strong>{{ completed }} / {{ scheduled }}</strong> completadas en el período</p>
      </div>
      <div class="habit-history__navigation">
        <BaseButton variant="secondary" @click="offset += 30">30 días anteriores</BaseButton>
        <span class="muted">{{ formatDisplayDate(days[0]?.date) }} – {{ formatDisplayDate(endDate) }}</span>
        <BaseButton variant="secondary" :disabled="offset === 0" @click="offset = Math.max(0, offset - 30)">Más recientes</BaseButton>
      </div>
      <div class="habit-history__days" aria-label="Progreso del hábito por fecha">
        <button
          v-for="day in days"
          :key="day.date"
          type="button"
          class="habit-history__day"
          :class="{ 'is-completed': day.completed, 'is-unscheduled': !day.scheduled }"
          :disabled="!day.scheduled"
          :aria-label="`${formatDisplayDate(day.date)}: ${!day.scheduled ? 'no programado' : day.completed ? 'completado' : 'pendiente'}`"
          :aria-pressed="day.scheduled ? day.completed : undefined"
          @click="store.toggleCompleted({ id: selectedId, date: day.date })"
        >
          <span>{{ day.date.slice(8, 10) }}/{{ day.date.slice(5, 7) }}</span>
          <span aria-hidden="true">{{ !day.scheduled ? '—' : day.completed ? '✓' : '○' }}</span>
        </button>
      </div>
      <p class="muted">✓ Completado · ○ Pendiente · — Sin programar. Toca un día programado para cambiar su estado.</p>
    </template>
  </BaseCard>
</template>

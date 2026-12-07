<script setup>
import BaseButton from '../base/BaseButton.vue'
import BaseInput from '../base/BaseInput.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { ACTIVITY_TYPES, PRIORITIES } from '../../constants/activityTypes'
import { getTodayDate } from '../../utils/dates'

defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
  categories: {
    type: Array,
    default: () => [],
  },
  lockedType: String,
})

defineEmits(['update:modelValue'])
</script>

<template>
  <div class="filter-panel">
  <div class="filter-shortcuts" aria-label="Accesos rápidos de fecha">
    <BaseButton variant="secondary" :aria-pressed="modelValue.date === getTodayDate()" @click="$emit('update:modelValue', { ...modelValue, date: getTodayDate() })">Hoy</BaseButton>
    <BaseButton variant="secondary" :aria-pressed="!modelValue.date" @click="$emit('update:modelValue', { ...modelValue, date: '' })">Todas las fechas</BaseButton>
  </div>
  <p v-if="!modelValue.date" class="muted">Las actividades repetidas se muestran una vez, con su fecha inicial.</p>
  <div class="filters">
    <BaseInput
      id="filter-search"
      label="Buscar por título"
      placeholder="Buscar actividad"
      :model-value="modelValue.query"
      @update:model-value="$emit('update:modelValue', { ...modelValue, query: $event })"
    />
    <BaseSelect
      id="filter-priority"
      label="Prioridad"
      :model-value="modelValue.priority"
      :options="[{ value: '', label: 'Todas' }, ...PRIORITIES]"
      @update:model-value="$emit('update:modelValue', { ...modelValue, priority: $event })"
    />
    <BaseInput
      id="filter-date"
      label="Fecha"
      type="date"
      :model-value="modelValue.date"
      @update:model-value="$emit('update:modelValue', { ...modelValue, date: $event })"
    />
    <BaseSelect
      id="filter-category"
      label="Categoría"
      :model-value="modelValue.category"
      :options="[{ value: '', label: 'Todas' }, ...categories.map((category) => ({ value: category.name, label: category.name }))]"
      @update:model-value="$emit('update:modelValue', { ...modelValue, category: $event })"
    />
    <BaseSelect
      v-if="!lockedType"
      id="filter-type"
      label="Tipo"
      :model-value="modelValue.type"
      :options="[{ value: '', label: 'Todos' }, ...ACTIVITY_TYPES]"
      @update:model-value="$emit('update:modelValue', { ...modelValue, type: $event })"
    />
    <BaseSelect
      id="filter-status"
      label="Estado"
      :model-value="modelValue.status"
      :options="[
        { value: '', label: 'Todos' },
        { value: 'pending', label: 'Pendientes' },
        { value: 'completed', label: 'Completadas' },
      ]"
      @update:model-value="$emit('update:modelValue', { ...modelValue, status: $event })"
    />
    <BaseButton
      variant="ghost"
      @click="$emit('update:modelValue', { date: '', category: '', type: lockedType || '', status: '', query: '', priority: '' })"
    >
      Limpiar filtros
    </BaseButton>
  </div>
  </div>
</template>

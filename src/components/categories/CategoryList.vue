<script setup>
import { confirmDialog } from '../../services/dialogService'
import BaseButton from '../base/BaseButton.vue'

defineProps({
  categories: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['edit', 'delete'])
async function confirmDelete(category) {
  const confirmed = await confirmDialog({
    title: 'Eliminar categoría',
    message: `¿Eliminar “${category.name}”? Sus actividades pasarán a “Otro”.`,
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (confirmed) emit('delete', category.id)
}
</script>

<template>
  <div class="category-list">
    <article v-for="category in categories" :key="category.id" class="category-row">
      <div class="category-row__info">
        <span class="category-dot" :style="{ backgroundColor: category.color }" />
        <strong>{{ category.name }}</strong>
      </div>
      <div class="category-row__actions">
        <BaseButton variant="secondary" @click="$emit('edit', category)">Editar</BaseButton>
        <BaseButton
          variant="danger"
          :disabled="category.name === 'Otro'"
          @click="confirmDelete(category)"
        >
          Eliminar
        </BaseButton>
      </div>
    </article>
  </div>
</template>

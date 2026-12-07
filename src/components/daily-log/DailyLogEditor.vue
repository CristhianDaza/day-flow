<script setup>
import BaseButton from '../base/BaseButton.vue'
import BaseTextarea from '../base/BaseTextarea.vue'

defineProps({ modelValue: { type: String, default: '' } })
defineEmits(['update:modelValue', 'save'])
</script>

<template>
  <div class="daily-log-editor">
    <BaseTextarea
      id="daily-log"
      :model-value="modelValue"
      label="Notas del día"
      :rows="12"
      placeholder="Escribe qué hiciste, ideas rápidas, pendientes o reflexiones."
      @update:model-value="$emit('update:modelValue', $event)"
    />
    <BaseButton @click="$emit('save')">Guardar registro</BaseButton>
  </div>
</template>

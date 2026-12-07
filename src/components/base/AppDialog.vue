<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import BaseButton from './BaseButton.vue'
import { closeDialog, dialogRequest } from '../../services/dialogService'

const dialog = ref(null)
let previousFocus = null

watch(dialogRequest, async (request) => {
  if (request) {
    previousFocus = document.activeElement
    await nextTick()
    if (!dialogRequest.value || !dialog.value) return
    dialog.value.showModal()
    dialog.value.querySelector('button')?.focus()
  } else {
    if (dialog.value?.open) dialog.value.close()
    if (previousFocus?.isConnected) previousFocus.focus()
    previousFocus = null
  }
})

onBeforeUnmount(() => closeDialog(false))
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog"
      aria-labelledby="app-dialog-title"
      aria-describedby="app-dialog-description"
      @cancel.prevent="closeDialog(false)"
    >
      <template v-if="dialogRequest">
        <div class="app-dialog__icon" aria-hidden="true">!</div>
        <h2 id="app-dialog-title">{{ dialogRequest.title }}</h2>
        <p id="app-dialog-description">{{ dialogRequest.message }}</p>
        <div class="app-dialog__actions">
          <BaseButton variant="secondary" @click="closeDialog(false)">
            {{ dialogRequest.cancelLabel || 'Cancelar' }}
          </BaseButton>
          <BaseButton :variant="dialogRequest.danger ? 'danger' : 'primary'" @click="closeDialog(true)">
            {{ dialogRequest.confirmLabel || 'Confirmar' }}
          </BaseButton>
        </div>
      </template>
    </dialog>
  </Teleport>
</template>

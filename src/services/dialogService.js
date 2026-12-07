import { shallowRef } from 'vue'

export const dialogRequest = shallowRef(null)

export function confirmDialog(options) {
  if (dialogRequest.value) return Promise.resolve(false)
  return new Promise((resolve) => {
    dialogRequest.value = { ...options, resolve }
  })
}

export function closeDialog(confirmed = false) {
  const request = dialogRequest.value
  if (!request) return
  dialogRequest.value = null
  request.resolve(confirmed)
}

import { ref } from 'vue'

export const clock = ref(new Date())

export function refreshClock() {
  clock.value = new Date()
}

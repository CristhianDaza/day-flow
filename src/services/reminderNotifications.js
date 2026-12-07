import { ref } from 'vue'
import { getDueReminders } from '../utils/reminders'

const STORAGE_KEY = 'dayflow.notifiedReminders'
const seenInMemory = new Set()
export const notificationPermission = ref(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
export const notificationError = ref('')

export async function requestReminderPermission() {
  if (typeof Notification === 'undefined' || !window.isSecureContext) {
    notificationError.value = 'Este navegador o conexión no permite notificaciones.'
    return
  }
  try {
    notificationPermission.value = await Notification.requestPermission()
    notificationError.value = ''
  } catch {
    notificationError.value = 'No fue posible solicitar permiso para las notificaciones.'
  }
}

export function checkReminders(activities, now = new Date()) {
  if (typeof Notification === 'undefined') return
  notificationPermission.value = Notification.permission
  if (notificationPermission.value !== 'granted') return
  let stored = {}
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    if (value && typeof value === 'object' && !Array.isArray(value)) stored = value
  } catch {
    // Keep notifications available in this tab if local storage is unavailable.
  }
  for (const reminder of getDueReminders(activities, now)) {
    const key = `${reminder.id}:${reminder.occurrenceDate}:${reminder.time}`
    if (stored[key] || seenInMemory.has(key)) continue
    try {
      new Notification(reminder.title, {
        body: reminder.description || 'Tienes un recordatorio pendiente en DayFlow.',
        tag: `dayflow-${key}`,
      })
      seenInMemory.add(key)
      stored[key] = now.getTime()
      for (const entry of Object.keys(stored)) {
        if (stored[entry] < now.getTime() - 7 * 86400000) delete stored[entry]
      }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stored)) } catch { /* In-memory deduplication remains active. */ }
      notificationError.value = ''
    } catch {
      notificationError.value = 'El navegador no pudo mostrar el recordatorio. Revisa sus permisos de notificación.'
    }
  }
}

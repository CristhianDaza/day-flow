import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createPinia, setActivePinia } from 'pinia'

const data = new Map()
globalThis.localStorage = {
  getItem: (key) => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
  removeItem: (key) => data.delete(key),
}
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const { getUpcomingReminders, getDueReminders } = await server.ssrLoadModule('/src/utils/reminders.js')
const { useActivityStore } = await server.ssrLoadModule('/src/stores/activityStore.js')
const { clock } = await server.ssrLoadModule('/src/composables/clock.js')
test.after(async () => server.close())

const reminder = (id, date, time, extra = {}) => ({
  id, title: id, date, time, type: 'reminder', repeat: 'none', completed: false, routineItems: [], ...extra,
})

test('ordena recordatorios próximos, omite pasados y calcula la siguiente repetición', () => {
  const now = new Date(2026, 0, 1, 12, 0)
  const result = getUpcomingReminders([
    reminder('futuro', '2026-01-05', '10:00'),
    reminder('sin hora pasado', '2025-12-31', ''),
    reminder('repetido', '2026-01-01', '10:00', { repeat: 'daily', occurrences: {} }),
    reminder('cercano', '2026-01-01', '15:00'),
    reminder('terminado', '2026-01-01', '13:00', { completed: true }),
  ], now)
  assert.deepEqual(result.map((item) => item.id), ['cercano', 'repetido', 'futuro'])
  assert.equal(result[1].occurrenceDate, '2026-01-02')
})

test('solo identifica avisos con hora dentro de la ventana prevista y pendientes', () => {
  const now = new Date(2026, 0, 1, 10, 0, 30)
  const items = [reminder('aviso', '2026-01-01', '10:00'), reminder('sin hora', '2026-01-01', ''), reminder('viejo', '2026-01-01', '09:00'), reminder('listo', '2026-01-01', '10:00', { completed: true })]
  assert.deepEqual(getDueReminders(items, now).map((item) => item.id), ['aviso'])
})

test('las actividades de hoy cambian cuando cambia el reloj', () => {
  data.clear()
  setActivePinia(createPinia())
  const store = useActivityStore()
  store.createActivity({ title: 'Hoy', date: '2026-01-01' })
  store.createActivity({ title: 'Mañana', date: '2026-01-02' })
  clock.value = new Date(2026, 0, 1, 23, 59)
  assert.equal(store.todayActivities[0].title, 'Hoy')
  clock.value = new Date(2026, 0, 2, 0, 0)
  assert.equal(store.todayActivities[0].title, 'Mañana')
})

test('no vuelve a emitir un aviso en comprobaciones sucesivas', async () => {
  data.clear()
  const sent = []
  globalThis.Notification = class {
    static permission = 'granted'
    constructor(title) { sent.push(title) }
  }
  const { checkReminders } = await server.ssrLoadModule('/src/services/reminderNotifications.js')
  const items = [reminder('único', '2026-01-01', '10:00')]
  checkReminders(items, new Date(2026, 0, 1, 10, 0, 10))
  checkReminders(items, new Date(2026, 0, 1, 10, 0, 20))
  assert.deepEqual(sent, ['único'])
})

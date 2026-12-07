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
const { occursOnDate } = await server.ssrLoadModule('/src/utils/filters.js')
const { useActivityStore } = await server.ssrLoadModule('/src/stores/activityStore.js')
test.after(async () => server.close())

test('calcula frecuencias sin inventar días al final de mes', () => {
  assert.equal(occursOnDate({ date: '2026-01-31', repeat: 'monthly' }, '2026-02-28'), false)
  assert.equal(occursOnDate({ date: '2026-01-31', repeat: 'monthly' }, '2026-03-31'), true)
  assert.equal(occursOnDate({ date: '2026-01-01', repeat: 'weekly' }, '2026-01-08'), true)
  assert.equal(occursOnDate({ date: '2026-01-01', repeat: 'custom', repeatInterval: 3 }, '2026-01-04'), true)
  assert.equal(occursOnDate({ date: '2026-01-01', repeat: 'daily' }, '2025-12-31'), false)
})

test('mantiene el progreso de cada fecha y sincroniza los pasos de la rutina', () => {
  data.clear()
  setActivePinia(createPinia())
  const store = useActivityStore()
  const routine = store.createActivity({
    title: 'Rutina', date: '2026-01-01', repeat: 'daily', type: 'routine',
    routineItems: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
  })
  store.toggleRoutineItem(routine.id, 'a', '2026-01-02')
  assert.equal(store.getFilteredActivities({ date: '2026-01-02' })[0].routineItems[0].completed, true)
  assert.equal(store.getFilteredActivities({ date: '2026-01-03' })[0].routineItems[0].completed, false)
  store.toggleCompleted({ id: routine.id, date: '2026-01-02' })
  assert.equal(store.getStatsForDate('2026-01-02').completed, 1)
  assert.equal(store.getStatsForDate('2026-01-03').completed, 0)
  store.toggleCompleted({ id: routine.id, date: '2026-01-02' })
  assert.ok(store.getFilteredActivities({ date: '2026-01-02' })[0].routineItems.every((item) => !item.completed))
})

test('conserva el progreso anterior al introducir repeticiones', () => {
  data.clear()
  data.set('dayflow.activities', JSON.stringify([{ id: 'old', title: 'Leer', date: '2026-01-01', repeat: 'daily', completed: true }]))
  setActivePinia(createPinia())
  const store = useActivityStore()
  assert.equal(store.getStatsForDate('2026-01-01').completed, 1)
  assert.equal(store.getStatsForDate('2026-01-02').completed, 0)
})

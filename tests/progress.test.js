import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const { getOverdueTasks, getHabitDays, getHabitStreak } = await server.ssrLoadModule('/src/utils/progress.js')
const { filterActivities } = await server.ssrLoadModule('/src/utils/filters.js')
test.after(async () => server.close())

function activity(overrides = {}) {
  return { id: 'id', title: 'Leer libro', type: 'task', date: '2026-01-01', repeat: 'none', priority: 'high', category: 'Estudio', completed: false, routineItems: [], occurrences: {}, ...overrides }
}

test('busca por título y combina prioridad, categoría y estado', () => {
  const activities = [activity(), activity({ id: '2', title: 'Cocinar', priority: 'low' })]
  assert.deepEqual(filterActivities(activities, { query: 'LEER', priority: 'high', status: 'pending' }).map((item) => item.id), ['id'])
  assert.equal(filterActivities(activities, { query: 'leer', priority: 'low' }).length, 0)
})

test('recupera tareas vencidas y sus repeticiones pendientes dentro del período', () => {
  const now = new Date(2026, 1, 2, 12)
  const result = getOverdueTasks([
    activity({ id: 'old', date: '2025-01-01' }),
    activity({ id: 'done', completed: true }),
    activity({ id: 'recurring', date: '2026-01-30', repeat: 'daily', occurrences: { '2026-01-31': { completed: true } } }),
  ], now)
  assert.deepEqual(result.map((item) => [item.id, item.occurrenceDate]), [
    ['old', '2025-01-01'], ['recurring', '2026-01-30'], ['recurring', '2026-02-01'],
  ])
  assert.equal(getOverdueTasks([activity({ priority: 'low' })], now, { priority: 'high' }).length, 0)
})

test('cuenta rachas por fechas programadas y permite que hoy siga pendiente', () => {
  const habit = activity({ type: 'habit', repeat: 'weekly', date: '2026-01-01', occurrences: {
    '2026-01-01': { completed: true }, '2026-01-08': { completed: true },
  } })
  assert.equal(getHabitStreak(habit, '2026-01-15'), 2)
  assert.equal(getHabitStreak(habit, '2026-01-16'), 0)
  habit.occurrences['2026-01-15'] = { completed: true }
  assert.equal(getHabitStreak(habit, '2026-01-16'), 3)
  const days = getHabitDays(habit, '2026-01-15', 8)
  assert.equal(days.filter((day) => day.scheduled).length, 2)
  assert.equal(days.filter((day) => day.completed).length, 2)
})

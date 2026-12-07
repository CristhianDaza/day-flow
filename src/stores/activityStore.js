import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { activityService } from '../services/activityService'
import { createId } from '../utils/ids'
import { getNowIso, getTodayDate } from '../utils/dates'
import { activityForDate, filterActivities, sortActivitiesByTime } from '../utils/filters'
import { clock } from '../composables/clock'
import { formatDateInput } from '../utils/dates'

function legacyState(activity) {
  return {
    completed: Boolean(activity.completed),
    items: Object.fromEntries((activity.routineItems || []).map((item) => [item.id, Boolean(item.completed)])),
  }
}

function normalizeActivity(payload) {
  const now = getNowIso()
  const date = payload.date || getTodayDate()
  const repeat = payload.repeat || 'none'
  const routineItems = Array.isArray(payload.routineItems) ? payload.routineItems : []
  const occurrences = payload.occurrences && typeof payload.occurrences === 'object'
    ? payload.occurrences
    : repeat !== 'none' ? { [date]: legacyState({ ...payload, routineItems }) } : {}
  return {
    id: payload.id || createId('activity'),
    title: payload.title?.trim() || '',
    description: payload.description?.trim() || '',
    type: payload.type || 'task',
    category: payload.category || 'Otro',
    priority: payload.priority || 'medium',
    date,
    time: payload.time || '',
    repeat,
    repeatInterval: Math.max(1, Math.floor(Number(payload.repeatInterval) || 1)),
    completed: Boolean(payload.completed),
    routineItems,
    occurrences,
    createdAt: payload.createdAt || now,
    updatedAt: payload.updatedAt || now,
  }
}

export const useActivityStore = defineStore('activities', () => {
  const activities = ref(activityService.list().map(normalizeActivity))
  const todayActivities = computed(() => getFilteredActivities({ date: formatDateInput(clock.value) }))

  function persist() { activityService.save(activities.value) }

  function createActivity(payload) {
    const activity = normalizeActivity(payload)
    activities.value.unshift(activity)
    persist()
    return activity
  }

  function updateActivity(id, payload) {
    const index = activities.value.findIndex((activity) => activity.id === id)
    if (index === -1) return null
    const previous = activities.value[index]
    const routineItems = (payload.routineItems || []).map((item) => ({
      ...item,
      completed: Boolean(previous.routineItems.find((old) => old.id === item.id)?.completed),
    }))
    const next = { ...previous, ...payload, routineItems, updatedAt: getNowIso() }
    if (previous.repeat === 'none' && next.repeat !== 'none') {
      next.occurrences = { ...previous.occurrences, [previous.date]: legacyState(previous) }
    } else if (previous.repeat !== 'none' && next.repeat === 'none') {
      const initial = activityForDate(previous, previous.date)
      next.completed = initial.completed
      next.routineItems = routineItems.map((item) => ({
        ...item, completed: Boolean(initial.routineItems.find((old) => old.id === item.id)?.completed),
      }))
    }
    activities.value[index] = normalizeActivity(next)
    persist()
    return activities.value[index]
  }

  function deleteActivity(id) {
    activities.value = activities.value.filter((activity) => activity.id !== id)
    persist()
  }

  function toggleCompleted({ id, date }) {
    const activity = activities.value.find((item) => item.id === id)
    if (!activity) return
    const occurrenceDate = date || activity.date
    const current = activityForDate(activity, occurrenceDate)
    const completed = !current.completed
    if (activity.repeat !== 'none') {
      activity.occurrences[occurrenceDate] = {
        completed,
        items: Object.fromEntries(current.routineItems.map((item) => [item.id, completed])),
      }
    } else {
      activity.completed = completed
      if (activity.type === 'routine') activity.routineItems.forEach((item) => { item.completed = completed })
    }
    activity.updatedAt = getNowIso()
    persist()
  }

  function toggleRoutineItem(activityId, itemId, date) {
    const activity = activities.value.find((item) => item.id === activityId)
    if (!activity || !activity.routineItems.some((item) => item.id === itemId)) return
    const occurrenceDate = date || activity.date
    if (activity.repeat !== 'none') {
      const current = activityForDate(activity, occurrenceDate)
      const items = Object.fromEntries(current.routineItems.map((item) => [item.id, item.id === itemId ? !item.completed : item.completed]))
      activity.occurrences[occurrenceDate] = { items, completed: Object.values(items).every(Boolean) }
    } else {
      const item = activity.routineItems.find((entry) => entry.id === itemId)
      item.completed = !item.completed
      activity.completed = activity.routineItems.every((entry) => entry.completed)
    }
    activity.updatedAt = getNowIso()
    persist()
  }

  function reassignCategory(fromCategory, toCategory = 'Otro') {
    activities.value = activities.value.map((activity) => activity.category === fromCategory
      ? { ...activity, category: toCategory, updatedAt: getNowIso() } : activity)
    persist()
  }

  function getFilteredActivities(filters) {
    return sortActivitiesByTime(filterActivities(activities.value, filters))
  }

  function getStatsForDate(date) {
    const items = filterActivities(activities.value, { date })
    const completed = items.filter((activity) => activity.completed).length
    return { total: items.length, completed, pending: items.length - completed,
      progress: items.length ? Math.round((completed / items.length) * 100) : 0 }
  }

  return { activities, todayActivities, createActivity, updateActivity, deleteActivity,
    toggleCompleted, toggleRoutineItem, reassignCategory, getFilteredActivities, getStatsForDate }
})
